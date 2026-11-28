<script setup lang="ts">
import { computed, useId } from 'vue';
import type { replay } from '../../engine/playbook.ts';
import type { Playbook } from '../../playbooks/registry.ts';
import { viewEvmResult, type EvmResult } from '../lib/evm-result-view.ts';
import { viewFormResult, viewToolResult } from '../lib/tool-result-view.ts';
import ResultDetails from './ResultDetails.vue';

const props = defineProps<{ document: ReturnType<typeof replay>['documents'][number]; playbook: Playbook }>();
const id = useId();
const sections = computed(() => Object.entries(props.document.fields).map(([stepId, fields]) => {
  const step = props.playbook.steps.find(entry => entry.id === stepId)!;
  const title = step.title;
  if (step.toolId === 'evm-calculator') {
    const result = viewEvmResult(fields as EvmResult);
    return {
      title,
      view: { facts: result.facts.map(({ label, value }): [string, string] => [label, value]), tables: [] },
      notes: [result.forecast, result.assumption, ...result.warnings].filter(Boolean),
    };
  }
  if (step.toolId) {
    const result = fields as { metrics: object; inputs: unknown; warnings: { message: string }[] };
    return { title, view: viewToolResult(step.toolId, result.metrics, result.inputs), notes: result.warnings.map(warning => warning.message) };
  }
  return { title, view: viewFormResult(fields as Record<string, unknown>), notes: [] };
}));
</script>

<template>
  <article class="deliverable" :aria-labelledby="id">
    <h4 :id="id">{{ document.title }}</h4>
    <section v-for="(section, index) in sections" :key="section.title" :aria-labelledby="id + '-section-' + index">
      <h5 :id="id + '-section-' + index">{{ section.title }}</h5>
      <ResultDetails :view="section.view" />
      <ul v-if="section.notes.length" class="pm-note">
        <li v-for="note in section.notes" :key="note">{{ note }}</li>
      </ul>
    </section>
    <details>
      <summary>结构化数据（JSON）</summary>
      <pre>{{ JSON.stringify(document.fields, null, 2) }}</pre>
    </details>
  </article>
</template>

<style scoped>
.deliverable { padding-block: 1rem; border-top: 1px solid var(--pm-line); }
.deliverable h4 { font-size: 1.35rem; color: var(--pm-accent); }
.deliverable h5 { font-size: 1rem; }
.deliverable > section { margin-block: 1rem 1.35rem; }
.deliverable details { border-top: 1px solid var(--pm-line); }
</style>
