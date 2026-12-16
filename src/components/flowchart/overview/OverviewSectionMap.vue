<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { VueFlow, useVueFlow, type Edge, type Node } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls, ControlButton } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'
import { useWindowSize } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import type {
  OverviewBeat,
  OverviewBeatEdge,
  OverviewFlagEntry,
  OverviewSectionGraph,
} from '@/components/flowchart/aliya2_demo/types/script14_overview'
import type { ChatConfig_Channel } from '@/components/flowchart/aliya2_demo/types/script6'
import { useOverviewStore } from '@/stores/overview'
import T1BeatNode from './T1BeatNode.vue'
import T1GroupNode from './T1GroupNode.vue'

const props = defineProps<{
  section: OverviewSectionGraph
  channels: ChatConfig_Channel
  ledgerMap: ReadonlyMap<string, OverviewFlagEntry>
  focusBeatId?: string | null
}>()

const emit = defineEmits<{
  selectBeat: [beat: OverviewBeat]
  expandBeat: [beatId: string]
  selectEdge: [edge: OverviewBeatEdge]
  selectFlag: [flagName: string]
  navigateSection: [sectionId: string]
  clearSelection: []
}>()

const { t: translate } = useI18n()
const { width } = useWindowSize()
const store = useOverviewStore()
const flowId = computed(() => 'overview-t1-' + props.section.sectionId)
const vueflow = useVueFlow(flowId.value)
const showMiniMap = ref(width.value >= 960)
const fitParams = { padding: 0.12, minZoom: 0.1, maxZoom: 1.05, duration: 220 }

const beatToCollapsedRoute = computed(() => {
  const map = new Map<string, string>()
  for (const rb of props.section.routeBoxes) {
    if (store.collapsedRouteBoxIds.has(rb.id)) {
      for (const bid of rb.memberBeatIds) map.set(bid, `routebox:${rb.id}`)
    }
  }
  return map
})

function beatMatchesFlag(beat: OverviewBeat, flagName: string): boolean {
  return (
    beat.badges.flagsSet.some((f) => f.varName === flagName) ||
    beat.badges.flagsChecked.some((f) => f.varName === flagName)
  )
}

const computedNodes = computed<Node[]>(() => {
  const result: Node[] = []
  const activeFlag = store.effectiveFlagTrace
  const selectedBeatId =
    store.inspectorSelection?.kind === 'beat' ? store.inspectorSelection.beat.id : null

  for (const swim of props.section.swimGroups) {
    result.push({
      id: `swim:${swim.id}`,
      type: 'T1Group',
      position: { x: swim.bounds.x, y: swim.bounds.y },
      style: { width: `${swim.bounds.width}px`, height: `${swim.bounds.height}px` },
      zIndex: -1,
      selectable: false,
      draggable: false,
      data: { groupKind: 'swim', swim },
    })
  }

  for (const rb of props.section.routeBoxes) {
    const isCollapsed = store.collapsedRouteBoxIds.has(rb.id)
    if (isCollapsed) {
      result.push({
        id: `routebox:${rb.id}`,
        type: 'T1Group',
        position: {
          x: Math.round(rb.bounds.x + Math.max(0, (rb.bounds.width - 280) / 2)),
          y: rb.bounds.y + 12,
        },
        style: { width: '280px', height: '124px' },
        zIndex: 2,
        selectable: false,
        data: {
          groupKind: 'route',
          route: rb,
          collapsed: true,
          ledgerMap: props.ledgerMap,
        },
      })
    } else {
      result.push({
        id: `routebox:${rb.id}`,
        type: 'T1Group',
        position: { x: rb.bounds.x, y: rb.bounds.y },
        style: { width: `${rb.bounds.width}px`, height: `${rb.bounds.height}px` },
        zIndex: -1,
        selectable: false,
        draggable: false,
        data: {
          groupKind: 'route',
          route: rb,
          collapsed: false,
          ledgerMap: props.ledgerMap,
        },
      })
    }
  }

  for (const beat of props.section.beats) {
    if (beatToCollapsedRoute.value.has(beat.id)) continue
    const matches = activeFlag ? beatMatchesFlag(beat, activeFlag) : false
    result.push({
      id: beat.id,
      type: 'T1Beat',
      position: { ...beat.position },
      style: { ...beat.style },
      zIndex: 2,
      data: {
        beat,
        channels: props.channels,
        dimmed: Boolean(activeFlag && !matches),
        traced: matches,
        selected: selectedBeatId === beat.id,
      },
    })
  }

  return result
})

const computedEdges = computed<Edge[]>(() => {
  const activeFlag = store.effectiveFlagTrace
  const seen = new Set<string>()
  const result: Edge[] = []

  for (const edge of props.section.edges) {
    const src = beatToCollapsedRoute.value.get(edge.source) ?? edge.source
    const tgt = beatToCollapsedRoute.value.get(edge.target) ?? edge.target
    if (src === tgt) continue

    const isGate = edge.kind === 'gate'
    const isDeclared = edge.kind === 'declared'
    const matchesFlag = Boolean(activeFlag && edge.flagNames.includes(activeFlag))

    const dedupKey = `${edge.id}:${src}->${tgt}`
    if (seen.has(dedupKey)) continue
    seen.add(dedupKey)

    const stroke = matchesFlag
      ? '#f59e0b'
      : isGate
        ? '#d97706'
        : edge.kind === 'condition'
          ? '#ca8a04'
          : edge.kind === 'choice'
            ? '#6366f1'
            : isDeclared
              ? '#9ca3af'
              : '#64748b'

    result.push({
      id: dedupKey,
      source: src,
      target: tgt,
      sourceHandle: isGate && !src.startsWith('routebox:') ? 'right' : 'bottom',
      targetHandle: isGate && !tgt.startsWith('routebox:') ? 'left' : 'top',
      type: isGate ? 'smoothstep' : 'default',
      markerEnd: 'arrowclosed',
      animated: matchesFlag,
      label: edge.label,
      style: {
        stroke,
        strokeWidth: matchesFlag ? 2.8 : 1.8,
        ...(isGate || isDeclared ? { strokeDasharray: '6 4' } : {}),
        opacity: activeFlag && !matchesFlag ? 0.22 : 1,
      },
      data: { rawEdge: edge },
    })
  }

  return result
})

async function fitAll() {
  await nextTick()
  if (props.focusBeatId && vueflow.findNode(props.focusBeatId)) {
    await vueflow.fitView({
      nodes: [props.focusBeatId],
      padding: 0.45,
      minZoom: 0.65,
      maxZoom: 1.0,
      duration: 220,
    })
    return
  }
  void vueflow.fitView(fitParams)
}

watch(
  () => props.focusBeatId,
  async (beatId) => {
    if (!beatId) return
    await nextTick()
    if (vueflow.findNode(beatId)) {
      void vueflow.fitView({
        nodes: [beatId],
        padding: 0.45,
        minZoom: 0.65,
        maxZoom: 1.0,
        duration: 220,
      })
    }
  },
)

function onEdgeClick(payload: { edge: Edge }) {
  const raw = payload.edge.data?.rawEdge as OverviewBeatEdge | undefined
  if (raw) emit('selectEdge', raw)
}

defineExpose({ fitAll })
</script>

<template>
  <div class="overview-t1-wrapper">
    <div
      v-if="section.incomingLinks.length || section.outgoingLinks.length"
      class="cross-links-bar"
    >
      <div v-if="section.incomingLinks.length" class="cross-group">
        <small>{{ translate('view.overview.inspector.incomingSections') }}:</small>
        <button
          v-for="link in section.incomingLinks"
          :key="'in:' + link.otherSectionId + ':' + link.kind"
          type="button"
          class="cross-pill"
          :class="{ 'is-unlock': link.kind === 'unlock' }"
          @click="emit('navigateSection', link.otherSectionId)"
        >
          ← {{ link.otherSectionId }}
          <span v-if="link.kind === 'unlock'">⛓</span>
        </button>
      </div>
      <div v-if="section.outgoingLinks.length" class="cross-group">
        <small>{{ translate('view.overview.inspector.outgoingSections') }}:</small>
        <button
          v-for="link in section.outgoingLinks"
          :key="'out:' + link.otherSectionId + ':' + link.kind"
          type="button"
          class="cross-pill"
          :class="{ 'is-unlock': link.kind === 'unlock' }"
          @click="emit('navigateSection', link.otherSectionId)"
        >
          {{ link.otherSectionId }} →
          <span v-if="link.kind === 'unlock'">⛓</span>
        </button>
      </div>
    </div>

    <div class="overview-t1-canvas">
      <VueFlow
        :id="flowId"
        :nodes="computedNodes"
        :edges="computedEdges"
        :min-zoom="0.05"
        :max-zoom="2.5"
        :nodes-draggable="false"
        :nodes-connectable="false"
        :edges-updatable="false"
        :delete-key-code="null"
        @nodes-initialized="fitAll"
        @edge-click="onEdgeClick"
        @pane-click="emit('clearSelection')"
      >
        <Background :gap="20" pattern-color="var(--p-content-border-color, #cbd5e1)" />
        <Controls :show-interactive="false" :fit-view-params="fitParams">
          <ControlButton
            :title="translate('view.outline.minimap')"
            @click="showMiniMap = !showMiniMap"
          >
            <i class="pi pi-map" aria-hidden="true" />
          </ControlButton>
        </Controls>
        <MiniMap v-if="showMiniMap" pannable zoomable />

        <template #node-T1Group="nodeProps">
          <T1GroupNode
            :data="nodeProps.data"
            @toggle-route-collapse="store.toggleRouteBoxCollapsed"
            @select-flag="emit('selectFlag', $event)"
          />
        </template>

        <template #node-T1Beat="nodeProps">
          <T1BeatNode
            :data="nodeProps.data"
            @select-beat="emit('selectBeat', $event)"
            @expand-beat="emit('expandBeat', $event)"
            @select-flag="emit('selectFlag', $event)"
          />
        </template>
      </VueFlow>
    </div>
  </div>
</template>

<style scoped>
.overview-t1-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}
.cross-links-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--p-content-border-color, #e2e8f0);
  background: var(--p-content-background, #fff);
  font-size: 11.5px;
}
.cross-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.cross-group small {
  color: var(--p-text-muted-color, #64748b);
  font-weight: 600;
}
.cross-pill {
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--p-content-border-color, #cbd5e1);
  background: var(--p-content-background, #f8fafc);
  color: var(--p-primary-color, #2563eb);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.cross-pill.is-unlock {
  border-style: dashed;
  border-color: #d97706;
  color: #b45309;
}
.p-dark .cross-pill.is-unlock {
  color: #fcd34d;
}
.cross-pill:hover {
  background: var(--p-content-hover-background, #f1f5f9);
}
.overview-t1-canvas {
  flex: 1;
  min-height: 0;
  width: 100%;
  background: var(--p-content-background, #f8fafc);
}
:deep(.vue-flow__node) {
  padding: 0;
  border: 0;
  box-sizing: border-box;
}
:deep(.vue-flow__controls-button) {
  color: var(--p-text-color, #1e293b);
  background: var(--p-content-background, #fff);
  border-color: var(--p-content-border-color, #e2e8f0);
}
:deep(.vue-flow__controls-button svg) {
  fill: currentColor;
}
:deep(.vue-flow__minimap) {
  background: var(--p-content-background, #fff);
}
</style>
