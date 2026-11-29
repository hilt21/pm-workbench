<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue';
import { z } from 'zod';
import { addEvent, createWorkspace, maxBackupFileBytes, parseBackup, replay } from '../../engine/playbook.ts';
import { findPlaybook, playbookRegistry } from '../../playbooks/registry.ts';
import type { Action, Backup } from '../../schemas/workspace.ts';
import examples from '../../fixtures/playbook-examples.json';
import { describeInputIssue, emptyValue, fieldLabels } from '../lib/tool-fields.ts';
import type { InputShape } from '../lib/tool-fields.ts';
import { deleteWorkspace, listWorkspaces, openWorkspace, saveWorkspace } from '../lib/workspace-storage.ts';
import { downloadJson } from '../lib/download-json.ts';
import PlaybookDeliverable from './PlaybookDeliverable.vue';
import ToolFields from './ToolFields.vue';

const props = defineProps<{ initialPlaybook?: string }>();
const choice = ref(props.initialPlaybook ?? playbookRegistry[0].id);
const name = ref('');
const approvalReviewer = ref('');
const approvalRationale = ref('');
const backup = shallowRef<Backup>();
const rows = ref<Awaited<ReturnType<typeof listWorkspaces>>>([]);
const selectedStep = ref('');
const editor = shallowRef<unknown>();
const dirty = ref(false);
const message = ref('');
const busy = ref(false);
const confirmDelete = ref(false);
const confirmationName = ref('');
const backupFile = ref<File>();
const title = ref<HTMLElement>();
const stepTitle = ref<HTMLElement>();
const checkTitle = ref<HTMLElement>();
const documentsTitle = ref<HTMLElement>();
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const state = computed(() => backup.value && replay(backup.value));
const playbook = computed(() => findPlaybook(backup.value?.workspace.playbookId ?? choice.value)!);
const step = computed(() => playbook.value.steps.find(step => step.id === selectedStep.value));
const shape = computed(() => step.value ? z.toJSONSchema(step.value.schema, { io: 'input' }) as InputShape : null);
const stepRecord = computed(() => step.value && state.value?.steps[step.value.id]);
const dependenciesReady = computed(() => step.value?.dependsOn.every(id => state.value?.steps[id].status === 'ready'));
const nextStep = computed(() => playbook.value.steps[playbook.value.steps.findIndex(entry => entry.id === selectedStep.value) + 1]);
const readyCount = computed(() => playbook.value.steps.filter(entry => state.value?.steps[entry.id].status === 'ready').length);
const allReady = computed(() => readyCount.value === playbook.value.steps.length);
const stepIssue = computed(() => {
  const problem = stepRecord.value?.artifact?.problem;
  return problem ? { path: problem.path, message: describeInputIssue(problem.code, problem.message) } : undefined;
});
const stateLabels = {
  draft: '草稿', in_progress: '进行中', paused: '已暂停',
  validating: '检查中断', needs_review: '待人工审核', completed: '已批准',
} as const;
const stepLabels = { pending: '待输入', ready: '已通过步骤检查', stale: '待更新', blocked: '输入需要修订' };

function json<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function inputDefaults(id: string, schema: InputShape) {
  if (playbook.value.id === 'requirements-and-acceptance') {
    const priorities = state.value?.steps.priorities;
    const source = (priorities?.status === 'ready' ? priorities.input : undefined) as { requirements: { id: string; name: string; priority: string }[] } | undefined;
    const requirements = source?.requirements.filter(row => row.priority !== 'wont') ?? [];
    if (id === 'acceptance' && requirements.length) {
      return { criteria: requirements.map(row => ({ requirementId: row.id, conditions: '', expected: '' })) };
    }
    if (id === 'traceability') {
      return { requirements: requirements.map(({ id, name }) => ({ id, name })), deliverables: [], tests: [], links: [] };
    }
  }
  return emptyValue(schema);
}

function selectStep(id: string) {
  selectedStep.value = id;
  editor.value = stepRecord.value?.input !== undefined
    ? json(stepRecord.value.input)
    : shape.value && inputDefaults(id, shape.value);
  dirty.value = false;
}

async function useWorkspace(value: Backup) {
  backup.value = value;
  confirmDelete.value = false;
  confirmationName.value = '';
  approvalReviewer.value = '';
  approvalRationale.value = '';
  const first = playbook.value.steps.find(step => state.value!.steps[step.id].status !== 'ready');
  selectStep(first?.id ?? playbook.value.steps[0].id);
  await nextTick();
  title.value?.focus();
}

async function attempt(action: () => Promise<void>) {
  if (busy.value) return;
  busy.value = true;
  message.value = '';
  try {
    await action();
  } catch (error) {
    message.value = error instanceof Error ? error.message : '工作区操作失败。';
  } finally {
    busy.value = false;
  }
}

function appendAction(value: Backup, action: Action) {
  const applied = addEvent(value, action, new Date().toISOString());
  if (!applied.ok) throw new Error(applied.message);
  return applied.backup;
}

function recoverInterruptedValidation(value: Backup) {
  if (replay(value).status !== 'validating') return { backup: value, message: '' };
  const recovered = addEvent(value, { type: 'recover-validation' }, new Date().toISOString());
  return recovered.ok
    ? { backup: recovered.backup, message: '上次检查中断，请重新验证。' }
    : { backup: value, message: recovered.message };
}

async function commit(...actions: Action[]) {
  const before = backup.value!;
  const after = actions.reduce(appendAction, before);
  await saveWorkspace(after, before.events.length);
  backup.value = after;
  rows.value = await listWorkspaces();
}

async function create() {
  await attempt(async () => {
    const value = createWorkspace(crypto.randomUUID(), name.value, choice.value, new Date().toISOString());
    await saveDraft();
    await saveWorkspace(value, null);
    rows.value = await listWorkspaces();
    await useWorkspace(value);
    message.value = '已创建工作区。';
  });
}

async function open(id: string) {
  await attempt(async () => {
    await saveDraft();
    const value = await openWorkspace(id);
    if (!value) throw new Error('工作区不存在。');
    const restored = recoverInterruptedValidation(value);
    if (restored.backup !== value) await saveWorkspace(restored.backup, value.events.length);
    await useWorkspace(restored.backup);
    message.value = restored.message;
  });
}

async function saveStep() {
  await commit({ type: 'save-step', stepId: selectedStep.value, input: json(editor.value) as Extract<Action, { type: 'save-step' }>['input'] });
  dirty.value = false;
}

async function saveDraft() {
  if (dirty.value) await saveStep();
}

function saveFromEditor() {
  return attempt(async () => {
    await saveStep();
    if (stepRecord.value?.status !== 'ready') return;
    if (nextStep.value) {
      selectStep(nextStep.value.id);
      await nextTick();
      stepTitle.value?.focus();
      message.value = '已保存上一步。';
    } else {
      message.value = '已保存步骤。' + (allReady.value ? '可以验证交付物。' : '');
    }
  });
}

async function select(id: string) {
  if (id === selectedStep.value) return;
  await attempt(async () => {
    await saveDraft();
    selectStep(id);
  });
}

function loadExample() {
  const sample = examples[playbook.value.id as keyof typeof examples] as Record<string, unknown>;
  editor.value = json(sample[selectedStep.value]);
  dirty.value = true;
}

function change(action: Action) {
  return attempt(async () => {
    if (action.type === 'pause') await saveDraft();
    await commit(action);
    if (action.type === 'start' || action.type === 'resume' || action.type === 'reopen') {
      await nextTick();
      stepTitle.value?.focus();
    }
  });
}

function validate() {
  return attempt(async () => {
    await saveDraft();
    await commit({ type: 'begin-validation' }, { type: 'finish-validation' });
    const readyForReview = state.value?.status === 'needs_review';
    message.value = readyForReview ? '规则检查通过。请审核交付物。' : '请处理检查项，再重新验证。';
    await nextTick();
    (readyForReview ? documentsTitle.value : checkTitle.value)?.focus();
  });
}

function approve() {
  return change({
    type: 'approve', reviewedRevision: state.value!.revision,
    reviewer: approvalReviewer.value, rationale: approvalRationale.value,
  });
}

function importBackup() {
  return attempt(async () => {
    const file = backupFile.value;
    if (!file || file.size > maxBackupFileBytes) throw new Error('请选择不超过 10 MiB 的 JSON 备份文件。');
    const previous = parseBackup(await file.text());
    const imported: Backup = {
      ...previous,
      workspace: {
        ...previous.workspace, id: crypto.randomUUID(), importedFrom: previous.workspace.id,
        name: previous.workspace.name.slice(0, 115) + '（导入）',
      },
    };
    const restored = recoverInterruptedValidation(imported);
    await saveDraft();
    await saveWorkspace(restored.backup, null);
    rows.value = await listWorkspaces();
    await useWorkspace(restored.backup);
    backupFile.value = undefined;
    message.value = '已将备份恢复到新工作区。' + restored.message;
  });
}

function remove() {
  return attempt(async () => {
    const current = backup.value!;
    if (confirmationName.value !== current.workspace.name) throw new Error('请输入完整工作区名称以确认删除。');
    await deleteWorkspace(current.workspace.id, current.events.length);
    backup.value = undefined;
    rows.value = await listWorkspaces();
    message.value = '已删除工作区。';
  });
}

function issueText(path: (string | number)[], error: string) {
  return path.map(key => typeof key === 'number' ? key + 1 : fieldLabels[key] ?? key).join(' / ')
    + (path.length ? ' · ' : '') + error;
}

onMounted(() => attempt(async () => { rows.value = await listWorkspaces(); }));
</script>

<template>
  <section class="pm-panel workspace-library" aria-labelledby="workspace-library">
    <h2 id="workspace-library">本地工作区</h2>
    <p class="pm-muted">工作区保存在此浏览器。导出 JSON 可备份，导入时会创建新工作区。</p>
    <div v-if="rows.length" class="actions">
      <button v-for="row in rows" :key="row.id" class="secondary" type="button" :disabled="busy"
        @click="open(row.id)">打开 {{ row.name }}</button>
    </div>
    <details :open="!backup || undefined">
      <summary>创建或导入工作区</summary>
      <div class="workspace-setup">
        <form class="workspace-grid" @submit.prevent="create">
          <label for="workspace-name">工作区名称<input id="workspace-name" v-model="name" required maxlength="120" /></label>
          <label for="workspace-playbook">Playbook
            <select id="workspace-playbook" v-model="choice">
              <option v-for="option in playbookRegistry" :key="option.id" :value="option.id">{{ option.title }}</option>
            </select>
          </label>
          <button type="submit" :disabled="busy || !name.trim()">创建工作区</button>
        </form>
        <form class="workspace-grid" @submit.prevent="importBackup">
          <label for="workspace-backup">JSON 备份
            <input id="workspace-backup" type="file" accept=".json,application/json"
              @change="backupFile = ($event.target as HTMLInputElement).files?.[0]" />
          </label>
          <button type="submit" class="secondary" :disabled="busy || !backupFile">导入备份</button>
        </form>
      </div>
    </details>
    <p v-if="!backup" class="pm-status" role="status">{{ message }}</p>
  </section>

  <section v-if="backup && state" class="active-workspace" aria-labelledby="active-workspace">
    <div class="workspace-heading">
      <div>
        <h2 id="active-workspace" ref="title" tabindex="-1">{{ backup.workspace.name }}</h2>
        <p class="workspace-meta">
          <strong class="run-state" :data-state="state.status" data-testid="run-status">{{ stateLabels[state.status] }}</strong>
          <span>{{ playbook.title }} · 修订 {{ state.revision }}</span>
        </p>
      </div>
      <div class="actions">
        <button v-if="state.status === 'draft'" type="button" :disabled="busy" @click="change({ type: 'start' })">开始</button>
        <button v-if="state.status === 'paused'" type="button" :disabled="busy" @click="change({ type: 'resume' })">恢复</button>
        <template v-if="state.status === 'in_progress'">
          <button v-if="!allReady" type="button" class="secondary" :disabled="busy" @click="validate">验证交付物</button>
          <button type="button" class="secondary" :disabled="busy" @click="change({ type: 'pause' })">暂停</button>
        </template>
        <button v-if="state.status === 'needs_review' || state.status === 'completed'" type="button" class="secondary"
          :disabled="busy" @click="change({ type: 'reopen' })">重新编辑</button>
        <button type="button" class="secondary" @click="downloadJson(backup, backup.workspace.id + '-backup.json', 0)">导出备份</button>
      </div>
    </div>
    <p v-if="backup.workspace.importedFrom" class="pm-note">此工作区来自导入历史。审批记录保留原签署说明。</p>
    <p class="pm-status" role="status">{{ message }}</p>
    <section v-if="state.checks.length" class="check-panel" aria-labelledby="check-heading">
      <h3 id="check-heading" ref="checkTitle" tabindex="-1">检查项</h3>
      <ul><li v-for="(check, i) in state.checks" :key="i">{{ check.message }}</li></ul>
    </section>

    <div class="workspace-flow">
      <aside class="pm-panel flow-progress" aria-labelledby="flow-progress">
        <h3 id="flow-progress">流程进度</h3>
        <p>{{ readyCount }} / {{ playbook.steps.length }} 步通过检查</p>
        <progress :value="readyCount" :max="playbook.steps.length" aria-labelledby="flow-progress"></progress>
        <ol class="step-list" aria-label="工作流步骤" role="list">
          <li v-for="(entry, index) in playbook.steps" :key="entry.id">
            <button type="button" class="secondary" :disabled="busy" :aria-pressed="selectedStep === entry.id" @click="select(entry.id)">
              <span class="step-number" aria-hidden="true">{{ index + 1 }}</span>
              <span>
                <span>{{ entry.title }}</span>
                <small>{{ stepLabels[state.steps[entry.id].status] }}</small>
              </span>
            </button>
          </li>
        </ol>
      </aside>

      <div class="flow-main">
        <section v-if="state.documents.length" class="pm-panel" aria-labelledby="documents-heading">
          <h3 id="documents-heading" ref="documentsTitle" tabindex="-1">交付物</h3>
          <p class="pm-muted">{{ playbook.review }}</p>
          <PlaybookDeliverable v-for="doc in state.documents" :key="doc.id" :document="doc" :playbook="playbook" />
          <button type="button" class="secondary" @click="downloadJson({
            playbookId: playbook.id, version: playbook.version, revision: state.revision,
            status: state.status, documents: state.documents, approval: state.approval,
          }, playbook.id + '-deliverables.json')">导出交付物</button>
          <form v-if="state.status === 'needs_review'" class="workspace-grid review-form" @submit.prevent="approve">
            <h4>审核决定</h4>
            <p class="pm-muted">批准会在本地记录审核人、理由及本次修订。</p>
            <label for="approval-reviewer">审核人<input id="approval-reviewer" v-model="approvalReviewer" required maxlength="120" /></label>
            <label for="approval-rationale">批准理由<textarea id="approval-rationale" v-model="approvalRationale" required maxlength="2000"></textarea></label>
            <button type="submit" :disabled="busy || !approvalReviewer.trim() || !approvalRationale.trim()">批准交付物</button>
          </form>
          <p v-if="state.approval" class="pm-note">批准人 {{ state.approval.reviewer }} · {{ state.approval.rationale }}</p>
        </section>

        <section v-else-if="step && shape" class="pm-panel step-panel" aria-labelledby="step-title">
          <div class="step-heading">
            <h3 id="step-title" ref="stepTitle" tabindex="-1">{{ step.title }}</h3>
            <a :href="base + '/reference/' + step.methodId + '/'">查看步骤方法</a>
          </div>
          <p v-if="state.status === 'draft'" class="pm-note">选择「开始」后填写本步骤。</p>
          <p v-if="state.status === 'paused'" class="pm-note">当前已暂停。选择「恢复」继续填写。</p>
          <p v-if="stepRecord?.status === 'stale'" class="pm-note">前置步骤已更新。请核对本步骤并重新保存。</p>
          <p v-if="stepIssue" class="pm-error" role="alert">{{ issueText(stepIssue.path, stepIssue.message) }}</p>
          <p v-if="!dependenciesReady" class="pm-note">请先完成前置步骤。</p>
          <template v-if="state.status === 'in_progress' && dependenciesReady">
            <form novalidate @submit.prevent="saveFromEditor">
              <fieldset :disabled="busy" class="step-editor" aria-labelledby="step-title">
                <ToolFields :shape="shape" :value="editor" :issue="stepIssue" field-id="step-input" label="步骤输入" root
                  @update="editor = $event; dirty = true" />
              </fieldset>
              <div class="actions">
                <button v-if="allReady" type="button" :disabled="busy" @click="validate">验证交付物</button>
                <button type="submit" :class="{ secondary: allReady }" :disabled="busy">{{ nextStep ? '保存并继续' : '保存步骤' }}</button>
                <button type="button" :disabled="busy" class="secondary" @click="loadExample">填入示例</button>
                <button v-if="dirty" type="button" :disabled="busy" class="secondary"
                  @click="selectStep(selectedStep)">还原已保存输入</button>
              </div>
            </form>
          </template>
        </section>
        <details v-if="stepRecord?.artifact?.output" class="workspace-details">
          <summary>步骤证据 · 修订 {{ stepRecord.artifact.revision }}</summary>
          <pre>{{ JSON.stringify(stepRecord.artifact.output, null, 2) }}</pre>
        </details>
      </div>
    </div>

    <details v-if="backup.events.length" class="workspace-details">
      <summary>事件和历史证据</summary>
      <ol>
        <li v-for="event in backup.events" :key="event.revision">修订 {{ event.revision }} · {{ event.action.type }} · {{ event.at }}</li>
      </ol>
      <details v-for="artifact in state.artifacts" :key="artifact.revision">
        <summary>步骤 {{ artifact.stepId }} · 修订 {{ artifact.revision }}</summary>
        <pre>{{ JSON.stringify(artifact, null, 2) }}</pre>
      </details>
    </details>
    <details class="workspace-details">
      <summary>删除工作区</summary>
      <button v-if="!confirmDelete" type="button" class="secondary" @click="confirmDelete = true">选择删除</button>
      <form v-else class="workspace-grid" @submit.prevent="remove">
        <label for="confirm-delete">输入工作区名称以确认删除<input id="confirm-delete" v-model="confirmationName" /></label>
        <div class="actions">
          <button type="submit" :disabled="busy || confirmationName !== backup.workspace.name">确认删除</button>
          <button type="button" class="secondary" @click="confirmDelete = false">取消</button>
        </div>
      </form>
    </details>
  </section>
</template>

<style scoped>
.workspace-library summary { width: fit-content; font-weight: 650; }
.workspace-setup { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 1.35rem; padding-top: .75rem; border-top: 1px solid var(--pm-line); }
.workspace-grid { display: grid; gap: .75rem; max-width: 40rem; align-content: start; }
.workspace-grid label { display: grid; gap: .25rem; }
.workspace-grid button { justify-self: start; }
.active-workspace { margin-block: 1.7rem 0; }
.workspace-heading { display: flex; justify-content: space-between; align-items: end; flex-wrap: wrap; gap: .45rem 1rem; }
.workspace-meta { display: flex; align-items: center; flex-wrap: wrap; gap: .55rem; font-size: .92rem; color: var(--pm-muted); }
.run-state { padding: .2rem .55rem; border-radius: var(--pm-radius); color: var(--pm-accent); background: var(--pm-accent-soft); }
.run-state:is([data-state="paused"], [data-state="validating"]) { color: var(--pm-warn); background: var(--pm-warn-soft); }
.workspace-flow { display: grid; grid-template-columns: minmax(11rem, 1fr) minmax(0, 3fr); align-items: start; gap: 1rem; margin-block: .8rem 1.1rem; }
.flow-progress p { font-size: .9rem; color: var(--pm-muted); }
.flow-progress progress { display: block; width: 100%; height: .5rem; accent-color: var(--pm-accent); }
.step-list { list-style: none; padding: 0; margin: .8rem 0 0; }
.step-list li { margin-block: .35rem 0; }
.step-list button { display: grid; grid-template-columns: 1.65rem minmax(0, 1fr); gap: .45rem; justify-content: start; align-items: start; width: 100%; min-height: 3.15rem; padding-inline: .5rem; text-align: start; }
.step-list small { display: block; margin-top: .16rem; font-weight: 500; font-size: .82rem; color: var(--pm-muted); }
.step-number { display: grid; place-items: center; width: 1.5rem; aspect-ratio: 1; border-radius: .25rem; background: var(--pm-subtle); color: var(--pm-muted); font-variant-numeric: tabular-nums; }
.step-list button[aria-pressed="true"] { border-color: var(--pm-accent); background: var(--pm-accent-soft); }
.flow-main { min-width: 0; }
.step-heading { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: .45rem; margin-bottom: .75rem; }
.step-heading a { display: inline-flex; align-items: center; min-height: 2.75rem; }
.step-editor { border: 0; padding: 0; margin: 0; min-inline-size: 0; }
.workspace-details { margin-top: .45rem; padding-inline: .5rem; border-top: 1px solid var(--pm-line); }
.review-form { margin-block: 1.25rem 0; padding-top: 1.1rem; border-top: 1px solid var(--pm-line); }
.review-form p { margin: 0; }
.check-panel { margin-block: .8rem; padding: .85rem 1rem; border-radius: var(--pm-radius); background: var(--pm-warn-soft); color: var(--pm-warn); }
.check-panel ul { margin: .4rem 0 0; }
@media (max-width: 47.99rem) {
  .workspace-setup, .workspace-flow { grid-template-columns: minmax(0, 1fr); }
  .step-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); gap: .35rem; }
  .step-list li { margin: 0; }
}
</style>
