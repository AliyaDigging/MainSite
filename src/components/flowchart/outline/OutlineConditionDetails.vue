<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { General_ActualJumpInfo } from '../aliya2_demo/types/script3'
import type { OutlineConditionExpression } from '../aliya2_demo/types/script14'
import { detailedOutlineRoute, displayOutlineCondition } from './outline'

const props = defineProps<{
  expression: OutlineConditionExpression
  source?: General_ActualJumpInfo & { nodeType?: string }
  debug: boolean
}>()
const router = useRouter()
const { t: translate } = useI18n()
const sourceHref = computed(() =>
  props.source ? router.resolve(detailedOutlineRoute(props.source, props.debug)).href : undefined,
)
</script>

<template>
  <div class="condition-details">
    <pre>{{ expression.raw }}</pre>
    <p>
      {{ displayOutlineCondition(expression) ?? translate('view.outline.unparsedCondition') }}
    </p>
    <p v-if="expression.referencedVariables.length">
      {{ translate('view.outline.field.referencedVariables') }}:
      {{ expression.referencedVariables.join(', ') }}
    </p>
    <a v-if="source" :href="sourceHref" target="_blank" rel="noopener noreferrer">
      {{ translate('view.outline.field.conditionSource') }} · {{ source.flowchartId }} :
      {{ source.nodeId }}
      <small v-if="source.nodeType">{{ source.nodeType }}</small>
    </a>
  </div>
</template>

<style scoped>
pre,
p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin: 6px 0;
}
pre {
  font: inherit;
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
  color: var(--p-text-muted-color, #64748b);
}
</style>
