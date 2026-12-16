<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { VueFlow, useVueFlow, type Edge, type Node } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls, ControlButton } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'
import { useWindowSize } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import type {
  OverviewBundle,
  OverviewSectionEdge,
  OverviewSectionSummary,
} from '@/components/flowchart/aliya2_demo/types/script14_overview'
import type { ChatConfig_Channel } from '@/components/flowchart/aliya2_demo/types/script6'
import { useOverviewStore } from '@/stores/overview'
import T0ChapterNode from './T0ChapterNode.vue'
import T0SectionCard from './T0SectionCard.vue'

const props = defineProps<{
  bundle: OverviewBundle
  channels: ChatConfig_Channel
}>()

const emit = defineEmits<{
  openSection: [sectionId: string]
  inspectSection: [section: OverviewSectionSummary]
  inspectEdge: [edge: OverviewSectionEdge]
  clearSelection: []
}>()

const { t: translate } = useI18n()
const { width } = useWindowSize()
const store = useOverviewStore()
const flowId = 'overview-t0-story-map'
const vueflow = useVueFlow(flowId)
const showMiniMap = ref(width.value >= 960)
const fitParams = { padding: 0.1, minZoom: 0.15, maxZoom: 1.05, duration: 220 }

const sectionToChapter = computed(
  () =>
    new Map(
      props.bundle.chapters.flatMap((ch) => ch.sectionIds.map((sid) => [sid, ch.id] as const)),
    ),
)

const computedNodes = computed<Node[]>(() => {
  const result: Node[] = []
  const collapsed = store.collapsedChapterIds
  const activeFlag = store.effectiveFlagTrace
  const selectedSecId =
    store.inspectorSelection?.kind === 'section' ? store.inspectorSelection.section.id : null

  // Track horizontal shift when earlier chapters are collapsed into 280px boxes
  let xShift = 0
  const chapterShift = new Map<string, number>()

  for (const ch of props.bundle.chapters) {
    const isCollapsed = collapsed.has(ch.id)
    chapterShift.set(ch.id, xShift)

    if (isCollapsed) {
      const collapsedWidth = 280
      result.push({
        id: `chapter:${ch.id}`,
        type: 'T0Chapter',
        position: { x: ch.bounds.x + xShift, y: ch.bounds.y + 40 },
        style: { width: `${collapsedWidth}px`, height: '164px' },
        selectable: false,
        data: { chapter: ch, collapsed: true },
      })
      xShift -= ch.bounds.width - collapsedWidth
    } else {
      result.push({
        id: `chapter:${ch.id}`,
        type: 'T0Chapter',
        position: { x: ch.bounds.x + xShift, y: ch.bounds.y },
        style: { width: `${ch.bounds.width}px`, height: `${ch.bounds.height}px` },
        zIndex: -1,
        selectable: false,
        draggable: false,
        data: { chapter: ch, collapsed: false },
      })
    }
  }

  for (const sec of props.bundle.sections) {
    if (collapsed.has(sec.chapterId)) continue
    const shift = chapterShift.get(sec.chapterId) ?? 0
    const matchesFlag = activeFlag
      ? sec.flagsSetNames.includes(activeFlag) || sec.flagsCheckedNames.includes(activeFlag)
      : false

    result.push({
      id: sec.id,
      type: 'T0Section',
      position: { x: sec.position.x + shift, y: sec.position.y },
      style: { ...sec.style },
      zIndex: 2,
      data: {
        section: sec,
        channels: props.channels,
        dimmed: Boolean(activeFlag && !matchesFlag),
        traced: matchesFlag,
        selected: selectedSecId === sec.id,
      },
    })
  }

  return result
})

const computedEdges = computed<Edge[]>(() => {
  const collapsed = store.collapsedChapterIds
  const activeFlag = store.effectiveFlagTrace
  const hoveredSec = store.hoveredSectionId
  const selectedSec =
    store.inspectorSelection?.kind === 'section' ? store.inspectorSelection.section.id : null
  const seen = new Set<string>()
  const result: Edge[] = []

  const resolveEndpoint = (secId: string): string => {
    const chId = sectionToChapter.value.get(secId)
    return chId && collapsed.has(chId) ? `chapter:${chId}` : secId
  }

  for (const edge of props.bundle.sectionEdges) {
    const src = resolveEndpoint(edge.source)
    const tgt = resolveEndpoint(edge.target)
    if (src === tgt) continue

    const isGate = edge.kind === 'gate'
    const touchesFocus =
      hoveredSec === edge.source ||
      hoveredSec === edge.target ||
      selectedSec === edge.source ||
      selectedSec === edge.target
    const matchesFlag = Boolean(activeFlag && edge.variables.includes(activeFlag))

    if (isGate && !store.showGatesLayer && !touchesFocus && !matchesFlag) {
      continue
    }

    const dedupKey = `${edge.kind}:${src}->${tgt}`
    if (seen.has(dedupKey)) continue
    seen.add(dedupKey)

    result.push({
      id: collapsed.size ? dedupKey : edge.id,
      source: src,
      target: tgt,
      sourceHandle: 'out',
      targetHandle: 'in',
      type: 'smoothstep',
      markerEnd: 'arrowclosed',
      animated: matchesFlag,
      label:
        isGate && edge.variables.length
          ? `⛓ ${edge.variables.map((v) => v.split('.').pop()).join(', ')}`
          : undefined,
      style: {
        stroke: matchesFlag ? '#f59e0b' : isGate ? '#d97706' : '#64748b',
        strokeWidth: matchesFlag || touchesFocus ? 2.6 : 1.8,
        ...(isGate ? { strokeDasharray: '6 4' } : {}),
        opacity: activeFlag && !matchesFlag ? 0.25 : 1,
      },
      data: { rawEdge: edge },
    })
  }

  return result
})

async function fitAll() {
  await nextTick()
  void vueflow.fitView(fitParams)
}

watch(
  () => store.collapsedChapterIds,
  () => {
    void fitAll()
  },
)

function onEdgeClick(payload: { edge: Edge }) {
  const raw = payload.edge.data?.rawEdge as OverviewSectionEdge | undefined
  if (raw) emit('inspectEdge', raw)
}

defineExpose({ fitAll })
</script>

<template>
  <div class="overview-t0-canvas">
    <VueFlow
      :id="flowId"
      :nodes="computedNodes"
      :edges="computedEdges"
      :min-zoom="0.08"
      :max-zoom="2"
      :nodes-draggable="false"
      :nodes-connectable="false"
      :edges-updatable="false"
      :delete-key-code="null"
      @nodes-initialized="fitAll"
      @edge-click="onEdgeClick"
      @pane-click="emit('clearSelection')"
    >
      <Background :gap="22" pattern-color="var(--p-content-border-color, #cbd5e1)" />
      <Controls :show-interactive="false" :fit-view-params="fitParams">
        <ControlButton
          :title="translate('view.outline.minimap')"
          @click="showMiniMap = !showMiniMap"
        >
          <i class="pi pi-map" aria-hidden="true" />
        </ControlButton>
      </Controls>
      <MiniMap v-if="showMiniMap" pannable zoomable />

      <template #node-T0Chapter="nodeProps">
        <T0ChapterNode
          :data="nodeProps.data"
          @toggle-collapse="store.toggleChapterCollapsed"
        />
      </template>

      <template #node-T0Section="nodeProps">
        <T0SectionCard
          :data="nodeProps.data"
          @open-section="emit('openSection', $event)"
          @inspect-section="emit('inspectSection', $event)"
        />
      </template>
    </VueFlow>
  </div>
</template>

<style scoped>
.overview-t0-canvas {
  width: 100%;
  height: 100%;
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
