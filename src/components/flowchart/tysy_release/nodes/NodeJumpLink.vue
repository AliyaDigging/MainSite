<script setup lang="ts">
import { inject } from 'vue'
import {
  symbolFlowchartCatalog_TysyRelease,
  symbolFlowchartSelection,
  symbolUseVueFlow,
} from '@/constants/injection'
import { emitJumpToOther } from '@/utils/flowchart'
import { flowchartBus } from '@/utils/flowchartEvents'

const props = defineProps<{
  target: string
  flowchartName?: string
  vueFlowNodeId?: string
  label?: string
}>()

const vueflow = inject(symbolUseVueFlow, null)
const selection = inject(symbolFlowchartSelection, null)
const catalogData = inject(symbolFlowchartCatalog_TysyRelease, null)

function handleJump() {
  const vfId = props.vueFlowNodeId ?? `${props.target}__1`

  if (props.flowchartName) {
    emitJumpToOther({
      gameId: selection?.value[0],
      versionId: selection?.value[1],
      flowchartName: props.flowchartName,
      nodeId: vfId,
      highlighted: true,
    })
    return
  }

  if (vueflow?.findNode(vfId)) {
    flowchartBus.emit('fit-in-view', { nodeId: vfId, highlighted: true })
    return
  }

  if (vueflow?.findNode(props.target)) {
    flowchartBus.emit('fit-in-view', { nodeId: props.target, highlighted: true })
    return
  }

  const catalog = catalogData?.value?.catalog
  if (catalog) {
    for (const [dayName, meta] of Object.entries(catalog)) {
      if (meta.entryNodeId === vfId || meta.entryNodeId === props.target) {
        emitJumpToOther({
          gameId: selection?.value[0],
          versionId: selection?.value[1],
          flowchartName: dayName,
          nodeId: meta.entryNodeId,
          highlighted: true,
        })
        return
      }
    }
  }

  flowchartBus.emit('fit-in-view', { nodeId: vfId, highlighted: true })
}
</script>

<template>
  <a
    href="javascript:void(0)"
    class="custom-node-a-clickable underline"
    @click.stop.prevent="handleJump"
  >
    <slot><code>{{ label ?? target }}</code></slot>
  </a>
</template>
