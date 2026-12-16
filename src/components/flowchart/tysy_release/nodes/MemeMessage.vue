<script setup lang="ts">
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { EmojiEmotionsOutlined } from '@vicons/material'
import type { FlowchartDataNode_MemeMessage } from '../types'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_MemeMessage['data']>>()
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><EmojiEmotionsOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.MemeMessage.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p>
          {{ $t('comp.flowchart.tysy_release.field.memeId') }}:
          <code>{{ props.data.memeId }}</code>
        </p>
        <img
          :src="`/aliya/tysy_release/images/meme/${props.data.memeId}.png`"
          :alt="props.data.memeId"
          :title="props.data.memeId"
          class="w-24 mx-auto my-1 rounded"
        />
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>memeId: <code>{{ props.data.memeId }}</code></p>
            <p v-if="props.data.speaker">speaker: <code>{{ props.data.speaker }}</code></p>
            <p v-if="props.data.avatarId">avatarId: <code>{{ props.data.avatarId }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
