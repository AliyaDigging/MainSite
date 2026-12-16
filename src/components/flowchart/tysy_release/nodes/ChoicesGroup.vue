<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { PlaylistAddCheckOutlined } from '@vicons/material'
import type { FlowchartDataNode_ChoicesGroup } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'
import { describeTimeout, formatDuration, type TranslateFn } from './formatters'

const props = defineProps<NodeProps<FlowchartDataNode_ChoicesGroup['data']>>()
const { t } = useI18n()
const tf: TranslateFn = (k, n) => t(k, n ?? {})

const durationLabel = computed(() =>
  props.data.seconds > 0
    ? formatDuration(props.data.seconds, tf)
    : t('comp.flowchart.tysy_release.timeout.noLimit'),
)
const timeoutLabel = computed(() => describeTimeout(props.data.timeout, tf))
const isIntroTwoOfThree = computed(() => props.data.nextNode === 'C01S023')
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><PlaylistAddCheckOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.ChoicesGroup.title') }}</span>
      </div>
      <div class="custom-node-content">
        <ul class="custom-node-normal-ul">
          <li>
            {{ $t('comp.flowchart.tysy_release.choicesGroup.timeLimit') }}: {{ durationLabel }}
          </li>
          <li v-if="props.data.timeout && 'type' in props.data.timeout && props.data.timeout.type === 'jump'">
            {{ $t('comp.flowchart.tysy_release.timeout.jumpPrefix') }}
            <NodeJumpLink :target="props.data.timeout.target" />
          </li>
          <li v-else-if="timeoutLabel">{{ timeoutLabel }}</li>
          <li v-if="props.data.nextNode">
            <template v-if="isIntroTwoOfThree">
              {{ $t('comp.flowchart.tysy_release.choicesGroup.introTwoOfThreePrefix') }}
              <NodeJumpLink :target="props.data.nextNode" />
              ({{ $t('comp.flowchart.tysy_release.field.returnNode') }}:
              <NodeJumpLink target="C01S_INTRO_RETURN" />)
            </template>
            <template v-else>
              {{ $t('comp.flowchart.tysy_release.choicesGroup.onCompletePrefix') }}
              <NodeJumpLink :target="props.data.nextNode" />
            </template>
          </li>
        </ul>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>groupId: <code>{{ props.data.groupId }}</code></p>
            <p>seconds: <code>{{ props.data.seconds }}</code></p>
            <p v-if="props.data.nextNode">nextNode: <code>{{ props.data.nextNode }}</code></p>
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
