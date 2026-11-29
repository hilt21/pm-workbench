<script setup lang="ts">
import { useId } from 'vue';
import type { ResultView } from '../lib/tool-result-view.ts';

defineProps<{ view: ResultView }>();
const id = useId();
</script>

<template>
  <dl v-if="view.facts.length" class="result-facts">
    <div v-for="[label, value] in view.facts" :key="label">
      <dt>{{ label }}</dt>
      <dd>{{ value }}</dd>
    </div>
  </dl>
  <div v-for="(table, index) in view.tables" :key="table.title" class="table-wrap" tabindex="0"
    role="region" :aria-labelledby="id + '-' + index">
    <table>
      <caption :id="id + '-' + index">{{ table.title }}</caption>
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

<style scoped>
.result-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: 0 1.25rem; border-top: 1px solid var(--pm-line); }
.result-facts > div { padding-block: .6rem; border-bottom: 1px solid var(--pm-line); }
.result-facts dt { font-size: .87rem; color: var(--pm-muted); }
.result-facts dd { margin: .15rem 0 0; font-weight: 600; font-variant-numeric: tabular-nums; }
.result-facts dd { white-space: pre-wrap; }
:deep(td), :deep(th) { min-width: 3.6rem; }
</style>
