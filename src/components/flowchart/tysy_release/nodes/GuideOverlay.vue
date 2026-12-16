<script setup lang="ts">
import { computed, inject } from 'vue'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { HelpOutlineOutlined } from '@vicons/material'
import { symbolL10nDataSingleLang_TysyRelease } from '@/constants/injection'
import type { FlowchartDataNode_GuideOverlay, GuideShowPayload } from '../types'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_GuideOverlay['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!

const payload = computed<GuideShowPayload | null>(() => {
  const raw = (props.data.rawMatch ?? props.data.match) as GuideShowPayload | undefined
  return raw && typeof raw === 'object' ? raw : null
})

const guideText = computed(() => {
  if (props.data.l10nKey && l10n.value[props.data.l10nKey]) {
    return l10n.value[props.data.l10nKey]
  }
  return payload.value?.text ?? ''
})

const targetRects = computed(() => {
  const targets = payload.value?.targets
  if (!Array.isArray(targets)) return []
  return targets
    .filter((t) => Array.isArray(t?.rect) && t.rect.length === 4)
    .map((t) => {
      const [x, y, w, h] = t.rect
      return {
        topLeft: `(${x}, ${y})`,
        topRight: `(${x + w}, ${y})`,
        bottomLeft: `(${x}, ${y + h})`,
        bottomRight: `(${x + w}, ${y + h})`,
      }
    })
})
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><HelpOutlineOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.GuideOverlay.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p>{{ $t(`comp.flowchart.tysy_release.guideAction.${props.data.action}`) }}</p>
        <p v-if="guideText" class="whitespace-pre-wrap mt-1">
          {{ $t('comp.flowchart.tysy_release.guide.text') }}: {{ guideText }}
        </p>
        <ul
          v-if="
            targetRects.length > 0 ||
            payload?.alpha !== undefined ||
            payload?.text_pos ||
            payload?.text_width !== undefined
          "
          class="custom-node-normal-ul mt-1"
        >
          <li v-if="payload?.text_pos">
            {{ $t('comp.flowchart.tysy_release.guide.textPos') }}:
            <code>({{ payload.text_pos[0] }}, {{ payload.text_pos[1] }})</code>
          </li>
          <li v-if="payload?.text_width !== undefined">
            {{ $t('comp.flowchart.tysy_release.guide.textWidth') }}:
            <code>{{ payload.text_width }}</code>
          </li>
          <li v-if="payload?.alpha !== undefined">
            {{ $t('comp.flowchart.tysy_release.guide.alpha') }}:
            <code>{{ payload.alpha }}</code>
          </li>
          <li v-for="(rect, idx) in targetRects" :key="idx">
            {{
              targetRects.length > 1
                ? $t('comp.flowchart.tysy_release.guide.rectIndexed', { index: idx + 1 })
                : $t('comp.flowchart.tysy_release.guide.rect')
            }}:
            <ul class="custom-node-normal-ul">
              <li>
                {{ $t('comp.flowchart.tysy_release.guide.topLeft') }}:
                <code>{{ rect.topLeft }}</code>
              </li>
              <li>
                {{ $t('comp.flowchart.tysy_release.guide.topRight') }}:
                <code>{{ rect.topRight }}</code>
              </li>
              <li>
                {{ $t('comp.flowchart.tysy_release.guide.bottomLeft') }}:
                <code>{{ rect.bottomLeft }}</code>
              </li>
              <li>
                {{ $t('comp.flowchart.tysy_release.guide.bottomRight') }}:
                <code>{{ rect.bottomRight }}</code>
              </li>
            </ul>
          </li>
        </ul>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>action: <code>{{ props.data.action }}</code></p>
            <p v-if="props.data.l10nKey">l10nKey: <code>{{ props.data.l10nKey }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
