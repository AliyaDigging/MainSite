<script setup lang="ts">
import { computed, inject } from 'vue'
import { useI18n } from 'vue-i18n'
import { Position } from '@vue-flow/core'
import { NodeToolbar } from '@vue-flow/node-toolbar'
import {
  symbolExternalIndex_TysyRelease,
  symbolFlowchartSelection,
} from '@/constants/injection'
import { emitJumpToOther } from '@/utils/flowchart'
import type { CommonStepMeta } from '../types'
import { formatDuration, translateLocation, type TranslateFn } from './formatters'

const props = defineProps<{
  data: CommonStepMeta & Record<string, unknown>
  nodeId: string
  hideLocations?: boolean
}>()

const { t } = useI18n()
const tf: TranslateFn = (k, n) => t(k, n ?? {})
const externalIndex = inject(symbolExternalIndex_TysyRelease)!
const selection = inject(symbolFlowchartSelection)!

const bgmEntry = computed(() => {
  const id = props.data.bgm
  if (!id || id === '00') return null
  return externalIndex.value.bgm[id] ?? null
})

const sfxEntry = computed(() => {
  const id = props.data.sfx
  if (!id) return null
  return externalIndex.value.sfx[id] ?? null
})

const locationList = computed(() => {
  const loc = props.data.locationId
  if (!loc) return []
  return Array.isArray(loc) ? loc : [loc]
})

const BEHAVIORAL_MATCH_KEYS = new Set([
  'call_loop',
  'navigation_signal',
  'boss_patience_start',
  'boss_patience_cost',
  'boss_end',
  'interference_duck',
])

type BehavioralItem = {
  key: string
  label: string
  isBossCost?: boolean
}

const behavioralItems = computed<BehavioralItem[]>(() => {
  const m = props.data.match
  if (!m || typeof m !== 'object') return []
  const items: BehavioralItem[] = []
  for (const [k, v] of Object.entries(m)) {
    if (!BEHAVIORAL_MATCH_KEYS.has(k)) continue
    if (k === 'call_loop') {
      items.push({
        key: k,
        label: t('comp.flowchart.tysy_release.match.callLoop', {
          val: t(`constant.boolean.human.${Boolean(v)}`),
        }),
      })
    } else if (k === 'navigation_signal') {
      items.push({
        key: k,
        label: t('comp.flowchart.tysy_release.match.navigationSignal', {
          val: t(`constant.boolean.human.${Boolean(v)}`),
        }),
      })
    } else if (k === 'boss_patience_start') {
      items.push({
        key: k,
        label: t('comp.flowchart.tysy_release.match.bossPatienceStart', { count: Number(v) }),
      })
    } else if (k === 'boss_patience_cost') {
      items.push({
        key: k,
        label: t('comp.flowchart.tysy_release.match.bossPatienceCost', { count: Number(v) }),
        isBossCost: true,
      })
    } else if (k === 'boss_end') {
      items.push({
        key: k,
        label: t('comp.flowchart.tysy_release.match.bossEnd'),
      })
    } else if (k === 'interference_duck') {
      items.push({
        key: k,
        label: t('comp.flowchart.tysy_release.match.interferenceDuck', {
          val: t(`constant.boolean.human.${Boolean(v)}`),
        }),
      })
    }
  }
  return items
})

function jumpToBossExhausted() {
  emitJumpToOther({
    gameId: selection.value[0],
    versionId: selection.value[1],
    flowchartName: 'DAY1',
    nodeId: 'C02S019_EXHAUSTED__1',
  })
}
</script>

<template>
  <NodeToolbar :position="Position.Top">
    <p>nodeId: <code>{{ data.nodeId }}</code></p>
    <p>stepOrder: <code>{{ data.stepOrder }}</code></p>
    <p v-if="data.interval !== undefined">interval: <code>{{ data.interval }}s</code></p>
    <p v-if="data.bgm">bgm: <code>{{ data.bgm }}</code></p>
    <p v-if="data.sfx">sfx: <code>{{ data.sfx }}</code></p>
    <p v-if="locationList.length > 0">
      locationId: <code>{{ locationList.join(', ') }}</code>
    </p>
    <div v-if="data.match && Object.keys(data.match).length > 0">
      <p>match:</p>
      <pre class="toolbar-json">{{ JSON.stringify(data.match, null, 2) }}</pre>
    </div>
    <slot name="toolbar" />
  </NodeToolbar>

  <div class="tysy-release-badge badge-muted">
    {{ $t('comp.flowchart.tysy_release.field.interval') }}:
    {{ formatDuration(data.interval ?? 2, tf) }}
  </div>

  <div v-if="data.bgm === '00'" class="tysy-release-badge badge-muted">
    {{ $t('comp.flowchart.tysy_release.meta.bgmStop') }}
  </div>
  <div v-else-if="bgmEntry" class="tysy-release-badge badge-bgm">
    <div>{{ $t('comp.flowchart.tysy_release.meta.bgm') }}: {{ bgmEntry.title }}</div>
    <audio :src="bgmEntry.webPath" controls preload="none" class="tysy-release-audio"></audio>
  </div>

  <div v-if="sfxEntry" class="tysy-release-badge badge-sfx">
    <div>{{ $t('comp.flowchart.tysy_release.meta.sfx') }}: {{ sfxEntry.originalFile }}</div>
    <audio :src="sfxEntry.webPath" controls preload="none" class="tysy-release-audio"></audio>
  </div>

  <div v-if="!hideLocations && locationList.length > 0" class="tysy-release-badge badge-loc">
    <div>{{ $t('comp.flowchart.tysy_release.meta.unlockLoc') }}:</div>
    <ul class="custom-node-normal-ul">
      <li v-for="loc in locationList" :key="loc">
        {{ translateLocation(loc, tf) }}
      </li>
    </ul>
  </div>

  <div v-if="behavioralItems.length > 0" class="tysy-release-badge badge-match">
    <ul class="custom-node-normal-ul">
      <li v-for="item in behavioralItems" :key="item.key">
        <span>{{ item.label }}</span>
        <template v-if="item.isBossCost">
          &nbsp;<a
            class="custom-node-a-clickable underline"
            @click.stop="jumpToBossExhausted"
          >
            ({{ $t('comp.flowchart.tysy_release.match.bossExhaustedLink') }})
          </a>
        </template>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.tysy-release-badge {
  margin-top: 4px;
  padding: 4px 6px;
  border-radius: 3px;
  font-size: 11px;
  word-break: break-word;
}

.badge-bgm {
  background: rgba(59, 130, 246, 0.12);
  border: 1px solid rgba(59, 130, 246, 0.35);
}

.badge-sfx {
  background: rgba(168, 85, 247, 0.12);
  border: 1px solid rgba(168, 85, 247, 0.35);
}

.badge-loc {
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.35);
}

.badge-match {
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.35);
}

.badge-muted {
  background: rgba(100, 116, 139, 0.15);
  border: 1px solid rgba(100, 116, 139, 0.35);
}

.tysy-release-audio {
  width: 100%;
  height: 26px;
  margin-top: 3px;
}

.toolbar-json {
  font-size: 11px;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
