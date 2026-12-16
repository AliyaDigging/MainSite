<script setup lang="ts">
import { computed, inject } from 'vue'
import type { NodeProps } from '@vue-flow/core'
import { Handle, Position } from '@vue-flow/core'
import { Icon } from '@vicons/utils'
import { ImageFilled } from '@vicons/material'
import {
  symbolExternalIndex_TysyRelease,
  symbolL10nDataSingleLang_TysyRelease,
} from '@/constants/injection'
import type { FlowchartDataNode_PhotoMessage } from '../types'
import StepBadges from './StepBadges.vue'

const props = defineProps<NodeProps<FlowchartDataNode_PhotoMessage['data']>>()
const l10n = inject(symbolL10nDataSingleLang_TysyRelease)!
const externalIndex = inject(symbolExternalIndex_TysyRelease)!

const photoEntry = computed(() => externalIndex.value.photos[props.data.photoId])
</script>

<template>
  <div>
    <Handle type="target" :position="Position.Top" />
    <div>
      <div>
        <Icon class="custom-node-icon"><ImageFilled /></Icon>
        <span class="custom-node-title">{{ $t('comp.flowchart.tysy_release.node.PhotoMessage.title') }}</span>
      </div>
      <div class="custom-node-content">
        <p>{{ l10n[props.data.photoL10nKey] ?? photoEntry?.title }}</p>
        <img v-if="photoEntry" :src="photoEntry.webPath" class="w-full rounded my-1" />
        <StepBadges :data="props.data" :node-id="props.id">
          <template #toolbar>
            <p>photoId: <code>{{ props.data.photoId }}</code></p>
            <p v-if="props.data.speaker">speaker: <code>{{ props.data.speaker }}</code></p>
            <p v-if="props.data.avatarId">avatarId: <code>{{ props.data.avatarId }}</code></p>
            <p>photoL10nKey: <code>{{ props.data.photoL10nKey }}</code></p>
          </template>
        </StepBadges>
      </div>
    </div>
    <Handle type="source" :position="Position.Bottom" />
  </div>
</template>
