<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useWindowSize } from '@vueuse/core'
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ToggleSwitch from 'primevue/toggleswitch'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import OutlineGraphViewer from '@/components/flowchart/outline/OutlineGraphViewer.vue'
import OverviewFlagChip from '@/components/flowchart/overview/OverviewFlagChip.vue'
import OverviewInspector from '@/components/flowchart/overview/OverviewInspector.vue'
import OverviewSectionMap from '@/components/flowchart/overview/OverviewSectionMap.vue'
import OverviewStoryMap from '@/components/flowchart/overview/OverviewStoryMap.vue'
import type { StoryOutlineGraph } from '@/components/flowchart/aliya2_demo/types/script14'
import type {
  OverviewBeat,
  OverviewBeatEdge,
  OverviewFlagEntry,
  OverviewSearchEntry,
  OverviewSectionEdge,
  OverviewSectionGraph,
  OverviewSectionSummary,
} from '@/components/flowchart/aliya2_demo/types/script14_overview'
import {
  detailedOutlineRoute,
  outlineSource,
  type OutlineFocus,
  type OutlineNodeLocation,
} from '@/components/flowchart/outline/outline'
import {
  localizedOverviewText,
  synthesizeBeatOutlineGraph,
} from '@/components/flowchart/overview/overview'
import { useOverviewData } from '@/composables/useOverviewData'
import { useOverviewStore } from '@/stores/overview'
import { useSiteSettingStore } from '@/stores/setting'

const { t: translate } = useI18n()
const route = useRoute()
const router = useRouter()
const { width } = useWindowSize()
const setting = useSiteSettingStore()
const store = useOverviewStore()
const dataLoader = useOverviewData()

const isNarrow = computed(() => width.value < 960)
const debug = computed(() => route.query.debug === '1')
const currentSectionGraph = shallowRef<OverviewSectionGraph | null>(null)
const focusBeatId = ref<string | null>(null)
const drawerVisible = ref(false)
const searchQuery = ref('')
const showSearchResults = ref(false)

const storyMapRef = ref<InstanceType<typeof OverviewStoryMap> | null>(null)
const sectionMapRef = ref<InstanceType<typeof OverviewSectionMap> | null>(null)
const t2ViewerRef = ref<InstanceType<typeof OutlineGraphViewer> | null>(null)
const t2Focus = shallowRef<OutlineFocus | null>(null)
let t2FocusSeq = 0

const ledgerMap = computed<ReadonlyMap<string, OverviewFlagEntry>>(
  () => new Map((dataLoader.overview.value?.flagLedger ?? []).map((f) => [f.name, f])),
)

const outcomeAndExternalFlags = computed(() =>
  (dataLoader.overview.value?.flagLedger ?? []).filter(
    (f) => f.kind === 'outcome' || f.kind === 'external',
  ),
)

const currentSectionSummary = computed(() =>
  dataLoader.overview.value?.sections.find((s) => s.id === store.activeSectionId) ?? null,
)

const expandedBeat = computed<OverviewBeat | null>(() => {
  if (!store.expandedBeatId || !currentSectionGraph.value) return null
  return currentSectionGraph.value.beats.find((b) => b.id === store.expandedBeatId) ?? null
})

const t2SynthesizedGraph = computed<StoryOutlineGraph | null>(() => {
  if (!expandedBeat.value || !dataLoader.outlineBundle.value) return null
  return synthesizeBeatOutlineGraph(
    expandedBeat.value,
    dataLoader.outlineBundle.value,
    dataLoader.overview.value?.mainGraphId,
  )
})

const t2NodeIndex = computed<ReadonlyMap<string, OutlineNodeLocation>>(() => {
  const graph = t2SynthesizedGraph.value
  if (!graph) return new Map()
  return new Map(graph.data.nodes.map((node) => [node.id, { graphId: graph.id, node }]))
})

const searchResults = computed<OverviewSearchEntry[]>(() => {
  const q = searchQuery.value.trim().normalize('NFKC').toLowerCase()
  if (!q || !dataLoader.overview.value) return []
  return dataLoader.overview.value.searchIndex
    .filter((entry) => entry.text.includes(q))
    .slice(0, 40)
})

function buildRouteQuery(overrides: Record<string, string | undefined> = {}) {
  const next: Record<string, string> = {}
  const expandVal =
    'expand' in overrides ? overrides.expand : (store.expandedBeatId ?? undefined)
  const flagVal = 'flag' in overrides ? overrides.flag : (store.tracedFlagName ?? undefined)
  const gatesVal =
    'layers' in overrides ? overrides.layers : store.showGatesLayer ? 'gates' : undefined
  if (expandVal) next.expand = expandVal
  if (flagVal) next.flag = flagVal
  if (gatesVal) next.layers = gatesVal
  if (debug.value) next.debug = '1'
  return next
}

async function syncFromRoute() {
  const bundle = dataLoader.overview.value ?? (await dataLoader.loadOverviewBundle())
  const paramSection =
    typeof route.params.sectionId === 'string' && route.params.sectionId.trim()
      ? route.params.sectionId.trim()
      : null

  const queryFlag = typeof route.query.flag === 'string' ? route.query.flag : null
  const queryExpand = typeof route.query.expand === 'string' ? route.query.expand : null
  const queryLayers = typeof route.query.layers === 'string' ? route.query.layers : ''

  store.tracedFlagName = queryFlag
  store.showGatesLayer = queryLayers.split(',').includes('gates')

  if (paramSection && bundle.sections.some((s) => s.id === paramSection)) {
    store.activeSectionId = paramSection
    const secGraph = await dataLoader.loadSectionGraph(paramSection, bundle)
    currentSectionGraph.value = secGraph

    if (queryExpand && secGraph.beats.some((b) => b.id === queryExpand)) {
      store.expandedBeatId = queryExpand
      await dataLoader.ensureStoryOutlineLoaded()
    } else {
      store.expandedBeatId = null
    }
  } else {
    store.activeSectionId = null
    store.expandedBeatId = null
    currentSectionGraph.value = null
  }
}

function navigateToT0() {
  store.expandedBeatId = null
  store.clearInspector()
  void router.push({
    name: 'view_overview',
    params: {},
    query: buildRouteQuery({ expand: undefined }),
  })
}

function openSection(sectionId: string, targetBeatId?: string) {
  store.expandedBeatId = null
  focusBeatId.value = targetBeatId ?? null
  store.clearInspector()
  void router.push({
    name: 'view_overview',
    params: { sectionId },
    query: buildRouteQuery({ expand: undefined }),
  })
}

async function toggleExpandBeat(beatId: string) {
  if (store.expandedBeatId === beatId) {
    store.expandedBeatId = null
    void router.replace({
      name: 'view_overview',
      params: { sectionId: store.activeSectionId ?? undefined },
      query: buildRouteQuery({ expand: undefined }),
    })
    return
  }
  store.expandedBeatId = beatId
  void router.replace({
    name: 'view_overview',
    params: { sectionId: store.activeSectionId ?? undefined },
    query: buildRouteQuery({ expand: beatId }),
  })
  await dataLoader.ensureStoryOutlineLoaded()
}

function selectFlag(flagName: string) {
  const flag = ledgerMap.value.get(flagName)
  if (flag) {
    store.inspectorSelection = { kind: 'flag', flag }
    if (isNarrow.value) drawerVisible.value = true
  }
  void router.replace({
    name: 'view_overview',
    params: { sectionId: store.activeSectionId ?? undefined },
    query: buildRouteQuery({ flag: store.tracedFlagName ?? undefined }),
  })
}

function setGatesLayer(enabled: boolean) {
  store.showGatesLayer = enabled
  void router.replace({
    name: 'view_overview',
    params: { sectionId: store.activeSectionId ?? undefined },
    query: buildRouteQuery({ layers: enabled ? 'gates' : undefined }),
  })
}

function inspectSection(section: OverviewSectionSummary) {
  store.inspectorSelection = { kind: 'section', section }
  if (isNarrow.value) drawerVisible.value = true
}

function inspectSectionEdge(edge: OverviewSectionEdge) {
  store.inspectorSelection = { kind: 'sectionEdge', edge }
  if (isNarrow.value) drawerVisible.value = true
}

function selectBeat(beat: OverviewBeat) {
  store.inspectorSelection = { kind: 'beat', beat }
  if (isNarrow.value) drawerVisible.value = true
}

function selectBeatEdge(edge: OverviewBeatEdge) {
  store.inspectorSelection = { kind: 'beatEdge', edge }
  if (isNarrow.value) drawerVisible.value = true
}

function selectT2Node(nodeId: string, locate = false) {
  const loc = t2NodeIndex.value.get(nodeId)
  if (!loc || !expandedBeat.value) return
  store.inspectorSelection = { kind: 'outlineNode', node: loc.node, beat: expandedBeat.value }
  if (locate) t2Focus.value = { nodeId, sequence: ++t2FocusSeq }
  if (isNarrow.value) drawerVisible.value = true
}

function selectT2Edge(edgeId: string) {
  const edge = t2SynthesizedGraph.value?.data.edges.find((e) => e.id === edgeId)
  if (!edge || !expandedBeat.value) return
  store.inspectorSelection = { kind: 'outlineEdge', edge, beat: expandedBeat.value }
  if (isNarrow.value) drawerVisible.value = true
}

function chooseSearchEntry(entry: OverviewSearchEntry) {
  showSearchResults.value = false
  if (entry.kind === 'flag' && entry.flagName) {
    store.tracedFlagName = entry.flagName
    selectFlag(entry.flagName)
    return
  }
  if (entry.sectionId) {
    openSection(entry.sectionId, entry.beatId)
  }
}

function fitCurrentCanvas() {
  if (store.expandedBeatId && t2ViewerRef.value) {
    t2ViewerRef.value.fitAll()
  } else if (store.activeSectionId && sectionMapRef.value) {
    sectionMapRef.value.fitAll()
  } else if (storyMapRef.value) {
    storyMapRef.value.fitAll()
  }
}

function goUpOneTier() {
  if (store.expandedBeatId) {
    void toggleExpandBeat(store.expandedBeatId)
  } else if (store.activeSectionId) {
    navigateToT0()
  }
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (showSearchResults.value) {
      showSearchResults.value = false
      return
    }
    if (store.expandedBeatId || store.activeSectionId) {
      goUpOneTier()
    }
  }
}

async function initialize() {
  try {
    await dataLoader.loadOverviewBundle()
    await syncFromRoute()
  } catch {
    // Error captured in dataLoader.error
  }
}

watch(
  () => [route.params.sectionId, route.query.expand, route.query.flag, route.query.layers],
  () => {
    if (dataLoader.overview.value) void syncFromRoute()
  },
)

watch(
  () => store.tracedFlagName,
  (flag) => {
    void router.replace({
      name: 'view_overview',
      params: { sectionId: store.activeSectionId ?? undefined },
      query: buildRouteQuery({ flag: flag ?? undefined }),
    })
  },
)

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  void initialize()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <main class="overview-page">
    <header class="page-heading">
      <div>
        <h1>{{ translate('view.overview.title') }}</h1>
        <p>
          {{ translate('view.overview.subtitle') }} · Aliya2 Demo · {{ outlineSource.versionId }}
        </p>
      </div>
    </header>

    <p class="static-notice">{{ translate('view.overview.staticNotice') }}</p>

    <div v-if="dataLoader.loadingOverview.value" class="loading-state" role="status">
      <LoadingSpinner />
      <p>{{ translate('view.overview.loading') }}</p>
    </div>

    <Message v-else-if="dataLoader.error.value" severity="error" :closable="false">
      <p>{{ dataLoader.error.value }}</p>
      <Button
        :label="translate('view.overview.retry')"
        icon="pi pi-refresh"
        class="retry-btn"
        @click="initialize"
      />
    </Message>

    <template v-else-if="dataLoader.overview.value">
      <p class="bundle-stats">
        {{ translate('view.overview.stats', dataLoader.overview.value.metadata.counts) }}
      </p>

      <!-- Breadcrumb + Layer Toggles + Cross-tier Search -->
      <div class="overview-toolbar">
        <nav class="tier-breadcrumb" aria-label="Overview tier navigation">
          <button
            type="button"
            class="crumb-btn"
            :class="{ 'is-current': store.tier === 'T0' }"
            @click="navigateToT0"
          >
            {{ translate('view.overview.breadcrumb.storyMap') }}
          </button>
          <template v-if="currentSectionSummary">
            <span class="crumb-sep">/</span>
            <button
              type="button"
              class="crumb-btn"
              :class="{ 'is-current': store.tier === 'T1' }"
              @click="
                store.expandedBeatId
                  ? toggleExpandBeat(store.expandedBeatId)
                  : undefined
              "
            >
              {{
                translate('view.overview.breadcrumb.section', {
                  title: localizedOverviewText(currentSectionSummary.title, setting.l10nlang),
                })
              }}
            </button>
          </template>
          <template v-if="expandedBeat">
            <span class="crumb-sep">/</span>
            <span class="crumb-btn is-current">
              {{ translate('view.overview.breadcrumb.beat', { label: expandedBeat.label }) }}
            </span>
          </template>
        </nav>

        <div class="search-box">
          <InputText
            v-model="searchQuery"
            :placeholder="translate('view.overview.searchPlaceholder')"
            :aria-label="translate('view.overview.searchPlaceholder')"
            @focus="showSearchResults = true"
            @keydown.enter="searchResults[0] && chooseSearchEntry(searchResults[0])"
          />
          <Button
            v-if="searchQuery"
            icon="pi pi-times"
            text
            @click="searchQuery = ''"
          />
          <div v-if="searchQuery.trim() && showSearchResults" class="search-dropdown">
            <p class="search-count">
              {{ translate('view.overview.searchCount', { count: searchResults.length }) }}
            </p>
            <p v-if="!searchResults.length">{{ translate('view.overview.noResults') }}</p>
            <button
              v-for="item in searchResults"
              :key="item.id"
              type="button"
              class="search-item"
              @click="chooseSearchEntry(item)"
            >
              <div class="search-item-main">
                <span class="search-kind">
                  {{ translate('view.overview.searchKind.' + item.kind) }}
                </span>
                <strong>{{ item.label }}</strong>
              </div>
              <small>{{ item.sublabel }}</small>
            </button>
          </div>
        </div>

        <label v-if="!store.activeSectionId" class="layer-toggle">
          <ToggleSwitch
            input-id="overview-gates-layer"
            :model-value="store.showGatesLayer"
            @update:model-value="setGatesLayer"
          />
          <span>{{ translate('view.overview.gatesLayer') }}</span>
        </label>

        <Button
          v-if="store.activeSectionId || store.expandedBeatId"
          icon="pi pi-arrow-left"
          severity="secondary"
          :label="translate('view.overview.upOneTier')"
          @click="goUpOneTier"
        />

        <Button
          icon="pi pi-expand"
          severity="secondary"
          :label="translate('view.overview.fitAll')"
          @click="fitCurrentCanvas"
        />

        <Button
          v-if="isNarrow"
          icon="pi pi-info-circle"
          severity="secondary"
          :label="translate('view.overview.inspector.title')"
          @click="drawerVisible = true"
        />
      </div>

      <!-- Legend & Quick Outcome/External Flag Ledger Bar -->
      <details class="overview-legend">
        <summary>{{ translate('view.overview.legend.title') }}</summary>
        <div class="legend-row">
          <span class="legend-entry">
            <span class="line-sample solid" /> {{ translate('view.overview.legend.storyEdge') }}
          </span>
          <span class="legend-entry">
            <span class="line-sample dashed" /> {{ translate('view.overview.legend.gateEdge') }}
          </span>
          <span class="legend-entry">
            <span class="box-sample" /> {{ translate('view.overview.legend.conseqBorder') }}
          </span>
        </div>
        <div class="ledger-chips">
          <OverviewFlagChip
            v-for="flag in outcomeAndExternalFlags"
            :key="flag.name"
            :name="flag.name"
            :kind="flag.kind"
            @select-flag="selectFlag"
          />
        </div>
      </details>

      <!-- Diagnostics & Chapter Report -->
      <details
        v-if="dataLoader.overview.value.diagnostics.length"
        class="overview-diagnostics"
      >
        <summary>
          {{
            translate('view.overview.diagnostics', {
              count: dataLoader.overview.value.diagnostics.length,
            })
          }}
        </summary>
        <div class="diag-list">
          <Message
            v-for="(diag, idx) in dataLoader.overview.value.diagnostics"
            :key="idx"
            severity="warn"
            :closable="false"
          >
            <p><strong>{{ diag.code }}</strong> · {{ diag.message }}</p>
          </Message>
        </div>
      </details>

      <!-- Main Workspace: Canvas + Inspector -->
      <div class="overview-workspace">
        <div class="canvas-stage">
          <div v-if="dataLoader.loadingSection.value" class="overlay-loading">
            <LoadingSpinner />
            <p>{{ translate('view.overview.loadingSection') }}</p>
          </div>

          <!-- T0 Story Map -->
          <OverviewStoryMap
            v-if="!store.activeSectionId"
            ref="storyMapRef"
            :bundle="dataLoader.overview.value"
            :channels="dataLoader.channels.value"
            @open-section="openSection($event)"
            @inspect-section="inspectSection"
            @inspect-edge="inspectSectionEdge"
            @clear-selection="store.clearInspector"
          />

          <!-- T1 Section Map (remains mounted while T2 is expanded in place!) -->
          <OverviewSectionMap
            v-else-if="currentSectionGraph"
            :key="currentSectionGraph.sectionId"
            ref="sectionMapRef"
            :section="currentSectionGraph"
            :channels="dataLoader.channels.value"
            :ledger-map="ledgerMap"
            :focus-beat-id="focusBeatId"
            @select-beat="selectBeat"
            @expand-beat="toggleExpandBeat"
            @select-edge="selectBeatEdge"
            @select-flag="selectFlag"
            @navigate-section="openSection($event)"
            @clear-selection="store.clearInspector"
          />

          <!-- T2 In-place Beat Expansion reusing OutlineGraphViewer -->
          <div v-if="expandedBeat" class="t2-inline-sheet">
            <div class="t2-sheet-header">
              <div class="t2-sheet-titles">
                <strong>{{ expandedBeat.label }}</strong>
                <small>
                  {{
                    translate('view.overview.inspector.memberCount', {
                      count: expandedBeat.memberNodeIds.length,
                    })
                  }}
                </small>
              </div>
              <div class="t2-sheet-actions">
                <a
                  class="t3-btn"
                  :href="
                    router.resolve(detailedOutlineRoute(expandedBeat.actualJumpInfo, debug)).href
                  "
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i class="pi pi-external-link" aria-hidden="true" />
                  {{ translate('view.overview.openDetailed') }}
                </a>
                <Button
                  size="small"
                  severity="secondary"
                  icon="pi pi-compress"
                  :label="translate('view.overview.collapseBeat')"
                  @click="toggleExpandBeat(expandedBeat.id)"
                />
              </div>
            </div>
            <div class="t2-sheet-body">
              <div v-if="dataLoader.loadingOutline.value" class="overlay-loading">
                <LoadingSpinner />
                <p>{{ translate('view.overview.loadingOutline') }}</p>
              </div>
              <OutlineGraphViewer
                v-else-if="t2SynthesizedGraph"
                :key="t2SynthesizedGraph.id"
                ref="t2ViewerRef"
                :graph="t2SynthesizedGraph"
                :channels="dataLoader.channels.value"
                :flowchart-channels="dataLoader.flowchartChannels.value"
                :selected-node-id="
                  store.inspectorSelection?.kind === 'outlineNode'
                    ? store.inspectorSelection.node.id
                    : undefined
                "
                :selected-edge-id="
                  store.inspectorSelection?.kind === 'outlineEdge'
                    ? store.inspectorSelection.edge.id
                    : undefined
                "
                :focus="t2Focus"
                :debug="debug"
                @select-node="selectT2Node($event)"
                @select-edge="selectT2Edge"
                @clear-selection="store.clearInspector"
              />
            </div>
          </div>
        </div>

        <aside v-if="!isNarrow" class="inspector-panel">
          <OverviewInspector
            :selection="store.inspectorSelection"
            :bundle="dataLoader.overview.value"
            :current-section="currentSectionGraph"
            :t2-graph="t2SynthesizedGraph"
            :t2-node-index="t2NodeIndex"
            :ledger-map="ledgerMap"
            :debug="debug"
            @open-section="openSection"
            @expand-beat="toggleExpandBeat"
            @select-flag="selectFlag"
            @navigate-t2-node="selectT2Node($event, true)"
            @close="store.clearInspector"
          />
        </aside>
      </div>

      <Drawer
        v-if="isNarrow"
        v-model:visible="drawerVisible"
        position="right"
        :header="translate('view.overview.inspector.title')"
        :style="{ width: 'min(92vw, 440px)' }"
      >
        <OverviewInspector
          :selection="store.inspectorSelection"
          :bundle="dataLoader.overview.value"
          :current-section="currentSectionGraph"
          :t2-graph="t2SynthesizedGraph"
          :t2-node-index="t2NodeIndex"
          :ledger-map="ledgerMap"
          :debug="debug"
          @open-section="openSection"
          @expand-beat="toggleExpandBeat"
          @select-flag="selectFlag"
          @navigate-t2-node="selectT2Node($event, true)"
          @close="
            () => {
              store.clearInspector()
              drawerVisible = false
            }
          "
        />
      </Drawer>
    </template>
  </main>
</template>

<style scoped>
.overview-page {
  padding: 20px;
  color: var(--p-text-color, #1e293b);
}
.page-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
h1 {
  font-size: clamp(1.6rem, 2.8vw, 2.3rem);
  font-weight: 600;
}
.page-heading p,
.static-notice,
.bundle-stats {
  color: var(--p-text-muted-color, #64748b);
}
.static-notice,
.bundle-stats {
  font-size: 0.88rem;
  margin: 8px 0;
}
.loading-state {
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 60px 0;
}
.retry-btn {
  margin-top: 8px;
}
.overview-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
}
.tier-breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 7px;
  border: 1px solid var(--p-content-border-color, #e2e8f0);
  background: var(--p-content-background, #fff);
}
.crumb-btn {
  border: 0;
  background: none;
  color: var(--p-primary-color, #2563eb);
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  padding: 2px 4px;
}
.crumb-btn.is-current {
  color: var(--p-text-color, #1e293b);
  cursor: default;
}
.crumb-sep {
  color: var(--p-text-muted-color, #94a3b8);
}
.search-box {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 240px;
  max-width: 420px;
}
.search-box > input {
  width: 100%;
}
.search-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  max-height: 320px;
  overflow-y: auto;
  z-index: 20;
  padding: 8px;
  background: var(--p-content-background, #fff);
  border: 1px solid var(--p-content-border-color, #e2e8f0);
  border-radius: 8px;
  box-shadow: 0 10px 28px #0003;
}
.search-count {
  font-size: 0.8rem;
  color: var(--p-text-muted-color, #64748b);
  margin: 2px 4px 6px;
}
.search-item {
  display: block;
  width: 100%;
  text-align: left;
  padding: 8px 6px;
  border: 0;
  border-bottom: 1px solid var(--p-content-border-color, #e2e8f0);
  background: none;
  color: inherit;
  cursor: pointer;
}
.search-item:hover {
  background: var(--p-content-hover-background, #f1f5f9);
}
.search-item-main {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.86rem;
}
.search-kind {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--p-primary-color, #2563eb) 14%, transparent);
  color: var(--p-primary-color, #2563eb);
}
.search-item small {
  display: block;
  margin-top: 2px;
  color: var(--p-text-muted-color, #64748b);
}
.layer-toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.85rem;
  cursor: pointer;
}
.overview-legend,
.overview-diagnostics {
  margin-top: 10px;
  font-size: 0.86rem;
}
summary {
  cursor: pointer;
  font-weight: 600;
}
.legend-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  margin-top: 8px;
}
.legend-entry {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.line-sample {
  width: 24px;
  border-top: 2px solid #64748b;
}
.line-sample.dashed {
  border-color: #d97706;
  border-top-style: dashed;
}
.box-sample {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  border: 2px solid #dc2626;
}
.ledger-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.diag-list {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.overview-workspace {
  display: flex;
  margin-top: 12px;
  height: clamp(520px, calc(100dvh - 285px), 860px);
  border: 1px solid var(--p-content-border-color, #e2e8f0);
  border-radius: 10px;
  overflow: hidden;
}
.canvas-stage {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 100%;
}
.overlay-loading {
  position: absolute;
  inset: 0;
  z-index: 15;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 10px;
  background: color-mix(in srgb, var(--p-content-background, #fff) 82%, transparent);
}
.t2-inline-sheet {
  position: absolute;
  inset: 14px;
  z-index: 12;
  display: flex;
  flex-direction: column;
  border-radius: 10px;
  border: 2px solid var(--p-primary-color, #2563eb);
  background: var(--p-content-background, #fff);
  box-shadow: 0 14px 36px #0000002b;
  overflow: hidden;
}
.t2-sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--p-content-border-color, #e2e8f0);
  background: color-mix(in srgb, var(--p-primary-color, #2563eb) 6%, var(--p-content-background, #fff));
}
.t2-sheet-titles {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.t2-sheet-titles small {
  color: var(--p-text-muted-color, #64748b);
}
.t2-sheet-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.t3-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--p-primary-color, #2563eb);
  text-decoration: none;
}
.t3-btn:hover {
  text-decoration: underline;
}
.t2-sheet-body {
  position: relative;
  flex: 1;
  min-height: 0;
}
.inspector-panel {
  width: 356px;
  flex-shrink: 0;
  overflow-y: auto;
  border-left: 1px solid var(--p-content-border-color, #e2e8f0);
  background: var(--p-content-background, #fff);
}
@media (max-width: 959px) {
  .overview-page {
    padding: 12px;
  }
  .search-box {
    flex-basis: 100%;
    max-width: none;
  }
  .t2-inline-sheet {
    inset: 6px;
  }
}
</style>
