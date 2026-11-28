import { z } from 'zod';
import { findTool } from '../tools/registry.ts';

const description = z.string().regex(/\S/).max(2400);
const targetId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/);

type Step = {
  id: string;
  title: string;
  methodId: string;
  schema: z.ZodType;
  resultSchema?: z.ZodType;
  toolId?: string;
  dependsOn: string[];
};
type Template = { id: string; title: string; steps: string[] };

function form(id: string, title: string, methodId: string, schema: z.ZodType) {
  return { id, title, methodId, schema };
}

function tool(id: string, title: string, toolId: string) {
  const definition = findTool(toolId)!;
  return { id, title, toolId, schema: definition.schema, resultSchema: definition.resultSchema, methodId: definition.methodId };
}

function playbook(
  id: string, title: string, goal: string, review: string, definitions: Omit<Step, 'dependsOn'>[], templates: Template[],
) {
  const steps: Step[] = definitions.map((step, index) =>
    ({ ...step, dependsOn: index === 0 ? [] : [definitions[index - 1].id] }));
  const documents = templates.map(template => z.strictObject({
    id: z.literal(template.id),
    title: z.literal(template.title),
    fields: z.strictObject(Object.fromEntries(template.steps.map(stepId => {
      const step = steps.find(entry => entry.id === stepId)!;
      return [stepId, step.resultSchema ?? step.schema];
    }))),
  }));
  const [firstDocument, ...otherDocuments] = documents;
  if (!firstDocument) throw new Error('Playbook needs a deliverable: ' + id);
  return {
    outputSchema: z.strictObject({
      ok: z.literal(true), playbookId: z.literal(id), playbookVersion: z.literal('0.1.0'),
      status: z.literal('needs_review'), documents: z.tuple([firstDocument, ...otherDocuments]), review: z.literal(review),
    }),
    id, title, goal, review, version: '0.1.0' as const, steps, templates,
    inputSchema: z.strictObject(Object.fromEntries(steps.map(step => [step.id, step.schema]))),
  };
}

export const playbookRegistry = [
  playbook('project-initiation', '项目启动', '明确业务需要、相关方、范围和授权，形成项目章程。', '核对目标与授权假设。', [
    form('need', '业务需要与目标', 'business-need', z.strictObject({ need: description, objective: description, evidence: description })),
    tool('stakeholders', '利益相关者评级', 'stakeholder-matrix'),
    form('scope', '范围与约束', 'scope-baseline', z.strictObject({ inScope: description, outOfScope: description, constraints: description })),
    form('charter', '裁剪与章程', 'project-charter', z.strictObject({
      sponsor: description, lead: description, authorization: description, tailoringRationale: description,
    })),
  ], [{ id: 'project-charter', title: '项目章程', steps: ['need', 'stakeholders', 'scope', 'charter'] }]),
  playbook('requirements-and-acceptance', '需求与验收', '从业务情境和优先级形成验收标准及需求追溯矩阵。', '核对需求价值与优先级。', [
    form('elicitation', '获取需求', 'requirements-elicitation', z.strictObject({ context: description, evidence: description })),
    tool('priorities', '确认优先级', 'moscow-prioritization'),
    form('acceptance', '验收条件与预期结果', 'acceptance-criteria', z.strictObject({
      criteria: z.array(z.strictObject({ requirementId: targetId, conditions: description, expected: description })).min(1).max(200),
    })),
    tool('traceability', '追溯交付物和测试', 'rtm-builder'),
  ], [
    { id: 'requirements-specification', title: '需求规格', steps: ['elicitation', 'priorities', 'acceptance'] },
    { id: 'requirements-traceability-matrix', title: '需求追溯矩阵', steps: ['traceability'] },
  ]),
  playbook('project-health-review', '项目健康评审', '核对测量口径、挣值、风险与行动，形成待审核报告。', '核对偏差、风险和行动方案。', [
    form('reporting', '报告口径', 'earned-value-management', z.strictObject({
      statusDate: z.iso.date(), scope: description, baselineVersion: description, evidence: description,
    })),
    tool('evm', '计算挣值', 'evm-calculator'),
    tool('risks', '评估风险', 'risk-matrix'),
    form('actions', '偏差分析与行动', 'risk-response', z.strictObject({
      analysis: description,
      actions: z.array(z.strictObject({ id: targetId, name: description, owner: description, due: z.iso.date() })).min(1).max(200),
    })),
  ], [
    { id: 'evm-report', title: '挣值报告', steps: ['reporting', 'evm', 'actions'] },
    { id: 'risk-register', title: '风险登记册', steps: ['risks', 'actions'] },
  ]),
];

export type Playbook = typeof playbookRegistry[number];
export function findPlaybook(id: string) {
  return playbookRegistry.find(playbook => playbook.id === id);
}

export function playbookMetadata(playbook: Playbook) {
  return {
    id: playbook.id,
    version: playbook.version,
    title: playbook.title,
    goal: playbook.goal,
    review: playbook.review,
    requiresHumanReview: true,
    steps: playbook.steps.map(({ schema, resultSchema, ...step }) => step),
    templates: playbook.templates,
  };
}
