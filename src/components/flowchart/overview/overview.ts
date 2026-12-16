import dagre from '@dagrejs/dagre'
import type {
  OutlineEdge,
  OutlineNode,
  StoryOutlineBundle,
  StoryOutlineGraph,
} from '../aliya2_demo/types/script14'
import type {
  OverviewBeat,
  OverviewBeatEdge,
  OverviewBundle,
  OverviewFlagEntry,
  OverviewLocalizedText,
  OverviewSectionEdge,
  OverviewSectionGraph,
  OverviewSectionSummary,
} from '../aliya2_demo/types/script14_overview'
import { outlineSource } from '../outline/outline'

export const overviewBaseDir = `data/${outlineSource.gameId}/${outlineSource.versionId}/flowcharts/overview`
export const overviewBundleResource = `${overviewBaseDir}/overview.json`

export const overviewBeatColors = {
  story: '#3b82f6',
  routeFork: '#db2777',
  majorFork: '#8b5cf6',
  gate: '#eab308',
  ending: '#ef4444',
  hub: '#0ea5e9',
} as const

export const overviewFlagColors = {
  outcome: '#dc2626',
  gate: '#d97706',
  external: '#64748b',
} as const

export type OverviewInspectorSelection =
  | { kind: 'section'; section: OverviewSectionSummary }
  | { kind: 'sectionEdge'; edge: OverviewSectionEdge }
  | { kind: 'beat'; beat: OverviewBeat }
  | { kind: 'beatEdge'; edge: OverviewBeatEdge }
  | { kind: 'flag'; flag: OverviewFlagEntry }
  | { kind: 'outlineNode'; node: OutlineNode; beat: OverviewBeat }
  | { kind: 'outlineEdge'; edge: OutlineEdge; beat: OverviewBeat }

export class OverviewDataError extends Error {
  constructor(
    public readonly code: 'version' | 'structure',
    public readonly detail: string,
  ) {
    super(detail)
  }
}

function isObj(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function localizedOverviewText(text: OverviewLocalizedText, lang: string): string {
  const key = lang === 'en-us' ? 'en-us' : 'zh-cn'
  return text[key]?.trim() || text['zh-cn']?.trim() || text['en-us']?.trim() || ''
}

export function validateOverviewBundle(value: unknown): OverviewBundle {
  if (!isObj(value)) throw new OverviewDataError('structure', 'overview')
  if (value.version !== 1) throw new OverviewDataError('version', String(value.version))
  if (
    !Array.isArray(value.chapters) ||
    !Array.isArray(value.sections) ||
    !Array.isArray(value.sectionEdges) ||
    !Array.isArray(value.flagLedger) ||
    !Array.isArray(value.searchIndex) ||
    !Array.isArray(value.diagnostics) ||
    !isObj(value.metadata)
  ) {
    throw new OverviewDataError('structure', 'overview.fields')
  }
  return value as OverviewBundle
}

export function validateOverviewSectionGraph(value: unknown): OverviewSectionGraph {
  if (!isObj(value)) throw new OverviewDataError('structure', 'section')
  if (value.version !== 1) throw new OverviewDataError('version', String(value.version))
  if (
    typeof value.sectionId !== 'string' ||
    !Array.isArray(value.beats) ||
    !Array.isArray(value.edges) ||
    !Array.isArray(value.routeBoxes) ||
    !Array.isArray(value.swimGroups)
  ) {
    throw new OverviewDataError('structure', 'section.fields')
  }
  return value as OverviewSectionGraph
}

/**
 * Synthesizes a positioned StoryOutlineGraph for a single beat's member outline nodes (T2)
 * so the existing OutlineGraphViewer & OutlineDetails components can render it directly.
 */
export function synthesizeBeatOutlineGraph(
  beat: OverviewBeat,
  outlineBundle: StoryOutlineBundle,
  mainGraphId?: string,
): StoryOutlineGraph {
  const sourceGraph =
    (mainGraphId ? outlineBundle.graphs.find((g) => g.id === mainGraphId) : undefined) ??
    outlineBundle.graphs[0]

  const memberSet = new Set(beat.memberNodeIds)
  const rawNodes = (sourceGraph?.data.nodes ?? []).filter((node) => memberSet.has(node.id))
  const rawEdges = (sourceGraph?.data.edges ?? []).filter(
    (edge) => memberSet.has(edge.source) && memberSet.has(edge.target),
  )

  const clonedNodes: OutlineNode[] = structuredClone(rawNodes)
  const clonedEdges: OutlineEdge[] = structuredClone(rawEdges)

  // Run Dagre layout (260x96 cards, matching script14) so initial positions & bounds are clean
  const g = new dagre.graphlib.Graph({ multigraph: true })
  g.setGraph({ rankdir: 'TB', nodesep: 42, ranksep: 56, marginx: 20, marginy: 20 })
  g.setDefaultEdgeLabel(() => ({}))

  for (const node of clonedNodes) {
    g.setNode(node.id, {
      width: parseFloat(node.style.width) || 260,
      height: parseFloat(node.style.height) || 96,
    })
  }
  for (const edge of clonedEdges) {
    g.setEdge(
      edge.source,
      edge.target,
      {
        weight: edge.data.kind === 'sequence' || edge.data.kind === 'branch' ? 3 : 1,
      },
      edge.id,
    )
  }
  if (clonedNodes.length > 0) {
    dagre.layout(g)
    for (const node of clonedNodes) {
      const placed = g.node(node.id)
      if (placed) {
        node.position = {
          x: Math.round(placed.x - placed.width / 2),
          y: Math.round(placed.y - placed.height / 2),
        }
      }
    }
  }

  const flowchartIds = [
    ...new Set(clonedNodes.flatMap((n) => n.data.sourceRefs.map((r) => r.flowchartId))),
  ]
  const channelIds = [
    ...new Set(clonedNodes.map((n) => n.data.channelId).filter((c): c is string => Boolean(c))),
  ]

  return {
    id: `t2:${beat.id}`,
    metadata: {
      title: beat.label,
      sourceFlowchartIds: flowchartIds,
      channelIds,
      counts: {
        node: clonedNodes.length,
        edge: clonedEdges.length,
      },
      bounds: {
        width: Math.round(g.graph().width ?? 320),
        height: Math.round(g.graph().height ?? 180),
      },
    },
    data: {
      nodes: clonedNodes,
      edges: clonedEdges,
    },
  }
}
