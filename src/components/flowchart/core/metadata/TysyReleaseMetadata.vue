<script setup lang="ts">
import { computed, inject } from 'vue'
import { symbolFlowchartCatalog_TysyRelease } from '@/constants/injection'

const props = defineProps<{
  flowchartName: string
  gameId: string
  versionId: string
}>()

const catalogData = inject(symbolFlowchartCatalog_TysyRelease)!
const catalogMetadata = computed(() => catalogData.value.catalog[props.flowchartName])

const shouldDisplay = computed(() => {
  const name = props.flowchartName.toLowerCase()
  return name !== '' && !name.includes('catalog')
})

function getFlowchartLink(flowchartName: string) {
  return `/view/flowchart/${props.gameId}/${props.versionId}/${flowchartName}`
}
</script>

<template>
  <div class="mt-6" style="font-size: 16px">
    <div v-if="shouldDisplay && catalogMetadata">
      <ul class="custom-node-normal-ul mt-2">
        <li class="mb-1 ul-li">
          <span><b>{{ $t('comp.flowchartmetadata.name') }}</b></span>
          :&nbsp;<code>{{ catalogMetadata.currName }}</code>
        </li>
        <li class="mb-1">
          <span>
            <b>{{ $t('comp.flowchartmetadata.count.node') }}</b>
            :&nbsp;<code>{{ catalogMetadata.counts.node }}</code>
            ({{ $t('comp.flowchart.tysy_release.meta.storyNodes') }}:
            <code>{{ catalogMetadata.storyNodeCount }}</code>)
          </span>
        </li>
        <li class="mb-1">
          <span>
            <b>{{ $t('comp.flowchartmetadata.count.edge') }}</b>
            :&nbsp;<code>{{ catalogMetadata.counts.edge }}</code>
          </span>
        </li>
        <li class="mb-1">
          <span>
            <b>{{ $t('comp.flowchartmetadata.otherflowcharts') }}</b>
            :&nbsp;
            <span v-for="(i, id) of catalogMetadata.flowchartRefs" :key="id">
              <RouterLink :to="getFlowchartLink(i)">{{ i }}</RouterLink
              ><span v-if="id < catalogMetadata.flowchartRefs.length - 1">, </span>
            </span>
          </span>
        </li>
        <li class="mb-1">
          <span>
            <b>{{ $t('comp.flowchartmetadata.beingrefed') }}</b>
            :&nbsp;
            <span v-for="(i, id) of catalogData.flowchartBeingRefed[flowchartName]" :key="id">
              <RouterLink :to="getFlowchartLink(i)">{{ i }}</RouterLink
              ><span
                v-if="id < (catalogData.flowchartBeingRefed[flowchartName]?.length ?? 0) - 1"
                >, </span
              >
            </span>
          </span>
        </li>
      </ul>
    </div>
    <div v-else>
      <h2 style="font-weight: 600; font-size: 18px">{{ $t('comp.flowchartmetadata.h2.null') }}</h2>
    </div>
  </div>
</template>

<style scoped>
li.ul-li b {
  font-weight: 600;
}
</style>
