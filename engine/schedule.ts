import type { z } from 'zod';
import type { cpmInput, pertInput } from '../schemas/tool-inputs.ts';
import { issue, uniqueIds } from './tool-checks.ts';

type CpmInput = z.infer<typeof cpmInput>;
const pathLimit = 128;

function decimalParts(duration: number) {
  const [mantissa, exponent = '0'] = duration.toString().split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  return { coefficient: BigInt(whole + fraction), exponent: Number(exponent) - fraction.length };
}

export function calculateCriticalPath({ activities }: CpmInput) {
  const duplicate = uniqueIds('activities', activities);
  if (duplicate) return { problem: duplicate };

  // A shared decimal unit keeps path equality and total float exact until results are serialized.
  const durations = activities.map(activity => decimalParts(activity.duration));
  const exponent = Math.min(...durations.map(duration => duration.exponent));
  const toNumber = (units: bigint) => Number(units.toString() + 'e' + exponent);
  const nodes = new Map(activities.map((activity, index) => [activity.id, {
    ...activity,
    durationUnits: durations[index].coefficient * 10n ** BigInt(durations[index].exponent - exponent),
    successors: [] as string[],
    incoming: activity.predecessors.length,
    earliestStart: 0n,
    earliestFinish: 0n,
    latestStart: 0n,
    latestFinish: 0n,
    totalFloat: 0n,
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
  let projectDuration = 0n;
  for (const node of order) {
    node.earliestFinish = node.earliestStart + node.durationUnits;
    const finish = toNumber(node.earliestFinish);
    if (!Number.isFinite(finish) || (node.duration > 0 && finish === toNumber(node.earliestStart))) {
      return { problem: issue('NUMERIC_OVERFLOW', ['activities'], '工期计算超出数值范围或精度') };
    }
    if (node.earliestFinish > projectDuration) projectDuration = node.earliestFinish;
    for (const id of node.successors) {
      const next = nodes.get(id)!;
      if (node.earliestFinish > next.earliestStart) next.earliestStart = node.earliestFinish;
      next.incoming -= 1;
      if (next.incoming === 0) order.push(next);
    }
  }
  if (order.length !== nodes.size) return { problem: issue('CYCLE', ['activities'], '活动依赖包含环') };

  for (const node of order.reverse()) {
    node.latestFinish = projectDuration;
    for (const id of node.successors) {
      const next = nodes.get(id)!;
      if (next.latestStart < node.latestFinish) node.latestFinish = next.latestStart;
    }
    node.latestStart = node.latestFinish - node.durationUnits;
    node.totalFloat = node.latestStart - node.earliestStart;
  }

  const critical = [...nodes.values()].filter(node => node.totalFloat === 0n);
  const criticalSuccessors = new Map(critical.map(node => [node.id, node.successors.filter(id => {
    const next = nodes.get(id)!;
    return next.totalFloat === 0n && node.earliestFinish === next.earliestStart;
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
      projectDuration: toNumber(projectDuration),
      activities: [...nodes.values()].map(node => ({
        id: node.id, name: node.name, duration: node.duration,
        earliestStart: toNumber(node.earliestStart), earliestFinish: toNumber(node.earliestFinish),
        latestStart: toNumber(node.latestStart), latestFinish: toNumber(node.latestFinish),
        totalFloat: toNumber(node.totalFloat),
      })),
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
