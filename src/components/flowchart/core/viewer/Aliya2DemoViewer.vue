<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, provide, ref, watch, type Ref } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { MiniMap } from '@vue-flow/minimap'
import { useWindowSize } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import Button from 'primevue/button'
import Message from 'primevue/message'

import { useFlowchartLayout } from '@/composables/flowchart/useFlowchartLayout'
import {
  getFlowchartSizeTier,
  shouldShowMiniMapByDefault,
  type FlowchartSizeTier,
} from '@/composables/flowchart/useFlowchartPerformance'
import { useFlowchartTheme } from '@/composables/flowchart/useFlowchartTheme'
import { getGameConfig, getAllNodeTypes } from '../../registry/nodeRegistry'
import '../../registry/gameConfigs'

import {
  symbolUseVueFlow,
  symbolFlowchartMetadata_Aliya2Demo,
  symbolFlowchartSearchMetadata,
} from '@/constants/injection'
import { flowchartBus } from '@/utils/flowchartEvents'
import type { FlowchartData as FlowchartData_Aliya2Demo } from '@/components/flowchart/aliya2_demo/types/script3'

import FlowchartControls from '../FlowchartControls.vue'
import FlowchartEmptyState from '../FlowchartEmptyState.vue'
import FlowchartSearchPanel from '../FlowchartSearchPanel.vue'
import FlowchartEdgeCard from '../FlowchartEdgeCard.vue'
import Variable_UsagePopover from '../../aliya2_demo/nodes/Variable_UsagePopover.vue'
import { useFlowchartStore } from '@/stores/flowchart'
import { useEdgeClickCard } from '@/composables/useEdgeClickCard'
import { useFlowchartHighlight, JUMP_HIGHLIGHT } from '@/composables/useFlowchartHighlight'

type FlowchartDataEdge = {
  id: string
  type: 'default'
  source: string
  target: string
  markerEnd: 'arrow' | 'arrowclosed'
  animated: boolean
  label?: string
  style?: { stroke: 'green' | 'red' | 'orange' }
  labelBgStyle?: { fill: 'green' | 'red' | 'orange' }
}

type FlowchartMetadata = FlowchartData_Aliya2Demo['metadata']

type FlowchartDataNode = {
  id: string
  position: { x: number; y: number }
  type: string
  data: Record<string, unknown>
}

interface FlowchartData {
  metadata: FlowchartMetadata
  data: {
    nodes: FlowchartDataNode[]
    edges: FlowchartDataEdge[]
  }
}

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
const route = useRoute()
const vueflowLayout = useFlowchartLayout()
const { cssNodeBgColor, cssNodeTextColor } = useFlowchartTheme()

const isReady = ref(false)
const isDraggable = ref(false)
const isShowMiniMap = ref(windowsize.width.value > 700)
const isSearchVisible = ref(false)
const flowchartSizeTier = ref<FlowchartSizeTier>('small')
const hasMeasuredLayout = ref(false)
const canvasReady = ref(false)
const loadError = ref('')
const focusError = ref('')
let loadEpoch = 0
let focusEpoch = 0
let disposed = false
let loadController: AbortController | null = null
let highlightTimer: ReturnType<typeof setTimeout> | undefined
const { highlightNode: jumpHighlightNode, clearHighlights: clearJumpHighlights } =
  useFlowchartHighlight(JUMP_HIGHLIGHT)

const requestedNodeId = computed(() => {
  if (
    route.name !== 'view_flowchart' ||
    route.params.gameId !== props.gameId ||
    route.params.versionId !== props.versionId ||
    route.params.flowchartName !== props.flowchartName
  )
    return null
  return typeof route.query.nodeId === 'string' && route.query.nodeId ? route.query.nodeId : null
})

function debugLog(message: string) {
  if (route.query.debug === '1') console.info(message)
}

function resetJumpHighlight() {
  clearTimeout(highlightTimer)
  clearJumpHighlights()
}

const vueflowData = {
  nodes: ref<FlowchartDataNode[]>([]),
  edges: ref<FlowchartDataEdge[]>([]),
  metadata: ref<FlowchartMetadata>({
    counts: { node: -1, edge: -1, otherFlowcharts: -1 },
    variableNames: {},
    flowchartRefs: [],
    currName: '',
    currId: '',
    articyInternal: {
      title: '',
      description: '',
      articyId: '',
      channelId: null,
    },
  }),
}

provide(symbolUseVueFlow, vueflow)
provide(symbolFlowchartMetadata_Aliya2Demo, vueflowData.metadata)
provide(symbolFlowchartSearchMetadata, vueflowData.metadata as Ref<Record<string, unknown>>)

const store = useFlowchartStore()
const flowKey = computed(() => store.makeKey(props.gameId, props.versionId, props.flowchartName))
const isRestoredFromCache = ref(false)

const fileUrl = computed(
  () =>
    import.meta.env.BASE_URL +
    'data/' +
    encodeURIComponent(props.gameId) +
    '/' +
    encodeURIComponent(props.versionId) +
    '/flowcharts/vueflow/' +
    encodeURIComponent(props.flowchartName) +
    '.json',
)

async function triggerRelayout() {
  const epoch = loadEpoch
  await nextTick()
  if (disposed || epoch !== loadEpoch || !isReady.value || vueflowData.nodes.value.length === 0)
    return

  vueflowData.nodes.value = vueflowLayout.layout(
    vueflowData.nodes.value,
    vueflowData.edges.value,
    'TB',
    { measureDom: true },
  )
  await nextTick()
  if (disposed || epoch !== loadEpoch) return
  await fitInitialNode()
}

function preProcessEdges(edges: FlowchartDataEdge[]) {
  return edges.map((edge) => ({
    ...edge,
    label: (() => {
      if (edge.label && edge.label != undefined && edge.label.length > 0) {
        const temp = edge.label.split(',').map((v) => i18n.t(v))
        return temp.join('/')
      }
      return ''
    })(),
  }))
}

async function initFlowchart() {
  const epoch = loadEpoch
  if (isRestoredFromCache.value) {
    isRestoredFromCache.value = false
    await nextTick()
    if (disposed || epoch !== loadEpoch) return
    canvasReady.value = true
    const cached = store.getCachedState(flowKey.value)
    if (!(await focusRequestedNode()) && cached?.viewport)
      await vueflow.setViewport(cached.viewport)
    if (!disposed && epoch === loadEpoch) store.setReady(flowKey.value)
    return
  }

  if (hasMeasuredLayout.value) return
  hasMeasuredLayout.value = true

  await nextTick()
  if (disposed || epoch !== loadEpoch) return
  vueflowData.nodes.value = vueflowLayout.layout(
    vueflowData.nodes.value,
    vueflowData.edges.value,
    'TB',
    { measureDom: true },
  )
  await nextTick()
  if (disposed || epoch !== loadEpoch) return
  canvasReady.value = true
  await fitInitialNode()
  if (!disposed && epoch === loadEpoch) store.setReady(flowKey.value)
}

async function focusRequestedNode(): Promise<boolean> {
  const nodeId = requestedNodeId.value
  if (!nodeId || !canvasReady.value || !isReady.value) return false
  const epoch = ++focusEpoch
  const key = flowKey.value
  await nextTick()
  if (disposed || epoch !== focusEpoch || key !== flowKey.value || nodeId !== requestedNodeId.value)
    return true
  const target = vueflow.findNode(nodeId)
  if (!target) {
    focusError.value = i18n.t('view.outline.detailMissingNode', {
      flowchart: props.flowchartName,
      node: nodeId,
    })
    debugLog(focusError.value)
    return true
  }
  focusError.value = ''
  resetJumpHighlight()
  await vueflow.fitView({ nodes: [nodeId], minZoom: 0.5, maxZoom: 1, duration: 0 })
  if (disposed || epoch !== focusEpoch || key !== flowKey.value || nodeId !== requestedNodeId.value)
    return true
  vueflow.removeSelectedElements()
  vueflow.addSelectedNodes([target])
  jumpHighlightNode(nodeId)
  highlightTimer = setTimeout(clearJumpHighlights, 3000)
  debugLog(
    i18n.t('view.outline.debug.detailFocus', { flowchart: props.flowchartName, node: nodeId }),
  )
  return true
}

async function fitInitialNode() {
  if (await focusRequestedNode()) return
  if (vueflowData.nodes.value.length > 0) {
    const initialNode = vueflowData.nodes.value[1] ?? vueflowData.nodes.value[0]
    await vueflow.fitView({ nodes: [initialNode.id] })
  }
}

defineExpose({ triggerRelayout })

watch(requestedNodeId, () => {
  focusEpoch += 1
  focusError.value = ''
  resetJumpHighlight()
  if (canvasReady.value && isReady.value) void focusRequestedNode()
})

async function loadFlowchart() {
  const epoch = ++loadEpoch
  focusEpoch += 1
  loadController?.abort()
  loadController = null
  resetJumpHighlight()
  loadError.value = ''
  focusError.value = ''
  canvasReady.value = false
  isReady.value = false
  hasMeasuredLayout.value = false
  isRestoredFromCache.value = false
  if (!props.flowchartName) {
    vueflowData.nodes.value = []
    vueflowData.edges.value = []
    vueflowData.metadata.value = {
      counts: { node: -1, edge: -1, otherFlowcharts: -1 },
      variableNames: {},
      flowchartRefs: [],
      currName: '',
      currId: '',
      articyInternal: { title: '', description: '', articyId: '', channelId: null },
    }
    return
  }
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
  const controller = new AbortController()
  loadController = controller
  const timeout = setTimeout(() => controller.abort(), 30000)
  try {
    await nextTick()
    if (disposed || epoch !== loadEpoch) return
    const response = await fetch(fileUrl.value, { signal: controller.signal })
    if (!response.ok) throw new Error(i18n.t('view.outline.httpError', { status: response.status }))
    const fetchedData = (await response.json()) as FlowchartData
    if (disposed || epoch !== loadEpoch) return
    if (
      !fetchedData?.metadata ||
      !Array.isArray(fetchedData.data?.nodes) ||
      !Array.isArray(fetchedData.data?.edges)
    ) {
      throw new Error(i18n.t('view.outline.detailInvalidData'))
    }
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
  } catch (error) {
    if (disposed || epoch !== loadEpoch) return
    loadError.value = i18n.t('view.outline.detailLoadFailed', {
      detail: controller.signal.aborted
        ? i18n.t('view.outline.detailTimeout')
        : error instanceof Error
          ? error.message
          : String(error),
    })
    debugLog(loadError.value)
  } finally {
    clearTimeout(timeout)
    if (loadController === controller) loadController = null
  }
}

watch(fileUrl, loadFlowchart, { immediate: true })

watch(
  isDraggable,
  (newValue) => {
    vueflow.nodesDraggable.value = newValue
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  disposed = true
  loadEpoch += 1
  focusEpoch += 1
  loadController?.abort()
  resetJumpHighlight()
  if (isReady.value && props.flowchartName && store.shouldCacheStateOnUnmount(flowKey.value)) {
    store.cacheState(flowKey.value, {
      nodes: vueflowData.nodes.value,
      edges: vueflowData.edges.value,
      metadata: vueflowData.metadata.value,
      viewport: { ...vueflow.viewport.value },
    })
  }

  flowchartBus.off('fit-in-view')
})

flowchartBus.on('fit-in-view', ({ nodeId, highlighted, highlightDuration }) => {
  vueflow.fitView({ nodes: [nodeId] })
  if (highlighted) {
    resetJumpHighlight()
    jumpHighlightNode(nodeId)
    highlightTimer = setTimeout(clearJumpHighlights, highlightDuration ?? 3000)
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
    <Message v-if="loadError" severity="error" :closable="false">
      <p>{{ loadError }}</p>
      <Button :label="i18n.t('view.outline.retry')" icon="pi pi-refresh" @click="loadFlowchart" />
    </Message>
    <FlowchartEmptyState v-else-if="!isReady" />
    <div v-else class="flowchart-comp">
      <Message v-if="focusError" severity="warn" :closable="false" class="focus-error">{{
        focusError
      }}</Message>
      <Variable_UsagePopover />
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
  position: relative;
  height: 100%;
  width: calc(100%);
}
.focus-error {
  position: absolute;
  top: 12px;
  left: 12px;
  max-width: calc(100% - 24px);
  z-index: 5;
}
</style>

<style scoped>
:deep([class*='vue-flow__node-']) {
  padding: 10px;
  border-radius: 3px;
  width: 220px;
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

:deep(.custom-node-msg-avatar) {
  width: 24px;
  display: inline-block;
  border-radius: 50%;
  object-fit: cover;
}

:deep(.custom-node-icon),
:deep(.custom-node-msg-avatar) {
  margin-right: 4px;
}

:deep(.custom-node-icon),
:deep(.custom-node-title) {
  font-size: 20px;

  @media screen and (max-width: 960px) {
    font-size: 18px;
  }
  @media screen and (max-width: 794px) {
    font-size: 16px;
  }
  @media screen and (max-width: 370px) {
    font-size: 16px;
  }
}

:deep(.custom-node-content) {
  font-size: 14px;

  @media screen and (max-width: 960px) {
    font-size: 12px;
  }
  @media screen and (max-width: 794px) {
    font-size: 11px;
  }
  @media screen and (max-width: 370px) {
    font-size: 11px;
  }
}

:deep(.custom-node-long-content) {
  font-size: 13px;

  @media screen and (max-width: 960px) {
    font-size: 11px;
  }
  @media screen and (max-width: 794px) {
    font-size: 11px;
  }
  @media screen and (max-width: 370px) {
    font-size: 11px;
  }
}

:deep(ul.custom-node-long-content) {
  list-style-type: disc;
  list-style-position: inside;
  overflow-y: auto;
}

:deep(.custom-node-a-clickable:hover) {
  cursor: pointer;
}

:deep(.custom-node-tooltip) {
  text-decoration: underline;
}
</style>

<style scoped>
:deep(.vue-flow__node-toolbar) {
  align-items: left;
  background-color: #2d3748;
  padding: 8px;
  border-radius: 8px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.5);
  color: white;
  max-height: 200px;
  overflow-y: auto;
}

:deep(audio) {
  width: 200px;
  display: block;
}

:deep(p.small-text) {
  font-size: 12px;
  margin-bottom: 0.4rem;
}
:deep(p.small-text + hr) {
  margin-bottom: 0.4rem;
}
</style>
