<script setup lang="ts">
import { inject } from 'vue'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { QuickreplyOutlined } from '@vicons/material'
import { symbolL10nDataSingleLang_TysyRelease } from '@/constants/injection'
import type { FlowchartDataNode_PlayerMessage } from '../types'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_PlayerMessage['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><QuickreplyOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.PlayerMessage.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p class="whitespace-pre-wrap">{{ l10n[props.data.l10nKey] }}</p>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p v-if="props.data.speaker">speaker: <code>{{ props.data.speaker }}</code></p>
            <p v-if="props.data.avatarId">avatarId: <code>{{ props.data.avatarId }}</code></p>
            <p>l10nKey: <code>{{ props.data.l10nKey }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
