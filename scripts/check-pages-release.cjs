const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const target = 'https://github.com/for-nobody/for-nobody.github.io.git';
const branch = 'main';
const domain = 'lab.for-nobody.com';
const controlFiles = new Set(['index.html', '404.html', '.nojekyll', 'CNAME', 'robots.txt', 'sitemap.xml']);
const sourceRoot = fs.realpathSync(path.join(__dirname, '..'));
const sha256 = data => createHash('sha256').update(data).digest('hex');

function fileList(root, directory = root) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return fileList(root, absolute);
    assert.ok(entry.isFile(), 'Non-regular release file: ' + path.relative(root, absolute));
    return [path.relative(root, absolute).split(path.sep).join('/')];
  }).sort();
}

function permitted(name) {
  if (controlFiles.has(name)) return true;
  if (/^ihateit\//i.test(name)) return name === 'ihateit/index.html';
  if (/^archives\/qt\//i.test(name) || name.split('/').some(part => !part || part.startsWith('.') ||
    /[\\:\x00-\x1f]/.test(part) ||
    /^(?:art_resources|artifacts|hexo-core|node_modules|source|tasks|tests)$/i.test(part))) return false;
  return /\/index\.html$/.test(name) ||
    /^(?:core|glass|rupture)\/.+\.(?:css|js|webp|svg|png|ico)$/.test(name);
}

function checkBuild(directory, manifest) {
  assert.equal(manifest.production, 'https://' + domain);
  const expected = new Map(manifest.files.map(file => [file.path, file]));
  assert.equal(expected.size, manifest.files.length, 'Duplicate manifest paths');
  assert.equal(manifest.totalFiles, expected.size);
  assert.equal(sha256(JSON.stringify(manifest.files)), manifest.fileInventorySha256, 'Manifest hash mismatch');
  assert.equal(manifest.totalBytes, manifest.files.reduce((total, file) => total + file.bytes, 0));
  assert.deepEqual(fileList(directory), [...expected.keys()].sort(), 'Build and manifest paths differ');
  for (const file of controlFiles) assert.ok(expected.has(file), 'Missing ' + file);
  for (const [name, file] of expected) {
    assert.ok(permitted(name), 'Unapproved production path: ' + name);
    const data = fs.readFileSync(path.join(directory, name));
    assert.ok(data.length === file.bytes && sha256(data) === file.sha256, 'Build hash mismatch: ' + name);
  }
  assert.equal(fs.readFileSync(path.join(directory, 'CNAME'), 'utf8'), domain + '\n');
  assert.equal(expected.get('.nojekyll').bytes, 0);
  return expected;
}

function records(git, args) {
  return git(...args).toString('utf8').split('\0').filter(Boolean).map(entry => {
    const separator = entry.indexOf('\t');
    return { name: entry.slice(separator + 1), columns: entry.slice(0, separator).split(' ') };
  });
}

function main() {
  const [manifestFile, publicDirectory, publishDirectory, mode = '--plan'] = process.argv.slice(2);
  assert.ok(manifestFile && publicDirectory && publishDirectory && ['--plan', '--staged', '--commit'].includes(mode),
    'Usage: node scripts/check-pages-release.cjs <approved manifest> <public directory> <publish repo> [--plan|--staged|--commit]');
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const publicRoot = fs.realpathSync(publicDirectory);
  const publishRoot = fs.realpathSync(publishDirectory);
  const fromSource = path.relative(sourceRoot, publishRoot);
  assert.ok(fromSource && (fromSource === '..' || fromSource.startsWith('..' + path.sep) || path.isAbsolute(fromSource)),
    'Use a publishing repository outside the source repository');
  assert.notEqual(publishRoot, publicRoot);
  const git = (...args) => execFileSync('git', ['-C', publishRoot, ...args], { maxBuffer: 32 * 1024 * 1024 });
  assert.equal(fs.realpathSync(git('rev-parse', '--show-toplevel').toString().trim()), publishRoot);
  assert.equal(git('symbolic-ref', '--short', 'HEAD').toString().trim(), branch);
  for (const flags of [[], ['--push']]) {
    const remotes = git('remote', 'get-url', ...flags, '--all', 'origin').toString().trim().split(/\r?\n/);
    assert.deepEqual(remotes.map(url => url.endsWith('.git') ? url : url + '.git'), [target], 'Unexpected origin URL');
  }
  const expected = checkBuild(publicRoot, manifest);
  const result = { mode, target, branch, production: manifest.production, files: expected.size,
    bytes: manifest.totalBytes, fileInventorySha256: manifest.fileInventorySha256 };
  if (mode === '--plan') {
    assert.equal(git('status', '--porcelain=v1', '--untracked-files=all').length, 0, 'Publishing worktree must be clean before planning');
    const head = spawnSync('git', ['-C', publishRoot, 'rev-parse', '--verify', '--quiet', 'HEAD'], { encoding: 'utf8' });
    assert.ok(head.status === 0 || head.status === 1, 'Cannot inspect publishing HEAD');
    result.previous = head.status === 0 ? head.stdout.trim() : null;
    const current = result.previous ? records(git, ['ls-tree', '-rz', '--full-tree', 'HEAD']) : [];
    const existing = new Map(current.map(({ name, columns }) => {
      assert.ok(permitted(name) && columns[0] === '100644' && columns[1] === 'blob', 'Unexpected existing path: ' + name);
      return [name, columns[2]];
    }));
    result.add = [...expected.keys()].filter(name => !existing.has(name));
    result.remove = [...existing.keys()].filter(name => !expected.has(name));
    result.update = [...expected.keys()].filter(name => existing.has(name) &&
      sha256(git('cat-file', 'blob', existing.get(name))) !== expected.get(name).sha256);
  } else {
    const staged = mode === '--staged';
    const entries = records(git, staged ? ['ls-files', '--stage', '-z'] : ['ls-tree', '-rz', '--full-tree', 'HEAD']);
    assert.deepEqual(entries.map(entry => entry.name).sort(), [...expected.keys()].sort(), 'Git paths do not match the release manifest');
    for (const { name, columns } of entries) {
      assert.equal(columns[0], '100644', 'Unexpected file mode: ' + name);
      assert.equal(staged ? columns[2] : columns[1], staged ? '0' : 'blob', 'Unexpected Git entry: ' + name);
      const blob = git('cat-file', 'blob', staged ? columns[1] : columns[2]);
      const file = expected.get(name);
      assert.ok(blob.length === file.bytes && sha256(blob) === file.sha256, 'Git blob hash mismatch: ' + name);
    }
    if (!staged) result.commit = git('rev-parse', 'HEAD').toString().trim();
  }
  console.log(JSON.stringify(result, null, 2));
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
