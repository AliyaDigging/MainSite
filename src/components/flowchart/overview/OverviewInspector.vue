<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import OutlineDetails from '@/components/flowchart/outline/OutlineDetails.vue'
import type { StoryOutlineGraph } from '@/components/flowchart/aliya2_demo/types/script14'
import type {
  OverviewBundle,
  OverviewFlagEntry,
  OverviewSectionGraph,
} from '@/components/flowchart/aliya2_demo/types/script14_overview'
import type { General_ActualJumpInfo } from '@/components/flowchart/aliya2_demo/types/script3'
import {
  detailedOutlineRoute,
  type OutlineNodeLocation,
  type OutlineSelection,
} from '@/components/flowchart/outline/outline'
import { useSiteSettingStore } from '@/stores/setting'
import { useOverviewStore } from '@/stores/overview'
import { localizedOverviewText, type OverviewInspectorSelection } from './overview'
import OverviewFlagChip from './OverviewFlagChip.vue'

const props = defineProps<{
  selection: OverviewInspectorSelection | null
  bundle: OverviewBundle
  currentSection: OverviewSectionGraph | null
  t2Graph: StoryOutlineGraph | null
  t2NodeIndex: ReadonlyMap<string, OutlineNodeLocation>
  ledgerMap: ReadonlyMap<string, OverviewFlagEntry>
  debug: boolean
}>()

const emit = defineEmits<{
  openSection: [sectionId: string, beatId?: string]
  expandBeat: [beatId: string]
  selectFlag: [flagName: string]
  navigateT2Node: [nodeId: string]
  close: []
}>()

const router = useRouter()
const { t: translate } = useI18n()
const setting = useSiteSettingStore()
const store = useOverviewStore()

function detailHref(target: General_ActualJumpInfo): string {
  return router.resolve(detailedOutlineRoute(target, props.debug)).href
}

const activeFlagEntry = computed<OverviewFlagEntry | null>(() => {
  if (props.selection?.kind === 'flag') return props.selection.flag
  if (store.tracedFlagName) return props.ledgerMap.get(store.tracedFlagName) ?? null
  return null
})

const outlineSelection = computed<OutlineSelection | null>(() => {
  if (props.selection?.kind === 'outlineNode') {
    return { kind: 'node', node: props.selection.node }
  }
  if (props.selection?.kind === 'outlineEdge') {
    return { kind: 'edge', edge: props.selection.edge }
  }
  return null
})

function sectionTitleById(secId: string): string {
  const sec = props.bundle.sections.find((s) => s.id === secId)
  return sec ? localizedOverviewText(sec.title, setting.l10nlang) : secId
}
</script>

<template>
  <div class="overview-inspector">
    <div v-if="store.tracedFlagName" class="trace-banner">
      <div class="trace-banner-text">
        <span>🚩 {{ translate('view.overview.inspector.flagTraceActive', { name: store.tracedFlagName }) }}</span>
      </div>
      <Button
        size="small"
        severity="secondary"
        text
        :label="translate('view.overview.inspector.clearTrace')"
        @click="store.tracedFlagName = null"
      />
    </div>

    <!-- Delegate directly to existing OutlineDetails when inspecting an expanded T2 node or edge -->
    <template v-if="outlineSelection && t2Graph">
      <OutlineDetails
        :selection="outlineSelection"
        :graph="t2Graph"
        :node-index="t2NodeIndex"
        :debug="debug"
        @navigate="emit('navigateT2Node', $event)"
        @close="emit('close')"
      />
    </template>

    <template v-else>
      <div class="inspector-head">
        <h2>{{ translate('view.overview.inspector.title') }}</h2>
        <Button
          v-if="selection"
          icon="pi pi-times"
          text
          rounded
          :aria-label="translate('view.outline.closeDetails')"
          @click="emit('close')"
        />
      </div>

      <!-- Flag Trace / Flag Inspector -->
      <section v-if="activeFlagEntry && (!selection || selection.kind === 'flag')" class="insp-card">
        <h3>🚩 {{ activeFlagEntry.name }}</h3>
        <p class="muted-note">
          {{ translate('view.overview.inspector.flagKind.' + activeFlagEntry.kind) }}
        </p>

        <div class="insp-block">
          <h4>{{ translate('view.overview.inspector.setBy') }} ({{ activeFlagEntry.setBy.length }})</h4>
          <p v-if="!activeFlagEntry.setBy.length" class="muted-note">
            {{
              activeFlagEntry.kind === 'external'
                ? translate('view.overview.externalFlagHint')
                : translate('view.outline.noRecords')
            }}
          </p>
          <ul v-else class="ref-list">
            <li v-for="(setter, idx) in activeFlagEntry.setBy" :key="idx">
              <button
                type="button"
                class="jump-btn"
                @click="emit('openSection', setter.sectionId, setter.beatId)"
              >
                {{ sectionTitleById(setter.sectionId) }} · {{ setter.label }}
              </button>
              <small v-if="setter.choiceText">
                {{ translate('view.overview.inspector.viaChoice', { choice: setter.choiceText }) }}
              </small>
              <small>= {{ JSON.stringify(setter.valueAssigned) }}</small>
            </li>
          </ul>
        </div>

        <div class="insp-block">
          <h4>
            {{ translate('view.overview.inspector.checkedBy') }} ({{
              activeFlagEntry.checkedBy.length
            }})
          </h4>
          <p v-if="!activeFlagEntry.checkedBy.length" class="muted-note">
            {{ translate('view.outline.noRecords') }}
          </p>
          <ul v-else class="ref-list">
            <li v-for="(checker, idx) in activeFlagEntry.checkedBy" :key="idx">
              <button
                type="button"
                class="jump-btn"
                @click="emit('openSection', checker.sectionId, checker.beatId)"
              >
                {{ sectionTitleById(checker.sectionId) }} · {{ checker.label }}
              </button>
              <small>{{ checker.checkKind }} · {{ checker.expression }}</small>
            </li>
          </ul>
        </div>
      </section>

      <!-- Section Inspector (T0) -->
      <section v-else-if="selection?.kind === 'section'" class="insp-card">
        <h3>{{ localizedOverviewText(selection.section.title, setting.l10nlang) }}</h3>
        <p class="muted-note">
          {{
            translate('view.overview.inspector.memberCount', {
              count: selection.section.badges.outlineNodes,
            })
          }}
          · {{ selection.section.badges.beats }} beats
        </p>

        <div class="action-row">
          <Button
            size="small"
            icon="pi pi-arrow-right"
            :label="translate('view.overview.openSection')"
            @click="emit('openSection', selection.section.id)"
          />
          <a
            class="detail-link"
            :href="detailHref(selection.section.actualJumpInfo)"
            target="_blank"
            rel="noopener noreferrer"
          >
            <i class="pi pi-external-link" aria-hidden="true" />
            {{ translate('view.overview.openDetailed') }}
          </a>
        </div>

        <div v-if="selection.section.flagsSetNames.length" class="insp-block">
          <h4>{{ translate('view.overview.inspector.setBy') }}</h4>
          <div class="chip-wrap">
            <OverviewFlagChip
              v-for="fn in selection.section.flagsSetNames"
              :key="fn"
              :name="fn"
              :kind="ledgerMap.get(fn)?.kind ?? 'gate'"
              mode="set"
              @select-flag="emit('selectFlag', $event)"
            />
          </div>
        </div>

        <div v-if="selection.section.flagsCheckedNames.length" class="insp-block">
          <h4>{{ translate('view.overview.inspector.checkedBy') }}</h4>
          <div class="chip-wrap">
            <OverviewFlagChip
              v-for="fn in selection.section.flagsCheckedNames"
              :key="fn"
              :name="fn"
              :kind="ledgerMap.get(fn)?.kind ?? 'outcome'"
              mode="check"
              @select-flag="emit('selectFlag', $event)"
            />
          </div>
        </div>
      </section>

      <!-- Section Edge Inspector (T0) -->
      <section v-else-if="selection?.kind === 'sectionEdge'" class="insp-card">
        <h3>
          {{ sectionTitleById(selection.edge.source) }} →
          {{ sectionTitleById(selection.edge.target) }}
        </h3>
        <p class="muted-note">
          sequence: {{ selection.edge.counts.sequence }} · activation:
          {{ selection.edge.counts.activation }} · unlock: {{ selection.edge.counts.unlock }}
        </p>
        <div v-if="selection.edge.variables.length" class="insp-block">
          <div class="chip-wrap">
            <OverviewFlagChip
              v-for="fn in selection.edge.variables"
              :key="fn"
              :name="fn"
              :kind="ledgerMap.get(fn)?.kind ?? 'gate'"
              @select-flag="emit('selectFlag', $event)"
            />
          </div>
        </div>
      </section>

      <!-- Beat Inspector (T1) -->
      <section v-else-if="selection?.kind === 'beat'" class="insp-card">
        <h3>{{ selection.beat.label }}</h3>
        <p class="summary-text">{{ selection.beat.summary }}</p>

        <p v-if="selection.beat.reconvergesAtLabel" class="muted-note">
          {{
            translate('view.overview.reconvergesAt', {
              target: selection.beat.reconvergesAtLabel,
            })
          }}
        </p>

        <div class="action-row">
          <Button
            size="small"
            icon="pi pi-sitemap"
            :label="
              store.expandedBeatId === selection.beat.id
                ? translate('view.overview.collapseBeat')
                : translate('view.overview.expandBeat', {
                    count: selection.beat.memberNodeIds.length,
                  })
            "
            @click="emit('expandBeat', selection.beat.id)"
          />
          <a
            class="detail-link"
            :href="detailHref(selection.beat.actualJumpInfo)"
            target="_blank"
            rel="noopener noreferrer"
          >
            <i class="pi pi-external-link" aria-hidden="true" />
            {{ translate('view.overview.openDetailed') }}
            <small>
              {{ selection.beat.actualJumpInfo.flowchartId }}:{{
                selection.beat.actualJumpInfo.nodeId
              }}
            </small>
          </a>
        </div>

        <div v-if="selection.beat.badges.waits.length" class="insp-block">
          <h4>⏳ Waits ({{ selection.beat.badges.waits.length }})</h4>
          <ul class="ref-list">
            <li v-for="w in selection.beat.badges.waits" :key="w.outlineNodeId">
              <span>{{ w.condition }}</span>
              <small v-if="w.isExternal">{{ translate('view.overview.externalFlagHint') }}</small>
            </li>
          </ul>
        </div>

        <div v-if="selection.beat.badges.flagsSet.length" class="insp-block">
          <h4>{{ translate('view.overview.inspector.setBy') }}</h4>
          <div class="chip-wrap">
            <OverviewFlagChip
              v-for="(f, idx) in selection.beat.badges.flagsSet"
              :key="f.varName + ':' + idx"
              :name="f.varName"
              :kind="f.kind"
              mode="set"
              @select-flag="emit('selectFlag', $event)"
            />
          </div>
        </div>

        <div v-if="selection.beat.badges.flagsChecked.length" class="insp-block">
          <h4>{{ translate('view.overview.inspector.checkedBy') }}</h4>
          <div class="chip-wrap">
            <OverviewFlagChip
              v-for="(f, idx) in selection.beat.badges.flagsChecked"
              :key="f.varName + ':' + idx"
              :name="f.varName"
              :kind="f.kind"
              mode="check"
              @select-flag="emit('selectFlag', $event)"
            />
          </div>
        </div>
      </section>

      <!-- Beat Edge Inspector (T1) -->
      <section v-else-if="selection?.kind === 'beatEdge'" class="insp-card">
        <h3>{{ selection.edge.label || selection.edge.kind }}</h3>
        <p v-if="selection.edge.condition" class="summary-text">
          <code>{{ selection.edge.condition }}</code>
        </p>
        <div v-if="selection.edge.flagNames.length" class="chip-wrap">
          <OverviewFlagChip
            v-for="fn in selection.edge.flagNames"
            :key="fn"
            :name="fn"
            :kind="ledgerMap.get(fn)?.kind ?? 'outcome'"
            @select-flag="emit('selectFlag', $event)"
          />
        </div>
      </section>

      <!-- Empty State -->
      <p v-else class="empty-prompt">
        {{
          currentSection
            ? translate('view.overview.inspector.emptyT1')
            : translate('view.overview.inspector.emptyT0')
        }}
      </p>

      <p class="static-footnote">{{ translate('view.overview.staticNotice') }}</p>
    </template>
  </div>
</template>

<style scoped>
.overview-inspector {
  padding: 14px 16px;
  color: var(--p-text-color, #1e293b);
}
.trace-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
  padding: 8px 10px;
  border-radius: 8px;
  background: color-mix(in srgb, #f59e0b 16%, var(--p-content-background, #fff));
  border: 1px solid color-mix(in srgb, #f59e0b 45%, transparent);
  font-size: 12px;
  font-weight: 600;
}
.inspector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
h2 {
  font-size: 1.05rem;
  font-weight: 700;
  margin: 0;
}
h3 {
  font-size: 1rem;
  font-weight: 700;
  margin: 10px 0 6px;
}
h4 {
  font-size: 0.85rem;
  font-weight: 700;
  margin: 0 0 6px;
}
.summary-text {
  font-size: 0.88rem;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.muted-note,
.empty-prompt,
.static-footnote {
  font-size: 0.82rem;
  color: var(--p-text-muted-color, #64748b);
  line-height: 1.5;
}
.empty-prompt {
  margin-top: 14px;
}
.static-footnote {
  margin-top: 18px;
  padding-top: 10px;
  border-top: 1px solid var(--p-content-border-color, #e2e8f0);
  font-size: 0.78rem;
}
.action-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  margin: 12px 0;
}
.detail-link {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 7px 10px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--p-primary-color, #2563eb) 10%, var(--p-content-background, #fff));
  color: var(--p-primary-color, #2563eb);
  font-size: 0.84rem;
  font-weight: 600;
  text-decoration: none;
}
.detail-link:hover {
  text-decoration: underline;
}
.detail-link small {
  color: var(--p-text-muted-color, #64748b);
}
.insp-block {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--p-content-border-color, #e2e8f0);
}
.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ref-list {
  margin: 6px 0 0;
  padding-left: 16px;
  font-size: 0.85rem;
}
.ref-list li {
  margin-bottom: 8px;
}
.ref-list small {
  display: block;
  color: var(--p-text-muted-color, #64748b);
}
.jump-btn {
  border: 0;
  padding: 0;
  background: none;
  color: var(--p-primary-color, #2563eb);
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.jump-btn:hover {
  text-decoration: underline;
}
</style>
