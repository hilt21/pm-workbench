<script setup lang="ts">
import { computed, nextTick } from 'vue';
import { emptyValue, fieldLabels, valueLabels } from '../lib/tool-fields.ts';
import type { FieldIssue, InputShape } from '../lib/tool-fields.ts';

const props = defineProps<{ shape: InputShape; value: unknown; label: string; fieldId: string; root?: boolean; issue?: FieldIssue }>();
const emit = defineEmits<{ update: [value: unknown] }>();
const rows = computed(() => Array.isArray(props.value) ? props.value : []);
const fields = computed(() => props.value && typeof props.value === 'object' && !Array.isArray(props.value)
  ? props.value as Record<string, unknown> : {});
const localIssue = computed(() => props.issue?.path.length === 0 ? props.issue.message : undefined);

function childIssue(key: string | number) {
  return props.issue?.path[0] === key ? { ...props.issue, path: props.issue.path.slice(1) } : undefined;
}

function changeRow(index: number, value: unknown) {
  emit('update', rows.value.map((row, position) => position === index ? value : row));
}

async function append() {
  const index = rows.value.length;
  emit('update', [...rows.value, emptyValue(props.shape.items!)]);
  await nextTick();
  document.getElementById(props.fieldId + '-item-' + index)?.querySelector<HTMLElement>('input, select')?.focus();
}

function numericValue(event: Event) {
  const input = event.target as HTMLInputElement;
  emit('update', input.value === '' ? undefined : input.valueAsNumber);
}
</script>

<template>
  <div v-if="shape.properties" class="tool-field-grid" :class="{ 'tool-field-root': root }">
    <ToolFields v-for="(field, key) in shape.properties" :key="key" :field-id="fieldId + '-' + key"
      :shape="field" :label="fieldLabels[key] ?? key" :value="fields[key]" :issue="childIssue(key)"
      :class="{ 'tool-field-wide': field.type === 'array' }"
      @update="emit('update', { ...fields, [key]: $event })" />
  </div>
  <fieldset v-else-if="shape.items" class="tool-field-array" :aria-describedby="localIssue ? fieldId + '-issue' : undefined">
    <legend>{{ label }}</legend>
    <div v-for="(row, index) in rows" :id="fieldId + '-item-' + index" :key="index" class="tool-field-row">
      <ToolFields :shape="shape.items" :value="row" :label="label + ' ' + (index + 1)" :field-id="fieldId + '-' + index" :issue="childIssue(index)"
        @update="changeRow(index, $event)" />
      <button v-if="rows.length > (shape.minItems ?? 0)" type="button" class="secondary"
        @click="emit('update', rows.filter((_, position) => position !== index))">移除 {{ label }} {{ index + 1 }}</button>
    </div>
    <button v-if="rows.length < (shape.maxItems ?? Infinity)" type="button" class="secondary" @click="append">添加 {{ label }}</button>
    <p v-if="localIssue" :id="fieldId + '-issue'" class="pm-error field-issue">{{ localIssue }}</p>
  </fieldset>
  <div v-else class="tool-field">
    <label :for="fieldId">{{ label }}</label>
    <select v-if="shape.enum" :id="fieldId" :value="value"
      :aria-invalid="localIssue ? 'true' : undefined" :aria-describedby="localIssue ? fieldId + '-issue' : undefined"
      @change="emit('update', ($event.target as HTMLSelectElement).value)">
      <option v-for="option in shape.enum" :key="option" :value="option">{{ valueLabels[option] ?? option }}</option>
    </select>
    <input v-else-if="shape.type === 'number' || shape.type === 'integer'" :id="fieldId" type="number"
      :min="shape.minimum" :max="shape.maximum" :step="shape.type === 'integer' ? 1 : 'any'"
      :aria-invalid="localIssue ? 'true' : undefined" :aria-describedby="localIssue ? fieldId + '-issue' : undefined"
      :value="value" inputmode="decimal" autocomplete="off" @input="numericValue" />
    <textarea v-else-if="(shape.maxLength ?? 0) >= 1000" :id="fieldId" :value="value" rows="3"
      :aria-invalid="localIssue ? 'true' : undefined" :aria-describedby="localIssue ? fieldId + '-issue' : undefined"
      :maxlength="shape.maxLength" @input="emit('update', ($event.target as HTMLTextAreaElement).value)" />
    <input v-else :id="fieldId" :value="value" autocomplete="off"
      :aria-invalid="localIssue ? 'true' : undefined" :aria-describedby="localIssue ? fieldId + '-issue' : undefined"
      @input="emit('update', ($event.target as HTMLInputElement).value)" />
    <p v-if="localIssue" :id="fieldId + '-issue'" class="pm-error field-issue">{{ localIssue }}</p>
  </div>
</template>

<style scoped>
.tool-field-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .75rem; min-width: 0; }
.tool-field-wide, .tool-field-array { grid-column: 1 / -1; }
.tool-field-array { min-inline-size: 0; padding: .45rem .65rem .75rem; border: 1px solid var(--pm-line); border-radius: var(--pm-radius); }
.tool-field-array legend { padding-inline: .3rem; font-size: .95rem; font-weight: 650; }
.tool-field-row { border-bottom: 1px solid var(--pm-line); padding: .6rem 0; }
.tool-field-row:last-of-type { margin-bottom: .6rem; }
.tool-field-row button { margin-top: .45rem; }
.tool-field { display: grid; gap: .25rem; min-width: 0; align-content: start; }
.field-issue { font-size: .88rem; line-height: 1.45; margin: 0; }
</style>
