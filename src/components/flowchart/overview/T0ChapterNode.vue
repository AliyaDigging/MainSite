<script setup lang="ts">
import { computed } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { useI18n } from 'vue-i18n'
import type { OverviewChapter } from '@/components/flowchart/aliya2_demo/types/script14_overview'
import { localizedOverviewText } from './overview'
import { useSiteSettingStore } from '@/stores/setting'

const props = defineProps<{
  data: {
    chapter: OverviewChapter
    collapsed: boolean
  }
}>()

const emit = defineEmits<{
  toggleCollapse: [chapterId: string]
}>()

const { t: translate } = useI18n()
const setting = useSiteSettingStore()
const titleText = computed(() => localizedOverviewText(props.data.chapter.title, setting.l10nlang))
</script>

<template>
  <div v-if="!data.collapsed" class="chapter-band">
    <div class="band-header">
      <div class="band-titles">
        <span class="band-title">{{ titleText }}</span>
        <small>
          {{
            translate('view.overview.chapterSummary', {
              sections: data.chapter.sectionIds.length,
              beats: data.chapter.beatCount,
              nodes: data.chapter.nodeCount,
            })
          }}
        </small>
      </div>
      <button
        type="button"
        class="collapse-btn nodrag nopan"
        :title="translate('view.overview.chapterCollapse')"
        @click.stop="emit('toggleCollapse', data.chapter.id)"
      >
        <i class="pi pi-minus" aria-hidden="true" />
      </button>
    </div>
  </div>
  <div
    v-else
    class="chapter-collapsed"
    @click.stop="emit('toggleCollapse', data.chapter.id)"
  >
    <Handle id="in" type="target" :position="Position.Left" :connectable="false" />
    <Handle id="out" type="source" :position="Position.Right" :connectable="false" />
    <div class="collapsed-badge">Chapter {{ data.chapter.index }}</div>
    <div class="collapsed-title">{{ titleText }}</div>
    <div class="collapsed-meta">
      {{
        translate('view.overview.chapterSummary', {
          sections: data.chapter.sectionIds.length,
          beats: data.chapter.beatCount,
          nodes: data.chapter.nodeCount,
        })
      }}
    </div>
    <span class="expand-hint">
      <i class="pi pi-plus-circle" aria-hidden="true" />
      {{ translate('view.overview.chapterExpand') }}
    </span>
  </div>
</template>

<style scoped>
.chapter-band {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: 1.5px dashed color-mix(in srgb, var(--p-primary-color, #3b82f6) 32%, var(--p-content-border-color, #cbd5e1));
  border-radius: 14px;
  background: color-mix(in srgb, var(--p-primary-color, #3b82f6) 4%, var(--p-content-background, #f8fafc));
  pointer-events: none;
}
.band-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px dashed color-mix(in srgb, var(--p-content-border-color, #cbd5e1) 80%, transparent);
  pointer-events: auto;
}
.band-titles {
  min-width: 0;
}
.band-title {
  display: block;
  font-size: 13px;
  font-weight: 700;
  color: var(--p-text-color, #1e293b);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.band-titles small {
  font-size: 11px;
  color: var(--p-text-muted-color, #64748b);
}
.collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid var(--p-content-border-color, #cbd5e1);
  background: var(--p-content-background, #fff);
  color: var(--p-text-color, #1e293b);
  cursor: pointer;
}
.collapse-btn:hover {
  background: var(--p-content-hover-background, #f1f5f9);
}
.chapter-collapsed {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  padding: 14px 16px;
  box-sizing: border-box;
  border-radius: 12px;
  border: 2px solid var(--p-primary-color, #3b82f6);
  background: var(--p-content-background, #fff);
  color: var(--p-text-color, #1e293b);
  cursor: pointer;
  box-shadow: 0 4px 14px #0001;
}
.collapsed-badge {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--p-primary-color, #3b82f6);
}
.collapsed-title {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.35;
}
.collapsed-meta {
  font-size: 11px;
  color: var(--p-text-muted-color, #64748b);
}
.expand-hint {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  color: var(--p-primary-color, #2563eb);
}
</style>
