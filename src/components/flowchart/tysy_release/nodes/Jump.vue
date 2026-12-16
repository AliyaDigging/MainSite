<script setup lang="ts">
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { RedoOutlined } from '@vicons/material'
import type { FlowchartDataNode_Jump } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_Jump['data']>>()
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><RedoOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.Jump.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p>
          {{ $t('comp.flowchart.tysy_release.jump.prefix') }}
          <NodeJumpLink :target="props.data.nextNode" />
        </p>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>nextNode: <code>{{ props.data.nextNode }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
