<script setup lang="ts">
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { NodeToolbar } from '@vue-flow/node-toolbar'
import { Icon } from '@vicons/utils'
import { ExternalLink } from '@vicons/tabler'
import type { FlowchartDataNode_SwitchDay } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'

const props = defineProps<NodeProps<FlowchartDataNode_SwitchDay['data']>>()
</script>

<template>
  <NodeToolbar :position="Position.Top">
    <p>targetFlowchart: <code>{{ props.data.targetFlowchart }}</code></p>
    <p>targetNodeId: <code>{{ props.data.targetNodeId }}</code></p>
    <p>targetVueFlowNodeId: <code>{{ props.data.targetVueFlowNodeId }}</code></p>
  </NodeToolbar>

  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><ExternalLink /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.SwitchDay.title') }}</span>
      </div>
      <div class="custom-node-content mt-1">
        <p>
          {{ $t('comp.flowchart.tysy_release.switchDay.goTo', { day: props.data.targetFlowchart }) }}:
          <NodeJumpLink
            :target="props.data.targetNodeId"
            :flowchart-name="props.data.targetFlowchart"
            :vue-flow-node-id="props.data.targetVueFlowNodeId"
          />
        </p>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
