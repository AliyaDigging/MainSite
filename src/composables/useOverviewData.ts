import { shallowRef, ref } from 'vue'
import type { StoryOutlineBundle } from '@/components/flowchart/aliya2_demo/types/script14'
import type {
  OverviewBundle,
  OverviewSectionGraph,
} from '@/components/flowchart/aliya2_demo/types/script14_overview'
import type {
  ChatConfig_Channel,
  ExternalConfig,
} from '@/components/flowchart/aliya2_demo/types/script6'
import {
  outlineResource,
  outlineSource,
  validateOutlineBundle,
} from '@/components/flowchart/outline/outline'
import {
  overviewBaseDir,
  overviewBundleResource,
  validateOverviewBundle,
  validateOverviewSectionGraph,
} from '@/components/flowchart/overview/overview'

const cachedOverview = shallowRef<OverviewBundle | null>(null)
const cachedChannels = shallowRef<ChatConfig_Channel>({})
const cachedFlowchartChannels = shallowRef<Record<string, string | null>>({})
const cachedSections = new Map<string, OverviewSectionGraph>()
const cachedOutlineBundle = shallowRef<StoryOutlineBundle | null>(null)
let outlinePromise: Promise<StoryOutlineBundle> | null = null

async function fetchJsonResource<T>(resource: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(import.meta.env.BASE_URL + resource, { signal })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} (${resource})`)
  }
  return (await response.json()) as T
}

export function useOverviewData() {
  const loadingOverview = ref(false)
  const loadingSection = ref(false)
  const loadingOutline = ref(false)
  const error = ref('')

  async function loadOverviewBundle(force = false, signal?: AbortSignal): Promise<OverviewBundle> {
    if (cachedOverview.value && !force) {
      return cachedOverview.value
    }
    loadingOverview.value = true
    error.value = ''
    try {
      const [rawOverview, externalConfig, manifest] = await Promise.all([
        fetchJsonResource<unknown>(overviewBundleResource, signal),
        fetchJsonResource<ExternalConfig>(
          `data/${outlineSource.gameId}/${outlineSource.versionId}/external_index/external_configs.json`,
          signal,
        ),
        fetchJsonResource<Record<string, { channelId: string | null }>>(
          `data/${outlineSource.gameId}/${outlineSource.versionId}/flowcharts/metadata_manifest.json`,
          signal,
        ),
      ])
      const validated = validateOverviewBundle(rawOverview)
      cachedOverview.value = validated
      cachedChannels.value = externalConfig.chatConfig.channels
      cachedFlowchartChannels.value = Object.fromEntries(
        Object.entries(manifest).map(([flowchartId, meta]) => [flowchartId, meta.channelId]),
      )
      return validated
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      error.value = msg
      throw err
    } finally {
      loadingOverview.value = false
    }
  }

  async function loadSectionGraph(
    sectionId: string,
    bundle?: OverviewBundle | null,
    signal?: AbortSignal,
  ): Promise<OverviewSectionGraph> {
    const hit = cachedSections.get(sectionId)
    if (hit) return hit

    loadingSection.value = true
    error.value = ''
    try {
      const secSummary = (bundle ?? cachedOverview.value)?.sections.find((s) => s.id === sectionId)
      const relativeFile = secSummary?.sectionFile ?? `sections/${sectionId}.json`
      const rawSection = await fetchJsonResource<unknown>(
        `${overviewBaseDir}/${relativeFile}`,
        signal,
      )
      const validated = validateOverviewSectionGraph(rawSection)
      cachedSections.set(sectionId, validated)
      return validated
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      error.value = msg
      throw err
    } finally {
      loadingSection.value = false
    }
  }

  async function ensureStoryOutlineLoaded(): Promise<StoryOutlineBundle> {
    if (cachedOutlineBundle.value) return cachedOutlineBundle.value
    if (outlinePromise) return outlinePromise

    loadingOutline.value = true
    outlinePromise = fetchJsonResource<unknown>(outlineResource)
      .then((raw) => {
        const validated = validateOutlineBundle(raw)
        cachedOutlineBundle.value = validated
        return validated
      })
      .finally(() => {
        loadingOutline.value = false
        outlinePromise = null
      })

    return outlinePromise
  }

  return {
    overview: cachedOverview,
    channels: cachedChannels,
    flowchartChannels: cachedFlowchartChannels,
    outlineBundle: cachedOutlineBundle,
    loadingOverview,
    loadingSection,
    loadingOutline,
    error,
    loadOverviewBundle,
    loadSectionGraph,
    ensureStoryOutlineLoaded,
  }
}
