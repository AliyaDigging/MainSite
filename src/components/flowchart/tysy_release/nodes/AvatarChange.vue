<script setup lang="ts">
import { computed } from 'vue'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { AccountCircleOutlined } from '@vicons/material'
import type { FlowchartDataNode_AvatarChange } from '../types'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_AvatarChange['data']>>()
const avatarPreview = computed(() => {
  const aid = props.data.avatarId
  if (!aid) return null
  return `/aliya/tysy_release/images/avatar/avatar_${aid}.png`
})
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><AccountCircleOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.AvatarChange.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p>{{ $t(`comp.flowchart.tysy_release.avatarAction.${props.data.action}`) }}</p>
        <img v-if="avatarPreview" :src="avatarPreview" class="w-10 h-10 rounded object-cover mt-1" />
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>action: <code>{{ props.data.action }}</code></p>
            <p v-if="props.data.avatarId">avatarId: <code>{{ props.data.avatarId }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
