import assert from 'node:assert/strict';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = 'dist';
const base = '/pm-workbench/';
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const index = readJson(join(root, 'api/v1/index.json'));
assert.equal(index.preview, false);
assert.equal(index.methods.length, 40);
assert.equal(index.mappings.length, 16);
assert.equal(index.tools.length, 8);
assert.equal(index.playbooks.length, 3);
assert.equal(index.skills.length, 3);
assert.equal(index.methods.every(method => method.reviewStatus === 'approved'), true);
assert.equal(index.mappings.every(mapping => mapping.reviewStatus === 'approved' && mapping.relevance !== 'uncertain'), true);

function verifyHref(href, directory = true) {
  assert.ok(href.startsWith(base), href);
  const output = join(root, href.slice(base.length), directory ? 'index.html' : '');
  assert.ok(lstatSync(output).isFile(), output);
}

for (const { href } of index.methods) verifyHref(href);
for (const directory of ['tools', 'playbooks', 'skills']) {
  for (const id of index[directory]) {
    const record = readJson(join(root, 'api/v1', directory, id + '.json'));
    verifyHref(record.href, directory !== 'skills');
    if (record.schema) {
      for (const relative of [record.schema, record.resultSchema]) {
        const location = new URL(relative, 'https://hilt21.github.io' + base + 'api/v1/' + directory + '/' + id + '.json');
        verifyHref(location.pathname, false);
      }
    }
  }
}
for (const path of ['index.html', '404.html', 'llms.txt', 'pagefind/pagefind.js', 'LICENSE', 'CONTENT-LICENSE.md', 'third-party-notices.txt']) {
  assert.ok(lstatSync(join(root, path)).isFile(), path);
}

const allowedRoots = new Set([
  'index.html', '404.html', '_astro', 'pagefind', 'map', 'reference', 'api',
  'tools', 'playbooks', 'skills', 'for-agents', 'llms.txt', 'sitemap-index.xml', 'sitemap-0.xml', 'favicon.svg',
  'LICENSE', 'CONTENT-LICENSE.md', 'third-party-notices.txt',
]);
for (const name of readdirSync(root)) assert.ok(allowedRoots.has(name), 'Unexpected output root: ' + name);
const forbidden = /(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{35,}|sk-proj-[a-zA-Z0-9_-]{35,})/;
const pending = [root];
let files = 0;
let bytes = 0;
for (const directory of pending) {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    const stat = lstatSync(path);
    assert.ok(!stat.isSymbolicLink() && !name.startsWith('.'), 'Unexpected output: ' + path);
    if (stat.isDirectory()) pending.push(path);
    else {
      files += 1;
      bytes += stat.size;
      if (/\.(html|js|css|md|json|txt|xml)$/.test(name)) {
        const text = readFileSync(path, 'utf8');
        assert.ok(!forbidden.test(text), 'Potential secret in ' + path);
        assert.ok(!text.includes('禁止正式发布'), 'Review preview in ' + path);
      }
    }
  }
}
console.log(`Release inventory passed: ${files} files, ${bytes} bytes, 40 methods, 8 tools, 3 Playbooks, 3 Skills.`);
