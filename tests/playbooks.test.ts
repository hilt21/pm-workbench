import { describe, expect, it } from 'vitest';
import examples from '../fixtures/playbook-examples.json' with { type: 'json' };
import { addEvent, createWorkspace, executePlaybook, parseBackup, replay } from '../engine/playbook.ts';
import { findPlaybook } from '../playbooks/registry.ts';
import type { Action, Backup } from '../schemas/workspace.ts';

const at = '2026-11-28T00:00:00.000Z';
type StepInput = Extract<Action, { type: 'save-step' }>['input'];
const ids = Object.keys(examples) as (keyof typeof examples)[];

function apply(backup: Backup, action: Action) {
  const result = addEvent(backup, action, at);
  expect(result.ok, JSON.stringify(result)).toBe(true);
  if (!result.ok) throw new Error(result.message);
  return result.backup;
}

function ready(id: typeof ids[number]) {
  let backup = createWorkspace('workspace-1', 'Synthetic run', id, at);
  backup = apply(backup, { type: 'start' });
  for (const step of findPlaybook(id)!.steps) {
    backup = apply(backup, { type: 'save-step', stepId: step.id, input: (examples[id] as Record<string, StepInput>)[step.id] });
  }
  backup = apply(backup, { type: 'begin-validation' });
  return apply(backup, { type: 'finish-validation' });
}

describe('Playbook execution and evidence', () => {
  for (const id of ids) {
    it(id + ' produces a reproducible draft and waits for user approval', () => {
      const backup = ready(id);
      const pending = replay(backup);
      expect(pending.status).toBe('needs_review');
      expect(pending.documents.map(doc => doc.id)).toEqual(findPlaybook(id)!.templates.map(template => template.id));
      const cli = executePlaybook(id, examples[id]);
      expect(cli).toMatchObject({ ok: true, status: 'needs_review', documents: pending.documents });
      const approved = apply(backup, { type: 'approve', reviewedRevision: pending.revision, reviewer: '本地试用', rationale: '已核对合成目标和边界' });
      expect(replay(parseBackup(JSON.stringify(approved)))).toMatchObject({
        status: 'completed', approval: { reviewer: '本地试用', rationale: '已核对合成目标和边界' },
      });
    });
  }

  it('records blocked input, pause/reload, and interrupted validation recovery', () => {
    let backup = apply(createWorkspace('workspace-1', 'Synthetic', ids[0], at), { type: 'start' });
    backup = apply(backup, { type: 'save-step', stepId: 'need', input: { need: '部分字段' } });
    expect(replay(backup).steps.need.status).toBe('blocked');
    backup = apply(backup, { type: 'pause' });
    expect(replay(parseBackup(JSON.stringify(backup)))).toMatchObject({
      status: 'paused', steps: { need: { input: { need: '部分字段' }, status: 'blocked' } },
    });
    backup = apply(backup, { type: 'resume' });
    backup = apply(backup, { type: 'begin-validation' });
    expect(replay(backup).status).toBe('validating');
    backup = apply(backup, { type: 'recover-validation' });
    expect(replay(backup).status).toBe('in_progress');
    backup = apply(backup, { type: 'begin-validation' });
    backup = apply(backup, { type: 'finish-validation' });
    expect(replay(backup)).toMatchObject({ status: 'in_progress', checks: expect.arrayContaining([
      expect.objectContaining({ code: 'STEP_NOT_READY', path: ['need'] }),
    ]) });
  });

  it('retains original approval and evidence after re-opening and invalidates dependent outputs', () => {
    const backup = ready(ids[0]);
    const oldRevision = replay(backup).revision;
    let updated = apply(backup, { type: 'approve', reviewedRevision: oldRevision, reviewer: '试用者', rationale: '同意试点' });
    updated = apply(updated, { type: 'reopen' });
    updated = apply(updated, { type: 'save-step', stepId: 'need', input: { ...examples['project-initiation'].need, need: '新的场景' } });
    const run = replay(updated);
    expect(run).toMatchObject({ status: 'in_progress', approval: null, steps: { charter: { status: 'stale' } }, documents: [] });
    expect(run.artifacts.find(artifact => artifact.stepId === 'charter')?.output).toBeDefined();
    expect(updated.events.some(event => event.action.type === 'approve')).toBe(true);
    expect(addEvent(updated, { type: 'approve', reviewedRevision: oldRevision, reviewer: '试用者', rationale: '旧审批' }, at))
      .toMatchObject({ ok: false, code: 'STALE_APPROVAL' });
  });

  it('holds requirements for review only when in-scope IDs have criteria and trace links', () => {
    const id = 'requirements-and-acceptance';
    const raw = structuredClone(examples[id]);
    raw.acceptance.criteria.pop();
    expect(executePlaybook(id, raw)).toMatchObject({
      ok: false, checks: expect.arrayContaining([expect.objectContaining({ code: 'CRITERIA_COVERAGE' })]),
    });
  });

  it('rejects invalid JSON, excess depth, unsupported version, and inconsistent event histories', () => {
    const backup = ready(ids[0]);
    expect(() => parseBackup('no json')).toThrow();
    expect(() => parseBackup(JSON.stringify({ ...backup, schemaVersion: '2.0.0' }))).toThrow();
    const deep = '['.repeat(30) + '0' + ']'.repeat(30);
    expect(() => parseBackup(deep)).toThrow();
    const amended = structuredClone(backup);
    amended.events[1].revision = 9;
    expect(() => parseBackup(JSON.stringify(amended))).toThrow();
  });
});
