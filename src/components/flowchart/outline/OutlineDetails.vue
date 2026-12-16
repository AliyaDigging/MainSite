<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import OutlineAfterWait from './OutlineAfterWait.vue'
import OutlineConditionDetails from './OutlineConditionDetails.vue'
import OutlineSuppressedEdges from './OutlineSuppressedEdges.vue'
import type { General_ActualJumpInfo } from '../aliya2_demo/types/script3'
import type {
  OutlineConditionExpression,
  OutlineSuppressedSequenceEdge,
  StoryOutlineGraph,
} from '../aliya2_demo/types/script14'
import {
  detailedOutlineRoute,
  displayOutlineValue,
  initialWaitState,
  type OutlineNodeLocation,
  type OutlineSelection,
} from './outline'

const props = defineProps<{
  selection: OutlineSelection | null
  graph: StoryOutlineGraph
  nodeIndex: ReadonlyMap<string, OutlineNodeLocation>
  suppressedEdges?: OutlineSuppressedSequenceEdge[]
  debug: boolean
}>()
const emit = defineEmits<{
  navigate: [nodeId: string]
  selectSuppressedEdge: [record: OutlineSuppressedSequenceEdge]
  close: []
}>()
const router = useRouter()
const { t: translate } = useI18n()
const node = computed(() => (props.selection?.kind === 'node' ? props.selection.node : null))
const suppressedRecord = computed(() =>
  props.selection?.kind === 'suppressedEdge' ? props.selection.record : null,
)
const edge = computed(() =>
  props.selection?.kind === 'edge' ? props.selection.edge : (suppressedRecord.value?.edge ?? null),
)
const afterWait = computed(() =>
  node.value?.type === 'OutlineStory' ? node.value.data.afterWait : undefined,
)

type Field = { label: string; value: string }
type ConditionItem = {
  label: string
  expression: OutlineConditionExpression
  source?: General_ActualJumpInfo
}
type NodeLink = { id: string; description?: string }
type LinkGroup = { label: string; links: NodeLink[] }

function detailHref(target: General_ActualJumpInfo) {
  return router.resolve(detailedOutlineRoute(target, props.debug)).href
}

const fields = computed(() => {
  const result: Field[] = []
  function add(name: string, value: string | number | undefined) {
    if (value !== undefined)
      result.push({
        label: translate('view.outline.field.' + name),
        value: String(value) || translate('view.outline.noRecords'),
      })
  }
  const current = node.value
  if (current) {
    const data = current.data
    add('nodeId', current.id)
    add('channel', data.channelId ?? translate('view.outline.notAvailable'))
    add('originConversation', data.originConversationId)
    switch (current.type) {
      case 'OutlineStory':
        add('eventKind', translate('view.outline.event.' + current.data.eventKind))
        add('sceneTitle', current.data.sceneTitle)
        add('excerpt', current.data.excerpt)
        add('collapsedNodeCount', current.data.collapsedNodeCount)
        add('inputVariable', current.data.inputVariable)
        if (current.data.activation) {
          add('activationChannel', current.data.activation.channelId)
          if (current.data.activation.target === null)
            add(
              'unresolvedReason',
              current.data.activation.unresolvedReason ?? translate('view.outline.notAvailable'),
            )
        }
        break
      case 'OutlineDecision':
        add('promptText', current.data.promptText)
        break
      case 'OutlineChoice':
        add('choiceKind', translate('view.outline.choice.' + current.data.choiceKind))
        add('choiceText', current.data.choiceText)
        add('branchId', current.data.branchId ?? translate('view.outline.notAvailable'))
        if (current.data.availabilityCondition === null)
          add('availabilityCondition', translate('view.outline.notAvailable'))
        if (current.data.timeoutTime)
          add('timeoutTime', displayOutlineValue(current.data.timeoutTime))
        break
      case 'OutlineTimedWait':
        add('waitTime', translate('view.outline.duration', { ...current.data.waitTime }))
        add('totalSeconds', current.data.totalSeconds)
        add('timedWaitNotice', translate('view.outline.timedWaitNotice'))
        break
      case 'OutlineCondition':
        add('branchId', current.data.branchId ?? translate('view.outline.notAvailable'))
        break
      case 'OutlineWait':
        add(
          'compareCondition',
          current.data.compareCondition.varName +
            ' ' +
            translate('view.outline.compare.' + current.data.compareCondition.condition) +
            ' ' +
            displayOutlineValue(current.data.compareCondition.compareValue),
        )
        add('initialValue', displayOutlineValue(current.data.initialValue))
        add(
          'initialSatisfied',
          translate('view.outline.initial.' + initialWaitState(current.data.initialSatisfied)),
        )
        break
      case 'OutlineExternalUnlock':
        add('sourceKind', translate('view.outline.sourceKind.' + current.data.sourceKind))
        add(
          'sourceDescription',
          current.data.sourceDescription ?? translate('view.outline.unknownExternal'),
        )
        add(
          'compareCondition',
          current.data.compareCondition.varName +
            ' ' +
            translate('view.outline.compare.' + current.data.compareCondition.condition) +
            ' ' +
            displayOutlineValue(current.data.compareCondition.compareValue),
        )
        break
      case 'OutlineEnding':
        add('endingKind', translate('view.outline.ending.' + current.data.endingKind))
        add('endingText', current.data.endingText)
        add('originalNodeType', current.data.originalNodeType)
        break
    }
    if (data.variableEffects !== undefined)
      add(
        'variableEffects',
        data.variableEffects
          .map((effect) => effect.variableName + ' = ' + displayOutlineValue(effect.valueAssigned))
          .join('\n'),
      )
    if (data.branchInfo) {
      add('decisionKind', translate('view.outline.decision.' + data.branchInfo.decisionKind))
      add('branchIds', data.branchInfo.branchIds.join('\n'))
      add('majorReasons', data.branchInfo.majorReasons.join('\n'))
    }
  }
  const currentEdge = edge.value
  if (currentEdge) {
    add('edgeId', currentEdge.id)
    add('edgeType', translate('view.outline.edgeType.' + currentEdge.type))
    add('handles', currentEdge.sourceHandle + ' → ' + currentEdge.targetHandle)
    add('branchId', currentEdge.data.branchId)
    if (currentEdge.data.compareCondition) {
      const comparison = currentEdge.data.compareCondition
      add(
        'compareCondition',
        comparison.varName +
          ' ' +
          translate('view.outline.compare.' + comparison.condition) +
          ' ' +
          displayOutlineValue(comparison.compareValue),
      )
    }
    if (currentEdge.data.assignment)
      add(
        'assignment',
        currentEdge.data.assignment.variableName +
          ' = ' +
          displayOutlineValue(currentEdge.data.assignment.valueAssigned),
      )
    if (currentEdge.data.certainty)
      add('certainty', translate('view.outline.certainty.' + currentEdge.data.certainty))
    if (currentEdge.data.executionStatus)
      add('executionStatus', translate('view.outline.unverified'))
  }
  if (suppressedRecord.value)
    add(
      'suppressedReason',
      translate('view.outline.suppressed.reason.' + suppressedRecord.value.reason),
    )
  return result
})

const conditions = computed(() => {
  const result: ConditionItem[] = []
  const current = node.value
  if (current?.data.entryCondition)
    result.push({
      label: translate('view.outline.field.entryCondition'),
      expression: current.data.entryCondition,
    })
  if (
    current?.type === 'OutlineCondition' &&
    !result.some((item) => item.expression.raw === current.data.condition.raw)
  ) {
    result.push({
      label: translate('view.outline.field.condition'),
      expression: current.data.condition,
    })
  }
  if (current?.type === 'OutlineChoice' && current.data.availabilityCondition)
    result.push({
      label: translate('view.outline.field.availabilityCondition'),
      expression: current.data.availabilityCondition,
    })
  edge.value?.data.conditions.forEach((expression) =>
    result.push({
      label: translate('view.outline.field.condition'),
      expression,
      source: expression.source,
    }),
  )
  return result
})

const detailedTargets = computed(() => {
  const result: { label: string; target: General_ActualJumpInfo }[] = []
  const current = node.value
  if (!current) return result
  current.data.relatedJumpTargets.forEach((target) =>
    result.push({ label: translate('view.outline.relatedTarget'), target }),
  )
  if (current.type === 'OutlineStory' && current.data.activation?.target)
    result.push({
      label: translate('view.outline.activationTarget'),
      target: current.data.activation.target,
    })
  if (current.type === 'OutlineEnding')
    current.data.declaredNextTargets.forEach((target) =>
      result.push({ label: translate('view.outline.declaredTarget'), target }),
    )
  return result
})

const linkGroups = computed(() => {
  const groups: LinkGroup[] = []
  function add(name: string, links: NodeLink[]) {
    if (links.length) groups.push({ label: translate('view.outline.field.' + name), links })
  }
  const current = node.value
  if (current) {
    if (current.type === 'OutlineStory' && current.data.afterWait) {
      const context = current.data.afterWait
      add(
        'afterWaitWaits',
        context.waitNodeIds.map((id) => ({ id })),
      )
      add(
        'afterWaitBranchSources',
        [
          ...new Set(
            props.graph.data.edges
              .filter(
                (item) =>
                  item.data.kind === 'branch' &&
                  item.data.branchId &&
                  context.branchIds.includes(item.data.branchId),
              )
              .map((item) => item.source),
          ),
        ].map((id) => ({ id })),
      )
    }
    const storyEdges = props.graph.data.edges.filter(
      (item) => item.data.kind === 'sequence' || item.data.kind === 'branch',
    )
    add(
      'storyPredecessors',
      [
        ...new Set(
          storyEdges.filter((item) => item.target === current.id).map((item) => item.source),
        ),
      ].map((id) => ({ id })),
    )
    add(
      'storySuccessors',
      [
        ...new Set(
          storyEdges.filter((item) => item.source === current.id).map((item) => item.target),
        ),
      ].map((id) => ({ id })),
    )
    add(
      'activationTargets',
      props.graph.data.edges
        .filter((item) => item.source === current.id && item.data.kind === 'activation')
        .map((item) => ({ id: item.target })),
    )
    add(
      'declaredSuccessors',
      props.graph.data.edges
        .filter((item) => item.source === current.id && item.data.kind === 'declaredContinuation')
        .map((item) => ({ id: item.target, description: translate('view.outline.unverified') })),
    )
    if (
      (current.type === 'OutlineChoice' || current.type === 'OutlineCondition') &&
      current.data.branchSourceNodeId
    )
      add('branchSource', [{ id: current.data.branchSourceNodeId }])
    if (current.type === 'OutlineWait')
      add(
        'unlockSources',
        current.data.unlockSources.map((source) => ({
          id: source.outlineNodeId,
          description:
            translate('view.outline.sourceKind.' + source.sourceKind) +
            ' · ' +
            translate('view.outline.certainty.' + source.certainty) +
            (source.assignment
              ? '\n' +
                source.assignment.variableName +
                ' = ' +
                displayOutlineValue(source.assignment.valueAssigned)
              : ''),
        })),
      )
    if (current.type === 'OutlineExternalUnlock') add('waitNode', [{ id: current.data.waitNodeId }])
    if (current.type === 'OutlineStateChange') {
      add(
        'affectedWaits',
        current.data.affectedWaitIds.map((id) => ({ id })),
      )
      add(
        'affectedConditions',
        current.data.affectedConditionIds.map((id) => ({ id })),
      )
    }
  }
  if (edge.value) {
    add('sourceNode', [{ id: edge.value.source }])
    add('targetNode', [{ id: edge.value.target }])
  }
  if (suppressedRecord.value) add('suppressedWait', [{ id: suppressedRecord.value.waitNodeId }])
  return groups
})

const sourceRefs = computed(
  () => node.value?.data.sourceRefs ?? edge.value?.data.collapsedSourceRefs ?? [],
)
const relatedSuppressedEdges = computed(() => {
  const current = node.value
  if (!current) return []
  return (props.suppressedEdges ?? []).filter(
    (record) =>
      record.edge.source === current.id ||
      record.edge.target === current.id ||
      record.waitNodeId === current.id,
  )
})
</script>

<template>
  <div class="outline-details">
    <div class="details-heading">
      <h2>{{ translate('view.outline.details') }}</h2>
      <Button
        v-if="selection"
        icon="pi pi-times"
        text
        rounded
        :aria-label="translate('view.outline.closeDetails')"
        @click="emit('close')"
      />
    </div>
    <p v-if="!selection" class="empty-details">{{ translate('view.outline.selectPrompt') }}</p>
    <template v-else>
      <h3>
        {{
          node
            ? translate('view.outline.node.' + node.type)
            : suppressedRecord
              ? translate('view.outline.suppressed.selectedTitle')
              : translate('view.outline.edge.' + edge!.data.kind)
        }}
      </h3>
      <p v-if="suppressedRecord" class="semantic-note">
        {{ translate('view.outline.suppressed.notice') }}
      </p>
      <details v-if="afterWait" class="detail-section">
        <summary>{{ translate('view.outline.field.summary') }}</summary>
        <p class="detail-summary">{{ node?.data.summary }}</p>
      </details>
      <p v-else class="detail-summary">
        {{
          node?.data.summary ??
          suppressedRecord?.message ??
          edge?.label ??
          translate('view.outline.edgeDescription.' + edge!.data.kind)
        }}
      </p>
      <a
        v-if="node"
        class="primary-target"
        :href="detailHref(node.data.actualJumpInfo)"
        target="_blank"
        rel="noopener noreferrer"
      >
        <i class="pi pi-external-link" aria-hidden="true" />
        {{
          translate(
            node.type === 'OutlineExternalUnlock'
              ? 'view.outline.openWait'
              : 'view.outline.openDetailed',
          )
        }}
        <small
          >{{ node.data.actualJumpInfo.flowchartId }} : {{ node.data.actualJumpInfo.nodeId }}</small
        >
      </a>
      <p v-if="edge" class="semantic-note">
        {{ translate('view.outline.edgeDescription.' + edge.data.kind) }}
      </p>
      <OutlineSuppressedEdges
        :records="relatedSuppressedEdges"
        :node-index="nodeIndex"
        @select="emit('selectSuppressedEdge', $event)"
      />
      <dl class="detail-fields">
        <template v-for="field in fields" :key="field.label">
          <dt>{{ field.label }}</dt>
          <dd>{{ field.value }}</dd>
        </template>
      </dl>
      <section v-for="(item, index) in conditions" :key="index" class="detail-section">
        <h4>{{ item.label }}</h4>
        <p v-if="item.source" class="semantic-note">
          {{ translate('view.outline.conditionSourcesNotice') }}
        </p>
        <OutlineConditionDetails
          :expression="item.expression"
          :source="item.source"
          :debug="debug"
        />
      </section>
      <section v-for="group in linkGroups" :key="group.label" class="detail-section">
        <h4>{{ group.label }}</h4>
        <ul>
          <li v-for="(link, index) in group.links" :key="link.id + ':' + index">
            <button
              class="node-link"
              :disabled="!nodeIndex.has(link.id)"
              @click="emit('navigate', link.id)"
            >
              {{ nodeIndex.get(link.id)?.node.data.label ?? link.id }}
            </button>
            <small>{{ link.id }}</small>
            <p v-if="link.description">{{ link.description }}</p>
            <small v-if="!nodeIndex.has(link.id)">{{
              translate('view.outline.missingOutlineNode')
            }}</small>
          </li>
        </ul>
      </section>
      <OutlineAfterWait
        v-if="node?.type === 'OutlineStory' && node.data.afterWait"
        :key="node.id"
        :after-wait="node.data.afterWait"
        :debug="debug"
      />
      <details v-if="detailedTargets.length" class="detail-section">
        <summary>
          {{ translate('view.outline.field.relatedTargets') }} ({{ detailedTargets.length }})
        </summary>
        <ul>
          <li v-for="(item, index) in detailedTargets" :key="index">
            <a :href="detailHref(item.target)" target="_blank" rel="noopener noreferrer"
              >{{ item.label }} · {{ item.target.flowchartId }} : {{ item.target.nodeId }}</a
            >
          </li>
        </ul>
      </details>
      <details v-if="suppressedRecord" class="detail-section">
        <summary>
          {{ translate('view.outline.field.entryPrefixSourceRefs') }}
          ({{ suppressedRecord.entryPrefixSourceRefs.length }})
        </summary>
        <p class="semantic-note">{{ translate('view.outline.suppressed.prefixNotice') }}</p>
        <p v-if="!suppressedRecord.entryPrefixSourceRefs.length">
          {{ translate('view.outline.noRecords') }}
        </p>
        <ul v-else>
          <li v-for="(source, index) in suppressedRecord.entryPrefixSourceRefs" :key="index">
            <a :href="detailHref(source)" target="_blank" rel="noopener noreferrer">
              {{ source.flowchartId }} : {{ source.nodeId }}
            </a>
            <small>{{ source.nodeType }}</small>
          </li>
        </ul>
      </details>
      <details class="detail-section">
        <summary>
          {{ translate('view.outline.field.sourceRefs') }} ({{ sourceRefs.length }})
        </summary>
        <p v-if="!sourceRefs.length">{{ translate('view.outline.noRecords') }}</p>
        <ul v-else>
          <li v-for="(source, index) in sourceRefs" :key="index">
            <a :href="detailHref(source)" target="_blank" rel="noopener noreferrer"
              >{{ source.flowchartId }} : {{ source.nodeId }}</a
            >
            <small>{{ source.nodeType }}</small>
          </li>
        </ul>
      </details>
      <details v-if="edge" class="detail-section">
        <summary>
          {{ translate('view.outline.field.sourceEdges') }} ({{ edge.data.sourceEdges.length }})
        </summary>
        <p v-if="!edge.data.sourceEdges.length">{{ translate('view.outline.noRecords') }}</p>
        <ul v-else>
          <li v-for="(source, index) in edge.data.sourceEdges" :key="index">
            <small>{{ source.edgeId }}</small>
            <a
              :href="detailHref({ flowchartId: source.flowchartId, nodeId: source.sourceNodeId })"
              target="_blank"
              rel="noopener noreferrer"
              >{{ source.sourceNodeId }}</a
            >
            →
            <a
              :href="detailHref({ flowchartId: source.flowchartId, nodeId: source.targetNodeId })"
              target="_blank"
              rel="noopener noreferrer"
              >{{ source.targetNodeId }}</a
            >
          </li>
        </ul>
      </details>
      <p class="semantic-note">{{ translate('view.outline.staticNotice') }}</p>
    </template>
  </div>
</template>

<style scoped>
.outline-details {
  padding: 16px;
  color: var(--p-text-color, #1e293b);
}
.details-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
h2 {
  font-size: 1.1rem;
  font-weight: 600;
  margin: 0;
}
h3 {
  margin: 12px 0 8px;
  font-weight: 600;
}
h4,
dt,
summary {
  font-weight: 600;
}
.empty-details,
.semantic-note,
small {
  color: var(--p-text-muted-color, #64748b);
}
.detail-summary,
dd,
pre,
.detail-section p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.detail-summary {
  line-height: 1.6;
}
.primary-target {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 12px 0;
  padding: 10px;
  border-radius: 6px;
  background: var(--p-primary-50, #eff6ff);
}
.primary-target small {
  width: 100%;
}
.detail-fields dt {
  font-size: 0.85rem;
  margin-top: 12px;
}
.detail-fields dd {
  margin: 3px 0 0;
  font-size: 0.9rem;
}
.detail-section {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--p-content-border-color, #e2e8f0);
  font-size: 0.9rem;
}
summary {
  cursor: pointer;
}
ul {
  margin: 8px 0 0;
  padding-left: 18px;
}
li {
  margin-bottom: 8px;
  overflow-wrap: anywhere;
}
li small {
  display: block;
}
pre {
  font: inherit;
  margin: 6px 0;
}
a,
.node-link {
  color: var(--p-primary-color, #2563eb);
}
a:hover,
.node-link:hover {
  text-decoration: underline;
}
.node-link {
  background: none;
  border: 0;
  padding: 0;
  text-align: left;
  cursor: pointer;
  font: inherit;
}
.node-link:disabled {
  cursor: default;
  color: var(--p-text-muted-color, #64748b);
}
.semantic-note {
  font-size: 0.8rem;
  margin-top: 12px;
  line-height: 1.5;
}
.p-dark .primary-target {
  background: var(--p-surface-800, #1e293b);
}
</style>
