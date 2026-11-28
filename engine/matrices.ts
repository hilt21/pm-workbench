import type { z } from 'zod';
import type { raciInput, riskInput, stakeholderInput, responsibility } from '../schemas/tool-inputs.ts';
import { issue, uniqueIds } from './tool-checks.ts';
import type { Issue } from './tool-checks.ts';

export function calculateRiskMatrix(input: z.infer<typeof riskInput>) {
  const duplicate = uniqueIds('risks', input.risks);
  if (duplicate) return { problem: duplicate };

  const ranked = input.risks.map(risk => ({
    ...risk,
    probabilityLabel: input.probabilityLevels[risk.probability - 1],
    impactLabel: input.impactLevels[risk.impact - 1],
    score: risk.probability * risk.impact,
  })).sort((first, second) => second.score - first.score);
  const matrix = input.impactLevels.map((impactLabel, index) => ({
    impact: index + 1,
    impactLabel,
    cells: input.probabilityLevels.map((_, column) =>
      ranked.filter(risk => risk.impact === index + 1 && risk.probability === column + 1).map(risk => risk.id)),
  }));
  return { metrics: { ranked, matrix } };
}

const quadrants = {
  high: { high: 'manage-closely', low: 'keep-satisfied' },
  low: { high: 'keep-informed', low: 'monitor' },
} as const;
const suggestions = {
  'manage-closely': '共同评审关键决定',
  'keep-satisfied': '定期沟通重要决定与影响',
  'keep-informed': '及时告知进展并收集使用反馈',
  monitor: '在情况变化时复核',
};

export function calculateStakeholderMatrix({ stakeholders }: z.infer<typeof stakeholderInput>) {
  const duplicate = uniqueIds('stakeholders', stakeholders);
  if (duplicate) return { problem: duplicate };
  return {
    metrics: { stakeholders: stakeholders.map(stakeholder => {
      const quadrant = quadrants[stakeholder.power][stakeholder.interest];
      return { ...stakeholder, quadrant, suggestion: suggestions[quadrant] };
    }) },
  };
}

export function buildRaci({ tasks, roles, assignments }: z.infer<typeof raciInput>) {
  const duplicate = uniqueIds('tasks', tasks) ?? uniqueIds('roles', roles);
  if (duplicate) return { problem: duplicate };
  const taskIds = new Set(tasks.map(task => task.id));
  const roleIds = new Set(roles.map(role => role.id));
  const cells = new Map<string, z.infer<typeof responsibility>[]>();

  for (const [index, { taskId, roleId, responsibilities }] of assignments.entries()) {
    if (!taskIds.has(taskId)) return { problem: issue('UNKNOWN_REFERENCE', ['assignments', index, 'taskId'], '任务不存在') };
    if (!roleIds.has(roleId)) return { problem: issue('UNKNOWN_REFERENCE', ['assignments', index, 'roleId'], '角色不存在') };
    const key = taskId + ':' + roleId;
    if (cells.has(key)) return { problem: issue('DUPLICATE_LINK', ['assignments', index], '同一任务和角色只能指派一次') };
    if (new Set(responsibilities).size !== responsibilities.length) {
      return { problem: issue('DUPLICATE_LINK', ['assignments', index, 'responsibilities'], '职责重复') };
    }
    cells.set(key, responsibilities);
  }

  const warnings: Issue[] = [];
  const rows = tasks.map((task, index) => {
    const row = roles.map(role => cells.get(task.id + ':' + role.id) ?? []);
    const owners = row.filter(cell => cell.includes('A')).length;
    if (owners === 0) warnings.push(issue('MISSING_ACCOUNTABLE', ['tasks', index], `${task.id} 缺少 A`));
    if (owners > 1) warnings.push(issue('MULTIPLE_ACCOUNTABLE', ['tasks', index], `${task.id} 有多个 A，请核对组织规则`));
    if (!row.some(cell => cell.includes('R'))) warnings.push(issue('MISSING_RESPONSIBLE', ['tasks', index], `${task.id} 缺少 R`));
    return { ...task, cells: row };
  });
  return { metrics: { roles, rows }, warnings };
}
