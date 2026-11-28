import { z } from 'zod';
import { evmTool } from '../scripts/evm-tool.ts';
import { EvmInputSchema, runEvm } from '../schemas/evm.ts';
import { cpmInput, pertInput, riskInput, stakeholderInput, raciInput, moscowInput, rtmInput } from '../schemas/tool-inputs.ts';
import { cpmMetrics, pertMetrics, riskMetrics, stakeholderMetrics, raciMetrics, moscowMetrics, rtmMetrics, evmResult, toolResultSchema } from '../schemas/tool-results.ts';
import { calculateCriticalPath, calculatePert } from '../engine/schedule.ts';
import { calculateRiskMatrix, calculateStakeholderMatrix, buildRaci } from '../engine/matrices.ts';
import { buildTraceability, classifyPriorities } from '../engine/requirements.ts';
import { issue } from '../engine/tool-checks.ts';
import type { Issue } from '../engine/tool-checks.ts';

type ToolSpec = {
  id: string;
  slug: string;
  title: string;
  methodId: string;
  inputSchema: string;
  description: string;
};

type Computation =
  | { problem: Issue; metrics?: undefined }
  | { problem?: undefined; metrics: object; warnings?: Issue[] };

function defineTool<S extends z.ZodType>(
  spec: ToolSpec,
  schema: S,
  metricsSchema: z.ZodType,
  calculate: (input: z.infer<S>) => Computation,
) {
  const identity = { toolId: spec.id, toolVersion: '0.1.0', schemaVersion: '1.0.0' };
  return {
    ...spec,
    version: identity.toolVersion,
    schemaVersion: identity.schemaVersion,
    schema,
    outputSchema: spec.id + '-result',
    resultSchema: toolResultSchema(spec.id, schema, metricsSchema),
    run(raw: unknown) {
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        const first = parsed.error.issues[0];
        const path = first.path.map(key => typeof key === 'number' ? key : String(key));
        return { ok: false as const, ...identity, validation: issue('INVALID_INPUT', path, first.message) };
      }
      const outcome = calculate(parsed.data);
      if (outcome.problem) return { ok: false as const, ...identity, validation: outcome.problem };
      return {
        ok: true as const,
        ...identity,
        inputs: parsed.data,
        metrics: outcome.metrics,
        warnings: outcome.warnings ?? [],
        assumptions: [spec.description],
        validation: { code: 'PASS' },
      };
    },
  };
}

export const toolRegistry = [
  {
    ...evmTool, slug: 'evm', title: '挣值管理（EVM）', methodId: 'earned-value-management',
    description: '使用同一范围、报告日期和基准。EAC 假设当前成本效率持续。',
    schema: EvmInputSchema, outputSchema: 'evm-calculator-result', resultSchema: evmResult, run: runEvm,
  },
  defineTool({
    id: 'critical-path', slug: 'critical-path', title: '关键路径', methodId: 'critical-path-method',
    inputSchema: 'critical-path-input',
    description: '计算最早/最迟时间与总时差。使用同一工期单位、完成后开始依赖和零时滞。请另行核对资源与日历。',
  }, cpmInput, cpmMetrics, calculateCriticalPath),
  defineTool({
    id: 'pert-estimation', slug: 'pert-estimation', title: 'PERT 三点估算', methodId: 'pert',
    inputSchema: 'pert-estimation-input',
    description: '加权估计为（乐观值 + 4 × 最可能值 + 悲观值）÷ 6。近似标准差为（悲观值 − 乐观值）÷ 6。',
  }, pertInput, pertMetrics, calculatePert),
  defineTool({
    id: 'risk-matrix', slug: 'risk-matrix', title: '风险矩阵', methodId: 'qualitative-risk-analysis',
    inputSchema: 'risk-matrix-input',
    description: '使用从低到高的五级概率和影响量表。分数为两级相乘，用于排序。请复核同分风险的影响差异。',
  }, riskInput, riskMetrics, calculateRiskMatrix),
  defineTool({
    id: 'stakeholder-matrix', slug: 'stakeholder-matrix', title: '利益相关者矩阵', methodId: 'stakeholder-analysis',
    inputSchema: 'stakeholder-matrix-input',
    description: '用权力和利益评级得到沟通建议。评级、理由及沟通决定由使用者确认。',
  }, stakeholderInput, stakeholderMetrics, calculateStakeholderMatrix),
  defineTool({
    id: 'raci-builder', slug: 'raci-builder', title: 'RACI 责任矩阵', methodId: 'raci',
    inputSchema: 'raci-builder-input',
    description: 'R 执行，A 承担结果责任，C 咨询，I 知会。缺少 R/A 或多个 A 时提示复核。',
  }, raciInput, raciMetrics, buildRaci),
  defineTool({
    id: 'moscow-prioritization', slug: 'moscow-prioritization', title: 'MoSCoW 优先级', methodId: 'moscow',
    inputSchema: 'moscow-prioritization-input',
    description: '按本次交付的优先级分组，保留取舍理由。Must 数量占比仅用于提示，容量需按工作量确认。',
  }, moscowInput, moscowMetrics, classifyPriorities),
  defineTool({
    id: 'rtm-builder', slug: 'rtm-builder', title: '需求追溯矩阵（RTM）', methodId: 'requirements-traceability',
    inputSchema: 'rtm-builder-input',
    description: '覆盖率是同时关联交付物和测试的需求占比。测试通过情况按已记录的独立结果计算。',
  }, rtmInput, rtmMetrics, buildTraceability),
];

export type Tool = typeof toolRegistry[number];
export function findTool(id: string) {
  return toolRegistry.find(tool => tool.id === id);
}

export function toolMetadata(tool: Tool) {
  const { schema, resultSchema, run, ...metadata } = tool;
  return metadata;
}
