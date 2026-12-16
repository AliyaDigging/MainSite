<script setup lang="ts">
import { computed, onMounted, provide, ref, useTemplateRef, watch } from 'vue'
import FlowchartViewer_TysyRelease from '@/components/flowchart/core/viewer/TysyReleaseViewer.vue'
import FlowchartMetadata_TysyRelease from '@/components/flowchart/core/metadata/TysyReleaseMetadata.vue'
import FlowchartExtraControls from '@/components/flowchart/core/FlowchartExtraControls.vue'
import {
  symbolExternalIndex_TysyRelease,
  symbolFlowchartCatalog_TysyRelease,
  symbolL10nDataSingleLang_TysyRelease,
  symbolL10NSearchData,
} from '@/constants/injection'
import '@/components/flowchart/registry/l10nSearchConfigs'
import { useSiteSettingStore } from '@/stores/setting'
import { getJson } from '@/utils/fetch'
import type {
  AchievementEntry,
  BgmEntry,
  CatalogData,
  L10nSingleLang,
  PhotoEntry,
  SfxEntry,
  SpeakerEntry,
  TysyReleaseExternalIndex,
} from '@/components/flowchart/tysy_release/types'

const props = defineProps<{
  gameId: string
  versionId: string
  flowchartName: string
}>()

const setting = useSiteSettingStore()
const gameId = computed(() => props.gameId)
const versionId = computed(() => props.versionId)

const isLoading = ref(true)
const flowchartRef = useTemplateRef('flowchartComp')

const catalogData = ref<CatalogData>({ catalog: {}, flowchartBeingRefed: {} })
const l10nData = ref<L10nSingleLang>({})
const externalIndex = ref<TysyReleaseExternalIndex>({
  bgm: {},
  sfx: {},
  photos: {},
  achievements: {},
  speakers: {},
})

async function loadL10nData(langcode: string) {
  if (!gameId.value || !versionId.value) return
  l10nData.value = await getJson<L10nSingleLang>(
    `/data/${gameId.value}/${versionId.value}/localization/${langcode}.json`,
    5,
  )
}

provide(symbolL10nDataSingleLang_TysyRelease, l10nData)
provide(symbolL10NSearchData, l10nData)
provide(symbolFlowchartCatalog_TysyRelease, catalogData)
provide(symbolExternalIndex_TysyRelease, externalIndex)

watch(
  () => setting.l10nlang,
  async (newValue, oldValue) => {
    await loadL10nData(newValue)
    if (oldValue && flowchartRef.value) {
      flowchartRef.value.triggerRelayout()
    }
  },
  { immediate: true },
)

onMounted(async () => {
  const base = `/data/${props.gameId}/${props.versionId}`
  const [catRes, bgmRes, sfxRes, photosRes, achRes, spkRes] = await Promise.allSettled([
    getJson<CatalogData>(`${base}/flowcharts/vueflow/catalog.json`, 5),
    getJson<Record<string, BgmEntry>>(`${base}/external_index/bgm.json`, 5),
    getJson<Record<string, SfxEntry>>(`${base}/external_index/sfx.json`, 5),
    getJson<Record<string, PhotoEntry>>(`${base}/external_index/photos.json`, 5),
    getJson<Record<string, AchievementEntry>>(`${base}/external_index/achievements.json`, 5),
    getJson<Record<string, SpeakerEntry>>(`${base}/external_index/speakers.json`, 5),
  ])

  if (catRes.status === 'fulfilled') catalogData.value = catRes.value
  externalIndex.value = {
    bgm: bgmRes.status === 'fulfilled' ? bgmRes.value : {},
    sfx: sfxRes.status === 'fulfilled' ? sfxRes.value : {},
    photos: photosRes.status === 'fulfilled' ? photosRes.value : {},
    achievements: achRes.status === 'fulfilled' ? achRes.value : {},
    speakers: spkRes.status === 'fulfilled' ? spkRes.value : {},
  }

  isLoading.value = false
})
</script>

<template>
  <template v-if="!isLoading">
    <div class="flowchart-wrapper">
      <FlowchartViewer_TysyRelease
        :game-id="props.gameId"
        :version-id="props.versionId"
        :flowchart-name="props.flowchartName"
        ref="flowchartComp"
      />

      <FlowchartExtraControls :title="$t('comp.flowchartmetadata.h2')">
        <FlowchartMetadata_TysyRelease
          :flowchart-name="props.flowchartName"
          :game-id="props.gameId"
          :version-id="props.versionId"
        />
      </FlowchartExtraControls>
    </div>
  </template>
  <template v-else>
    <p><b>Loading...</b></p>
  </template>
</template>

<style scoped>
.flowchart-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
}
</style>
