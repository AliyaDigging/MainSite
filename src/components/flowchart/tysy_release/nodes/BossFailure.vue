<script setup lang="ts">
import { inject } from 'vue'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { ErrorOutlineOutlined } from '@vicons/material'
import { symbolL10nDataSingleLang_TysyRelease } from '@/constants/injection'
import type { FlowchartDataNode_BossFailure } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_BossFailure['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><ErrorOutlineOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.BossFailure.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p class="whitespace-pre-wrap">{{ l10n[props.data.l10nKey] }}</p>
        <p class="mt-1">
          {{ $t('comp.flowchart.tysy_release.bossFailure.retryLink') }}:
          <NodeJumpLink :target="props.data.retryTarget" flowchart-name="DAY1" />
        </p>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>l10nKey: <code>{{ props.data.l10nKey }}</code></p>
            <p>retryTarget: <code>{{ props.data.retryTarget }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
