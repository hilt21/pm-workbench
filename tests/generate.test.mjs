import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import { stringify } from 'yaml';
import { playbookRegistry } from '../playbooks/registry.ts';
import { EvmInputSchema } from '../schemas/evm.ts';

const methodDependencies = new Set(playbookRegistry.flatMap(playbook => playbook.steps.map(step => step.methodId)));
const testEntries = index => index.methods.filter(entry => !methodDependencies.has(entry.id)).map(entry => entry.id);
const generator = fileURLToPath(new URL('../scripts/generate.ts', import.meta.url));
const sample = JSON.parse(readFileSync(new URL('../fixtures/evm-01.json', import.meta.url), 'utf8'));

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'pmw-content-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'knowledge');
  mkdirSync(dir);
  const sourceRegistry = overrides => writeFileSync(join(dir, 'sources.yaml'), stringify({
    'sample-standard': {
      title: 'Synthetic standard',
      publisher: 'Example',
      edition: '2026',
      url: 'https://example.org/',
      publicationDate: null,
      accessedAt: '2026-11-28',
      locator: 'Examples',
      rightsStatus: 'reference-only',
      reviewStatus: 'reviewed',
      ...overrides,
    },
  }));

  const entry = (id, overrides = {}, fileName = id, body = 'A disposable test entry.') => {
    const metadata = {
      id, title: id, kind: 'method', category: 'fundamentals', version: '0.1.0',
      aliases: ['Example'], lifecycle: ['planning'], approaches: ['predictive'],
      reviewStatus: 'approved',
      sources: [{ sourceId: 'sample-standard', locator: 'Example A' }],
      ...overrides,
    };
    writeFileSync(join(dir, fileName + '.md'), '---\n' + stringify(metadata) + '---\n' + body + '\n');
  };
  const mappings = records => writeFileSync(join(dir, 'mappings.yaml'), stringify(records));
  const read = path => readFileSync(join(root, path), 'utf8');
  const api = path => JSON.parse(read(join('public/api/v1', path)));
  const generate = (preview = false) => spawnSync(process.execPath, [generator], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PMW_REVIEW_PREVIEW: preview ? '1' : '0' },
  });
  mappings([]);
  sourceRegistry({});
  for (const method of methodDependencies) entry(method);
  return { root, entry, mappings, sourceRegistry, api, read, generate };
}

test('production guard and EVM schema retain their Phase 1 behavior', (t) => {
  const { root, entry, api, generate } = sandbox(t);
  entry('synthetic-method', { reviewStatus: 'in_review' });
  const rejected = generate();
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /Unapproved knowledge: synthetic-method/);
  assert.equal(existsSync(join(root, 'public')), false);

  entry('synthetic-method');
  const built = generate();
  assert.equal(built.status, 0, built.stderr);
  assert.equal(existsSync(join(root, 'src/content/docs/reference/synthetic-method.md')), true);
  const index = api('index.json');
  assert.equal(index.preview, false);
  assert.deepEqual(testEntries(index), ['synthetic-method']);
  const tool = api('tools/evm-calculator.json');
  const schema = api(join('tools', tool.schema));
  const validate = new Ajv2020().compile(schema);

  const { pv, ...missingPv } = sample;
  for (const value of [sample, { ...sample, pv: 0 }, { ...sample, pv: -1 },
    missingPv, { ...sample, ev: '80' }, { ...sample, unit: ' ' }, { ...sample, extra: 1 }]) {
    assert.equal(validate(value), EvmInputSchema.safeParse(value).success, JSON.stringify(value));
  }
});

test('a new entry generates a page, stable link, related methods and indexed aliases', (t) => {
  const { entry, api, read, generate } = sandbox(t);
  entry('entry-one');
  entry('entry-two', { aliases: ['项目方法', 'Mixed term'], related: ['entry-one'] });
  const result = generate();
  assert.equal(result.status, 0, result.stderr);
  const method = api('methods/entry-two.json');
  const page = read('src/content/docs/reference/entry-two.md');
  assert.equal(method.href, '/pm-workbench/reference/entry-two/');
  assert.deepEqual(method.sources, ['https://example.org/']);
  assert.equal(method.citations[0].locator, 'Example A');
  assert.deepEqual(method.related, ['entry-one']);
  assert.match(page, /项目方法/);
  assert.match(page, /\/pm-workbench\/reference\/entry-one\//);
  assert.deepEqual(testEntries(api('index.json')), ['entry-one', 'entry-two']);
});

test('production exposes only approved direct or related mappings', (t) => {
  const { entry, mappings, api, generate } = sandbox(t);
  entry('entry-one');
  const mapping = {
    standardId: 'sample-standard', edition: '2026', sectionLocator: 'Section 1',
    knowledgeId: 'entry-one', rationale: 'Synthetic association',
  };
  mappings([
    { ...mapping, reviewStatus: 'in_review', relevance: 'direct' },
    { ...mapping, sectionLocator: 'Section 2', reviewStatus: 'approved', relevance: 'related' },
    { ...mapping, sectionLocator: 'Section 3', reviewStatus: 'approved', relevance: 'uncertain' },
  ]);
  const preview = generate(true);
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(api('index.json').mappings.length, 3);
  const release = generate();
  assert.equal(release.status, 0, release.stderr);
  assert.deepEqual(api('index.json').mappings.map(({ sectionLocator }) => sectionLocator), ['Section 2']);
});

test('generation rejects duplicate IDs, missing references, cyclic prerequisites and invalid editions', (t) => {
  const { entry, mappings, generate } = sandbox(t);
  entry('entry-one');
  entry('entry-one', {}, 'duplicate');
  assert.match(generate(true).stderr, /Duplicate ID entry-one/);
  entry('entry-two', { related: ['missing'] }, 'duplicate');
  assert.match(generate(true).stderr, /Unknown knowledge ID missing/);
  entry('entry-two', { sources: [{ sourceId: 'missing', locator: 'Somewhere' }] }, 'duplicate');
  assert.match(generate(true).stderr, /Unknown source missing/);
  entry('entry-two', { sources: [{ sourceId: 'constructor', locator: 'Somewhere' }] }, 'duplicate');
  assert.match(generate(true).stderr, /Unknown source constructor/);
  entry('entry-two', {}, 'duplicate', '[Broken](/pm-workbench/reference/missing/)');
  assert.match(generate(true).stderr, /Unknown knowledge ID missing/);
  entry('entry-two', { dependsOn: ['entry-one'] }, 'duplicate');
  entry('entry-one', { dependsOn: ['entry-two'] });
  assert.match(generate(true).stderr, /Cyclic knowledge dependency/);
  entry('entry-one');
  mappings([{
    standardId: 'sample-standard', edition: 'old', sectionLocator: 'Section 1',
    knowledgeId: 'entry-one', rationale: 'Synthetic example', relevance: 'direct', reviewStatus: 'approved',
  }]);
  assert.match(generate(true).stderr, /Edition mismatch for sample-standard/);
});

test('a reference-only source needs a reviewed record before production', (t) => {
  const { entry, sourceRegistry, generate } = sandbox(t);
  entry('entry-one');
  sourceRegistry({ reviewStatus: 'needs_review' });
  assert.equal(generate(true).status, 0);
  const result = generate();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Unreviewed source or rights: sample-standard/);
});

test('Playbook publication requires each linked knowledge entry', (t) => {
  const { root, generate } = sandbox(t);
  const id = playbookRegistry[0].steps[0].methodId;
  rmSync(join(root, 'knowledge', id + '.md'));
  assert.match(generate().stderr, /Unknown knowledge ID business-need in project-initiation/);
  assert.equal(existsSync(join(root, 'public')), false);
});
