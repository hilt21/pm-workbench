import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import Ajv2020 from 'ajv/dist/2020.js';
import examples from '../fixtures/tool-examples.json' with { type: 'json' };
import { findTool, toolRegistry } from '../tools/registry.ts';

const cases = [
  {
    id: 'critical-path',
    expected: { projectDuration: 5, criticalPaths: [['design', 'fixture', 'test'], ['design', 'controls', 'test']],
      activities: [expect.objectContaining({ id: 'design', earliestFinish: 2, totalFloat: 0 }),
        expect.objectContaining({ id: 'fixture', latestStart: 2, totalFloat: 0 }),
        expect.objectContaining({ id: 'controls', totalFloat: 0 }),
        expect.objectContaining({ id: 'labels', latestStart: 4, totalFloat: 4 }),
        expect.objectContaining({ id: 'test', earliestStart: 5, totalFloat: 0 })] },
    invalid: { unit: '天', activities: [{ id: 'A', name: 'A', duration: 1, predecessors: ['A'] }] },
    code: 'CYCLE',
    boundary: { unit: '天', activities: [{ id: 'A', name: 'A', duration: 0, predecessors: [] }] },
    boundaryExpected: { projectDuration: 0, criticalPaths: [['A']] },
  },
  {
    id: 'pert-estimation',
    expected: { estimate: 26 / 6, approximateStandardDeviation: 1 },
    invalid: { optimistic: 3, mostLikely: 2, pessimistic: 5, unit: '天' },
    code: 'ESTIMATE_ORDER',
    boundary: { optimistic: 0, mostLikely: 0, pessimistic: 0, unit: '天' },
    boundaryExpected: { estimate: 0, approximateStandardDeviation: 0 },
  },
  {
    id: 'risk-matrix',
    expected: { ranked: [expect.objectContaining({ id: 'R1', score: 10 }),
      expect.objectContaining({ id: 'R2', score: 10 }), expect.objectContaining({ id: 'R3', score: 4 })] },
    invalid: { ...examples['risk-matrix'], risks: [{ id: 'R', name: 'R', probability: 6, impact: 1 }] },
    code: 'INVALID_INPUT',
    boundary: { ...examples['risk-matrix'], risks: [{ id: 'R', name: 'R', probability: 1, impact: 5 }] },
    boundaryExpected: { ranked: [expect.objectContaining({ id: 'R', score: 5, probability: 1, impact: 5 })] },
  },
  {
    id: 'stakeholder-matrix',
    expected: { stakeholders: [expect.objectContaining({ id: 'S1', quadrant: 'manage-closely' }),
      expect.objectContaining({ id: 'S2', quadrant: 'keep-informed' })] },
    invalid: { stakeholders: [{ id: 'S', name: 'S', power: 'high', interest: 'low', rationale: ' ' }] },
    code: 'INVALID_INPUT',
    boundary: { stakeholders: [] },
    boundaryExpected: { stakeholders: [] },
  },
  {
    id: 'raci-builder',
    expected: { rows: [expect.objectContaining({ id: 'test', cells: [['R'], ['A']] }),
      expect.objectContaining({ id: 'review', cells: [[], ['A', 'R']] })] },
    invalid: { ...examples['raci-builder'], assignments: [{ taskId: 'missing', roleId: 'lead', responsibilities: ['A'] }] },
    code: 'UNKNOWN_REFERENCE',
    boundary: { ...examples['raci-builder'], assignments: [] },
    boundaryExpected: { rows: [expect.objectContaining({ id: 'test', cells: [[], []] }),
      expect.objectContaining({ id: 'review', cells: [[], []] })] },
  },
  {
    id: 'moscow-prioritization',
    expected: { groups: { must: examples['moscow-prioritization'].requirements.slice(0, 1),
      wont: examples['moscow-prioritization'].requirements.slice(3) } },
    invalid: { requirements: [{ id: 'R', name: 'R', priority: 'must', rationale: '' }] },
    code: 'INVALID_INPUT',
    boundary: { requirements: [] },
    boundaryExpected: { groups: { must: [], should: [], could: [], wont: [] } },
  },
  {
    id: 'rtm-builder',
    expected: { linkCoverage: 0.5, requirementsWithPassingTests: 1, rows: [
      expect.objectContaining({ id: 'R1', deliverableIds: ['D1'], testIds: ['T1'], missing: [], testOutcome: 'passed' }),
      expect.objectContaining({ id: 'R2', missing: ['deliverable', 'test'], testOutcome: 'not-run' }),
    ] },
    invalid: { ...examples['rtm-builder'], links: [{ requirementId: 'R1', targetType: 'test', targetId: 'D1' }] },
    code: 'UNKNOWN_REFERENCE',
    boundary: { requirements: [], deliverables: [], tests: [], links: [] },
    boundaryExpected: { rows: [], linkCoverage: null, requirementsWithPassingTests: 0 },
  },
] as const;

describe('registered tool contracts', () => {
  it('registers exactly one tool for each approved ID and route', () => {
    expect(toolRegistry.map(tool => tool.id)).toEqual(['evm-calculator', ...cases.map(entry => entry.id)]);
    expect(new Set(toolRegistry.map(tool => tool.slug)).size).toBe(8);
  });

  for (const entry of cases) {
    const { id } = entry;
    it(id + ' returns calculated values for the synthetic example', () => {
      const tool = findTool(id)!;
      const result = tool.run(examples[id]);
      expect(result).toMatchObject({
        ok: true, toolId: id, inputs: examples[id], metrics: entry.expected, validation: { code: 'PASS' },
      });
      expect(JSON.parse(JSON.stringify(result))).toEqual(result);
      expect(tool.resultSchema.safeParse(result).success).toBe(true);
      expect(tool.resultSchema.safeParse({ ...result, metrics: {} }).success).toBe(false);
    });

    it(id + ' reports an invalid input without metrics', () => {
      const result = findTool(id)!.run(entry.invalid);
      expect(result).toMatchObject({ ok: false, validation: { code: entry.code } });
      expect(result).not.toHaveProperty('metrics');
      expect(findTool(id)!.resultSchema.safeParse(result).success).toBe(true);
    });

    it(id + ' handles the zero or empty boundary', () => {
      expect(findTool(id)!.run(entry.boundary)).toMatchObject({ ok: true, metrics: entry.boundaryExpected });
    });

    it(id + ' emits the same structural schema for JSON clients', () => {
      const schema = findTool(id)!.schema;
      const jsonSchema = z.toJSONSchema(schema, { target: 'draft-2020-12', io: 'input' });
      const validate = new Ajv2020().compile(jsonSchema);
      for (const input of [examples[id], entry.invalid, entry.boundary, {}, [], { ...entry.boundary, extra: true }]) {
        expect(validate(structuredClone(input))).toBe(schema.safeParse(input).success);
      }
    });
  }

  it('CPM rejects missing dependencies, nonfinite results and duplicate activity IDs', () => {
    const run = findTool('critical-path')!.run;
    const activity = { id: 'A', name: 'A', duration: 1, predecessors: [] };
    expect(run({ unit: 'day', activities: [{ ...activity, predecessors: ['missing'] }] })).toMatchObject({
      ok: false, validation: { code: 'UNKNOWN_REFERENCE', path: ['activities', 0, 'predecessors', 0] },
    });
    expect(run({ unit: 'day', activities: [activity, activity] })).toMatchObject({
      validation: { code: 'DUPLICATE_ID' },
    });
    expect(run({ unit: 'day', activities: [{ ...activity, duration: 1e308 },
      { id: 'B', name: 'B', duration: 1e308, predecessors: ['A'] }] })).toMatchObject({
      validation: { code: 'NUMERIC_OVERFLOW' },
    });
  });

  it('CPM preserves positive float and recognizes equal decimal paths', () => {
    const run = findTool('critical-path')!.run;
    const task = (id: string, duration: number, predecessors: string[] = []) => ({ id, name: id, duration, predecessors });
    expect(run({ unit: 'ms', activities: [task('A', 1e15), task('B', 1e15 - 1), task('C', 0, ['B'])] }))
      .toMatchObject({ ok: true, metrics: {
        criticalPaths: [['A']],
        activities: [expect.objectContaining({ totalFloat: 0 }), expect.objectContaining({ totalFloat: 1 }),
          expect.objectContaining({ totalFloat: 1 })],
      } });
    expect(run({ unit: 'day', activities: [task('A', 0.3), task('B', 0.1), task('C', 0.2, ['B'])] }))
      .toMatchObject({ ok: true, metrics: { projectDuration: 0.3, criticalPaths: [['A'], ['B', 'C']] } });
  });

  it('PERT handles a finite estimate where the raw weighted sum would overflow', () => {
    const result = findTool('pert-estimation')!.run({
      unit: 'day', optimistic: 1e308, mostLikely: 1e308, pessimistic: 1e308,
    });
    expect(result).toMatchObject({ metrics: { estimate: 1e308, approximateStandardDeviation: 0 } });
  });

  it('RACI warns about missing and multiple owners without imposing an organizational rule', () => {
    const input = examples['raci-builder'];
    expect(findTool('raci-builder')!.run({ ...input, assignments: [
      { taskId: 'test', roleId: 'tester', responsibilities: ['A'] },
      { taskId: 'test', roleId: 'lead', responsibilities: ['A'] },
    ] })).toMatchObject({ ok: true, warnings: expect.arrayContaining([
      expect.objectContaining({ code: 'MULTIPLE_ACCOUNTABLE', path: ['tasks', 0] }),
      expect.objectContaining({ code: 'MISSING_RESPONSIBLE', path: ['tasks', 0] }),
      expect.objectContaining({ code: 'MISSING_ACCOUNTABLE', path: ['tasks', 1] }),
    ]) });
  });

  it('MoSCoW flags Must concentration while preserving the original rationale', () => {
    const requirements = examples['moscow-prioritization'].requirements.map(req => ({ ...req, priority: 'must' }));
    expect(findTool('moscow-prioritization')!.run({ requirements })).toMatchObject({
      ok: true, metrics: { groups: { must: requirements } },
      warnings: [expect.objectContaining({ code: 'MUST_CONCENTRATION' })],
    });
  });

  it('RTM link coverage is unchanged by a failed linked test', () => {
    const input = examples['rtm-builder'];
    const result = findTool('rtm-builder')!.run({ ...input, tests: [{ ...input.tests[0], status: 'failed' }] });
    expect(result).toMatchObject({ ok: true, metrics: { linkCoverage: 0.5, requirementsWithPassingTests: 0,
      rows: [expect.objectContaining({ testOutcome: 'failed' }), expect.objectContaining({ testOutcome: 'not-run' })] } });
  });
});
