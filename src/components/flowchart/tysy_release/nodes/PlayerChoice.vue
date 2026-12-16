<script setup lang="ts">
import { computed, inject } from 'vue'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { ReplyOutlined } from '@vicons/material'
import {
  symbolExternalIndex_TysyRelease,
  symbolL10nDataSingleLang_TysyRelease,
} from '@/constants/injection'
import type { FlowchartDataNode_PlayerChoice } from '../types'
import NodeJumpLink from './NodeJumpLink.vue'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_PlayerChoice['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!
const externalIndex = inject(symbolExternalIndex_TysyRelease)!

const achievementEntry = computed(() =>
  props.data.achievementId
    ? externalIndex.value.achievements[props.data.achievementId]
    : undefined,
)
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><ReplyOutlined /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.PlayerChoice.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p class="whitespace-pre-wrap">“{{ l10n[props.data.l10nKey] }}”</p>
        <ul
          class="custom-node-normal-ul mt-1"
          v-if="
            props.data.playerTextL10nKey ||
            achievementEntry ||
            props.data.nextNode ||
            props.data.feedbackNode
          "
        >
          <li v-if="props.data.playerTextL10nKey">
            {{ $t('comp.flowchart.tysy_release.field.playerText') }}:
            “{{ l10n[props.data.playerTextL10nKey] }}”
          </li>
          <li v-if="achievementEntry">
            {{ $t('comp.flowchart.tysy_release.node.AchievementUnlock.title') }}:
            {{ l10n[achievementEntry.nameL10nKey] ?? achievementEntry.name }}
          </li>
          <li v-if="props.data.feedbackNode">
            {{ $t('comp.flowchart.tysy_release.field.feedbackNode') }}:
            <NodeJumpLink :target="props.data.feedbackNode" />
          </li>
          <li v-if="props.data.nextNode">
            {{ $t('comp.flowchart.tysy_release.field.nextNode') }}:
            <NodeJumpLink :target="props.data.nextNode" />
          </li>
        </ul>
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>choiceId: <code>{{ props.data.choiceId }}</code></p>
            <p v-if="props.data.groupId">groupId: <code>{{ props.data.groupId }}</code></p>
            <p v-if="props.data.nextNode">nextNode: <code>{{ props.data.nextNode }}</code></p>
            <p v-if="props.data.feedbackNode">
              feedbackNode: <code>{{ props.data.feedbackNode }}</code>
            </p>
            <p v-if="props.data.achievementId">
              achievementId: <code>{{ props.data.achievementId }}</code>
            </p>
            <p>l10nKey: <code>{{ props.data.l10nKey }}</code></p>
            <p v-if="props.data.playerTextL10nKey">
              playerTextL10nKey: <code>{{ props.data.playerTextL10nKey }}</code>
            </p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
