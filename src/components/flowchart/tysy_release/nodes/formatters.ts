import type { RoutePointInfo, TimeoutAction } from '../types'

export type TranslateFn = (key: string, named?: Record<string, unknown>) => string

export function formatDuration(seconds: number, t: TranslateFn): string {
  if (seconds < 60) {
    return `${seconds}${t('comp.flowchart.tysy_release.unit.second')}`
  }
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const parts: string[] = []
  if (h > 0) parts.push(`${h}${t('comp.flowchart.tysy_release.unit.hour')}`)
  if (m > 0) parts.push(`${m}${t('comp.flowchart.tysy_release.unit.minute')}`)
  if (s > 0) parts.push(`${s}${t('comp.flowchart.tysy_release.unit.second')}`)
  return `${seconds}${t('comp.flowchart.tysy_release.unit.second')} (${parts.join('')})`
}

export function describeTimeout(
  timeout: TimeoutAction | undefined,
  t: TranslateFn,
): string | null {
  if (!timeout || !('type' in timeout) || !timeout.type) {
    return null
  }
  switch (timeout.type) {
    case 'jump':
      return t('comp.flowchart.tysy_release.timeout.jump', { target: timeout.target })
    case 'default_choice':
      return t('comp.flowchart.tysy_release.timeout.defaultChoice', { id: timeout.choice_id })
    case 'hidden_choice':
      return t('comp.flowchart.tysy_release.timeout.hiddenChoice', { id: timeout.choice_id })
    case 'random_choice':
      if (timeout.candidates.length === 1) {
        return t('comp.flowchart.tysy_release.timeout.defaultChoice', {
          id: timeout.candidates[0],
        })
      }
      return t('comp.flowchart.tysy_release.timeout.randomChoice', {
        candidates: timeout.candidates.join(' / '),
      })
    case 'default_input':
      return t('comp.flowchart.tysy_release.timeout.defaultInput', { text: timeout.input_text })
    default:
      return null
  }
}

const KNOWN_LOCATIONS = new Set(['signal', 'ruin', 'village', 'base2', 'mine'])

export function translateLocation(locId: string, t: TranslateFn): string {
  if (KNOWN_LOCATIONS.has(locId)) {
    return t(`comp.flowchart.tysy_release.location.${locId}`)
  }
  return locId
}

const KNOWN_STATUS_FIELDS = new Set(['temperature', 'environment_temp', 'energy'])

export function translateStatusField(field: string, t: TranslateFn): string {
  if (KNOWN_STATUS_FIELDS.has(field)) {
    return t(`comp.flowchart.tysy_release.status.${field}`)
  }
  return field
}

export function formatRoutePoint(pt: RoutePointInfo | string | number): string {
  if (typeof pt === 'object' && pt !== null) {
    return `${pt.id} (${pt.x}, ${pt.y})`
  }
  return String(pt)
}
