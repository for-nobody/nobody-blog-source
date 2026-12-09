const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const publicDir = path.join(root, 'hexo-core/public');
const theme = path.join(root, 'hexo-core/themes/nobody-lab');
const [opening, run, output] = process.argv.slice(2);
assert.ok(opening && run && output, 'Supply opening baseline.json, final run directory and report filename.');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = file => hash(fs.readFileSync(file));
const files = directory => fs.readdirSync(directory, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile()).map(entry => path.join(entry.parentPath, entry.name));

const protectedPaths = json(opening).filter(({ file }) =>
  /^(?:artifacts\/(?:06[A-E](?:-[A-C])?|07[A-F])\/|art_resources\/|tasks\/archived_tasks\/|hexo-core\/source\/|hexo-core\/package-lock\.json$|hexo-core\/themes\/nobody-lab\/(?:layout\/(?:shared|rupture)\/|source\/(?:core|rupture|glass\/assets)\/))/.test(file));
assert.ok(protectedPaths.some(({ file }) => file.startsWith('tasks/archived_tasks/')),
  'Supply a baseline captured with the current task archive paths.');
const mismatches = protectedPaths.filter(({ file, sha }) => {
  const full = path.join(root, file);
  return (fs.existsSync(full) ? digest(full) : null) !== sha;
});
assert.deepEqual(mismatches, [], 'Frozen paths changed');

const baseline = json(path.join(root, 'artifacts/07A/baseline.json'));
const manifest = json(path.join(run, 'joint/publication.json'));
const network = json(path.join(run, 'joint/network.json'));
assert.deepEqual(network.errors, []);
assert.deepEqual(network.local404s, []);
assert.deepEqual([...manifest.routes].sort(), baseline.activeDocuments.rupture.map(entry => entry.route).sort());
const disallowed = /\bgoogle\b|\bmaterial[\s_-]+you\b|\bmaterial[\s_-]+3[\s_-]+expressive\b/i;
const definition = [...files(path.join(theme, 'layout/glass')), ...files(path.join(theme, 'source/glass')),
  path.join(root, 'hexo-core/package.json'), path.join(root, 'README.md')];
for (const file of definition) {
  assert.ok(!disallowed.test(path.basename(file)), 'Restricted brand in filename');
  if (/\.(ejs|js|css|json|md)$/.test(file)) assert.ok(!disallowed.test(fs.readFileSync(file, 'utf8')), path.relative(root, file));
}
const articles = new Map(baseline.activeDocuments.rupture.filter(entry => entry.article).map(entry => [entry.route, entry.article]));
const prose = [];
for (const route of manifest.routes) {
  const source = fs.readFileSync(path.join(publicDir, route, 'index.html'), 'utf8');
  assert.ok(!source.toLowerCase().includes(root.toLowerCase()), 'Workspace path in ' + route);
  const dom = new JSDOM(source);
  const document = dom.window.document;
  const glass = document.getElementById('glass-template');
  assert.ok(glass && !disallowed.test(glass.innerHTML), route + ' Glass markup');
  if (articles.has(route)) {
    const original = articles.get(route);
    const body = document.querySelector('[data-prose]');
    const anchors = [...body.querySelectorAll('[id]')].map(node => node.id);
    const sha = hash(body.innerHTML);
    assert.deepEqual([sha, anchors], [original.sha256, original.anchors]);
    prose.push({ route, sha, anchors, images: body.querySelectorAll('img').length });
  }
  dom.window.close();
}
const payload = manifest.files.map(file => {
  assert.match(file, /^(?:.*\.html|(?:glass|rupture|core)\/[\w./-]+\.(?:css|js|webp))$/);
  assert.doesNotMatch(file, /(?:artifacts|art_resources|fixture|_design_backup|\.map$)/);
  const full = path.join(publicDir, file);
  return { file, bytes: fs.statSync(full).size, sha: digest(full) };
});
const visual = path.join(run, 'rupture/rupture-visual');
const reference = baseline.visual.referenceComparison.comparisons.filter(item => item.theme === 'rupture').map(item => {
  const current = digest(path.join(visual, item.image));
  assert.equal(current, item.baseline, item.image);
  return { ...item, current };
});
assert.equal(reference.length, 20);
const startupSequences = json(path.join(visual, 'visual.json')).startup.length;
assert.equal(startupSequences, 12);
const summary = {
  frozenPaths: protectedPaths.length, registeredPreviousPaths: protectedPaths.filter(item => item.sha === null).length,
  routes: manifest.routes, checkedLinks: manifest.checkedLinks, network: { responses: network.responses.length, errors: 0, local404s: 0 },
  brandAudit: { scannedDefinitions: definition.length, generatedTemplates: manifest.routes.length, violations: 0 },
  prose, rupture: { startupSequences, reference }, payload
};
fs.writeFileSync(output, JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
console.log('PASS', protectedPaths.length, 'frozen paths;', payload.length, 'published files;', reference.length, 'Rupture reference images');
