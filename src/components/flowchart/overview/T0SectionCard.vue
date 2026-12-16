<script setup lang="ts">
import { computed } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { useI18n } from 'vue-i18n'
import Tag from 'primevue/tag'
import type { OverviewSectionSummary } from '@/components/flowchart/aliya2_demo/types/script14_overview'
import type { ChatConfig_Channel } from '@/components/flowchart/aliya2_demo/types/script6'
import { useSiteSettingStore } from '@/stores/setting'
import { useOverviewStore } from '@/stores/overview'
import { localizedOverviewText } from './overview'

const props = defineProps<{
  data: {
    section: OverviewSectionSummary
    channels: ChatConfig_Channel
    dimmed: boolean
    traced: boolean
    selected: boolean
  }
}>()

const emit = defineEmits<{
  openSection: [sectionId: string]
  inspectSection: [section: OverviewSectionSummary]
}>()

const { t: translate } = useI18n()
const setting = useSiteSettingStore()
const store = useOverviewStore()

const sec = computed(() => props.data.section)
const titleText = computed(() => localizedOverviewText(sec.value.title, setting.l10nlang))
const isConsequential = computed(
  () =>
    sec.value.badges.routeForks > 0 ||
    sec.value.badges.outcomeFlagsSet > 0 ||
    sec.value.badges.majorForks > 0,
)
const isCosmeticOnly = computed(
  () => !isConsequential.value && sec.value.badges.cosmeticForks > 0,
)

function resolveChannelName(channelId: string): string {
  const ch = props.data.channels[channelId]
  const lang = setting.l10nlang === 'en-us' ? 'en-us' : 'zh-cn'
  return ch?.name[lang]?.trim() || ch?.name['zh-cn']?.trim() || channelId
}

const channelLabels = computed(() => sec.value.channelIds.slice(0, 3).map(resolveChannelName))
</script>

<template>
  <div
    class="t0-section-card"
    :class="{
      'is-hub': sec.kind === 'hub',
      'is-consequential': isConsequential,
      'is-cosmetic': isCosmeticOnly,
      'is-dimmed': data.dimmed,
      'is-traced': data.traced,
      'is-selected': data.selected,
    }"
    @mouseenter="store.hoveredSectionId = sec.id"
    @mouseleave="store.hoveredSectionId = null"
    @click.stop="emit('openSection', sec.id)"
  >
    <Handle id="in" type="target" :position="Position.Left" :connectable="false" />
    <Handle id="out" type="source" :position="Position.Right" :connectable="false" />

    <div class="card-top">
      <span v-if="sec.kind === 'hub'" class="hub-pill">
        ⇄ {{ translate('view.overview.hubBadge') }}
      </span>
      <div v-else class="channel-tags">
        <Tag
          v-for="ch in channelLabels"
          :key="ch"
          severity="info"
          class="ch-tag"
          :value="ch"
        />
      </div>
      <button
        type="button"
        class="info-btn nodrag nopan"
        :title="translate('view.overview.inspector.title')"
        @click.stop="emit('inspectSection', sec)"
      >
        <i class="pi pi-info-circle" aria-hidden="true" />
      </button>
    </div>

    <div class="card-title" :title="titleText">{{ titleText }}</div>

    <div v-if="sec.kind === 'hub' && sec.hubMembers?.length" class="hub-members">
      <div v-for="member in sec.hubMembers" :key="member.id" class="hub-member-item">
        <span class="hub-member-title">
          {{ localizedOverviewText(member.title, setting.l10nlang) }}
        </span>
        <small>{{ member.beats }}B</small>
      </div>
    </div>

    <div class="card-badges">
      <span v-if="sec.badges.routeForks" class="badge badge-route">
        🔀 {{ translate('view.overview.badge.routeForks', { count: sec.badges.routeForks }) }}
      </span>
      <span v-if="sec.badges.majorForks" class="badge badge-major">
        🔀 {{ translate('view.overview.badge.majorForks', { count: sec.badges.majorForks }) }}
      </span>
      <span
        v-if="!sec.badges.routeForks && !sec.badges.majorForks && sec.badges.cosmeticForks"
        class="badge badge-muted"
      >
        {{ translate('view.overview.badge.minorChoices', { count: sec.badges.cosmeticForks }) }}
      </span>
      <span v-if="sec.badges.outcomeFlagsSet" class="badge badge-flag">
        🚩 {{ sec.badges.outcomeFlagsSet }}
      </span>
      <span v-if="sec.badges.gatesChecked" class="badge badge-gate">
        ❓ {{ sec.badges.gatesChecked }}
      </span>
      <span v-if="sec.badges.waitMinutes" class="badge badge-time">
        ⏱ {{ translate('view.overview.badge.waitMinutes', { minutes: sec.badges.waitMinutes }) }}
      </span>
      <span v-if="sec.badges.endings" class="badge badge-end">
        🏁 {{ sec.badges.endings }}
      </span>
      <span
        v-else-if="sec.kind === 'hub'"
        class="badge badge-muted"
      >
        ⛓ {{ translate('view.overview.hubMutuallyGated') }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.t0-section-card {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 10px 12px;
  box-sizing: border-box;
  border-radius: 10px;
  border: 1.5px solid var(--p-content-border-color, #cbd5e1);
  border-left-width: 4px;
  border-left-color: #3b82f6;
  background: var(--p-content-background, #fff);
  color: var(--p-text-color, #1e293b);
  cursor: pointer;
  transition:
    opacity 0.15s ease,
    box-shadow 0.15s ease,
    transform 0.12s ease;
  box-shadow: 0 2px 8px #0000000d;
}
.t0-section-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px #00000018;
}
.is-consequential {
  border-color: color-mix(in srgb, #dc2626 55%, var(--p-content-border-color, #cbd5e1));
  border-left-width: 5px;
  border-left-color: #dc2626;
}
.is-cosmetic {
  border-style: dashed;
  border-left-style: solid;
  border-left-color: #94a3b8;
}
.is-hub {
  border-radius: 14px;
  border: 2px solid #0ea5e9;
  background: color-mix(in srgb, #0ea5e9 6%, var(--p-content-background, #fff));
}
.is-dimmed {
  opacity: 0.28;
}
.is-traced {
  box-shadow: 0 0 0 3px #f59e0b;
}
.is-selected {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-primary-color, #2563eb) 45%, transparent);
}
.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.channel-tags {
  display: flex;
  flex-wrap: nowrap;
  gap: 4px;
  overflow: hidden;
}
.ch-tag {
  padding: 1px 6px;
  font-size: 9px;
  line-height: 13px;
}
.hub-pill {
  font-size: 10px;
  font-weight: 700;
  color: #0284c7;
}
.p-dark .hub-pill {
  color: #38bdf8;
}
.info-btn {
  border: 0;
  background: none;
  color: var(--p-text-muted-color, #64748b);
  cursor: pointer;
  padding: 2px;
  font-size: 13px;
}
.info-btn:hover {
  color: var(--p-primary-color, #2563eb);
}
.card-title {
  margin-top: 5px;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.hub-members {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 5px 7px;
  border-radius: 7px;
  background: color-mix(in srgb, #0ea5e9 10%, var(--p-content-background, #fff));
}
.hub-member-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
}
.hub-member-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}
.hub-member-item small {
  color: var(--p-text-muted-color, #64748b);
  font-size: 9.5px;
}
.card-badges {
  margin-top: auto;
  padding-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 1px 5px;
  border-radius: 5px;
  font-size: 9.5px;
  font-weight: 600;
  background: color-mix(in srgb, #64748b 12%, var(--p-content-background, #fff));
}
.badge-route {
  background: color-mix(in srgb, #db2777 15%, var(--p-content-background, #fff));
  color: #be185d;
}
.p-dark .badge-route {
  color: #f9a8d4;
}
.badge-major {
  background: color-mix(in srgb, #8b5cf6 15%, var(--p-content-background, #fff));
  color: #6d28d9;
}
.p-dark .badge-major {
  color: #c4b5fd;
}
.badge-flag {
  background: color-mix(in srgb, #dc2626 15%, var(--p-content-background, #fff));
  color: #b91c1c;
}
.p-dark .badge-flag {
  color: #fca5a5;
}
.badge-gate {
  background: color-mix(in srgb, #eab308 18%, var(--p-content-background, #fff));
  color: #a16207;
}
.p-dark .badge-gate {
  color: #fde047;
}
.badge-end {
  background: color-mix(in srgb, #ef4444 15%, var(--p-content-background, #fff));
  color: #b91c1c;
}
.badge-muted {
  color: var(--p-text-muted-color, #64748b);
}
</style>
