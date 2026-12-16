<script setup lang="ts">
import { inject } from 'vue'
import { useI18n } from 'vue-i18n'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { MapOutlined } from '@vicons/material'
import { symbolL10nDataSingleLang_TysyRelease } from '@/constants/injection'
import type { FlowchartDataNode_MapTrigger } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'
import { describeTimeout, formatDuration, type TranslateFn } from './formatters'

const props = defineProps<NodeProps<FlowchartDataNode_MapTrigger['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!
const { t } = useI18n()
const tf: TranslateFn = (k, n) => t(k, n ?? {})
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><MapOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.MapTrigger.title') }}</span>
      </div>
      <div class="custom-node-content">
        <ul class="custom-node-normal-ul">
          <li>
            {{ $t('comp.flowchart.tysy_release.field.required') }}:
            {{ $t(`constant.boolean.human.${props.data.required}`) }}
          </li>
          <li v-if="props.data.returnNode">
            {{ $t('comp.flowchart.tysy_release.field.returnNode') }}:
            <NodeJumpLink :target="props.data.returnNode" />
          </li>
          <li v-if="props.data.deathNode">
            {{ $t('comp.flowchart.tysy_release.field.deathNode') }}:
            <NodeJumpLink :target="props.data.deathNode" />
          </li>
          <li v-if="props.data.urgePhases?.length">
            {{ $t('comp.flowchart.tysy_release.map.urgePhases') }}:
            <ul class="custom-node-normal-ul">
              <li v-for="(p, i) in props.data.urgePhases" :key="i">
                <span>{{ formatDuration(p.duration, tf) }}</span>
                <span v-if="p.l10nKey"> — “{{ l10n[p.l10nKey] }}”</span>
                <span v-if="p.timeout && 'type' in p.timeout && p.timeout.type === 'jump'">
                  ({{ $t('comp.flowchart.tysy_release.timeout.jumpPrefix') }}
                  <NodeJumpLink :target="p.timeout.target" />)
                </span>
                <span v-else-if="describeTimeout(p.timeout, tf)">
                  ({{ describeTimeout(p.timeout, tf) }})
                </span>
              </li>
            </ul>
          </li>
        </ul>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>required: <code>{{ props.data.required }}</code></p>
            <p v-if="props.data.returnNode">returnNode: <code>{{ props.data.returnNode }}</code></p>
            <p v-if="props.data.deathNode">deathNode: <code>{{ props.data.deathNode }}</code></p>
            <div v-if="props.data.urgePhases?.length">
              <p>urgePhases:</p>
              <pre class="toolbar-json">{{ JSON.stringify(props.data.urgePhases, null, 2) }}</pre>
            </div>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
