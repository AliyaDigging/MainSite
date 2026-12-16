<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, provide, ref, watch, type Ref } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { MiniMap } from '@vue-flow/minimap'
import { useWindowSize } from '@vueuse/core'
import { useI18n } from 'vue-i18n'

import { useFlowchartLayout } from '@/composables/flowchart/useFlowchartLayout'
import {
  getFlowchartSizeTier,
  shouldShowMiniMapByDefault,
  type FlowchartSizeTier,
} from '@/composables/flowchart/useFlowchartPerformance'
import { useFlowchartTheme } from '@/composables/flowchart/useFlowchartTheme'
import { getGameConfig, getAllNodeTypes } from '../../registry/nodeRegistry'
import '../../registry/gameConfigs'

import { getJson } from '@/utils/fetch'
import {
  symbolUseVueFlow,
  symbolFlowchartMetadata_TysyRelease,
  symbolFlowchartSearchMetadata,
} from '@/constants/injection'
import { flowchartBus } from '@/utils/flowchartEvents'
import type {
  FlowchartData,
  FlowchartDataEdge,
  FlowchartDataNode,
  FlowchartMetadata,
} from '@/components/flowchart/tysy_release/types'

import FlowchartControls from '../FlowchartControls.vue'
import FlowchartEmptyState from '../FlowchartEmptyState.vue'
import FlowchartSearchPanel from '../FlowchartSearchPanel.vue'
import FlowchartEdgeCard from '../FlowchartEdgeCard.vue'
import { useFlowchartStore } from '@/stores/flowchart'
import { useEdgeClickCard } from '@/composables/useEdgeClickCard'
import { useFlowchartHighlight, JUMP_HIGHLIGHT } from '@/composables/useFlowchartHighlight'

const props = defineProps<{
  gameId: string
  versionId: string
  flowchartName: string
}>()

const gameConfig = computed(() => getGameConfig(props.gameId))
const nodeComponents = computed(() => gameConfig.value?.nodeComponents ?? {})
const nodeTypes = computed(() => getAllNodeTypes(props.gameId))

const vueflow = useVueFlow()
const windowsize = useWindowSize()
const i18n = useI18n()
const vueflowLayout = useFlowchartLayout()
const { cssNodeBgColor, cssNodeTextColor } = useFlowchartTheme()

const isReady = ref(false)
const isDraggable = ref(false)
const isShowMiniMap = ref(windowsize.width.value > 700)
const isSearchVisible = ref(false)
const flowchartSizeTier = ref<FlowchartSizeTier>('small')
const hasMeasuredLayout = ref(false)

const vueflowData = {
  nodes: ref<FlowchartDataNode[]>([]),
  edges: ref<FlowchartDataEdge[]>([]),
  metadata: ref<FlowchartMetadata>({
    counts: { node: -1, edge: -1, otherFlowcharts: -1 },
    flowchartRefs: [],
    currName: '',
    entryNodeId: '',
    storyNodeCount: 0,
  }),
}

provide(symbolUseVueFlow, vueflow)
provide(symbolFlowchartMetadata_TysyRelease, vueflowData.metadata)
provide(symbolFlowchartSearchMetadata, vueflowData.metadata as Ref<Record<string, unknown>>)

const store = useFlowchartStore()
const flowKey = computed(() => store.makeKey(props.gameId, props.versionId, props.flowchartName))
const isRestoredFromCache = ref(false)

const fileUrl = computed(
  () => `/data/${props.gameId}/${props.versionId}/flowcharts/vueflow/${props.flowchartName}.json`,
)

async function triggerRelayout() {
  await nextTick()
  if (!isReady.value || vueflowData.nodes.value.length === 0) return

  vueflowData.nodes.value = vueflowLayout.layout(
    vueflowData.nodes.value,
    vueflowData.edges.value,
    'TB',
    { measureDom: true },
  )
  await nextTick()
  await fitInitialNode()
}

function preProcessEdges(edges: FlowchartDataEdge[]) {
  return edges.map((edge) => ({
    ...edge,
    label: edge.label
      ? edge.label
          .split(',')
          .map((v) => i18n.t(v))
          .join('/')
      : '',
  }))
}

async function initFlowchart() {
  if (isRestoredFromCache.value) {
    isRestoredFromCache.value = false
    nextTick(async () => {
      const cached = store.getCachedState(flowKey.value)
      if (cached?.viewport) {
        vueflow.setViewport(cached.viewport)
      }
      store.setReady(flowKey.value)
    })
    return
  }

  if (hasMeasuredLayout.value) return
  hasMeasuredLayout.value = true

  await nextTick()
  vueflowData.nodes.value = vueflowLayout.layout(
    vueflowData.nodes.value,
    vueflowData.edges.value,
    'TB',
    { measureDom: true },
  )
  await nextTick()
  await fitInitialNode()
  store.setReady(flowKey.value)
}

async function fitInitialNode() {
  if (vueflowData.nodes.value.length > 0) {
    const entryId = vueflowData.metadata.value.entryNodeId
    const initialNode =
      vueflowData.nodes.value.find((n) => n.id === entryId) ?? vueflowData.nodes.value[0]
    await vueflow.fitView({ nodes: [initialNode.id] })
  }
}

defineExpose({ triggerRelayout })

watch(
  fileUrl,
  async (newValue) => {
    if (newValue.endsWith('/.json') || !props.flowchartName) {
      isReady.value = false
      hasMeasuredLayout.value = false
      vueflowData.nodes.value = []
      vueflowData.edges.value = []
      vueflowData.metadata.value = {
        counts: { node: -1, edge: -1, otherFlowcharts: -1 },
        flowchartRefs: [],
        currName: '',
        entryNodeId: '',
        storyNodeCount: 0,
      }
    } else {
      const cached = store.getCachedState(flowKey.value)
      if (cached) {
        vueflowData.nodes.value = cached.nodes
        vueflowData.edges.value = cached.edges
        vueflowData.metadata.value = cached.metadata
        flowchartSizeTier.value = getFlowchartSizeTier(cached.nodes.length, cached.edges.length)
        isShowMiniMap.value = shouldShowMiniMapByDefault(
          flowchartSizeTier.value,
          windowsize.width.value,
        )
        isRestoredFromCache.value = true
        hasMeasuredLayout.value = true
        isReady.value = true
        return
      }

      isReady.value = false
      hasMeasuredLayout.value = false
      await nextTick()
      const fetchedData = await getJson<FlowchartData>(fileUrl.value, 5)
      vueflowData.nodes.value = fetchedData.data.nodes
      vueflowData.edges.value = preProcessEdges(fetchedData.data.edges)
      vueflowData.metadata.value = fetchedData.metadata
      flowchartSizeTier.value = getFlowchartSizeTier(
        vueflowData.nodes.value.length,
        vueflowData.edges.value.length,
      )
      isShowMiniMap.value = shouldShowMiniMapByDefault(
        flowchartSizeTier.value,
        windowsize.width.value,
      )
      vueflowData.nodes.value = vueflowLayout.layout(
        vueflowData.nodes.value,
        vueflowData.edges.value,
        'TB',
        { measureDom: false },
      )
      isReady.value = true
    }
  },
  { immediate: true },
)

watch(
  isDraggable,
  (newValue) => {
    vueflow.nodesDraggable.value = newValue
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (isReady.value && props.flowchartName && store.shouldCacheStateOnUnmount(flowKey.value)) {
    store.cacheState(flowKey.value, {
      nodes: vueflowData.nodes.value,
      edges: vueflowData.edges.value,
      metadata: vueflowData.metadata.value,
      viewport: { ...vueflow.viewport.value },
    })
  }

  if (jumpHighlightTimer) {
    clearTimeout(jumpHighlightTimer)
    jumpHighlightTimer = null
  }
  flowchartBus.off('fit-in-view')
})

const { highlightNode: jumpHighlightNode, clearHighlights: clearJumpHighlights } =
  useFlowchartHighlight(JUMP_HIGHLIGHT)

let jumpHighlightTimer: ReturnType<typeof setTimeout> | null = null

flowchartBus.on('fit-in-view', ({ nodeId, highlighted, highlightDuration }) => {
  const node = vueflow.findNode(nodeId)
  if (node) {
    const centerX = node.position.x + (node.dimensions?.width ? node.dimensions.width / 2 : 120)
    const centerY = node.position.y + (node.dimensions?.height ? node.dimensions.height / 2 : 30)
    vueflow.setCenter(centerX, centerY, {
      zoom: vueflow.viewport.value.zoom,
      duration: 300,
    })
  } else {
    vueflow.fitView({ nodes: [nodeId] })
  }
  if (highlighted) {
    if (jumpHighlightTimer) clearTimeout(jumpHighlightTimer)
    clearJumpHighlights()
    jumpHighlightNode(nodeId)
    jumpHighlightTimer = setTimeout(() => {
      clearJumpHighlights()
      jumpHighlightTimer = null
    }, highlightDuration ?? 3000)
  }
})

const {
  edge,
  position,
  visible: isEdgeCardVisible,
  handleEdgeClick,
  close: closeEdgeCard,
} = useEdgeClickCard()
</script>

<template>
  <div style="width: 100%; height: 100%">
    <FlowchartEmptyState v-if="!isReady" />
    <div v-else class="flowchart-comp">
      <VueFlow
        :nodes="vueflowData.nodes.value"
        :edges="vueflowData.edges.value"
        :min-zoom="0.05"
        :max-zoom="4"
        @nodes-initialized="initFlowchart()"
        @edge-click="(event) => handleEdgeClick(event)"
      >
        <Background pattern-color="#aaa" :gap="16" />
        <MiniMap v-if="isShowMiniMap" mask-color="rgba(20, 46, 89, 0.5)" pannable />
        <FlowchartControls
          v-model:is-draggable="isDraggable"
          v-model:is-show-mini-map="isShowMiniMap"
          @relayout="triggerRelayout"
          @toggle-search="isSearchVisible = !isSearchVisible"
        />

        <FlowchartSearchPanel
          v-if="isSearchVisible"
          v-model:visible="isSearchVisible"
          :nodes="vueflowData.nodes.value"
          :edges="vueflowData.edges.value"
        />

        <FlowchartEdgeCard
          v-if="isEdgeCardVisible"
          :source="edge!.source"
          :target="edge!.target"
          :position="position"
          @close="closeEdgeCard"
        />

        <template v-for="nodeType in nodeTypes" :key="nodeType" #[`node-${nodeType}`]="nodeProps">
          <component :is="nodeComponents[nodeType]" v-bind="nodeProps" />
        </template>
      </VueFlow>
    </div>
  </div>
</template>

<style scoped>
.flowchart-comp {
  height: 100%;
  width: 100%;
}

:deep([class*='vue-flow__node-']) {
  padding: 10px;
  border-radius: 3px;
  width: 240px;
  font-size: 12px;
  text-align: left;
  border-width: 1px;
  border-style: solid;
  border-color: var(--vf-node-color);
  background-color: v-bind(cssNodeBgColor);
  color: v-bind(cssNodeTextColor);

  &.selected,
  &.selected:hover {
    box-shadow: 0 0 0 0.5px var(--vf-box-shadow);
  }

  .vue-flow__handle {
    background: var(--vf-handle);
  }
}

:deep(.custom-node-icon) {
  margin-right: 4px;
}

:deep(.custom-node-icon),
:deep(.custom-node-title) {
  font-size: 18px;
}

:deep(.custom-node-content) {
  font-size: 13px;
}

:deep(.custom-node-a-clickable:hover) {
  cursor: pointer;
}

:deep(.vue-flow__node-toolbar) {
  align-items: left;
  background-color: #2d3748;
  padding: 8px 10px;
  border-radius: 8px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.5);
  color: white;
  max-width: 360px;
  max-height: 240px;
  overflow-y: auto;
  font-size: 12px;
}
</style>
