<script setup lang="ts">
import { computed } from 'vue'
import { Handle, Position, type NodeProps } from '@vue-flow/core'
import { useI18n } from 'vue-i18n'
import Tag from 'primevue/tag'
import { useSiteSettingStore } from '@/stores/setting'
import type { OutlineNode, OutlineHandle } from '../aliya2_demo/types/script14'
import type { ChatConfig_Channel } from '../aliya2_demo/types/script6'
import { initialWaitState, outlineNodeColors } from './outline'

const props = defineProps<
  NodeProps<OutlineNode['data'], object, OutlineNode['type']> & {
    channels: ChatConfig_Channel
    flowchartChannels: Record<string, string | null>
  }
>()
const { t: translate } = useI18n()
const setting = useSiteSettingStore()
const channelName = computed(() => {
  const isConversationStart =
    props.type === 'OutlineStory' &&
    'eventKind' in props.data &&
    props.data.eventKind === 'conversationStart'
  const channelId = isConversationStart
    ? props.flowchartChannels[props.data.actualJumpInfo.flowchartId]
    : props.data.channelId
  const channel = channelId ? props.channels[channelId] : undefined
  const language = setting.l10nlang === 'en-us' ? 'en-us' : 'zh-cn'
  return (
    channel?.name[language]?.trim() ||
    channel?.name['zh-cn']?.trim() ||
    channelId ||
    translate('view.outline.notAvailable')
  )
})
const color = computed(() => outlineNodeColors[props.type])
const afterWait = computed(() =>
  props.type === 'OutlineStory' && 'afterWait' in props.data ? props.data.afterWait : undefined,
)
const positions = {
  top: Position.Top,
  bottom: Position.Bottom,
  left: Position.Left,
  right: Position.Right,
}
const status = computed(() => {
  if (props.type === 'OutlineTimedWait' && 'totalSeconds' in props.data) {
    return translate('view.outline.durationSeconds', { seconds: props.data.totalSeconds })
  }
  if (props.type === 'OutlineWait' && 'initialSatisfied' in props.data) {
    return translate('view.outline.initial.' + initialWaitState(props.data.initialSatisfied))
  }
  if (props.type === 'OutlineExternalUnlock' && 'sourceKind' in props.data) {
    return translate('view.outline.sourceKind.' + props.data.sourceKind)
  }
  return ''
})

function handleStyle(handle: OutlineHandle) {
  return handle.position === 'left' || handle.position === 'right'
    ? { top: handle.offsetPercent + '%' }
    : { left: handle.offsetPercent + '%' }
}
</script>

<template>
  <div
    class="outline-node"
    :class="{ 'is-selected': selected }"
    :style="{ '--outline-color': color }"
  >
    <Handle
      v-for="handle in data.handles"
      :key="handle.id"
      :id="handle.id"
      :type="handle.type"
      :position="positions[handle.position]"
      :style="handleStyle(handle)"
      :connectable="false"
      :title="handle.id"
    />
    <div class="node-kind">
      <span>{{ translate('view.outline.node.' + type) }}</span>
      <span v-if="status" class="node-status" :title="status">{{ status }}</span>
    </div>
    <div class="node-label" :title="data.label">{{ data.label }}</div>
    <div class="node-summary" :title="data.summary">{{ data.summary }}</div>
    <div class="node-footer">
      <div class="node-flags">
        <span
          v-if="afterWait"
          :title="translate('view.outline.afterWait.modeDescription.' + afterWait.mode)"
          >{{ translate('view.outline.field.afterWait') }} ·
          {{ translate('view.outline.afterWait.mode.' + afterWait.mode) }}</span
        >
        <span v-if="data.entryCondition">{{ translate('view.outline.field.entryCondition') }}</span>
        <span v-if="data.variableEffects?.length">{{
          translate('view.outline.field.variableEffects')
        }}</span>
        <span v-if="data.branchInfo">{{ translate('view.outline.field.branchInfo') }}</span>
      </div>
      <Tag
        class="node-channel"
        severity="info"
        :value="channelName"
        :title="translate('view.outline.field.channel') + ': ' + channelName"
      />
    </div>
  </div>
</template>

<style scoped>
.outline-node {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border: 1px solid var(--outline-color);
  border-left-width: 4px;
  border-radius: 7px;
  background: var(--p-content-background, #fff);
  color: var(--p-text-color, #1e293b);
  text-align: left;
  cursor: pointer;
}
.is-selected {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--outline-color) 45%, transparent);
}
.node-kind {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  line-height: 15px;
  color: var(--outline-color);
  font-weight: 600;
}
.node-status {
  flex: 1;
  min-width: 0;
  text-align: right;
  color: var(--p-text-muted-color, #64748b);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.node-label {
  flex-shrink: 0;
  font-size: 13px;
  line-height: 17px;
  height: 34px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
  font-weight: 600;
}
.node-summary {
  font-size: 10px;
  line-height: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--p-text-muted-color, #64748b);
}
.node-footer {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: auto;
}
.node-flags {
  display: flex;
  flex: 1;
  min-width: 0;
  gap: 6px;
  font-size: 9px;
  line-height: 13px;
  color: var(--p-text-muted-color, #64748b);
  overflow: hidden;
  white-space: nowrap;
}
.node-channel {
  flex-shrink: 0;
  max-width: 60%;
  padding: 1px 6px;
  font-size: 9px;
  line-height: 13px;
}
.node-channel :deep(.p-tag-label) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.outline-node :deep(.vue-flow__handle) {
  width: 7px;
  height: 7px;
  border: 1px solid var(--p-content-background, #fff);
  background: var(--outline-color);
}
</style>
