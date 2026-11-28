import { evmIdentity } from '../engine/evm.ts';

export const evmTool = {
  id: evmIdentity.toolId,
  version: evmIdentity.toolVersion,
  schemaVersion: evmIdentity.schemaVersion,
  inputSchema: 'evm-input',
  skill: 'skills/earned-value-analysis/SKILL.md',
} as const;
