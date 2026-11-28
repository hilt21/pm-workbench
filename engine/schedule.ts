import type { z } from 'zod';
import type { cpmInput, pertInput } from '../schemas/tool-inputs.ts';
import { issue, uniqueIds } from './tool-checks.ts';

type CpmInput = z.infer<typeof cpmInput>;
const pathLimit = 128;

export function calculateCriticalPath({ activities }: CpmInput) {
  const duplicate = uniqueIds('activities', activities);
  if (duplicate) return { problem: duplicate };

  const nodes = new Map(activities.map(activity => [activity.id, {
    ...activity,
    successors: [] as string[],
    incoming: activity.predecessors.length,
    earliestStart: 0,
    earliestFinish: 0,
    latestStart: 0,
    latestFinish: 0,
    totalFloat: 0,
  }]));
  for (const [index, activity] of activities.entries()) {
    const seen = new Set<string>();
    for (const [edge, predecessor] of activity.predecessors.entries()) {
      const source = nodes.get(predecessor);
      const path = ['activities', index, 'predecessors', edge];
      if (!source) return { problem: issue('UNKNOWN_REFERENCE', path, '前置活动不存在') };
      if (seen.has(predecessor)) return { problem: issue('DUPLICATE_LINK', path, '前置活动重复') };
      seen.add(predecessor);
      source.successors.push(activity.id);
    }
  }

  const order = [...nodes.values()].filter(node => node.incoming === 0);
  let projectDuration = 0;
  for (const node of order) {
    node.earliestFinish = node.earliestStart + node.duration;
    if (!Number.isFinite(node.earliestFinish) || (node.duration > 0 && node.earliestFinish === node.earliestStart)) {
      return { problem: issue('NUMERIC_OVERFLOW', ['activities'], '工期计算超出数值范围或精度') };
    }
    projectDuration = Math.max(projectDuration, node.earliestFinish);
    for (const id of node.successors) {
      const next = nodes.get(id)!;
      next.earliestStart = Math.max(next.earliestStart, node.earliestFinish);
      next.incoming -= 1;
      if (next.incoming === 0) order.push(next);
    }
  }
  if (order.length !== nodes.size) return { problem: issue('CYCLE', ['activities'], '活动依赖包含环') };

  // Use the magnitude of the project timeline to account for floating-point drift.
  const tolerance = projectDuration * Number.EPSILON * order.length * 2;
  const sameTime = (first: number, second: number) => Math.abs(first - second) <= tolerance;
  for (const node of order.reverse()) {
    node.latestFinish = node.successors.length === 0
      ? projectDuration
      : Math.min(...node.successors.map(id => nodes.get(id)!.latestStart));
    node.latestStart = node.latestFinish - node.duration;
    if (sameTime(node.latestStart, node.earliestStart)) node.latestStart = node.earliestStart;
    if (sameTime(node.latestFinish, node.earliestFinish)) node.latestFinish = node.earliestFinish;
    node.totalFloat = node.latestStart - node.earliestStart;
  }

  const critical = [...nodes.values()].filter(node => node.totalFloat === 0);
  const criticalSuccessors = new Map(critical.map(node => [node.id, node.successors.filter(id => {
    const next = nodes.get(id)!;
    return next.totalFloat === 0 && sameTime(node.earliestFinish, next.earliestStart);
  })]));
  const criticalPaths: string[][] = [];
  function visit(id: string, prefix: string[]) {
    if (criticalPaths.length > pathLimit) return;
    const path = [...prefix, id];
    const successors = criticalSuccessors.get(id)!;
    if (successors.length === 0) criticalPaths.push(path);
    for (const successor of successors) visit(successor, path);
  }
  for (const node of critical.filter(node => node.predecessors.length === 0)) visit(node.id, []);
  const pathsTruncated = criticalPaths.length > pathLimit;

  return {
    metrics: {
      projectDuration,
      activities: [...nodes.values()].map(({ id, name, duration, earliestStart, earliestFinish, latestStart, latestFinish, totalFloat }) =>
        ({ id, name, duration, earliestStart, earliestFinish, latestStart, latestFinish, totalFloat })),
      criticalIds: critical.map(node => node.id),
      criticalEdges: [...criticalSuccessors].flatMap(([source, targets]) => targets.map(target => ({ source, target }))),
      criticalPaths: criticalPaths.slice(0, pathLimit),
      pathsTruncated,
    },
    warnings: pathsTruncated ? [issue('PATH_LIST_LIMIT', [], '列出前 128 条关键路径。关键活动和依赖保留完整。')] : [],
  };
}

export function calculatePert({ optimistic, mostLikely, pessimistic }: z.infer<typeof pertInput>) {
  if (optimistic > mostLikely || mostLikely > pessimistic) {
    return { problem: issue('ESTIMATE_ORDER', ['mostLikely'], '三点值必须满足乐观值 ≤ 最可能值 ≤ 悲观值') };
  }
  const estimate = mostLikely + ((optimistic - mostLikely) + (pessimistic - mostLikely)) / 6;
  return { metrics: { estimate, approximateStandardDeviation: (pessimistic - optimistic) / 6 } };
}
