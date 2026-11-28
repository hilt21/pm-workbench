<script setup lang="ts">
import {computed,ref} from 'vue';
import {runEvm} from '../../schemas/evm.ts';
const fields=[['pv','PV 计划价值'],['ev','EV 挣值'],['ac','AC 实际成本'],['bac','BAC 完工预算']] as const;
const values=ref({pv:'100',ev:'80',ac:'90',bac:'200',unit:'万元'});

function parseAmount(input: string) {
  const text = input.trim();
  if (text === '') return undefined;
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) ? Number(text) : NaN;
}

const result = computed(() => runEvm({
  ...Object.fromEntries(fields.map(([id]) => [id, parseAmount(values.value[id])])),
  unit: values.value.unit,
}));

const metricLabels = [
  ['cv', 'CV 成本偏差', true],
  ['sv', 'SV 进度偏差', true],
  ['cpi', 'CPI 成本绩效指数', false],
  ['spi', 'SPI 进度绩效指数', false],
  ['eac', 'EAC 预测完工成本', true],
  ['actualCostAtCompletion', 'AC 实际成本（完工情形）', true],
] as const;
const warningMessages: Record<string, string> = {
  ZERO_AC: 'AC 为 0，CPI 未定义。',
  ZERO_PV: 'PV 为 0，SPI 未定义。',
  REVIEW_BASELINE: 'PV 为 0 且 EV 大于 0，请核对基准和报告日期。',
  EAC_UNAVAILABLE: '当前 CPI 无法用于预测完工成本。',
};
const decimal = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const visibleMetrics = computed(() => {
  const outcome = result.value;
  if (!outcome.ok) return [];

  return metricLabels
    .filter(([key]) => key !== (outcome.completed ? 'eac' : 'actualCostAtCompletion'))
    .map(([key, label, hasUnit]) => {
      const amount = outcome.metrics[key];
      const unit = hasUnit ? ` ${outcome.inputs.unit}` : '';
      return { key, label, value: amount === null ? '未定义' : `${decimal.format(amount)}${unit}` };
    });
});

const resultJson = computed(() => JSON.stringify(result.value, null, 2));
function download() {
  const url = URL.createObjectURL(new Blob([resultJson.value], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'evm-result.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
</script>

<template>
  <form class="tool" @submit.prevent>
    <p>请使用同一范围、报告日期及获批基准。输入保留在当前页面内存中，刷新恢复示例。</p>
    <div class="inputs">
      <label v-for="[id, label] in fields" :key="id" :for="id">
        {{ label }}
        <input :id="id" v-model="values[id]" inputmode="decimal" autocomplete="off" />
      </label>
      <label for="unit">金额单位<input id="unit" v-model="values.unit" autocomplete="off" /></label>
    </div>
    <section aria-live="polite">
      <template v-if="result.ok">
        <dl>
          <template v-for="metric in visibleMetrics" :key="metric.key">
            <dt>{{ metric.label }}</dt>
            <dd>{{ metric.value }}</dd>
          </template>
        </dl>
        <p v-if="result.completed">请根据项目记录核实是否完工，以及最终成本。</p>
        <p v-else>条件性 EAC 假设未来成本效率等于当前 CPI。</p>
        <ul v-if="result.warnings.length">
          <li v-for="code in result.warnings" :key="code">{{ warningMessages[code] ?? code }}</li>
        </ul>
      </template>
      <p v-else role="alert">{{ result.validation.message }}</p>
    </section>
    <button type="button" @click="download">导出结果 JSON</button>
    <details>
      <summary>结构化结果</summary>
      <pre data-testid="result">{{ resultJson }}</pre>
    </details>
  </form>
</template>

<style scoped>
.tool { max-width: 48rem; margin: auto; }
.inputs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: 1rem; }
label { display: grid; gap: .3rem; }
input, button { font: inherit; padding: .65rem; max-width: 100%; box-sizing: border-box; }
button { cursor: pointer; margin-bottom: .5rem; }
dl { display: grid; grid-template-columns: 1fr 1fr; gap: .3rem; overflow-wrap: anywhere; }
dd { margin: 0; text-align: right; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; }
:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
</style>
