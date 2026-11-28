import type { z } from 'zod';
import type { moscowInput, rtmInput } from '../schemas/tool-inputs.ts';
import { issue, uniqueIds } from './tool-checks.ts';

export function classifyPriorities({ requirements }: z.infer<typeof moscowInput>) {
  const duplicate = uniqueIds('requirements', requirements);
  if (duplicate) return { problem: duplicate };

  const groups: Record<'must' | 'should' | 'could' | 'wont', typeof requirements> = {
    must: [], should: [], could: [], wont: [],
  };
  for (const requirement of requirements) groups[requirement.priority].push(requirement);
  const mustShare = requirements.length ? groups.must.length / requirements.length : null;
  const warnings = mustShare !== null && mustShare > 0.6
    ? [issue('MUST_CONCENTRATION', ['requirements'], 'Must 超过条目数的 60%，请按工作量核对交付容量。')]
    : [];
  return { metrics: { groups, mustShare }, warnings };
}

export function buildTraceability({ requirements, deliverables, tests, links }: z.infer<typeof rtmInput>) {
  const duplicate = uniqueIds('requirements', requirements) ?? uniqueIds('deliverables', deliverables) ?? uniqueIds('tests', tests);
  if (duplicate) return { problem: duplicate };

  const linked = new Map(requirements.map(req => [req.id, { deliverable: new Set<string>(), test: new Set<string>() }]));
  const statuses = new Map(tests.map(test => [test.id, test.status]));
  const targets = { deliverable: new Set(deliverables.map(entry => entry.id)), test: new Set(statuses.keys()) };
  for (const [index, { requirementId, targetType, targetId }] of links.entries()) {
    const row = linked.get(requirementId);
    if (!row) return { problem: issue('UNKNOWN_REFERENCE', ['links', index, 'requirementId'], '需求不存在') };
    if (!targets[targetType].has(targetId)) {
      return { problem: issue('UNKNOWN_REFERENCE', ['links', index, 'targetId'], '所选类型的目标不存在') };
    }
    if (row[targetType].has(targetId)) return { problem: issue('DUPLICATE_LINK', ['links', index], '追溯链接重复') };
    row[targetType].add(targetId);
  }

  const rows = requirements.map(req => {
    const row = linked.get(req.id)!;
    const deliverableIds = [...row.deliverable];
    const testIds = [...row.test];
    const missing: string[] = [];
    if (deliverableIds.length === 0) missing.push('deliverable');
    if (testIds.length === 0) missing.push('test');
    const outcomes = testIds.map(id => statuses.get(id));
    const testOutcome = outcomes.includes('failed') ? 'failed'
      : outcomes.length > 0 && outcomes.every(outcome => outcome === 'passed') ? 'passed' : 'not-run';
    return { ...req, deliverableIds, testIds, missing, testOutcome };
  });
  const fullyLinked = rows.filter(row => row.missing.length === 0).length;
  const requirementsWithPassingTests = rows.filter(row => row.testOutcome === 'passed').length;
  return { metrics: { rows, fullyLinked, linkCoverage: rows.length ? fullyLinked / rows.length : null, requirementsWithPassingTests } };
}
