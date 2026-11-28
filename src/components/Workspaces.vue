<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue';
import { z } from 'zod';
import { addEvent, createWorkspace, maxBackupFileBytes, parseBackup, replay } from '../../engine/playbook.ts';
import { findPlaybook, playbookRegistry } from '../../playbooks/registry.ts';
import type { Action, Backup } from '../../schemas/workspace.ts';
import examples from '../../fixtures/playbook-examples.json';
import { emptyValue, fieldLabels } from '../lib/tool-fields.ts';
import type { InputShape } from '../lib/tool-fields.ts';
import { deleteWorkspace, listWorkspaces, openWorkspace, saveWorkspace } from '../lib/workspace-storage.ts';
import { downloadJson } from '../lib/download-json.ts';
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
const state = computed(() => backup.value && replay(backup.value));
const playbook = computed(() => findPlaybook(backup.value?.workspace.playbookId ?? choice.value)!);
const step = computed(() => playbook.value.steps.find(step => step.id === selectedStep.value));
const shape = computed(() => step.value ? z.toJSONSchema(step.value.schema, { io: 'input' }) as InputShape : null);
const stepRecord = computed(() => step.value && state.value?.steps[step.value.id]);
const dependenciesReady = computed(() => step.value?.dependsOn.every(id => state.value?.steps[id].status === 'ready'));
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
  });
}

function validate() {
  return attempt(async () => {
    await saveDraft();
    await commit({ type: 'begin-validation' }, { type: 'finish-validation' });
    message.value = state.value?.status === 'needs_review' ? '规则检查通过。请审核交付物。' : '请处理下方检查项。';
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
  <p>工作区保存在此浏览器。导出 JSON 可在清除浏览器数据前备份。导入会创建新工作区。</p>
  <section aria-labelledby="workspace-library">
    <h2 id="workspace-library">本地工作区</h2>
    <div v-if="rows.length" class="actions">
      <button v-for="row in rows" :key="row.id" class="secondary" type="button" :disabled="busy"
        @click="open(row.id)">打开 {{ row.name }}</button>
    </div>
    <details :open="!backup || undefined">
      <summary>创建或导入工作区</summary>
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
        <button type="submit" :disabled="busy || !backupFile">导入备份</button>
      </form>
    </details>
    <p role="status">{{ message }}</p>
  </section>

  <section v-if="backup && state" aria-labelledby="active-workspace">
    <h2 id="active-workspace" ref="title" tabindex="-1">{{ backup.workspace.name }}</h2>
    <p><strong data-testid="run-status">{{ stateLabels[state.status] }}</strong> · {{ playbook.title }} · 修订 {{ state.revision }}</p>
    <p v-if="backup.workspace.importedFrom">此工作区来自导入历史。审批记录保留原签署说明。</p>
    <div class="actions">
      <button v-if="state.status === 'draft'" type="button" :disabled="busy" @click="change({ type: 'start' })">开始</button>
      <button v-if="state.status === 'paused'" type="button" :disabled="busy" @click="change({ type: 'resume' })">恢复</button>
      <template v-if="state.status === 'in_progress'">
        <button type="button" :disabled="busy" @click="validate">验证交付物</button>
        <button type="button" class="secondary" :disabled="busy" @click="change({ type: 'pause' })">暂停</button>
      </template>
      <button v-if="state.status === 'needs_review' || state.status === 'completed'" type="button" class="secondary"
        :disabled="busy" @click="change({ type: 'reopen' })">重新编辑</button>
      <button type="button" class="secondary" @click="downloadJson(backup, backup.workspace.id + '-backup.json', 0)">导出备份</button>
    </div>

    <ol class="step-list" aria-label="工作流步骤">
      <li v-for="entry in playbook.steps" :key="entry.id">
        <button type="button" class="secondary" :disabled="busy" :aria-pressed="selectedStep === entry.id"
          @click="select(entry.id)">{{ entry.title }}</button>
        <small>{{ stepLabels[state.steps[entry.id].status] }}</small>
      </li>
    </ol>
    <template v-if="step && shape">
      <h3>{{ step.title }}</h3>
      <a :href="'/pm-workbench/reference/' + step.methodId + '/'">查看步骤方法</a>
      <p v-if="stepRecord?.status === 'stale'">前置步骤已更新。请核对本步骤并重新保存。</p>
      <p v-if="stepRecord?.artifact?.problem" role="alert">
        {{ issueText(stepRecord.artifact.problem.path, stepRecord.artifact.problem.message) }}
      </p>
      <p v-if="!dependenciesReady">此步骤需要先完成前置步骤。</p>
      <template v-if="state.status === 'in_progress' && dependenciesReady">
        <form novalidate @submit.prevent="attempt(saveStep)">
          <fieldset :disabled="busy" class="step-editor">
            <ToolFields :shape="shape" :value="editor" field-id="step-input" label="步骤输入" root
              @update="editor = $event; dirty = true" />
          </fieldset>
          <div class="actions">
            <button type="submit" :disabled="busy">保存步骤</button>
            <button type="button" :disabled="busy" class="secondary" @click="loadExample">填入示例</button>
            <button v-if="dirty" type="button" :disabled="busy" class="secondary"
              @click="selectStep(selectedStep)">还原已保存输入</button>
          </div>
        </form>
      </template>
      <details v-if="stepRecord?.artifact?.output">
        <summary>步骤证据 · 修订 {{ stepRecord.artifact.revision }}</summary>
        <pre>{{ JSON.stringify(stepRecord.artifact.output, null, 2) }}</pre>
      </details>
    </template>
    <section v-if="state.checks.length" aria-labelledby="check-heading">
      <h3 id="check-heading">检查项</h3>
      <ul><li v-for="(check, i) in state.checks" :key="i">{{ check.message }}</li></ul>
    </section>

    <section v-if="state.documents.length" aria-labelledby="documents-heading">
      <h3 id="documents-heading">交付物</h3>
      <details v-for="doc in state.documents" :key="doc.id">
        <summary>{{ doc.title }}</summary>
        <pre>{{ JSON.stringify(doc.fields, null, 2) }}</pre>
      </details>
      <button type="button" class="secondary" @click="downloadJson({
        playbookId: playbook.id, version: playbook.version, revision: state.revision,
        status: state.status, documents: state.documents, approval: state.approval,
      }, playbook.id + '-deliverables.json')">导出交付物</button>
    </section>
    <form v-if="state.status === 'needs_review'" class="workspace-grid" @submit.prevent="approve">
      <p>{{ playbook.review }} 批准会在本地记录审核人、理由及本次修订。</p>
      <label for="approval-reviewer">审核人<input id="approval-reviewer" v-model="approvalReviewer" required maxlength="120" /></label>
      <label for="approval-rationale">批准理由<textarea id="approval-rationale" v-model="approvalRationale" required maxlength="2000"></textarea></label>
      <button type="submit" :disabled="busy || !approvalReviewer.trim() || !approvalRationale.trim()">批准交付物</button>
    </form>
    <p v-if="state.approval">批准人 {{ state.approval.reviewer }} · {{ state.approval.rationale }}</p>
    <details v-if="backup.events.length">
      <summary>事件和历史证据</summary>
      <ol>
        <li v-for="event in backup.events" :key="event.revision">修订 {{ event.revision }} · {{ event.action.type }} · {{ event.at }}</li>
      </ol>
      <details v-for="artifact in state.artifacts" :key="artifact.revision">
        <summary>步骤 {{ artifact.stepId }} · 修订 {{ artifact.revision }}</summary>
        <pre>{{ JSON.stringify(artifact, null, 2) }}</pre>
      </details>
    </details>
    <details>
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
.workspace-grid { display: grid; gap: .75rem; max-width: 40rem; margin-block: 1rem; }
.workspace-grid label { display: grid; gap: .25rem; }
.workspace-grid button { justify-self: start; }
.step-editor { border: 0; padding: 0; margin: 0; min-inline-size: 0; }
.step-list { padding-inline-start: 1.4rem; }
.step-list li { margin-block: .45rem; }
.step-list small { display: inline-block; margin-inline-start: .5rem; }
[aria-pressed="true"] { box-shadow: inset 0 -3px var(--link); }
</style>
