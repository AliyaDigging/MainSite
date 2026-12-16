<script setup lang="ts">
import { computed } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { useI18n } from 'vue-i18n'
import type { OverviewBeat } from '@/components/flowchart/aliya2_demo/types/script14_overview'
import type { ChatConfig_Channel } from '@/components/flowchart/aliya2_demo/types/script6'
import { useSiteSettingStore } from '@/stores/setting'
import { overviewBeatColors } from './overview'
import OverviewFlagChip from './OverviewFlagChip.vue'

const props = defineProps<{
  data: {
    beat: OverviewBeat
    channels: ChatConfig_Channel
    dimmed: boolean
    traced: boolean
    selected: boolean
  }
}>()

const emit = defineEmits<{
  selectBeat: [beat: OverviewBeat]
  expandBeat: [beatId: string]
  selectFlag: [flagName: string]
}>()

const { t: translate } = useI18n()
const setting = useSiteSettingStore()
const beat = computed(() => props.data.beat)

const accentColor = computed(() => {
  if (beat.value.kind === 'fork') {
    return beat.value.forkClass === 'route'
      ? overviewBeatColors.routeFork
      : overviewBeatColors.majorFork
  }
  if (beat.value.kind === 'gate') return overviewBeatColors.gate
  if (beat.value.kind === 'ending') return overviewBeatColors.ending
  return overviewBeatColors.story
})

const kindLabel = computed(() => {
  if (beat.value.kind === 'fork') {
    if (beat.value.forkClass === 'route') return translate('view.overview.beat.routeFork')
    if (beat.value.forkClass === 'divergent') return translate('view.overview.beat.divergentFork')
    return translate('view.overview.beat.consequentialFork')
  }
  return translate('view.overview.beat.' + beat.value.kind)
})

const channelLabel = computed(() => {
  const cid = beat.value.channelId
  if (!cid) return ''
  const ch = props.data.channels[cid]
  const lang = setting.l10nlang === 'en-us' ? 'en-us' : 'zh-cn'
  return ch?.name[lang]?.trim() || ch?.name['zh-cn']?.trim() || cid
})

const visibleFlagsSet = computed(() => {
  // Show outcome flags + unique gate flags (cap to 2 on card so card never overflows)
  const unique = new Map<string, OverviewBeat['badges']['flagsSet'][number]>()
  for (const f of beat.value.badges.flagsSet) {
    if (!unique.has(f.varName) || f.kind === 'outcome') unique.set(f.varName, f)
  }
  return [...unique.values()]
    .sort((a, b) => (a.kind === 'outcome' ? -1 : 1) - (b.kind === 'outcome' ? -1 : 1))
    .slice(0, 2)
})

const visibleFlagsChecked = computed(() => {
  const unique = new Map<string, OverviewBeat['badges']['flagsChecked'][number]>()
  for (const f of beat.value.badges.flagsChecked) {
    if (f.checkKind === 'wait' && f.kind === 'gate') continue
    if (!unique.has(f.varName)) unique.set(f.varName, f)
  }
  return [...unique.values()].slice(0, 2)
})

const captionText = computed(() => {
  if (beat.value.kind === 'fork') {
    if (beat.value.forkClass === 'divergent') return translate('view.overview.divergentNotice')
    if (beat.value.reconvergesAtLabel) {
      return translate('view.overview.reconvergesAt', { target: beat.value.reconvergesAtLabel })
    }
  }
  if (beat.value.badges.waits.length) {
    return translate('view.overview.waitsFor', {
      condition: beat.value.badges.waits[0].condition,
    })
  }
  return beat.value.summary
})
</script>

<template>
  <div
    class="t1-beat-node"
    :class="[
      `beat-${beat.kind}`,
      beat.forkClass ? `fork-${beat.forkClass}` : '',
      {
        'is-dimmed': data.dimmed,
        'is-traced': data.traced,
        'is-selected': data.selected,
      },
    ]"
    :style="{ '--beat-accent': accentColor }"
    @click.stop="emit('selectBeat', beat)"
  >
    <Handle id="top" type="target" :position="Position.Top" :connectable="false" />
    <Handle id="bottom" type="source" :position="Position.Bottom" :connectable="false" />
    <Handle id="left" type="target" :position="Position.Left" :connectable="false" />
    <Handle id="right" type="source" :position="Position.Right" :connectable="false" />

    <div class="beat-head">
      <span class="beat-kind">
        <span v-if="beat.kind === 'fork'" aria-hidden="true">◆ </span>
        <span v-else-if="beat.kind === 'gate'" aria-hidden="true">⬡ </span>
        <span v-else-if="beat.kind === 'ending'" aria-hidden="true">🏁 </span>
        {{ kindLabel }}
      </span>

      <div class="head-right">
        <span v-if="beat.badges.waitMinutes" class="mini-pill time-pill">
          ⏱ {{ beat.badges.waitMinutes }}m
        </span>
        <button
          type="button"
          class="expand-btn nodrag nopan"
          :title="translate('view.overview.expandBeat', { count: beat.memberNodeIds.length })"
          @click.stop="emit('expandBeat', beat.id)"
        >
          <i class="pi pi-sitemap" aria-hidden="true" />
          <span>{{ beat.memberNodeIds.length }}</span>
        </button>
      </div>
    </div>

    <div class="beat-label" :title="beat.label">{{ beat.label }}</div>

    <div class="beat-caption" :title="captionText">{{ captionText }}</div>

    <div class="beat-footer">
      <div class="chip-row">
        <OverviewFlagChip
          v-for="f in visibleFlagsSet"
          :key="'set:' + f.varName"
          :name="f.varName"
          :kind="f.kind"
          mode="set"
          @select-flag="emit('selectFlag', $event)"
        />
        <OverviewFlagChip
          v-for="f in visibleFlagsChecked"
          :key="'chk:' + f.varName"
          :name="f.varName"
          :kind="f.kind"
          mode="check"
          @select-flag="emit('selectFlag', $event)"
        />
        <span v-if="beat.badges.minorChoices" class="mini-pill muted-pill">
          {{ translate('view.overview.badge.minorChoices', { count: beat.badges.minorChoices }) }}
        </span>
        <span v-else-if="beat.endingKind === 'waitForever'" class="mini-pill muted-pill">
          ⏳ {{ translate('view.overview.badge.waitForever') }}
        </span>
      </div>
      <span v-if="channelLabel" class="channel-chip" :title="channelLabel">
        {{ channelLabel }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.t1-beat-node {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 8px 10px;
  box-sizing: border-box;
  border-radius: 9px;
  border: 1.5px solid var(--beat-accent);
  border-left-width: 4px;
  background: var(--p-content-background, #fff);
  color: var(--p-text-color, #1e293b);
  cursor: pointer;
  transition:
    opacity 0.15s ease,
    box-shadow 0.15s ease;
  box-shadow: 0 2px 6px #0000000c;
}
.beat-fork {
  border-width: 2px;
  border-left-width: 5px;
  background: color-mix(in srgb, var(--beat-accent) 6%, var(--p-content-background, #fff));
}
.fork-route {
  border-width: 2.5px;
  border-left-width: 6px;
}
.beat-gate {
  border-width: 2px;
  border-radius: 14px;
  background: color-mix(in srgb, #eab308 8%, var(--p-content-background, #fff));
}
.beat-ending {
  border-width: 2px;
  background: color-mix(in srgb, #ef4444 7%, var(--p-content-background, #fff));
}
.is-dimmed {
  opacity: 0.25;
}
.is-traced {
  box-shadow: 0 0 0 3px #f59e0b;
}
.is-selected {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--beat-accent) 45%, transparent);
}
.beat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.beat-kind {
  font-size: 10px;
  font-weight: 700;
  color: var(--beat-accent);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.head-right {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
.expand-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 5px;
  border-radius: 5px;
  border: 1px solid var(--p-content-border-color, #cbd5e1);
  background: var(--p-content-background, #fff);
  color: var(--p-text-muted-color, #64748b);
  font-size: 9.5px;
  font-weight: 600;
  cursor: pointer;
}
.expand-btn:hover {
  color: var(--p-primary-color, #2563eb);
  border-color: var(--p-primary-color, #2563eb);
}
.beat-label {
  margin-top: 3px;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 16px;
  max-height: 32px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.beat-caption {
  margin-top: 2px;
  font-size: 10px;
  line-height: 13px;
  color: var(--p-text-muted-color, #64748b);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.beat-footer {
  margin-top: auto;
  padding-top: 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.chip-row {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
}
.mini-pill {
  font-size: 9.5px;
  font-weight: 600;
  padding: 0 5px;
  border-radius: 4px;
  white-space: nowrap;
}
.time-pill {
  background: color-mix(in srgb, #db2777 12%, transparent);
  color: #be185d;
}
.p-dark .time-pill {
  color: #f9a8d4;
}
.muted-pill {
  color: var(--p-text-muted-color, #64748b);
  background: color-mix(in srgb, #64748b 12%, transparent);
}
.channel-chip {
  flex-shrink: 0;
  max-width: 72px;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 9px;
  font-weight: 600;
  background: color-mix(in srgb, #3b82f6 12%, transparent);
  color: #1d4ed8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.p-dark .channel-chip {
  color: #93c5fd;
}
.t1-beat-node :deep(.vue-flow__handle) {
  width: 6px;
  height: 6px;
  border: 1px solid var(--p-content-background, #fff);
  background: var(--beat-accent);
}
</style>
