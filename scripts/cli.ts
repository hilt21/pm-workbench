import { readFileSync } from 'node:fs';
import { error } from '../engine/evm.ts';
import { findTool, toolMetadata, toolRegistry } from '../tools/registry.ts';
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
  const tool = command === 'validate'
    ? toolRegistry.find(entry => entry.inputSchema === target || entry.outputSchema === target)
    : findTool(target);
  if (tool && args.length === 3 && command === 'describe' && flag === '--json') {
    return output(tool.id === evmTool.id ? evmTool : toolMetadata(tool));
  }
  if (!tool || args.length !== 5 || !['run', 'validate'].includes(command) || flag !== '--input' || format !== '--json') {
    return output(error('USAGE', 'See README for CLI syntax'), 2);
  }

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(inputPath === '-' ? 0 : inputPath, 'utf8'));
  } catch {
    return output(error('INVALID_INPUT', 'Cannot read or parse input JSON'), 2);
  }
  if (command === 'validate') {
    const schema = target === tool.outputSchema ? tool.resultSchema : tool.schema;
    const result = schema.safeParse(raw);
    return result.success
      ? output({ ok: true, validation: { code: 'PASS' } })
      : output(error('INVALID_INPUT', 'Input schema mismatch'), 2);
  }
  const result = tool.run(raw);
  return output(result, result.ok ? 0 : 2);
}

try {
  execute(process.argv.slice(2));
} catch (cause) {
  console.error(cause instanceof Error ? cause.message : 'Runtime error');
  output(error('RUNTIME_ERROR', 'Execution failed'), 1);
}
