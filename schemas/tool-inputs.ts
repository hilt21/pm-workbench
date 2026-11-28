import { z } from 'zod';

const id = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/);
const name = z.string().regex(/\S/).max(160);
const rationale = z.string().regex(/\S/).max(2000);
const amount = z.number().finite().nonnegative();
const level = z.number().int().min(1).max(5);
const bounded = <T extends z.ZodType>(item: T) => z.array(item).max(200);
const named = z.strictObject({ id, name });

export const cpmInput = z.strictObject({
  unit: name,
  activities: bounded(named.extend({ duration: amount, predecessors: bounded(id) })).min(1),
});

export const pertInput = z.strictObject({
  optimistic: amount,
  mostLikely: amount,
  pessimistic: amount,
  unit: name,
});

export const riskInput = z.strictObject({
  probabilityLevels: z.array(name).length(5),
  impactLevels: z.array(name).length(5),
  risks: bounded(named.extend({ probability: level, impact: level })),
});

export const stakeholderInput = z.strictObject({
  stakeholders: bounded(named.extend({
    power: z.enum(['low', 'high']),
    interest: z.enum(['low', 'high']),
    rationale,
  })),
});

export const responsibility = z.enum(['R', 'A', 'C', 'I']);
export const raciInput = z.strictObject({
  tasks: bounded(named),
  roles: bounded(named),
  assignments: z.array(z.strictObject({
    taskId: id,
    roleId: id,
    responsibilities: z.array(responsibility).min(1).max(4),
  })).max(2000),
});

export const priority = z.enum(['must', 'should', 'could', 'wont']);
export const moscowInput = z.strictObject({
  requirements: bounded(named.extend({ priority, rationale })),
});

export const testOutcome = z.enum(['not-run', 'passed', 'failed']);
export const rtmInput = z.strictObject({
  requirements: bounded(named),
  deliverables: bounded(named),
  tests: bounded(named.extend({ status: testOutcome })),
  links: z.array(z.strictObject({
    requirementId: id,
    targetType: z.enum(['deliverable', 'test']),
    targetId: id,
  })).max(2000),
});
