<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { TimerSharp } from '@vicons/material'
import type { FlowchartDataNode_Countdown } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'
import {
  describeTimeout,
  formatDuration,
  formatRoutePoint,
  type TranslateFn,
} from './formatters'

const props = defineProps<NodeProps<FlowchartDataNode_Countdown['data']>>()
const { t } = useI18n()
const tf: TranslateFn = (k, n) => t(k, n ?? {})

const durationLabel = computed(() => formatDuration(props.data.seconds, tf))
const timeoutLabel = computed(() => describeTimeout(props.data.timeout, tf))
const isSleepWakeCountdown = computed(() => props.data.nodeId === 'C01S127')
const isOfflineWait = computed(
  () => props.data.seconds > 600 && !isSleepWakeCountdown.value,
)
const routePtLabel = computed(() =>
  props.data.routePt !== undefined ? formatRoutePoint(props.data.routePt) : '',
)
const routeFromLabel = computed(() =>
  props.data.routeFrom !== undefined ? formatRoutePoint(props.data.routeFrom) : '',
)
const routePathLabels = computed(() =>
  (props.data.routePath ?? []).map((pt) => formatRoutePoint(pt)),
)
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><TimerSharp /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.Countdown.title') }}</span>
      </div>
      <div class="custom-node-content">
        <ul class="custom-node-normal-ul">
          <li>
            {{ $t('comp.flowchart.tysy_release.field.seconds') }}: {{ durationLabel }}
          </li>
          <li v-if="isOfflineWait">
            {{ $t('comp.flowchart.tysy_release.field.offlineWait') }}:
            {{ $t('constant.boolean.human.true') }}
          </li>
          <li v-if="isSleepWakeCountdown">
            {{ $t('comp.flowchart.tysy_release.countdown.sleepWakeHint') }}
          </li>
          <li v-if="props.data.timeout && 'type' in props.data.timeout && props.data.timeout.type === 'jump'">
            {{ $t('comp.flowchart.tysy_release.timeout.jumpPrefix') }}
            <NodeJumpLink :target="props.data.timeout.target" />
          </li>
          <li v-else-if="timeoutLabel">{{ timeoutLabel }}</li>
          <li v-if="props.data.repairProgress">
            {{ $t('comp.flowchart.tysy_release.countdown.repairProgress') }}:
            {{ $t('constant.boolean.human.true') }}
          </li>
          <li v-if="routePtLabel">
            {{ $t('comp.flowchart.tysy_release.countdown.routeTarget', { pt: routePtLabel }) }}
          </li>
          <li v-if="routeFromLabel">
            {{ $t('comp.flowchart.tysy_release.countdown.routeFrom', { from: routeFromLabel }) }}
          </li>
          <li v-if="routePathLabels.length > 0">
            {{ $t('comp.flowchart.tysy_release.countdown.routePathLabel', { count: routePathLabels.length }) }}:
            <ul class="custom-node-normal-ul">
              <li v-for="(label, idx) in routePathLabels" :key="idx">
                <code>{{ label }}</code>
              </li>
            </ul>
          </li>
        </ul>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>seconds: <code>{{ props.data.seconds }}</code></p>
            <p v-if="props.data.repairProgress !== undefined">
              repairProgress: <code>{{ props.data.repairProgress }}</code>
            </p>
            <p v-if="routePtLabel">
              routePt: <code>{{ routePtLabel }}</code>
            </p>
            <p v-if="routeFromLabel">
              routeFrom: <code>{{ routeFromLabel }}</code>
            </p>
            <p v-if="routePathLabels.length > 0">
              routePath: <code>{{ routePathLabels.join(' → ') }}</code>
            </p>
            <div v-if="props.data.timeout && 'type' in props.data.timeout">
              <p>timeout:</p>
              <pre class="toolbar-json">{{ JSON.stringify(props.data.timeout, null, 2) }}</pre>
            </div>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
