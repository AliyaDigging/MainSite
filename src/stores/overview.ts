import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import type { OverviewInspectorSelection } from '@/components/flowchart/overview/overview'

export const useOverviewStore = defineStore('StoryOverview', () => {
  const activeSectionId = ref<string | null>(null)
  const expandedBeatId = ref<string | null>(null)
  const tracedFlagName = ref<string | null>(null)
  const hoveredFlagName = ref<string | null>(null)
  const hoveredSectionId = ref<string | null>(null)
  const showGatesLayer = ref(false)
  const collapsedChapterIds = ref<Set<string>>(new Set())
  const collapsedRouteBoxIds = ref<Set<string>>(new Set())
  const inspectorSelection = shallowRef<OverviewInspectorSelection | null>(null)

  const tier = computed<'T0' | 'T1' | 'T2'>(() => {
    if (!activeSectionId.value) return 'T0'
    if (expandedBeatId.value) return 'T2'
    return 'T1'
  })

  const effectiveFlagTrace = computed(() => hoveredFlagName.value ?? tracedFlagName.value)

  function toggleChapterCollapsed(chapterId: string) {
    const next = new Set(collapsedChapterIds.value)
    if (next.has(chapterId)) next.delete(chapterId)
    else next.add(chapterId)
    collapsedChapterIds.value = next
  }

  function toggleRouteBoxCollapsed(routeBoxId: string) {
    const next = new Set(collapsedRouteBoxIds.value)
    if (next.has(routeBoxId)) next.delete(routeBoxId)
    else next.add(routeBoxId)
    collapsedRouteBoxIds.value = next
  }

  function toggleTracedFlag(flagName: string) {
    tracedFlagName.value = tracedFlagName.value === flagName ? null : flagName
  }

  function clearInspector() {
    inspectorSelection.value = null
  }

  return {
    activeSectionId,
    expandedBeatId,
    tracedFlagName,
    hoveredFlagName,
    hoveredSectionId,
    showGatesLayer,
    collapsedChapterIds,
    collapsedRouteBoxIds,
    inspectorSelection,
    tier,
    effectiveFlagTrace,
    toggleChapterCollapsed,
    toggleRouteBoxCollapsed,
    toggleTracedFlag,
    clearInspector,
  }
})
