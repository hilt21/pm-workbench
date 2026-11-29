<script setup lang="ts">
import { computed, ref } from 'vue';
import sample from '../../fixtures/evm-01.json';
import { EvmInputSchema, runEvm } from '../../schemas/evm.ts';
import { downloadJson } from '../lib/download-json.ts';
import { viewEvmResult } from '../lib/evm-result-view.ts';

const fields = [
  ['pv', 'PV 计划价值'],
  ['ev', 'EV 挣值'],
  ['ac', 'AC 实际成本'],
  ['bac', 'BAC 完工预算'],
] as const;
type Field = typeof fields[number][0] | 'unit';

const example = {
  pv: String(sample.pv), ev: String(sample.ev), ac: String(sample.ac),
  bac: String(sample.bac), unit: sample.unit,
};
const values = ref({ ...example });

function parseAmount(input: string) {
  const text = input.trim();
  if (text === '') return undefined;
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) ? Number(text) : NaN;
}

const input = computed(() => ({
  ...Object.fromEntries(fields.map(([id]) => [id, parseAmount(values.value[id])])),
  unit: values.value.unit,
}));
const result = computed(() => runEvm(input.value));
const view = computed(() => result.value.ok ? viewEvmResult(result.value) : null);
const resultJson = computed(() => JSON.stringify(result.value, null, 2));
const fieldErrors = computed<Partial<Record<Field, string>>>(() => {
  if (result.value.ok) return {};
  if (result.value.validation.code === 'BASELINE_MISMATCH') {
    return { bac: 'PV 和 EV 均不得超过 BAC。请核对获批基准。' };
  }
  const parsed = EvmInputSchema.safeParse(input.value);
  if (parsed.success) return {};
  return Object.fromEntries(parsed.error.issues.map(({ path }) => {
    const field = path[0] as Field;
    const message = field === 'unit' ? '请输入金额单位，例如万元。'
      : values.value[field].trim() ? '请输入大于或等于 0 的有限数字。' : '请输入金额。';
    return [field, message];
  }));
});
</script>

<template>
  <div class="pm-split">
    <section class="pm-panel" aria-labelledby="evm-input">
      <h2 id="evm-input">输入项目数据</h2>
      <p class="pm-muted">已载入示例。可直接修改，刷新页面会恢复示例。</p>
      <form class="evm-input-grid" novalidate @submit.prevent>
        <div v-for="[id, label] in fields" :key="id" class="evm-field">
          <label :for="id">{{ label }}</label>
          <input :id="id" v-model="values[id]" inputmode="decimal" autocomplete="off"
            :aria-invalid="fieldErrors[id] ? 'true' : undefined"
            :aria-describedby="fieldErrors[id] ? id + '-error' : undefined" />
          <p v-if="fieldErrors[id]" :id="id + '-error'" class="pm-error field-error">{{ fieldErrors[id] }}</p>
        </div>
        <div class="evm-field">
          <label for="unit">金额单位</label>
          <input id="unit" v-model="values.unit" autocomplete="off"
            :aria-invalid="fieldErrors.unit ? 'true' : undefined"
            :aria-describedby="fieldErrors.unit ? 'unit-error' : undefined" />
          <p v-if="fieldErrors.unit" id="unit-error" class="pm-error field-error">{{ fieldErrors.unit }}</p>
        </div>
      </form>
      <div class="actions">
        <button class="secondary" type="button" @click="values = { ...example }">恢复示例</button>
      </div>
    </section>
    <section class="pm-panel" aria-labelledby="evm-result">
      <h2 id="evm-result">成本与进度结果</h2>
      <div aria-live="polite">
        <template v-if="view">
          <dl class="evm-summary">
            <dt>{{ view.facts.at(-1)!.label }}</dt>
            <dd>{{ view.facts.at(-1)!.value }}</dd>
          </dl>
          <p v-if="view.forecast" class="forecast">{{ view.forecast }}</p>
          <dl class="evm-metrics">
            <div v-for="metric in view.facts.slice(0, -1)" :key="metric.key">
              <dt>{{ metric.label }}</dt>
              <dd>{{ metric.value }}</dd>
            </div>
          </dl>
          <p class="pm-muted">{{ view.assumption }}</p>
          <ul v-if="view.warnings.length" class="evm-warnings">
            <li v-for="warning in view.warnings" :key="warning">{{ warning }}</li>
          </ul>
        </template>
        <p v-else class="pm-error pm-note" role="alert">
          {{ Object.keys(fieldErrors).length ? '请修正标出的字段。' : '数值超出计算范围，请检查输入的金额和单位。' }}
        </p>
      </div>
      <div class="actions">
        <button type="button" :disabled="!result.ok" @click="downloadJson(result, 'evm-result.json')">导出结果 JSON</button>
      </div>
      <details>
        <summary>结构化结果</summary>
        <pre data-testid="result">{{ resultJson }}</pre>
      </details>
    </section>
  </div>
</template>

<style scoped>
.evm-input-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem; margin-block: 1.15rem; }
.evm-field { display: grid; align-content: start; gap: .25rem; min-width: 0; }
.evm-field input { font-variant-numeric: tabular-nums; }
.evm-field .field-error { margin: 0; line-height: 1.45; font-size: .88rem; }
.evm-summary { padding: .85rem 1rem; margin-block: .75rem .4rem; border-radius: var(--pm-radius); background: var(--pm-accent-soft); }
.evm-summary dt { font-size: .94rem; color: var(--pm-muted); }
.evm-summary dd { margin: 0; font-size: clamp(1.75rem, 3.15vw, 2.55rem); font-weight: 670; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
.forecast { font-weight: 630; }
.evm-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); margin-block: .9rem; border-top: 1px solid var(--pm-line); }
.evm-metrics div { padding: .65rem .4rem .65rem 0; border-bottom: 1px solid var(--pm-line); }
.evm-metrics dt { color: var(--pm-muted); font-size: .87rem; }
.evm-metrics dd { margin: 0; font-size: 1.2rem; font-weight: 650; font-variant-numeric: tabular-nums; }
.evm-warnings { padding-block: .55rem; background: var(--pm-warn-soft); color: var(--pm-warn); }
@media (max-width: 23rem) {
  .evm-input-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
