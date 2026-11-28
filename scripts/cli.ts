import { readFileSync } from 'node:fs';
import { error } from '../engine/evm.ts';
import { findTool, toolMetadata, toolRegistry } from '../tools/registry.ts';
import { findPlaybook, playbookMetadata, playbookRegistry } from '../playbooks/registry.ts';
import { executePlaybook, parseBackup } from '../engine/playbook.ts';
import examples from '../fixtures/playbook-examples.json' with { type: 'json' };
import { loadSkills } from './skills.ts';
import { evmTool } from './evm-tool.ts';

function output(value: unknown, code = 0) {
  console.log(JSON.stringify(value));
  process.exitCode = code;
}

function execute(args: string[]) {
  const [command, target, flag, inputPath, format] = args;
  if (args.length === 2 && command === 'list' && target === '--json') {
    return output({ tools: toolRegistry.map(tool => tool.id) });
  }
  if (args.length === 3 && command === 'list' && target === 'skills' && flag === '--json') {
    return output({ skills: loadSkills().map(skill => skill.id) });
  }
  const playbook = findPlaybook(command === 'describe' && target?.startsWith('playbook:') ? target.slice(9) : target);
  if (command === 'describe' && target?.startsWith('playbook:') && args.length === 3 && flag === '--json' && playbook) {
    return output(playbookMetadata(playbook));
  }
  if (command === 'playbook' && args.length === 4 && flag === '--example' && inputPath === '--json' && playbook) {
    const result = executePlaybook(playbook.id, (examples as Record<string, unknown>)[playbook.id]);
    return output(result, result.ok ? 0 : 2);
  }
  const playbookSchema = playbookRegistry.find(entry => ['playbook-' + entry.id + '-input', 'playbook-' + entry.id + '-result'].includes(target));
  const isBackup = command === 'validate' && target === 'workspace-backup';
  const tool = command === 'validate'
    ? toolRegistry.find(entry => entry.inputSchema === target || entry.outputSchema === target)
    : findTool(target);
  if (tool && args.length === 3 && command === 'describe' && flag === '--json') {
    return output(tool.id === evmTool.id ? evmTool : toolMetadata(tool));
  }
  const failure = (code: string, message: string) => {
    const validation = { code, message };
    const scope = command === 'playbook' ? playbook : playbookSchema;
    if (scope) return { ok: false, playbookId: scope.id, playbookVersion: scope.version, validation };
    if (isBackup) return { ok: false, schemaId: target, validation };
    if (tool && tool.id !== evmTool.id) {
      return {
        ok: false, toolId: tool.id, toolVersion: tool.version, schemaVersion: tool.schemaVersion,
        validation: { ...validation, path: [] },
      };
    }
    return error(code, message);
  };
  const supported = (command === 'run' && tool) || (command === 'playbook' && playbook)
    || (command === 'validate' && (tool || playbookSchema || isBackup));
  if (!supported || args.length !== 5 || flag !== '--input' || format !== '--json') {
    return output(failure('USAGE', 'See README for CLI syntax'), 2);
  }

  let raw: unknown;
  try {
    const json = readFileSync(inputPath === '-' ? 0 : inputPath, 'utf8');
    raw = isBackup ? parseBackup(json) : JSON.parse(json);
  } catch {
    return output(failure('INVALID_INPUT', 'Cannot read or parse input JSON'), 2);
  }
  if (command === 'playbook' && playbook) {
    const result = executePlaybook(playbook.id, raw);
    return result.ok
      ? output(result)
      : output({ ...result, playbookId: playbook.id, playbookVersion: playbook.version }, 2);
  }
  if (command === 'validate') {
    if (isBackup) return output({ ok: true, validation: { code: 'PASS' } });
    const schema = playbookSchema
      ? (target.endsWith('-result') ? playbookSchema.outputSchema : playbookSchema.inputSchema)
      : (target === tool!.outputSchema ? tool!.resultSchema : tool!.schema);
    const result = schema.safeParse(raw);
    return result.success
      ? output({ ok: true, validation: { code: 'PASS' } })
      : output(failure('INVALID_INPUT', 'Input schema mismatch'), 2);
  }
  const result = tool!.run(raw);
  return output(result, result.ok ? 0 : 2);
}

try {
  execute(process.argv.slice(2));
} catch (cause) {
  console.error(cause instanceof Error ? cause.message : 'Runtime error');
  output(error('RUNTIME_ERROR', 'Execution failed'), 1);
}
