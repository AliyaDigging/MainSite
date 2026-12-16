<script setup lang="ts">
import PvDivider from 'primevue/divider'
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import DeferredContent from 'primevue/deferredcontent'
import PvDataTable from 'primevue/datatable'
import PvColumn from 'primevue/column'
import { getJson } from '@/utils/fetch'
import type { ResourceList } from '@/types/tysy_release'

const props = defineProps({
  gameId: {
    type: String,
    required: true,
  },
  versionId: {
    type: String,
    required: true,
  },
})

const isReady = ref(false)
const dataResourceList = ref<ResourceList>({} as ResourceList)

async function loadResourceCatalog(gameId: string, versionId: string) {
  if (gameId === '' || versionId === '') {
    return
  }
  isReady.value = false
  dataResourceList.value = await getJson<ResourceList>(`/data/${gameId}/${versionId}/resource.json`)
  isReady.value = true
}

const i18n = useI18n()

onMounted(async () => {
  await loadResourceCatalog(props.gameId, props.versionId)
})

watch(
  () => [props.gameId, props.versionId],
  ([n1, n2]) => {
    if (n1 !== '' && n2 !== '') {
      loadResourceCatalog(n1, n2)
    }
  },
)
</script>

<template>
  <!-- 1. CG Photos -->
  <h2 class="text-black mb-2 mt-8">{{ $t('view.res.tysy_release.h2.cg') }}</h2>
  <PvDataTable :value="dataResourceList.image?.cg" v-if="isReady">
    <PvColumn field="id" header="ID" style="width: 90px"></PvColumn>
    <PvColumn field="title" :header="i18n.t('view.res.col.name')">
      <template #body="slotProps">
        <div>{{ slotProps.data.title }}</div>
        <code class="text-xs opacity-70">{{ slotProps.data.name }}</code>
      </template>
    </PvColumn>
    <PvColumn field="path" :header="i18n.t('view.res.col.url')">
      <template #body="slotProps">
        <DeferredContent>
          <img :src="slotProps.data.path" style="max-width: 360px" />
        </DeferredContent>
      </template>
    </PvColumn>
  </PvDataTable>
  <p v-else><b>Loading...</b></p>
  <PvDivider />

  <!-- 2. Character Avatars -->
  <h2 class="text-black">{{ $t('view.res.tysy_release.h2.avatar') }}</h2>
  <PvDataTable :value="dataResourceList.image?.avatar" v-if="isReady">
    <PvColumn field="name" :header="i18n.t('view.res.col.name')"></PvColumn>
    <PvColumn field="path" :header="i18n.t('view.res.col.url')">
      <template #body="slotProps">
        <DeferredContent>
          <img :src="slotProps.data.path" style="max-width: 120px" />
        </DeferredContent>
      </template>
    </PvColumn>
  </PvDataTable>
  <p v-else><b>Loading...</b></p>
  <PvDivider />

  <!-- 3. Memes -->
  <h2 class="text-black">{{ $t('view.res.tysy_release.h2.meme') }}</h2>
  <PvDataTable :value="dataResourceList.image?.meme" v-if="isReady">
    <PvColumn field="name" :header="i18n.t('view.res.col.name')"></PvColumn>
    <PvColumn field="path" :header="i18n.t('view.res.col.url')">
      <template #body="slotProps">
        <DeferredContent>
          <img :src="slotProps.data.path" style="max-width: 160px" />
        </DeferredContent>
      </template>
    </PvColumn>
  </PvDataTable>
  <p v-else><b>Loading...</b></p>
  <PvDivider />

  <!-- 4. Achievement Icons -->
  <h2 class="text-black">{{ $t('view.res.tysy_release.h2.achieve') }}</h2>
  <PvDataTable :value="dataResourceList.image?.achieve" v-if="isReady">
    <PvColumn field="id" header="ID" style="width: 90px"></PvColumn>
    <PvColumn field="title" :header="i18n.t('view.res.col.name')">
      <template #body="slotProps">
        <div>{{ slotProps.data.title }}</div>
        <code class="text-xs opacity-70">{{ slotProps.data.name }}</code>
      </template>
    </PvColumn>
    <PvColumn field="path" :header="i18n.t('view.res.col.url')">
      <template #body="slotProps">
        <DeferredContent>
          <img :src="slotProps.data.path" style="max-width: 96px" />
        </DeferredContent>
      </template>
    </PvColumn>
  </PvDataTable>
  <p v-else><b>Loading...</b></p>
  <PvDivider />

  <!-- 5. BGM -->
  <h2 class="text-black">{{ $t('view.res.tysy_release.h2.bgm') }}</h2>
  <PvDataTable :value="dataResourceList.audio?.bgm" v-if="isReady">
    <PvColumn field="id" header="ID" style="width: 110px"></PvColumn>
    <PvColumn field="title" :header="i18n.t('view.res.col.name')">
      <template #body="slotProps">
        <div>{{ slotProps.data.title }}</div>
        <code class="text-xs opacity-70">{{ slotProps.data.name }}</code>
      </template>
    </PvColumn>
    <PvColumn field="path" :header="i18n.t('view.res.col.url')">
      <template #body="slotProps">
        <audio :src="slotProps.data.path" style="width: 100%" controls preload="none"></audio>
      </template>
    </PvColumn>
  </PvDataTable>
  <p v-else><b>Loading...</b></p>
  <PvDivider />

  <!-- 6. SFX -->
  <h2 class="text-black">{{ $t('view.res.tysy_release.h2.sfx') }}</h2>
  <PvDataTable :value="dataResourceList.audio?.sfx" v-if="isReady">
    <PvColumn field="name" :header="i18n.t('view.res.col.name')"></PvColumn>
    <PvColumn field="path" :header="i18n.t('view.res.col.url')">
      <template #body="slotProps">
        <audio :src="slotProps.data.path" style="width: 100%" controls preload="none"></audio>
      </template>
    </PvColumn>
  </PvDataTable>
  <p v-else><b>Loading...</b></p>
  <PvDivider />
</template>
