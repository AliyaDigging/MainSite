<script setup lang="ts">
import { computed, inject } from 'vue'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { EmojiEventsOutlined } from '@vicons/material'
import {
  symbolExternalIndex_TysyRelease,
  symbolL10nDataSingleLang_TysyRelease,
} from '@/constants/injection'
import type { FlowchartDataNode_AchievementUnlock } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_AchievementUnlock['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!
const externalIndex = inject(symbolExternalIndex_TysyRelease)!

const achEntry = computed(() => externalIndex.value.achievements[props.data.achievementId])
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><EmojiEventsOutlined /></Icon>
        <span class="custom-node-title">{{
          $t('comp.flowchart.tysy_release.node.AchievementUnlock.title')
        }}</span>
      </div>
      <div class="custom-node-content">
        <div v-if="achEntry" class="flex items-start gap-2 my-1">
          <img :src="achEntry.iconPath" class="w-9 h-9 rounded shrink-0" />
          <div>
            <p><b>{{ l10n[achEntry.nameL10nKey] ?? achEntry.name }}</b></p>
            <p class="text-xs opacity-80">{{ l10n[achEntry.descL10nKey] ?? achEntry.description }}</p>
          </div>
        </div>
        <p v-if="props.data.nextNode" class="mt-1">
          {{ $t('comp.flowchart.tysy_release.field.nextNode') }}:
          <NodeJumpLink :target="props.data.nextNode" />
        </p>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>achievementId: <code>{{ props.data.achievementId }}</code></p>
            <p v-if="props.data.nextNode">nextNode: <code>{{ props.data.nextNode }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
