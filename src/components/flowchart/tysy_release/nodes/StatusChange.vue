<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { MonitorHeartOutlined } from '@vicons/material'
import type { FlowchartDataNode_StatusChange } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'
import { translateStatusField, type TranslateFn } from './formatters'

const props = defineProps<NodeProps<FlowchartDataNode_StatusChange['data']>>()
const { t } = useI18n()
const tf: TranslateFn = (k, n) => t(k, n ?? {})

const statusDescriptions = computed(() => {
  const sc = props.data.statusChange
  const lines: string[] = []

  if (sc.suit_worn !== undefined) {
    lines.push(
      t('comp.flowchart.tysy_release.status.suitWorn', {
        val: t(`constant.boolean.human.${Boolean(sc.suit_worn)}`),
      }),
    )
  }

  if (sc.set && typeof sc.set === 'object') {
    for (const [k, v] of Object.entries(sc.set)) {
      const unit = k === 'energy' ? '%' : k.includes('temp') ? '°C' : ''
      lines.push(
        t('comp.flowchart.tysy_release.status.setField', {
          field: translateStatusField(k, tf),
          val: `${v}${unit}`,
        }),
      )
    }
  }

  if (sc.hypothermia && typeof sc.hypothermia === 'object') {
    if (sc.hypothermia.stop) {
      lines.push(t('comp.flowchart.tysy_release.status.hypothermiaStop'))
    } else {
      lines.push(
        t('comp.flowchart.tysy_release.status.hypothermiaStart', {
          start: sc.hypothermia.start_temp ?? 22,
          drop: sc.hypothermia.drop ?? 0.1,
          interval: sc.hypothermia.interval ?? 15,
        }),
      )
    }
  }

  return lines
})
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><MonitorHeartOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.StatusChange.title') }}</span>
      </div>
      <div class="custom-node-content">
        <ul class="custom-node-normal-ul">
          <li v-for="(line, i) in statusDescriptions" :key="i">{{ line }}</li>
          <li v-if="props.data.statusChange.hypothermia?.death_node">
            {{ $t('comp.flowchart.tysy_release.field.deathNode') }}:
            <NodeJumpLink :target="props.data.statusChange.hypothermia.death_node" />
          </li>
        </ul>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>statusChange:</p>
            <pre class="toolbar-json">{{ JSON.stringify(props.data.statusChange, null, 2) }}</pre>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
