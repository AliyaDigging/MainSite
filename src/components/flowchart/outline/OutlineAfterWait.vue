<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { General_ActualJumpInfo } from '../aliya2_demo/types/script3'
import type { OutlineAfterWait } from '../aliya2_demo/types/script14'
import OutlineConditionDetails from './OutlineConditionDetails.vue'
import { detailedOutlineRoute, displayOutlineValue } from './outline'

const props = defineProps<{ afterWait: OutlineAfterWait; debug: boolean }>()
const router = useRouter()
const { t: translate } = useI18n()

function detailHref(target: General_ActualJumpInfo) {
  return router.resolve(detailedOutlineRoute(target, props.debug)).href
}
</script>

<template>
  <section class="after-wait-details">
    <h4>{{ translate('view.outline.field.afterWait') }}</h4>
    <dl>
      <dt>{{ translate('view.outline.field.afterWaitMode') }}</dt>
      <dd>{{ translate('view.outline.afterWait.mode.' + afterWait.mode) }}</dd>
      <dt>{{ translate('view.outline.field.branchIds') }}</dt>
      <dd>{{ afterWait.branchIds.join('\n') || translate('view.outline.noRecords') }}</dd>
    </dl>
    <p class="semantic-note" :class="{ 'forced-merge-note': afterWait.mode === 'forcedMerged' }">
      {{ translate('view.outline.afterWait.modeDescription.' + afterWait.mode) }}
    </p>
    <p class="semantic-note">{{ translate('view.outline.afterWait.entriesNotice') }}</p>
    <p class="semantic-note">{{ translate('view.outline.conditionSourcesNotice') }}</p>
    <details open>
      <summary>
        {{ translate('view.outline.field.afterWaitEntries') }} ({{ afterWait.entries.length }})
      </summary>
      <p v-if="!afterWait.entries.length">{{ translate('view.outline.noRecords') }}</p>
      <article v-for="(entry, index) in afterWait.entries" :key="index" class="after-wait-entry">
        <h5>{{ translate('view.outline.afterWait.entryKind.' + entry.kind) }}</h5>
        <pre class="entry-text">{{ entry.text }}</pre>
        <a :href="detailHref(entry.sourceRef)" target="_blank" rel="noopener noreferrer">
          {{ translate('view.outline.field.entrySource') }} · {{ entry.sourceRef.flowchartId }} :
          {{ entry.sourceRef.nodeId }}
        </a>
        <small>{{ entry.sourceRef.nodeType }}</small>
        <template v-if="entry.timeoutTime">
          <h6>{{ translate('view.outline.field.timeoutTime') }}</h6>
          <pre>{{ displayOutlineValue(entry.timeoutTime) }}</pre>
        </template>
        <h6>
          {{ translate('view.outline.field.entryConditions') }} ({{ entry.conditions.length }})
        </h6>
        <p v-if="!entry.conditions.length">{{ translate('view.outline.noRecords') }}</p>
        <OutlineConditionDetails
          v-for="(expression, conditionIndex) in entry.conditions"
          :key="conditionIndex"
          class="entry-condition"
          :expression="expression"
          :source="expression.source"
          :debug="debug"
        />
      </article>
    </details>
  </section>
</template>

<style scoped>
.after-wait-details {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--p-content-border-color, #e2e8f0);
  font-size: 0.9rem;
}
h4,
h5,
h6,
dt,
summary {
  font-weight: 600;
}
h5,
h6,
dt {
  margin-top: 10px;
  font-size: 0.85rem;
}
dd {
  margin: 3px 0 0;
}
dd,
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
pre {
  font: inherit;
  margin: 6px 0;
}
.entry-text {
  line-height: 1.6;
}
.semantic-note,
small {
  color: var(--p-text-muted-color, #64748b);
}
.semantic-note {
  margin: 10px 0;
  font-size: 0.8rem;
  line-height: 1.5;
}
.forced-merge-note {
  padding: 8px;
  border-left: 3px solid var(--p-orange-500, #f97316);
}
summary {
  cursor: pointer;
}
.after-wait-entry {
  margin-top: 12px;
  padding-top: 8px;
  border-top: 1px solid var(--p-content-border-color, #e2e8f0);
}
.entry-condition {
  margin-top: 8px;
  padding-left: 8px;
  border-left: 2px solid var(--p-content-border-color, #e2e8f0);
}
a {
  color: var(--p-primary-color, #2563eb);
  overflow-wrap: anywhere;
}
a:hover {
  text-decoration: underline;
}
small {
  display: block;
}
</style>
