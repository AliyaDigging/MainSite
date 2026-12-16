<script setup lang="ts">
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { MovieOutlined } from '@vicons/material'
import type { FlowchartDataNode_Credits } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_Credits['data']>>()
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><MovieOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.Credits.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p>{{ $t('comp.flowchart.tysy_release.credits.desc') }}</p>
        <p v-if="props.data.nextNode" class="mt-1">
          {{ $t('comp.flowchart.tysy_release.field.nextNode') }}:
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
