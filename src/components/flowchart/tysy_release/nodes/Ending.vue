<script setup lang="ts">
import { inject } from 'vue'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { FlagOutlined } from '@vicons/material'
import { symbolL10nDataSingleLang_TysyRelease } from '@/constants/injection'
import type { FlowchartDataNode_Ending } from '../types'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_Ending['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><FlagOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.Ending.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p>
          {{ $t('comp.flowchart.tysy_release.field.endingType') }}:
          {{ $t(`comp.flowchart.tysy_release.endingType.${props.data.endingType}`) }}
        </p>
        <p class="whitespace-pre-wrap mt-1">{{ l10n[props.data.l10nKey] }}</p>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>endingType: <code>{{ props.data.endingType }}</code></p>
            <p>l10nKey: <code>{{ props.data.l10nKey }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
