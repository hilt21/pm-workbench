import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { z } from 'zod';
import { knowledgeEntrySchema, knowledgeMappingsSchema, sourceRegistrySchema } from '../schemas/knowledge.ts';
import type { KnowledgeEntry } from '../schemas/knowledge.ts';
import { findTool, toolMetadata, toolRegistry } from '../tools/registry.ts';
import evmExample from '../fixtures/evm-01.json' with { type: 'json' };
import { playbookMetadata, playbookRegistry } from '../playbooks/registry.ts';
import { loadSkills } from './skills.ts';
import { executePlaybook } from '../engine/playbook.ts';
import { backupSchema } from '../schemas/workspace.ts';
import playbookExamples from '../fixtures/playbook-examples.json' with { type: 'json' };
import toolExamples from '../fixtures/tool-examples.json' with { type: 'json' };

const preview = process.env.PMW_REVIEW_PREVIEW === '1';
const base = '/pm-workbench';
const docs = 'src/content/docs/reference';
const api = 'public/api/v1';
const sources = new Map(Object.entries(sourceRegistrySchema.parse(parse(readFileSync('knowledge/sources.yaml', 'utf8')))));
const skills = loadSkills();
const mappings = knowledgeMappingsSchema.parse(parse(readFileSync('knowledge/mappings.yaml', 'utf8')));
const entries = new Map<string, { meta: KnowledgeEntry; body: string }>();
const href = (id: string) => base + '/reference/' + id + '/';

function requireSource(id: string, forPublication = false) {
  const source = sources.get(id);
  if (!source) throw Error('Unknown source ' + id);
  if (forPublication && (source.reviewStatus !== 'reviewed' || ['pending', 'prohibited'].includes(source.rightsStatus))) {
    throw Error('Unreviewed source or rights: ' + id);
  }
  return source;
}

for (const name of readdirSync('knowledge').filter(name => name.endsWith('.md')).sort()) {
  const raw = readFileSync('knowledge/' + name, 'utf8');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw Error('Invalid frontmatter: ' + name);
  const parsed = knowledgeEntrySchema.safeParse(parse(match[1]));
  if (!parsed.success) throw Error('Invalid metadata in ' + name + '\n' + z.prettifyError(parsed.error));
  const meta = parsed.data;
  const body = match[2].trim();
  if (!body) throw Error('Missing knowledge body: ' + meta.id);
  if (entries.has(meta.id)) throw Error('Duplicate ID ' + meta.id);
  if (/<[^>]+>/.test(body)) throw Error('Raw HTML not supported: ' + meta.id);
  if (!preview && meta.reviewStatus !== 'approved') {
    throw Error('Unapproved knowledge: ' + meta.id + '. Use PMW_REVIEW_PREVIEW=1 for local review only.');
  }
  if (meta.tool) {
    const tool = findTool(meta.tool);
    if (!tool) throw Error('Unknown tool ' + meta.tool + ' in ' + meta.id);
    if (tool.methodId !== meta.id) throw Error('Tool method mismatch: ' + meta.tool + ' in ' + meta.id);
  }

  for (const { sourceId } of meta.sources) requireSource(sourceId, !preview);
  entries.set(meta.id, { meta, body });
}

function requireKnowledge(id: string, origin: string) {
  const entry = entries.get(id);
  if (!entry) throw Error('Unknown knowledge ID ' + id + ' in ' + origin);
  return entry;
}

for (const { meta, body } of entries.values()) {
  for (const target of [...meta.related, ...meta.dependsOn]) requireKnowledge(target, meta.id);
  for (const [, target] of body.matchAll(/\]\(\s*<?([^\s)>]+)/g)) {
    if (target.startsWith('#') || target.startsWith('https://')) continue;
    const localReference = target.match(/^\/pm-workbench\/reference\/([a-z0-9-]+)\/?(?:#.+)?$/);
    if (!localReference) throw Error('Unsupported internal link ' + target + ' in ' + meta.id);
    requireKnowledge(localReference[1], meta.id);
  }
}

const visited = new Set<string>();
const visiting = new Set<string>();
function checkDependencies(id: string) {
  if (visiting.has(id)) throw Error('Cyclic knowledge dependency at ' + id);
  if (visited.has(id)) return;
  visiting.add(id);
  for (const target of requireKnowledge(id, 'dependencies').meta.dependsOn) checkDependencies(target);
  visiting.delete(id);
  visited.add(id);
}
for (const id of entries.keys()) checkDependencies(id);
for (const playbook of playbookRegistry) {
  for (const step of playbook.steps) requireKnowledge(step.methodId, playbook.id + '/' + step.id);
}

const mappingKeys = new Set<string>();
for (const mapping of mappings) {
  requireKnowledge(mapping.knowledgeId, 'mappings');
  const standard = requireSource(mapping.standardId);
  if (standard.edition !== mapping.edition) throw Error('Edition mismatch for ' + mapping.standardId);
  const key = JSON.stringify([mapping.standardId, mapping.edition, mapping.knowledgeId, mapping.sectionLocator]);
  if (mappingKeys.has(key)) throw Error('Duplicate mapping: ' + key);
  mappingKeys.add(key);
}

const visibleMappings = mappings
  .filter(mapping => preview || (mapping.reviewStatus === 'approved' && mapping.relevance !== 'uncertain'))
  .map(mapping => {
    const standard = requireSource(mapping.standardId, !preview);
    return { ...mapping, standardTitle: standard.title, standardUrl: standard.url };
  });
const visibleSources = new Set(visibleMappings.map(mapping => mapping.standardId));

rmSync(docs, { recursive: true, force: true });
rmSync(api, { recursive: true, force: true });
for (const dir of [docs, api + '/methods', api + '/schemas', api + '/tools', api + '/playbooks', api + '/skills']) {
  mkdirSync(dir, { recursive: true });
}
const writeJson = (path: string, data: unknown) =>
  writeFileSync(api + '/' + path, JSON.stringify(data, null, 2) + '\n');

const catalog = [];
const reviewLabels = { draft: '草稿', in_review: '待审核', approved: '已批准', needs_review: '待复审' };
for (const { meta, body } of entries.values()) {
  const citations = meta.sources.map(citation => {
    const source = requireSource(citation.sourceId);
    visibleSources.add(citation.sourceId);
    return { ...citation, title: source.title, url: source.url, edition: source.edition };
  });
  const publicEntry = { ...meta, href: href(meta.id), sources: citations.map(citation => citation.url), citations };
  catalog.push(publicEntry);
  const banner = preview ? '**开发审核预览，禁止正式发布。**\n\n' : '';
  const aliases = '术语与别名 · ' + [...meta.aliases, meta.id].join(' · ');
  const tool = meta.tool && findTool(meta.tool);
  const toolLink = tool ? '[打开 ' + (tool.id === 'evm-calculator' ? 'EVM 工具' : tool.title) + '](' + base + '/tools/' + tool.slug + '/)\n\n' : '';
  const references = citations.map(citation =>
    '- [' + citation.title + '](' + citation.url + ') · ' + citation.locator).join('\n');
  const linkedIds = [...new Set([...meta.related, ...meta.dependsOn])];
  const links = linkedIds.length ? '\n\n## 关联条目\n\n' + linkedIds.map(id =>
    '- [' + requireKnowledge(id, meta.id).meta.title + '](' + href(id) + ')').join('\n') : '';
  const frontmatter = '---\ntitle: ' + JSON.stringify(meta.title) + '\n---\n';
  writeFileSync(docs + '/' + meta.id + '.md',
    frontmatter + banner + toolLink + body + '\n\n' + aliases + links +
    '\n\n## 原始来源\n\n' + references + '\n\n版本 ' + meta.version + ' · ' + reviewLabels[meta.reviewStatus] + '\n');
  writeJson('methods/' + meta.id + '.json', { ...publicEntry, body, preview });
}

writeJson('index.json', { schemaVersion: '1.1.0', preview, methods: catalog, mappings: visibleMappings, tools: toolRegistry.map(tool => tool.id), playbooks: playbookRegistry.map(playbook => playbook.id), skills: skills.map(skill => skill.id) });
writeJson('sources.json', Object.fromEntries([...visibleSources].sort().map(id => [id, requireSource(id)])));
writeJson('schemas/knowledge-entry.json', z.toJSONSchema(knowledgeEntrySchema, { target: 'draft-2020-12', io: 'input' }));
const examples: Record<string, unknown> = { 'evm-calculator': evmExample, ...toolExamples };
for (const tool of toolRegistry) {
  const example = examples[tool.id];
  const result = tool.run(example);
  if (!result.ok || !tool.resultSchema.safeParse(result).success) throw Error('Invalid tool example: ' + tool.id);
  writeJson('schemas/' + tool.outputSchema + '.json', z.toJSONSchema(tool.resultSchema, { target: 'draft-2020-12', io: 'input' }));
  writeJson('schemas/' + tool.inputSchema + '.json', z.toJSONSchema(tool.schema, { target: 'draft-2020-12', io: 'input' }));
  writeJson('tools/' + tool.id + '.json', {
    ...toolMetadata(tool),
    href: base + '/tools/' + tool.slug + '/',
    schema: '../schemas/' + tool.inputSchema + '.json',
    resultSchema: '../schemas/' + tool.outputSchema + '.json',
    cli: 'npm run --silent pmw -- run ' + tool.id + ' --input <path> --json',
    example,
    preview,
  });
}
const scenarios: Record<string, unknown> = playbookExamples;
for (const playbook of playbookRegistry) {
  const input = 'playbook-' + playbook.id + '-input';
  const output = 'playbook-' + playbook.id + '-result';
  const example = scenarios[playbook.id];
  const result = executePlaybook(playbook.id, example);
  if (!result.ok || !playbook.outputSchema.safeParse(result).success) throw Error('Invalid Playbook example: ' + playbook.id);
  writeJson('schemas/' + input + '.json', z.toJSONSchema(playbook.inputSchema, { io: 'input' }));
  writeJson('schemas/' + output + '.json', z.toJSONSchema(playbook.outputSchema, { io: 'input' }));
  writeJson('playbooks/' + playbook.id + '.json', {
    ...playbookMetadata(playbook), href: base + '/playbooks/' + playbook.id + '/',
    schema: '../schemas/' + input + '.json',
    resultSchema: '../schemas/' + output + '.json',
    cli: 'npm run --silent pmw -- playbook ' + playbook.id + ' --input <path> --json',
    example,
  });
}
writeJson('schemas/workspace-backup.json', z.toJSONSchema(backupSchema, { io: 'input' }));
rmSync('public/skills', { recursive: true, force: true });
for (const { source, ...skill } of skills) {
  const href = base + '/' + skill.path;
  if (!preview) {
    mkdirSync('public/skills/' + skill.id, { recursive: true });
    writeFileSync('public/' + skill.path, source);
  }
  writeJson('skills/' + skill.id + '.json', {
    ...skill, href: preview ? null : href, preview,
    playbook: '../playbooks/' + skill.playbookId + '.json',
    exampleCommand: 'npm run --silent pmw -- playbook ' + skill.playbookId + ' --example --json',
  });
}
writeFileSync('public/llms.txt', '# PM Workbench\n' + (preview ? 'Review preview for repository development.\n' : '') +
  'Index: ' + base + '/api/v1/index.json\nFor Agents: ' + base + '/for-agents/\n' +
  (preview ? '' : skills.map(skill => skill.id + ': ' + base + '/' + skill.path).join('\n') + '\n') +
  'Repository: https://github.com/hilt21/pm-workbench\n');
