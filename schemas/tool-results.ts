import { z } from 'zod';
import { EvmInputSchema } from './evm.ts';
import { moscowInput, raciInput, responsibility, riskInput, rtmInput, stakeholderInput, testOutcome } from './tool-inputs.ts';

const number = z.number().finite();
const count = z.number().int().nonnegative();
const named = z.strictObject({ id: z.string(), name: z.string() });
const issue = z.strictObject({
  code: z.string().min(1),
  path: z.array(z.union([z.string(), count])),
  message: z.string().min(1),
});
const passed = z.strictObject({ code: z.literal('PASS') });
const idList = z.array(z.string());

export function toolResultSchema(id: string, input: z.ZodType, metrics: z.ZodType) {
  const identity = { toolId: z.literal(id), toolVersion: z.literal('0.1.0'), schemaVersion: z.literal('1.0.0') };
  return z.discriminatedUnion('ok', [
    z.strictObject({
      ok: z.literal(true), ...identity, inputs: input, metrics, warnings: z.array(issue),
      assumptions: z.array(z.string()), validation: passed,
    }),
    z.strictObject({ ok: z.literal(false), ...identity, validation: issue }),
  ]);
}

const evmIdentity = { toolId: z.literal('evm-calculator'), toolVersion: z.literal('0.1.0'), schemaVersion: z.literal('1.0.0') };
export const evmResult = z.discriminatedUnion('ok', [
  z.strictObject({
    ok: z.literal(true), ...evmIdentity, inputs: EvmInputSchema,
    metrics: z.strictObject({
      cv: number, sv: number, cpi: number.nullable(), spi: number.nullable(),
      eac: number.nullable(), actualCostAtCompletion: number.nullable(),
    }),
    completed: z.boolean(), warnings: idList,
    assumption: z.enum(['EV_EQUALS_BAC_ACTUAL_COST', 'CURRENT_CPI_PERSISTS']),
    validation: passed,
  }),
  z.strictObject({
    ok: z.literal(false), ...evmIdentity, validation: z.strictObject({ code: z.string(), message: z.string() }),
  }),
]);

export const cpmMetrics = z.strictObject({
  projectDuration: number,
  activities: z.array(named.extend({
    duration: number, earliestStart: number, earliestFinish: number, latestStart: number,
    latestFinish: number, totalFloat: number,
  })),
  criticalIds: idList,
  criticalEdges: z.array(z.strictObject({ source: z.string(), target: z.string() })),
  criticalPaths: z.array(idList),
  pathsTruncated: z.boolean(),
});

export const pertMetrics = z.strictObject({ estimate: number, approximateStandardDeviation: number });

export const riskMetrics = z.strictObject({
  ranked: z.array(riskInput.shape.risks.element.extend({
    probabilityLabel: z.string(), impactLabel: z.string(), score: number,
  })),
  matrix: z.array(z.strictObject({ impact: count, impactLabel: z.string(), cells: z.array(idList) })),
});

export const stakeholderMetrics = z.strictObject({
  stakeholders: z.array(stakeholderInput.shape.stakeholders.element.extend({
    quadrant: z.enum(['manage-closely', 'keep-satisfied', 'keep-informed', 'monitor']), suggestion: z.string(),
  })),
});

export const raciMetrics = z.strictObject({
  roles: raciInput.shape.roles,
  rows: z.array(named.extend({ cells: z.array(z.array(responsibility)) })),
});

export const moscowMetrics = z.strictObject({
  groups: z.strictObject({
    must: moscowInput.shape.requirements, should: moscowInput.shape.requirements,
    could: moscowInput.shape.requirements, wont: moscowInput.shape.requirements,
  }),
  mustShare: number.nullable(),
});

export const rtmMetrics = z.strictObject({
  rows: z.array(rtmInput.shape.requirements.element.extend({
    deliverableIds: idList, testIds: idList,
    missing: z.array(z.enum(['deliverable', 'test'])), testOutcome,
  })),
  fullyLinked: count,
  linkCoverage: number.nullable(),
  requirementsWithPassingTests: count,
});
