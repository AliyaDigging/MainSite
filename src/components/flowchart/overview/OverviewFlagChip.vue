<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { OverviewFlagKind } from '@/components/flowchart/aliya2_demo/types/script14_overview'
import { useOverviewStore } from '@/stores/overview'

const props = defineProps<{
  name: string
  kind: OverviewFlagKind
  mode?: 'set' | 'check' | 'neutral'
}>()

const emit = defineEmits<{
  selectFlag: [flagName: string]
}>()

const { t: translate } = useI18n()
const store = useOverviewStore()

const shortName = computed(() => props.name.split('.').pop() ?? props.name)
const isActive = computed(() => store.effectiveFlagTrace === props.name)
const icon = computed(() => {
  if (props.kind === 'external') return '❔'
  if (props.kind === 'outcome') return '🚩'
  return '⛓'
})
const titleText = computed(() => {
  const base = `${props.name} (${translate('view.overview.inspector.flagKind.' + props.kind)})`
  return props.kind === 'external'
    ? `${base} — ${translate('view.overview.externalFlagHint')}`
    : base
})

function onClick(event: MouseEvent) {
  event.stopPropagation()
  store.toggleTracedFlag(props.name)
  emit('selectFlag', props.name)
}
</script>

<template>
  <button
    type="button"
    class="flag-chip nodrag nopan"
    :class="[`kind-${kind}`, `mode-${mode ?? 'neutral'}`, { 'is-active': isActive }]"
    :title="titleText"
    @mouseenter="store.hoveredFlagName = name"
    @mouseleave="store.hoveredFlagName = null"
    @click="onClick"
  >
    <span class="chip-icon" aria-hidden="true">{{ icon }}</span>
    <span class="chip-prefix" v-if="mode === 'set'">+</span>
    <span class="chip-prefix" v-else-if="mode === 'check'">?</span>
    <span class="chip-name">{{ shortName }}</span>
  </button>
</template>

<style scoped>
.flag-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10px;
  line-height: 15px;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: pointer;
  transition:
    transform 0.12s ease,
    box-shadow 0.12s ease;
  max-width: 145px;
}
.flag-chip:hover {
  transform: translateY(-1px);
}
.kind-outcome {
  background: color-mix(in srgb, #dc2626 13%, var(--p-content-background, #fff));
  color: #b91c1c;
  border-color: color-mix(in srgb, #dc2626 42%, transparent);
}
.p-dark .kind-outcome {
  color: #fca5a5;
}
.kind-external {
  background: color-mix(in srgb, #64748b 14%, var(--p-content-background, #fff));
  color: var(--p-text-muted-color, #475569);
  border-color: color-mix(in srgb, #64748b 40%, transparent);
  border-style: dashed;
}
.kind-gate {
  background: color-mix(in srgb, #d97706 13%, var(--p-content-background, #fff));
  color: #b45309;
  border-color: color-mix(in srgb, #d97706 40%, transparent);
}
.p-dark .kind-gate {
  color: #fcd34d;
}
.is-active {
  box-shadow: 0 0 0 2px #f59e0b;
  transform: scale(1.04);
}
.chip-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
