'use strict';

// Check exactly what a clone will contain. An untracked or ignored local file
// must not make a link in the Git index appear to work.
const { execFileSync } = require('node:child_process');
const path = require('node:path').posix;
const { marked } = require('../hexo-core/node_modules/marked');
const root = require('node:path').resolve(__dirname, '..');
const git = (args, input) => execFileSync('git', args, { cwd: root, input, maxBuffer: 32 * 1024 * 1024 });
const files = new Map();
const directories = new Set(['.']);
for (const row of git(['ls-files', '--stage', '-z']).toString().split('\0').filter(Boolean)) {
  const tab = row.indexOf('\t');
  const [, hash, stage] = row.slice(0, tab).split(' ');
  const file = row.slice(tab + 1);
  if (stage !== '0') throw new Error('Resolve merge conflicts in ' + file);
  files.set(file, hash);
  for (let dir = path.dirname(file); !directories.has(dir); dir = path.dirname(dir)) directories.add(dir);
}

const docs = [...files.keys()].filter(f => /\.md$/i.test(f));
const hashes = docs.map(f => files.get(f)).join('\n');
const blobs = git(['cat-file', '--batch'], hashes + '\n');
const headings = new Map();
const links = [];
let offset = 0;
for (const file of docs) {
  const end = blobs.indexOf(10, offset);
  const [hash, type, bytes] = blobs.toString('ascii', offset, end).split(' ');
  if (type !== 'blob' || hash !== files.get(file)) throw new Error('Cannot read staged file ' + file);
  const body = blobs.toString('utf8', end + 1, end + 1 + Number(bytes));
  offset = end + 2 + Number(bytes);
  const ids = new Set();
  headings.set(file, ids);
  marked.walkTokens(marked.lexer(body), token => {
    if (token.type === 'heading') {
      const slug = token.text.trim().toLowerCase().replace(/<[^>]+>/g, '')
        .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/ /g, '-');
      let id = slug;
      for (let n = 1; ids.has(id); n++) id = slug + '-' + n;
      ids.add(id);
    }
    if (token.type === 'link' || token.type === 'image') links.push([file, token.href]);
    if (token.type === 'html') {
      for (const [, attr, value] of token.text.matchAll(/\b(id|name|src|href)=["']([^"']+)["']/gi)) {
        if (/^(id|name)$/i.test(attr)) ids.add(value);
        else links.push([file, value]);
      }
    }
  });
}

let checked = 0;
let failures = 0;
for (const [file, href] of links) {
  if (!href || /^(?:https?:|mailto:|data:|\/\/)/i.test(href)) continue;
  const [base, id] = href.split('#');
  const relative = decodeURIComponent(base.split('?')[0]);
  const target = relative ? path.join(path.dirname(file), relative).replace(/\/$/, '') : file;
  const exists = files.has(target) || directories.has(target);
  if (!exists || (id && headings.has(target) && !headings.get(target).has(decodeURIComponent(id)))) {
    console.error(file + ' -> ' + href);
    failures++;
  }
  checked++;
}
console.log('Git index:', docs.length, 'Markdown files,', checked, 'local links,', failures, 'unresolved');
if (failures) process.exitCode = 1;
