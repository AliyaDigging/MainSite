<script setup lang="ts">
import { computed, inject } from 'vue'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { MessageOutlined } from '@vicons/material'
import {
  symbolExternalIndex_TysyRelease,
  symbolL10nDataSingleLang_TysyRelease,
} from '@/constants/injection'
import type { FlowchartDataNode_NpcMessage } from '../types'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_NpcMessage['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!
const externalIndex = inject(symbolExternalIndex_TysyRelease)!

const speakerInfo = computed(() => externalIndex.value.speakers[props.data.speaker])
const avatarPath = computed(() => {
  const aid = props.data.avatarId
  if (aid && externalIndex.value.speakers[aid]?.avatarPath) {
    return externalIndex.value.speakers[aid].avatarPath
  }
  if (aid === 'C804_1') return '/aliya/tysy_release/images/avatar/avatar_C804_1.png'
  if (aid === 'C804_A') return '/aliya/tysy_release/images/avatar/avatar_C804_A.png'
  if (aid === 'C804_B') return '/aliya/tysy_release/images/avatar/avatar_C804_B.png'
  if (aid === 'C804_C') return '/aliya/tysy_release/images/avatar/avatar_C804_C.png'
  return speakerInfo.value?.avatarPath
})

const speakerDisplay = computed(() => {
  if (props.data.displayNameL10nKey) {
    return l10n.value[props.data.displayNameL10nKey] ?? props.data.displayName
  }
  return l10n.value[`speaker:${props.data.speaker}`] ?? props.data.speaker
})
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><MessageOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.NpcMessage.title') }}</span>
      </div>
      <div class="custom-node-content">
        <div class="flex items-center gap-2 my-1">
          <img v-if="avatarPath" :src="avatarPath" class="w-7 h-7 rounded object-cover shrink-0" />
          <b>{{ speakerDisplay }}</b>
        </div>
        <p class="whitespace-pre-wrap">{{ l10n[props.data.l10nKey] }}</p>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>speaker: <code>{{ props.data.speaker }}</code></p>
            <p v-if="props.data.avatarId">avatarId: <code>{{ props.data.avatarId }}</code></p>
            <p v-if="props.data.displayName">displayName: <code>{{ props.data.displayName }}</code></p>
            <p>l10nKey: <code>{{ props.data.l10nKey }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
