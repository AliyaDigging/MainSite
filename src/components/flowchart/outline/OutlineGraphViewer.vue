<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, toRaw, watch } from 'vue'
import { VueFlow, useVueFlow, type Edge, type GraphNode, type Node } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls, ControlButton } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'
import { useWindowSize } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { useFlowchartLayout } from '@/composables/flowchart/useFlowchartLayout'
import type { OutlineEdge, OutlineNode, StoryOutlineGraph } from '../aliya2_demo/types/script14'
import type { ChatConfig_Channel } from '../aliya2_demo/types/script6'
import OutlineNodeCard from './OutlineNode.vue'
import { initialOutlineNode, outlineNodeColors, type OutlineFocus } from './outline'

const props = defineProps<{
  graph: StoryOutlineGraph
  channels: ChatConfig_Channel
  flowchartChannels: Record<string, string | null>
  selectedNodeId?: string
  selectedEdgeId?: string
  focus: OutlineFocus | null
  debug: boolean
}>()
const emit = defineEmits<{
  selectNode: [nodeId: string]
  selectEdge: [edgeId: string]
  clearSelection: []
}>()
const { t: translate } = useI18n()
const { width } = useWindowSize()
const flowId = 'story-outline-' + props.graph.id
const vueflow = useVueFlow(flowId)
const vueflowLayout = useFlowchartLayout(flowId)
const graphData = structuredClone(toRaw(props.graph.data))
const nodes = ref<Node<OutlineNode['data']>[]>(graphData.nodes)
const edges = ref<Edge<OutlineEdge['data']>[]>(graphData.edges)
const nodeSlots = Object.keys(outlineNodeColors).map((type) => ({ slot: 'node-' + type }))
const showMiniMap = ref(width.value >= 960)
const ready = ref(false)
let initialized = false
let disposed = false
let focusEpoch = 0
const fitParams = { padding: 0.15, minZoom: 0.01, maxZoom: 0.9, duration: 200 }
const miniMapStyle = computed(() => (width.value < 600 ? { width: '120px', height: '85px' } : {}))

function syncSelection() {
  vueflow.removeSelectedElements()
  const selectedNode = props.selectedNodeId ? vueflow.findNode(props.selectedNodeId) : undefined
  const selectedEdge = props.selectedEdgeId ? vueflow.findEdge(props.selectedEdgeId) : undefined
  if (selectedNode) vueflow.addSelectedNodes([selectedNode])
  if (selectedEdge) vueflow.addSelectedEdges([selectedEdge])
}

async function focusNode(nodeId: string) {
  const epoch = ++focusEpoch
  await nextTick()
  if (disposed || epoch !== focusEpoch || !ready.value || !vueflow.findNode(nodeId)) return
  await vueflow.fitView({
    nodes: [nodeId],
    padding: 0.4,
    minZoom: 0.75,
    maxZoom: 0.9,
    duration: 200,
  })
  if (!disposed && epoch === focusEpoch && props.debug)
    console.info(translate('view.outline.debug.focus', { node: nodeId }))
}

async function initializeGraph() {
  if (disposed || initialized) return
  initialized = true
  await nextTick()
  if (disposed) return
  nodes.value = vueflowLayout.layout(nodes.value, edges.value, 'TB', { measureDom: true })
  await nextTick()
  if (disposed) return
  ready.value = true
  syncSelection()
  if (props.debug)
    console.info(
      translate('view.outline.debug.layout', {
        graph: props.graph.id,
        node: nodes.value.length,
        edge: edges.value.length,
      }),
    )
  const target = props.focus?.nodeId ?? initialOutlineNode(props.graph)?.id
  if (target) await focusNode(target)
}

function fitAll() {
  focusEpoch += 1
  if (ready.value) void vueflow.fitView(fitParams)
}

function miniMapColor(node: GraphNode) {
  return outlineNodeColors[node.type as OutlineNode['type']] ?? '#64748b'
}

watch(
  () => [props.selectedNodeId, props.selectedEdgeId],
  () => {
    if (ready.value) syncSelection()
  },
)
watch(
  () => props.focus,
  (focus) => {
    if (focus && ready.value) void focusNode(focus.nodeId)
  },
)
onBeforeUnmount(() => {
  disposed = true
  focusEpoch += 1
})
defineExpose({ fitAll })
</script>

<template>
  <div class="outline-graph">
    <VueFlow
      :id="flowId"
      :nodes="nodes"
      :edges="edges"
      :min-zoom="0.01"
      :max-zoom="3"
      :nodes-draggable="false"
      :nodes-connectable="false"
      :edges-updatable="false"
      :delete-key-code="null"
      @nodes-initialized="initializeGraph"
      @node-click="emit('selectNode', $event.node.id)"
      @edge-click="emit('selectEdge', $event.edge.id)"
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
      <MiniMap
        v-if="showMiniMap"
        :style="miniMapStyle"
        :node-color="miniMapColor"
        pannable
        zoomable
      />
      <template v-for="nodeSlot in nodeSlots" :key="nodeSlot.slot" #[nodeSlot.slot]="nodeProps">
        <OutlineNodeCard
          v-bind="nodeProps"
          :channels="channels"
          :flowchart-channels="flowchartChannels"
        />
      </template>
    </VueFlow>
  </div>
</template>

<style scoped>
.outline-graph {
  width: 100%;
  height: 100%;
  background: var(--p-content-background, #f8fafc);
}
:deep(.vue-flow__node) {
  padding: 0;
  border: 0;
  box-sizing: border-box;
}
:deep(.vue-flow__edge.selected .vue-flow__edge-path) {
  stroke-width: 3;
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
