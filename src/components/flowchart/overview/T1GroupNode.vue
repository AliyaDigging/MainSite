<script setup lang="ts">
import { computed } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { useI18n } from 'vue-i18n'
import type {
  OverviewFlagEntry,
  OverviewRouteBox,
  OverviewSwimGroup,
} from '@/components/flowchart/aliya2_demo/types/script14_overview'
import { useSiteSettingStore } from '@/stores/setting'
import { localizedOverviewText } from './overview'
import OverviewFlagChip from './OverviewFlagChip.vue'

const props = defineProps<{
  data:
    | {
        groupKind: 'swim'
        swim: OverviewSwimGroup
      }
    | {
        groupKind: 'route'
        route: OverviewRouteBox
        collapsed: boolean
        ledgerMap: ReadonlyMap<string, OverviewFlagEntry>
      }
}>()

const emit = defineEmits<{
  toggleRouteCollapse: [routeBoxId: string]
  selectFlag: [flagName: string]
}>()

const { t: translate } = useI18n()
const setting = useSiteSettingStore()

const swimTitle = computed(() =>
  props.data.groupKind === 'swim'
    ? localizedOverviewText(props.data.swim.title, setting.l10nlang)
    : '',
)
</script>

<template>
  <div v-if="data.groupKind === 'swim'" class="swim-group-box">
    <div class="swim-header">
      <span class="swim-title">{{ swimTitle }}</span>
      <small>{{ data.swim.memberBeatIds.length }} beats</small>
    </div>
  </div>

  <div v-else-if="!data.collapsed" class="route-group-box">
    <div class="route-header">
      <div class="route-title-wrap">
        <span class="route-title" :title="data.route.label">{{ data.route.label }}</span>
        <div class="route-chips">
          <OverviewFlagChip
            v-for="flagName in data.route.flagsSet"
            :key="flagName"
            :name="flagName"
            :kind="data.ledgerMap.get(flagName)?.kind ?? 'outcome'"
            mode="set"
            @select-flag="emit('selectFlag', $event)"
          />
          <span v-if="data.route.waitMinutes" class="route-mins">
            ⏱ {{ translate('view.overview.badge.waitMinutes', { minutes: data.route.waitMinutes }) }}
          </span>
        </div>
      </div>
      <button
        type="button"
        class="route-collapse-btn nodrag nopan"
        :title="translate('view.overview.routeCollapse')"
        @click.stop="emit('toggleRouteCollapse', data.route.id)"
      >
        <i class="pi pi-minus" aria-hidden="true" />
      </button>
    </div>
  </div>

  <div
    v-else
    class="route-collapsed-card"
    @click.stop="emit('toggleRouteCollapse', data.route.id)"
  >
    <Handle id="top" type="target" :position="Position.Top" :connectable="false" />
    <Handle id="bottom" type="source" :position="Position.Bottom" :connectable="false" />
    <div class="collapsed-head">
      <span class="route-pill">ROUTE</span>
      <small>{{ data.route.memberBeatIds.length }} beats</small>
    </div>
    <div class="collapsed-label" :title="data.route.label">{{ data.route.label }}</div>
    <div class="collapsed-footer">
      <OverviewFlagChip
        v-for="flagName in data.route.flagsSet"
        :key="flagName"
        :name="flagName"
        :kind="data.ledgerMap.get(flagName)?.kind ?? 'outcome'"
        mode="set"
        @select-flag="emit('selectFlag', $event)"
      />
      <span v-if="data.route.waitMinutes" class="route-mins">
        ⏱ {{ translate('view.overview.badge.waitMinutes', { minutes: data.route.waitMinutes }) }}
      </span>
      <span class="expand-link">
        <i class="pi pi-plus-circle" aria-hidden="true" />
        {{ translate('view.overview.routeExpand') }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.swim-group-box {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: 1.5px dashed color-mix(in srgb, #0ea5e9 45%, var(--p-content-border-color, #cbd5e1));
  border-radius: 12px;
  background: color-mix(in srgb, #0ea5e9 5%, var(--p-content-background, #f8fafc));
  pointer-events: none;
}
.swim-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px dashed color-mix(in srgb, #0ea5e9 30%, transparent);
}
.swim-title {
  font-size: 12px;
  font-weight: 700;
  color: #0284c7;
}
.p-dark .swim-title {
  color: #38bdf8;
}
.swim-header small {
  font-size: 10px;
  color: var(--p-text-muted-color, #64748b);
}
.route-group-box {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: 1.5px dashed color-mix(in srgb, #db2777 45%, var(--p-content-border-color, #cbd5e1));
  border-radius: 12px;
  background: color-mix(in srgb, #db2777 4%, var(--p-content-background, #f8fafc));
  pointer-events: none;
}
.route-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 12px;
  border-bottom: 1px dashed color-mix(in srgb, #db2777 30%, transparent);
  pointer-events: auto;
}
.route-title-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.route-title {
  font-size: 11.5px;
  font-weight: 700;
  color: #be185d;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.p-dark .route-title {
  color: #f9a8d4;
}
.route-chips {
  display: flex;
  align-items: center;
  gap: 4px;
}
.route-mins {
  font-size: 10px;
  color: var(--p-text-muted-color, #64748b);
  font-weight: 600;
}
.route-collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 5px;
  border: 1px solid var(--p-content-border-color, #cbd5e1);
  background: var(--p-content-background, #fff);
  color: var(--p-text-color, #1e293b);
  cursor: pointer;
}
.route-collapsed-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  padding: 10px 12px;
  box-sizing: border-box;
  border-radius: 10px;
  border: 2px solid #db2777;
  background: var(--p-content-background, #fff);
  color: var(--p-text-color, #1e293b);
  cursor: pointer;
  box-shadow: 0 3px 10px #0001;
}
.collapsed-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.route-pill {
  font-size: 9.5px;
  font-weight: 700;
  color: #be185d;
  background: color-mix(in srgb, #db2777 14%, transparent);
  padding: 1px 6px;
  border-radius: 4px;
}
.collapsed-label {
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.collapsed-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
.expand-link {
  margin-left: auto;
  font-size: 10px;
  font-weight: 600;
  color: var(--p-primary-color, #2563eb);
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
</style>
