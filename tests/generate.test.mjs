import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import { EvmInputSchema } from '../schemas/evm.ts';

const generator = fileURLToPath(new URL('../scripts/generate.ts', import.meta.url));
const sample = JSON.parse(readFileSync(new URL('../fixtures/evm-01.json', import.meta.url), 'utf8'));

test('production rejects unapproved content and emits the shared schema for approved content', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'pmw-content-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'knowledge'));
  const entry = join(root, 'knowledge', 'synthetic-method.md');
  const writeEntry = (status) => writeFileSync(entry, `---
id: synthetic-method
title: Synthetic method
version: 0.1.0
reviewStatus: ${status}
sources: [https://example.org/]
---
A disposable test entry.
`);
  const generate = () => spawnSync(process.execPath, [generator], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, PMW_REVIEW_PREVIEW: '0' },
  });

  writeEntry('in_review');
  const rejected = generate();
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /Unapproved knowledge: synthetic-method/);
  assert.equal(existsSync(join(root, 'public')), false);

  writeEntry('approved');
  const built = generate();
  assert.equal(built.status, 0, built.stderr);
  assert.equal(existsSync(join(root, 'src/content/docs/reference/synthetic-method.md')), true);

  const readApi = (path) => JSON.parse(readFileSync(join(root, 'public/api/v1', path), 'utf8'));
  const index = readApi('index.json');
  assert.equal(index.preview, false);
  assert.deepEqual(index.methods.map(({ id }) => id), ['synthetic-method']);
  const tool = readApi('tools/evm-calculator.json');
  const schema = readApi(join('tools', tool.schema));
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  const validate = new Ajv2020().compile(schema);

  const { pv, ...missingPv } = sample;
  for (const value of [sample, { ...sample, pv: 0 }, { ...sample, pv: -1 },
    missingPv, { ...sample, ev: '80' }, { ...sample, unit: ' ' }, { ...sample, extra: 1 }]) {
    assert.equal(validate(value), EvmInputSchema.safeParse(value).success, JSON.stringify(value));
  }
});
