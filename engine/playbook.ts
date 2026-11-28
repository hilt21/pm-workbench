import { z } from 'zod';
import { findPlaybook } from '../playbooks/registry.ts';
import type { Playbook } from '../playbooks/registry.ts';
import { actionSchema, backupSchema, workspaceEventLimit } from '../schemas/workspace.ts';
import type { Action, Backup, WorkspaceEvent } from '../schemas/workspace.ts';
import { findTool } from '../tools/registry.ts';
import { issue, uniqueIds } from './tool-checks.ts';
import type { Issue } from './tool-checks.ts';
import type { moscowInput, rtmInput } from '../schemas/tool-inputs.ts';

type Input = Extract<Action, { type: 'save-step' }>['input'];
type Artifact = {
  stepId: string;
  revision: number;
  input: Input;
  inputRevisions: Record<string, number>;
  output?: unknown;
  problem?: Issue;
};
type StepState = { status: 'pending' | 'ready' | 'stale' | 'blocked'; artifact?: Artifact } & Partial<Pick<Artifact, 'input'>>;
type Document = { id: string; title: string; fields: Record<string, unknown> };
type Approval = Pick<Extract<Action, { type: 'approve' }>, 'reviewedRevision' | 'reviewer' | 'rationale'>;
type RunState = {
  revision: number;
  status: 'draft' | 'in_progress' | 'paused' | 'validating' | 'needs_review' | 'completed';
  steps: Record<string, StepState>;
  artifacts: Artifact[];
  checks: Issue[];
  documents: Document[];
  approval: Approval | null;
};
export const maxBackupBytes = 5 * 1024 * 1024;
export const maxBackupFileBytes = 2 * maxBackupBytes;

function error(code: string, message: string) {
  return { ok: false as const, code, message };
}

export function createWorkspace(id: string, name: string, playbookId: string, createdAt: string): Backup {
  if (!findPlaybook(playbookId)) throw new Error('未知工作流。');
  return backupSchema.parse({ schemaVersion: '1.0.0', workspace: { id, name, playbookId, playbookVersion: '0.1.0', createdAt }, events: [] });
}

function sameSet(first: Set<string>, second: Set<string>) {
  return first.size === second.size && [...first].every(key => second.has(key));
}

function validateRun(playbook: Playbook, state: RunState): Issue[] {
  const missing = playbook.steps.filter(step => state.steps[step.id].status !== 'ready');
  if (missing.length) return missing.map(step => issue('STEP_NOT_READY', [step.id], step.title + '需要补充或重新确认'));
  if (playbook.id === 'project-initiation') {
    const input = state.steps.stakeholders.input as { stakeholders: unknown[] };
    return input.stakeholders.length === 0 ? [issue('STAKEHOLDER_REQUIRED', ['stakeholders'], '至少记录一名相关方')] : [];
  }
  if (playbook.id === 'project-health-review') {
    const input = state.steps.actions.input as { actions: { id: string }[] };
    const duplicate = uniqueIds('actions', input.actions);
    return duplicate ? [duplicate] : [];
  }
  const priorities = state.steps.priorities.input as z.infer<typeof moscowInput>;
  const expected = new Set(priorities.requirements.filter(row => row.priority !== 'wont').map(row => row.id));
  const acceptance = state.steps.acceptance.input as { criteria: { requirementId: string }[] };
  const traceability = state.steps.traceability.input as z.infer<typeof rtmInput>;
  const tests = new Set(traceability.links.filter(link => link.targetType === 'test').map(link => link.requirementId));
  const deliverables = new Set(traceability.links.filter(link => link.targetType === 'deliverable').map(link => link.requirementId));
  const documented = new Set(acceptance.criteria.map(row => row.requirementId));
  const traceIds = new Set(traceability.requirements.map(row => row.id));
  const checks: Issue[] = [];
  if (!expected.size || !sameSet(expected, documented)) {
    checks.push(issue('CRITERIA_COVERAGE', ['acceptance'], '每项本次交付需求都需要验收条件，并复核超出范围的条件'));
  }
  if (![traceIds, tests, deliverables].every(group => sameSet(expected, group))) {
    checks.push(issue('TRACEABILITY_COVERAGE', ['traceability'], '为本次交付的每项需求关联交付物和测试'));
  }
  return checks;
}

function documentOutputs(playbook: Playbook, state: RunState) {
  return playbook.templates.map(template => ({
    id: template.id, title: template.title,
    fields: Object.fromEntries(template.steps.map(stepId => [stepId, state.steps[stepId].artifact!.output])),
  }));
}

function apply(state: RunState, playbook: Playbook, event: WorkspaceEvent) {
  const { revision, action } = event;
  const badState = () => error('INVALID_TRANSITION', '当前状态无法执行此操作。');
  switch (action.type) {
    case 'start':
      if (state.status !== 'draft') return badState();
      state.status = 'in_progress';
      break;
    case 'pause':
      if (state.status !== 'in_progress') return badState();
      state.status = 'paused';
      break;
    case 'resume':
      if (state.status !== 'paused') return badState();
      state.status = 'in_progress';
      break;
    case 'reopen':
      if (state.status !== 'needs_review' && state.status !== 'completed') return badState();
      state.status = 'in_progress';
      state.documents = [];
      state.approval = null;
      break;
    case 'begin-validation':
      if (state.status !== 'in_progress') return badState();
      state.status = 'validating';
      state.checks = [];
      break;
    case 'recover-validation':
      if (state.status !== 'validating') return badState();
      state.status = 'in_progress';
      state.checks = [issue('VALIDATION_INTERRUPTED', [], '上次检查中断，请重新验证')];
      break;
    case 'finish-validation':
      if (state.status !== 'validating') return badState();
      state.checks = validateRun(playbook, state);
      state.status = state.checks.length ? 'in_progress' : 'needs_review';
      if (!state.checks.length) state.documents = documentOutputs(playbook, state);
      break;
    case 'approve':
      if (state.status !== 'needs_review' || action.reviewedRevision !== state.revision) {
        return error('STALE_APPROVAL', '审批对应的验证修订已失效。');
      }
      state.status = 'completed';
      state.approval = {
        reviewedRevision: action.reviewedRevision, reviewer: action.reviewer, rationale: action.rationale,
      };
      break;
    case 'save-step': {
      if (state.status !== 'in_progress') return badState();
      const step = playbook.steps.find(entry => entry.id === action.stepId);
      if (!step) return error('UNKNOWN_STEP', '找不到此步骤。');
      if (step.dependsOn.some(id => state.steps[id].status !== 'ready')) {
        return error('PREREQUISITE_NOT_READY', '先完成前置步骤。');
      }
      const artifact: Artifact = {
        stepId: step.id, revision, input: action.input,
        inputRevisions: Object.fromEntries(step.dependsOn.map(id => [id, state.steps[id].artifact!.revision])),
      };
      if (step.toolId) {
        const result = findTool(step.toolId)!.run(action.input);
        if (result.ok) artifact.output = result;
        else artifact.problem = 'path' in result.validation
          ? result.validation : issue(result.validation.code, [], result.validation.message);
      } else {
        const result = step.schema.safeParse(action.input);
        if (result.success) artifact.output = result.data;
        else {
          const first = result.error.issues[0];
          artifact.problem = issue('INVALID_INPUT', first.path.map(key => typeof key === 'number' ? key : String(key)), first.message);
        }
      }
      const affected = new Set([step.id]);
      state.steps[step.id] = { status: artifact.problem ? 'blocked' : 'ready', artifact, input: artifact.input };
      state.artifacts.push(artifact);
      for (const next of playbook.steps) {
        if (next.dependsOn.some(id => affected.has(id))) {
          affected.add(next.id);
          if (state.steps[next.id].artifact) state.steps[next.id].status = 'stale';
        }
      }
      state.checks = [];
      break;
    }
  }
  state.revision = revision;
  return { ok: true as const };
}

export function replay(backup: Backup): RunState {
  const playbook = findPlaybook(backup.workspace.playbookId);
  if (!playbook || playbook.version !== backup.workspace.playbookVersion) throw new Error('工作流版本不受支持。');
  const state: RunState = {
    revision: 0, status: 'draft', steps: Object.fromEntries(playbook.steps.map(step => [step.id, { status: 'pending' }])),
    artifacts: [], documents: [], checks: [], approval: null,
  };
  for (const event of backup.events) {
    if (event.revision !== state.revision + 1) throw new Error('工作区事件修订顺序不一致。');
    const applied = apply(state, playbook, event);
    if (!applied.ok) throw new Error(applied.message);
  }
  return state;
}

function assertHistorySize(events: Backup['events']) {
  if (new TextEncoder().encode(JSON.stringify(events)).length > maxBackupBytes) {
    throw new Error('工作区事件数据超过 5 MiB。');
  }
}

export function parseBackup(json: string): Backup {
  if (new TextEncoder().encode(json).length > maxBackupFileBytes) throw new Error('备份文件超过 10 MiB。');
  const raw: unknown = JSON.parse(json);
  const pending: { value: unknown; depth: number }[] = [{ value: raw, depth: 0 }];
  for (const entry of pending) {
    if (entry.depth > 20) throw new Error('备份嵌套过深。');
    if (entry.value && typeof entry.value === 'object') {
      for (const value of Object.values(entry.value)) pending.push({ value, depth: entry.depth + 1 });
    }
  }
  const result = backupSchema.safeParse(raw);
  if (!result.success) throw new Error('备份结构或版本不受支持。');
  assertHistorySize(result.data.events);
  replay(result.data);
  return result.data;
}

export function addEvent(backup: Backup, action: Action, at: string) {
  const parsed = actionSchema.safeParse(action);
  if (!parsed.success) return error('INVALID_ACTION', '操作字段不完整或超出当前约束。');
  if (backup.events.length >= workspaceEventLimit) {
    return error('EVENT_LIMIT', '已达工作区事件上限。请导出备份。');
  }
  const state = replay(backup);
  const event = { at, revision: state.revision + 1, action: parsed.data };
  const updated = { ...backup, events: [...backup.events, event] };
  try {
    assertHistorySize(updated.events);
  } catch {
    return error('BACKUP_LIMIT', '已达工作区数据大小上限。请导出备份。');
  }
  const result = apply(state, findPlaybook(backup.workspace.playbookId)!, event);
  return result.ok ? { ok: true as const, backup: updated, state } : result;
}

export function executePlaybook(id: string, raw: unknown) {
  const playbook = findPlaybook(id);
  if (!playbook) return error('UNKNOWN_PLAYBOOK', '找不到此工作流。');
  const parsed = playbook.inputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ...error('INVALID_INPUT', '工作流输入不符合契约。'), checks: parsed.error.issues.map(first =>
      issue('INVALID_INPUT', first.path.map(key => typeof key === 'number' ? key : String(key)), first.message)) };
  }
  const at = '2000-01-01T00:00:00.000Z';
  const initial = createWorkspace('cli-run', 'CLI', id, at);
  const ordered: Action[] = [
    { type: 'start' },
    ...playbook.steps.map(step => ({ type: 'save-step', stepId: step.id, input: parsed.data[step.id] as Input } as const)),
    { type: 'begin-validation' }, { type: 'finish-validation' },
  ];
  let backup = initial;
  for (const action of ordered) {
    const result = addEvent(backup, action, at);
    if (!result.ok) return result;
    if (action.type === 'save-step' && result.state.steps[action.stepId].status === 'blocked') {
      return { ...error('INVALID_STEP', '工作流步骤验证失败。'), checks: [result.state.steps[action.stepId].artifact!.problem] };
    }
    backup = result.backup;
  }
  const state = replay(backup);
  if (state.status !== 'needs_review') return { ...error('PLAYBOOK_CHECKS_FAILED', '请处理工作流检查项。'), checks: state.checks };
  return { ok: true as const, playbookId: id, playbookVersion: playbook.version, status: state.status, documents: state.documents, review: playbook.review };
}
