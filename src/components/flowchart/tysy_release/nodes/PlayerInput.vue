<script setup lang="ts">
import { computed, inject } from 'vue'
import { useI18n } from 'vue-i18n'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { KeyboardOutlined } from '@vicons/material'
import { symbolL10nDataSingleLang_TysyRelease } from '@/constants/injection'
import type { FlowchartDataNode_PlayerInput } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'
import { translateStatusField, type TranslateFn } from './formatters'

const props = defineProps<NodeProps<FlowchartDataNode_PlayerInput['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!
const { t } = useI18n()
const tf: TranslateFn = (k, n) => t(k, n ?? {})

const describedRules = computed(() =>
  props.data.rules.map((rule) => {
    const tol =
      rule.tolerance !== undefined
        ? t('comp.flowchart.tysy_release.input.tolerance', { tol: rule.tolerance })
        : ''
    let desc: string
    if (rule.field) {
      desc = t('comp.flowchart.tysy_release.input.checkField', {
        field: translateStatusField(rule.field, tf),
        tolerance: tol,
      })
    } else if (rule.coord === 'c804') {
      desc = t('comp.flowchart.tysy_release.input.checkCoordC804', { tolerance: tol })
    } else if (Array.isArray(rule.coord)) {
      const mask = rule.mask
        ? t('comp.flowchart.tysy_release.input.mask', { mask: rule.mask })
        : ''
      desc = t('comp.flowchart.tysy_release.input.checkCoordFixed', {
        x: rule.coord[0],
        y: rule.coord[1],
        mask,
        tolerance: tol,
      })
    } else {
      desc = t('comp.flowchart.tysy_release.input.checkGeneric')
    }
    return { desc, nextNode: rule.next_node }
  }),
)
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><KeyboardOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.PlayerInput.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p class="whitespace-pre-wrap">{{ l10n[props.data.l10nKey] }}</p>
        <ul
          v-if="describedRules.length > 0 || props.data.failNextNode"
          class="custom-node-normal-ul mt-1"
        >
          <li v-for="(item, i) in describedRules" :key="i">
            {{ item.desc }}
            <template v-if="item.nextNode">
              → <NodeJumpLink :target="item.nextNode" />
            </template>
          </li>
          <li v-if="props.data.failNextNode">
            {{ $t('comp.flowchart.tysy_release.field.failNextNode') }}:
            <NodeJumpLink :target="props.data.failNextNode" />
          </li>
        </ul>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>l10nKey: <code>{{ props.data.l10nKey }}</code></p>
            <p v-if="props.data.failNextNode">
              failNextNode: <code>{{ props.data.failNextNode }}</code>
            </p>
            <div v-if="props.data.rules.length > 0">
              <p>rules:</p>
              <pre class="toolbar-json">{{ JSON.stringify(props.data.rules, null, 2) }}</pre>
            </div>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
