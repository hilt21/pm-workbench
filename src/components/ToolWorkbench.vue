<script setup lang="ts">
import { computed, ref } from 'vue';
import { z } from 'zod';
import { findTool } from '../../tools/registry.ts';
import { fieldLabels } from '../lib/tool-fields.ts';
import type { InputShape } from '../lib/tool-fields.ts';
import { viewToolResult } from '../lib/tool-result-view.ts';
import { deleteToolInput, readToolInput, saveToolInput } from '../lib/tool-storage.ts';
import { downloadJson } from '../lib/download-json.ts';
import ToolFields from './ToolFields.vue';

const props = defineProps<{ toolId: string; example: unknown }>();
const tool = findTool(props.toolId)!;
const shape = z.toJSONSchema(tool.schema, { io: 'input' }) as InputShape;
const inputs = ref<unknown>(props.example);
const draft = ref('');
const message = ref('');
const busy = ref(false);
const result = computed(() => tool.run(inputs.value));
const view = computed(() => result.value.ok ? viewToolResult(tool.id, result.value.metrics, result.value.inputs) : null);
const resultJson = computed(() => JSON.stringify(result.value, null, 2));

function reset() {
  inputs.value = props.example;
  message.value = '已恢复示例输入。';
}

function applyJson() {
  try {
    inputs.value = JSON.parse(draft.value);
    message.value = '已载入 JSON。';
  } catch {
    message.value = 'JSON 格式无效，请检查括号、逗号和引号。';
  }
}

async function storage(action: 'save' | 'load' | 'delete') {
  busy.value = true;
  try {
    if (action === 'save' && result.value.ok) {
      await saveToolInput(tool.id, tool.schemaVersion, result.value.inputs);
      message.value = '输入已保存在此浏览器。';
    }
    if (action === 'load') {
      const saved = await readToolInput(tool.id);
      if (!saved) message.value = '此浏览器还没有保存此工具的输入。';
      else if (saved.schemaVersion !== tool.schemaVersion || !tool.run(saved.input).ok) {
        message.value = '此工具无法使用保存的输入版本。';
      } else {
        inputs.value = saved.input;
        message.value = '已读取保存的输入。';
      }
    }
    if (action === 'delete') {
      await deleteToolInput(tool.id);
      message.value = '已清除已保存的输入。';
    }
  } catch {
    message.value = '浏览器存储操作失败。可导出 JSON 保存结果。';
  } finally {
    busy.value = false;
  }
}

const errorText = computed(() => {
  const outcome = result.value;
  if (outcome.ok) return '';
  const { validation } = outcome;
  const path = 'path' in validation ? validation.path.map(key => typeof key === 'number' ? key + 1 : fieldLabels[key] ?? key) : [];
  return path.length ? path.join(' / ') + ' · ' + validation.message : validation.message;
});
</script>

<template>
  <section aria-labelledby="input-heading">
    <h2 id="input-heading">输入</h2>
    <p>计算在本页进行。使用“保存输入”将当前输入保存在此浏览器。</p>
    <form novalidate @submit.prevent>
      <ToolFields :shape="shape" :value="inputs" field-id="tool-input" label="输入" root @update="inputs = $event" />
    </form>
    <div class="actions">
      <button class="secondary" type="button" @click="reset">恢复示例</button>
      <button class="secondary" type="button" :disabled="busy || !result.ok" @click="storage('save')">保存输入</button>
      <button class="secondary" type="button" :disabled="busy" @click="storage('load')">读取保存的输入</button>
    </div>
    <details>
      <summary>交换输入 JSON</summary>
      <button type="button" class="secondary" @click="draft = JSON.stringify(inputs, null, 2)">复制当前输入到编辑框</button>
      <label for="tool-input-json">输入 JSON</label>
      <textarea id="tool-input-json" v-model="draft" rows="7" spellcheck="false"></textarea>
      <div class="actions">
        <button type="button" @click="applyJson">应用 JSON</button>
        <button type="button" class="secondary" :disabled="busy" @click="storage('delete')">清除保存的输入</button>
      </div>
    </details>
    <p role="status">{{ message }}</p>
  </section>
  <section class="tool-output" aria-labelledby="output-heading">
    <h2 id="output-heading">结果</h2>
    <p v-if="errorText" role="alert" class="error">{{ errorText }}</p>
    <template v-if="result.ok && view">
      <dl v-if="view.facts.length">
        <template v-for="[label, value] in view.facts" :key="label">
          <dt>{{ label }}</dt>
          <dd>{{ value }}</dd>
        </template>
      </dl>
      <ul v-if="result.warnings.length">
        <li v-for="(warning, index) in result.warnings" :key="index">{{ typeof warning === 'string' ? warning : warning.message }}</li>
      </ul>
      <div v-for="(table, index) in view.tables" :key="table.title" class="table-wrap" tabindex="0"
        role="region" :aria-labelledby="'tool-table-' + index">
        <table>
          <caption :id="'tool-table-' + index">{{ table.title }}</caption>
          <thead><tr><th v-for="(header, i) in table.headers" :key="i" scope="col">{{ header }}</th></tr></thead>
          <tbody>
            <tr v-for="(row, rowIndex) in table.rows" :key="rowIndex">
              <th scope="row">{{ row[0] }}</th>
              <td v-for="(cell, i) in row.slice(1)" :key="i">{{ cell }}</td>
            </tr>
            <tr v-if="!table.rows.length"><td :colspan="table.headers.length">暂无记录</td></tr>
          </tbody>
        </table>
      </div>
    </template>
    <div class="actions">
      <button type="button" :disabled="!result.ok" @click="downloadJson(result, tool.id + '-result.json')">导出结果 JSON</button>
    </div>
    <details>
      <summary>结构化结果</summary>
      <pre data-testid="result">{{ resultJson }}</pre>
    </details>
  </section>
</template>
