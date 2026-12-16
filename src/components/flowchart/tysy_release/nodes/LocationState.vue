<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { LocationOnOutlined } from '@vicons/material'
import type { FlowchartDataNode_LocationState } from '../types'
import StepBadges from './StepBadges.vue'
import { translateLocation, type TranslateFn } from './formatters'

const props = defineProps<NodeProps<FlowchartDataNode_LocationState['data']>>()
const { t } = useI18n()
const tf: TranslateFn = (k, n) => t(k, n ?? {})

const locations = computed(() => {
  const loc = props.data.locationId
  if (!loc) return []
  return (Array.isArray(loc) ? loc : [loc]).map((id) => translateLocation(id, tf))
})
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><LocationOnOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.LocationState.title') }}</span>
      </div>
      <div class="custom-node-content">
        <ul class="custom-node-normal-ul">
          <li>{{ $t(`comp.flowchart.tysy_release.locationAction.${props.data.action}`) }}</li>
          <li v-if="locations.length > 0">
            {{ $t('comp.flowchart.tysy_release.locationAction.targets') }}: {{ locations.join('、') }}
          </li>
          <li v-if="props.data.visible !== undefined">
            {{ $t('comp.flowchart.tysy_release.locationAction.visible') }}:
            {{ $t(`constant.boolean.human.${props.data.visible}`) }}
          </li>
          <li v-if="props.data.lit !== undefined">
            {{ $t('comp.flowchart.tysy_release.locationAction.lit') }}:
            {{ $t(`constant.boolean.human.${props.data.lit}`) }}
          </li>
        </ul>
        <StepBadges :data="props.data" :node-id="props.id" :hide-locations="true">
          <template #toolbar>
            <p>action: <code>{{ props.data.action }}</code></p>
            <p v-if="props.data.visible !== undefined">
              visible: <code>{{ props.data.visible }}</code>
            </p>
            <p v-if="props.data.lit !== undefined">lit: <code>{{ props.data.lit }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
