<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { OutlineSuppressedSequenceEdge } from '../aliya2_demo/types/script14'
import type { OutlineNodeLocation } from './outline'

defineProps<{
  records: OutlineSuppressedSequenceEdge[]
  nodeIndex: ReadonlyMap<string, OutlineNodeLocation>
}>()
const emit = defineEmits<{ select: [record: OutlineSuppressedSequenceEdge] }>()
const { t: translate } = useI18n()
</script>

<template>
  <details v-if="records.length" class="suppressed-edges">
    <summary>{{ translate('view.outline.suppressed.title', { count: records.length }) }}</summary>
    <p class="semantic-note">{{ translate('view.outline.suppressed.notice') }}</p>
    <ul>
      <li v-for="(record, index) in records" :key="record.edge.id + ':' + index">
        <button type="button" class="audit-link" @click="emit('select', record)">
          {{ translate('view.outline.suppressed.reason.' + record.reason) }} ·
          {{ nodeIndex.get(record.edge.source)?.node.data.label ?? record.edge.source }} →
          {{ nodeIndex.get(record.edge.target)?.node.data.label ?? record.edge.target }}
        </button>
        <small>{{ record.edge.id }}</small>
        <p>{{ record.message }}</p>
      </li>
    </ul>
  </details>
</template>

<style scoped>
.suppressed-edges {
  margin-top: 12px;
  font-size: 0.9rem;
}
summary {
  font-weight: 600;
  cursor: pointer;
}
ul {
  max-height: 320px;
  overflow-y: auto;
  margin: 8px 0 0;
  padding-left: 18px;
}
li {
  margin-bottom: 12px;
  overflow-wrap: anywhere;
}
li p {
  white-space: pre-wrap;
  margin-top: 4px;
}
small,
.semantic-note {
  color: var(--p-text-muted-color, #64748b);
}
small {
  display: block;
}
.semantic-note {
  margin-top: 8px;
  line-height: 1.5;
}
.audit-link {
  background: none;
  border: 0;
  padding: 0;
  color: var(--p-primary-color, #2563eb);
  text-align: left;
  cursor: pointer;
  font: inherit;
}
.audit-link:hover {
  text-decoration: underline;
}
</style>
