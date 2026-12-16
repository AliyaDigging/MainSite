import type { RouteLocationRaw } from 'vue-router'
import type {
  OutlineConditionExpression,
  OutlineEdge,
  OutlineHandle,
  OutlineNode,
  OutlineSuppressedSequenceEdge,
  StoryOutlineBundle,
  StoryOutlineGraph,
} from '../aliya2_demo/types/script14'
import type { General_ActualJumpInfo } from '../aliya2_demo/types/script3'

export const outlineSource = { gameId: 'aliya2_demo', versionId: '20260619' } as const
export const outlineResource =
  'data/' +
  outlineSource.gameId +
  '/' +
  outlineSource.versionId +
  '/flowcharts/overview/story_outline.json'

export const outlineNodeColors: Record<OutlineNode['type'], string> = {
  OutlineStory: '#3b82f6',
  OutlineDecision: '#8b5cf6',
  OutlineChoice: '#06b6d4',
  OutlineCondition: '#eab308',
  OutlineWait: '#f97316',
  OutlineTimedWait: '#db2777',
  OutlineStateChange: '#10b981',
  OutlineExternalUnlock: '#d97706',
  OutlineEnding: '#ef4444',
}

export const outlineEdgeColors: Record<OutlineEdge['data']['kind'], string> = {
  sequence: '#64748b',
  branch: '#64748b',
  activation: '#3b82f6',
  unlock: '#d97706',
  declaredContinuation: '#9ca3af',
}

export type OutlineSelection =
  | { kind: 'node'; node: OutlineNode }
  | { kind: 'edge'; edge: OutlineEdge }
  | { kind: 'suppressedEdge'; record: OutlineSuppressedSequenceEdge }

export type OutlineNodeLocation = { graphId: string; node: OutlineNode }
export type OutlineFocus = { nodeId: string; sequence: number }

export class OutlineDataError extends Error {
  constructor(
    public readonly code: 'version' | 'nodeType' | 'structure',
    public readonly detail: string,
  ) {
    super(detail)
  }
}

const handleContract: Record<
  OutlineHandle['id'],
  [OutlineHandle['type'], OutlineHandle['position']]
> = {
  prev: ['target', 'top'],
  next: ['source', 'bottom'],
  'activate-out': ['source', 'right'],
  'activate-in': ['target', 'left'],
  'unlock-out': ['source', 'right'],
  'unlock-in': ['target', 'left'],
}

function expect(valid: boolean, path: string): asserts valid {
  if (!valid) throw new OutlineDataError('structure', path)
}

function record(value: unknown, path: string): Record<string, unknown> {
  expect(value !== null && typeof value === 'object' && !Array.isArray(value), path)
  return value as Record<string, unknown>
}

function array(value: unknown, path: string): unknown[] {
  expect(Array.isArray(value), path)
  return value
}

function strings(value: unknown, path: string) {
  array(value, path).forEach((entry) => expect(typeof entry === 'string', path))
}

function stringFields(value: Record<string, unknown>, names: string[], path: string) {
  names.forEach((name) => expect(typeof value[name] === 'string', path + '.' + name))
}

function enumValue(value: unknown, choices: readonly unknown[], path: string) {
  expect(choices.includes(value), path)
}

function target(value: unknown, path: string) {
  stringFields(record(value, path), ['flowchartId', 'nodeId'], path)
}

function targets(value: unknown, path: string) {
  array(value, path).forEach((entry) => target(entry, path))
}

function sourceRef(value: unknown, path: string) {
  target(value, path)
  stringFields(record(value, path), ['nodeType'], path)
}

function timeoutTime(value: unknown, path: string) {
  const timeout = record(value, path)
  const timeFields = ['seconds', 'minutes', 'hours', 'days']
  timeFields.forEach((name) =>
    expect(typeof timeout[name] === 'number' && Number.isFinite(timeout[name]), path + '.' + name),
  )
}

function condition(value: unknown, path: string) {
  const expression = record(value, path)
  stringFields(expression, ['raw'], path)
  strings(expression.referencedVariables, path + '.referencedVariables')
  if (expression.parsed !== null) {
    const parsed = record(expression.parsed, path + '.parsed')
    stringFields(parsed, ['variableName'], path)
    enumValue(parsed.compareOp, ['eq', 'ne', 'gt', 'lt', 'ge', 'le'], path + '.compareOp')
    expect('valueAgainst' in parsed, path + '.valueAgainst')
    const valueAgainst = parsed.valueAgainst
    if (valueAgainst !== null && typeof valueAgainst === 'object') {
      stringFields(record(valueAgainst, path), ['variableName'], path)
    } else
      expect(['string', 'number', 'boolean'].includes(typeof valueAgainst), path + '.valueAgainst')
  }
}

function assignment(value: unknown, path: string) {
  const effect = record(value, path)
  stringFields(effect, ['variableName'], path)
  expect(
    ['string', 'number', 'boolean'].includes(typeof effect.valueAssigned),
    path + '.valueAssigned',
  )
}

function effects(value: unknown, path: string) {
  array(value, path).forEach((entry) => assignment(entry, path))
}

function sourcedConditions(value: unknown, path: string) {
  array(value, path).forEach((entry, index) => {
    const entryPath = path + '[' + index + ']'
    condition(entry, entryPath)
    sourceRef(record(entry, entryPath).source, entryPath + '.source')
  })
}

function afterWait(value: unknown, refs: unknown[], path: string) {
  const context = record(value, path)
  strings(context.waitNodeIds, path + '.waitNodeIds')
  const waitIds = context.waitNodeIds as string[]
  expect(waitIds.length > 0 && new Set(waitIds).size === waitIds.length, path + '.waitNodeIds')
  enumValue(context.mode, ['linear', 'mergedMinor', 'branch', 'forcedMerged'], path + '.mode')
  strings(context.branchIds, path + '.branchIds')
  const branchIds = context.branchIds as string[]
  expect(new Set(branchIds).size === branchIds.length, path + '.branchIds')
  const sourceKeys = new Set(
    refs.map((entry) => {
      const source = record(entry, path)
      return JSON.stringify([source.flowchartId, source.nodeId, source.nodeType])
    }),
  )
  array(context.entries, path + '.entries').forEach((entry, index) => {
    const entryPath = path + '.entries[' + index + ']'
    const item = record(entry, entryPath)
    sourceRef(item.sourceRef, entryPath + '.sourceRef')
    const source = record(item.sourceRef, entryPath + '.sourceRef')
    expect(
      sourceKeys.has(JSON.stringify([source.flowchartId, source.nodeId, source.nodeType])),
      entryPath + '.sourceRef',
    )
    enumValue(
      item.kind,
      ['story', 'playerChoice', 'defaultChoice', 'condition'],
      entryPath + '.kind',
    )
    stringFields(item, ['text'], entryPath)
    sourcedConditions(item.conditions, entryPath + '.conditions')
    if (item.timeoutTime !== undefined) timeoutTime(item.timeoutTime, entryPath + '.timeoutTime')
  })
}

function branchInfo(value: unknown, path: string) {
  const branch = record(value, path)
  enumValue(branch.decisionKind, ['playerChoice', 'condition', 'story', 'mixed'], path)
  strings(branch.branchIds, path + '.branchIds')
  strings(branch.majorReasons, path + '.majorReasons')
}

function waitCondition(value: unknown, path: string) {
  const comparison = record(value, path)
  stringFields(comparison, ['varName'], path)
  expect('compareValue' in comparison, path + '.compareValue')
  enumValue(
    comparison.condition,
    ['Equal', 'NotEqual', 'Greater', 'Less', 'GreaterOrEqual', 'LessOrEqual'],
    path + '.condition',
  )
}

function nodeData(type: string, data: Record<string, unknown>, path: string) {
  stringFields(data, ['label', 'summary', 'originConversationId'], path)
  expect(data.channelId === null || typeof data.channelId === 'string', path + '.channelId')
  target(data.actualJumpInfo, path + '.actualJumpInfo')
  targets(data.relatedJumpTargets, path + '.relatedJumpTargets')
  const refs = array(data.sourceRefs, path + '.sourceRefs')
  refs.forEach((entry) => sourceRef(entry, path + '.sourceRefs'))
  if (data.entryCondition !== undefined) condition(data.entryCondition, path + '.entryCondition')
  if (data.variableEffects !== undefined) effects(data.variableEffects, path + '.variableEffects')
  if (data.branchInfo !== undefined) branchInfo(data.branchInfo, path + '.branchInfo')
  if (type === 'OutlineStory') {
    enumValue(data.eventKind, ['sceneEntry', 'conversationStart', 'playerInput', 'summary'], path)
    stringFields(data, ['sceneTitle', 'excerpt'], path)
    expect(typeof data.collapsedNodeCount === 'number', path + '.collapsedNodeCount')
    if (data.activation !== undefined) {
      const activation = record(data.activation, path + '.activation')
      stringFields(activation, ['channelId'], path)
      if (activation.target !== null) target(activation.target, path + '.activation.target')
      if (activation.unresolvedReason !== undefined)
        stringFields(activation, ['unresolvedReason'], path)
    }
    if (data.inputVariable !== undefined) stringFields(data, ['inputVariable'], path)
    if (data.afterWait !== undefined) afterWait(data.afterWait, refs, path + '.afterWait')
  } else if (type === 'OutlineDecision') {
    stringFields(data, ['promptText'], path)
    branchInfo(data.branchInfo, path + '.branchInfo')
  } else if (type === 'OutlineChoice' || type === 'OutlineCondition') {
    const nullableFields = ['branchId', 'branchSourceNodeId']
    nullableFields.forEach((name) =>
      expect(data[name] === null || typeof data[name] === 'string', path + '.' + name),
    )
    if (type === 'OutlineChoice') {
      enumValue(data.choiceKind, ['player', 'default'], path)
      stringFields(data, ['choiceText'], path)
      if (data.availabilityCondition !== null) condition(data.availabilityCondition, path)
      if (data.timeoutTime !== undefined) timeoutTime(data.timeoutTime, path + '.timeoutTime')
    } else condition(data.condition, path + '.condition')
  } else if (type === 'OutlineWait') {
    waitCondition(data.compareCondition, path + '.compareCondition')
    expect('initialValue' in data, path + '.initialValue')
    enumValue(data.initialSatisfied, [true, false, null], path + '.initialSatisfied')
    array(data.unlockSources, path + '.unlockSources').forEach((entry) => {
      const source = record(entry, path)
      stringFields(source, ['outlineNodeId'], path)
      enumValue(source.sourceKind, ['storyAssignment', 'external', 'initialState'], path)
      enumValue(source.certainty, ['potential', 'initial'], path)
      if (source.assignment !== undefined) assignment(source.assignment, path)
    })
  } else if (type === 'OutlineTimedWait') {
    timeoutTime(data.waitTime, path + '.waitTime')
    const duration = data.waitTime as Record<string, number>
    const total =
      duration.seconds + duration.minutes * 60 + duration.hours * 3600 + duration.days * 86400
    expect(
      typeof data.totalSeconds === 'number' &&
        Number.isFinite(data.totalSeconds) &&
        data.totalSeconds >= 120 &&
        Math.abs(data.totalSeconds - total) < 0.000001,
      path + '.totalSeconds',
    )
  } else if (type === 'OutlineStateChange') {
    effects(data.variableEffects, path + '.variableEffects')
    strings(data.affectedWaitIds, path + '.affectedWaitIds')
    strings(data.affectedConditionIds, path + '.affectedConditionIds')
  } else if (type === 'OutlineExternalUnlock') {
    enumValue(data.sourceKind, ['external', 'initialState'], path)
    waitCondition(data.compareCondition, path + '.compareCondition')
    stringFields(data, ['waitNodeId'], path)
    if (data.sourceDescription !== undefined) stringFields(data, ['sourceDescription'], path)
  } else if (type === 'OutlineEnding') {
    enumValue(data.endingKind, ['waitForever', 'restartGame', 'terminal'], path)
    stringFields(data, ['endingText', 'originalNodeType'], path)
    targets(data.declaredNextTargets, path + '.declaredNextTargets')
  }
}

function edgeShape(
  value: unknown,
  handlesByNode: ReadonlyMap<string, ReadonlyMap<string, string>>,
  path: string,
) {
  const edge = record(value, path)
  stringFields(edge, ['id', 'source', 'target', 'sourceHandle', 'targetHandle'], path)
  expect(
    handlesByNode.get(edge.source as string)?.get(edge.sourceHandle as string) === 'source',
    path + '.sourceHandle',
  )
  expect(
    handlesByNode.get(edge.target as string)?.get(edge.targetHandle as string) === 'target',
    path + '.targetHandle',
  )
  enumValue(edge.type, ['default', 'smoothstep'], path + '.type')
  expect(edge.markerEnd === 'arrowclosed' && edge.animated === false, path)
  const style = record(edge.style, path + '.style')
  stringFields(style, ['stroke'], path)
  if (style.strokeDasharray !== undefined) stringFields(style, ['strokeDasharray'], path)
  if (edge.label !== undefined) stringFields(edge, ['label'], path)
  const data = record(edge.data, path + '.data')
  expect(
    typeof data.kind === 'string' &&
      Object.prototype.hasOwnProperty.call(outlineEdgeColors, data.kind),
    path + '.kind',
  )
  sourcedConditions(data.conditions, path + '.conditions')
  array(data.sourceEdges, path + '.sourceEdges').forEach((entry) =>
    stringFields(
      record(entry, path),
      ['flowchartId', 'edgeId', 'sourceNodeId', 'targetNodeId'],
      path,
    ),
  )
  array(data.collapsedSourceRefs, path + '.collapsedSourceRefs').forEach((entry) =>
    sourceRef(entry, path + '.collapsedSourceRefs'),
  )
  if (data.compareCondition !== undefined) waitCondition(data.compareCondition, path)
  if (data.assignment !== undefined) assignment(data.assignment, path)
  if (data.branchId !== undefined) stringFields(data, ['branchId'], path)
  if (data.certainty !== undefined) enumValue(data.certainty, ['potential', 'initial'], path)
  if (data.executionStatus !== undefined) enumValue(data.executionStatus, ['unverified'], path)
  return edge
}

function suppressedSequenceEdges(value: unknown, bundle: StoryOutlineBundle) {
  const nodeIndex = buildOutlineNodeIndex(bundle)
  const graphsById = new Map(bundle.graphs.map((graph) => [graph.id, graph]))
  const auditIds = new Set<string>()
  array(value, 'metadata.suppressedSequenceEdges').forEach((entry, index) => {
    const path = 'metadata.suppressedSequenceEdges[' + index + ']'
    const audit = record(entry, path)
    enumValue(audit.reason, ['stateChangeToWait', 'stateChangeToEntryWait'], path + '.reason')
    stringFields(audit, ['waitNodeId', 'message'], path)
    const edge = record(audit.edge, path + '.edge')
    stringFields(edge, ['id', 'source', 'target'], path + '.edge')
    const source = nodeIndex.get(edge.source as string)
    const target = nodeIndex.get(edge.target as string)
    const wait = nodeIndex.get(audit.waitNodeId as string)
    expect(source !== undefined && target !== undefined && wait !== undefined, path + '.edge')
    expect(
      source.graphId === target.graphId && source.graphId === wait.graphId,
      path + '.waitNodeId',
    )
    expect(source.node.type === 'OutlineStateChange', path + '.edge.source')
    expect(wait.node.type === 'OutlineWait', path + '.waitNodeId')
    const graph = graphsById.get(source.graphId)
    expect(graph !== undefined, path + '.edge')
    const handlesByNode = new Map(
      graph.data.nodes.map((node) => [
        node.id,
        new Map(node.data.handles.map((handle) => [handle.id, handle.type])),
      ]),
    )
    edgeShape(edge, handlesByNode, path + '.edge')
    expect(record(edge.data, path + '.edge.data').kind === 'sequence', path + '.edge.data.kind')
    expect(edge.sourceHandle === 'next' && edge.targetHandle === 'prev', path + '.edge')
    expect(!graph.data.edges.some((visible) => visible.id === edge.id), path + '.edge.id')
    const auditId = JSON.stringify([source.graphId, edge.id])
    expect(!auditIds.has(auditId), path + '.edge.id')
    auditIds.add(auditId)
    const prefix = array(audit.entryPrefixSourceRefs, path + '.entryPrefixSourceRefs')
    prefix.forEach((entry) => sourceRef(entry, path + '.entryPrefixSourceRefs'))
    if (audit.reason === 'stateChangeToWait') {
      expect(edge.target === audit.waitNodeId, path + '.edge.target')
      expect(prefix.length === 0, path + '.entryPrefixSourceRefs')
    } else expect(target.node.type === 'OutlineStory', path + '.edge.target')
  })
}

export function validateOutlineBundle(value: unknown): StoryOutlineBundle {
  const bundle = record(value, 'bundle')
  if (bundle.version !== 1) throw new OutlineDataError('version', String(bundle.version))
  const counts = record(record(bundle.metadata, 'metadata').counts, 'metadata.counts')
  if (counts.timedWait !== undefined)
    expect(
      typeof counts.timedWait === 'number' &&
        Number.isInteger(counts.timedWait) &&
        counts.timedWait >= 0,
      'metadata.counts.timedWait',
    )
  const countFields = [
    'flowchart',
    'sourceNode',
    'retainedSourceNode',
    'collapsedSourceNode',
    'wait',
    'graph',
    'node',
    'edge',
  ]
  countFields.forEach((name) =>
    expect(
      typeof counts[name] === 'number' && Number.isFinite(counts[name]),
      'metadata.counts.' + name,
    ),
  )
  array(bundle.diagnostics, 'diagnostics').forEach((entry) => {
    const diagnostic = record(entry, 'diagnostics')
    stringFields(diagnostic, ['code', 'message'], 'diagnostics')
    expect(diagnostic.level === 'warning', 'diagnostics.level')
    if (diagnostic.source !== undefined) target(diagnostic.source, 'diagnostics.source')
  })
  const graphIds = new Set<string>()
  const nodeIds = new Set<string>()
  array(bundle.graphs, 'graphs').forEach((entry, graphIndex) => {
    const path = 'graphs[' + graphIndex + ']'
    const graph = record(entry, path)
    stringFields(graph, ['id'], path)
    const graphId = graph.id as string
    expect(!graphIds.has(graphId), path + '.id')
    graphIds.add(graphId)
    const metadata = record(graph.metadata, path + '.metadata')
    stringFields(metadata, ['title'], path)
    strings(metadata.sourceFlowchartIds, path + '.sourceFlowchartIds')
    strings(metadata.channelIds, path + '.channelIds')
    const graphCounts = record(metadata.counts, path + '.counts')
    const bounds = record(metadata.bounds, path + '.bounds')
    const graphCountFields = ['node', 'edge']
    graphCountFields.forEach((name) =>
      expect(typeof graphCounts[name] === 'number', path + '.counts.' + name),
    )
    const boundFields = ['width', 'height']
    boundFields.forEach((name) =>
      expect(typeof bounds[name] === 'number', path + '.bounds.' + name),
    )
    const graphData = record(graph.data, path + '.data')
    const handlesByNode = new Map<string, Map<string, string>>()
    const typesByNode = new Map<string, string>()
    const graphNodes = array(graphData.nodes, path + '.nodes')
    graphNodes.forEach((entry, nodeIndex) => {
      const nodePath = path + '.nodes[' + nodeIndex + ']'
      const node = record(entry, nodePath)
      stringFields(node, ['id', 'type'], nodePath)
      const nodeId = node.id as string
      const type = node.type as string
      if (!Object.prototype.hasOwnProperty.call(outlineNodeColors, type))
        throw new OutlineDataError('nodeType', type)
      expect(!nodeIds.has(nodeId), nodePath + '.id')
      nodeIds.add(nodeId)
      const position = record(node.position, nodePath + '.position')
      const coordinates = ['x', 'y']
      coordinates.forEach((name) =>
        expect(
          typeof position[name] === 'number' && Number.isFinite(position[name]),
          nodePath + '.position.' + name,
        ),
      )
      stringFields(record(node.style, nodePath + '.style'), ['width', 'height'], nodePath)
      const data = record(node.data, nodePath + '.data')
      nodeData(type, data, nodePath + '.data')
      typesByNode.set(nodeId, type)
      const handles = new Map<string, string>()
      array(data.handles, nodePath + '.handles').forEach((entry) => {
        const handle = record(entry, nodePath + '.handles')
        const id = handle.id as OutlineHandle['id']
        expect(
          typeof id === 'string' && Object.prototype.hasOwnProperty.call(handleContract, id),
          nodePath + '.handle.id',
        )
        const [direction, position] = handleContract[id]
        expect(
          handle.type === direction && handle.position === position,
          nodePath + '.handle.' + id,
        )
        expect(!handles.has(id), nodePath + '.handle.' + id)
        expect(
          typeof handle.offsetPercent === 'number' &&
            Number.isFinite(handle.offsetPercent) &&
            handle.offsetPercent >= 0 &&
            handle.offsetPercent <= 100,
          nodePath + '.handle.offsetPercent',
        )
        expect(type !== 'OutlineExternalUnlock' || id === 'unlock-out', nodePath + '.handle.' + id)
        handles.set(id, direction)
      })
      handlesByNode.set(nodeId, handles)
    })
    graphNodes.forEach((entry, nodeIndex) => {
      const node = record(entry, path)
      const data = record(node.data, path)
      if (node.type !== 'OutlineStory' || data.afterWait === undefined) return
      const contextPath = path + '.nodes[' + nodeIndex + '].data.afterWait.waitNodeIds'
      const context = record(data.afterWait, contextPath)
      const waitIds = context.waitNodeIds as string[]
      waitIds.forEach((id) =>
        expect(
          typesByNode.get(id) === 'OutlineWait' || typesByNode.get(id) === 'OutlineTimedWait',
          contextPath,
        ),
      )
    })
    const edgeIds = new Set<string>()
    const graphEdges = array(graphData.edges, path + '.edges')
    expect(graphCounts.node === graphNodes.length, path + '.counts.node')
    expect(graphCounts.edge === graphEdges.length, path + '.counts.edge')
    graphEdges.forEach((entry, edgeIndex) => {
      const edgePath = path + '.edges[' + edgeIndex + ']'
      const edge = edgeShape(entry, handlesByNode, edgePath)
      const edgeId = edge.id as string
      expect(!edgeIds.has(edgeId), edgePath + '.id')
      edgeIds.add(edgeId)
    })
  })
  const result = value as StoryOutlineBundle
  if (result.metadata.suppressedSequenceEdges !== undefined)
    suppressedSequenceEdges(result.metadata.suppressedSequenceEdges, result)
  expect(counts.graph === result.graphs.length, 'metadata.counts.graph')
  expect(counts.node === nodeIds.size, 'metadata.counts.node')
  expect(
    counts.edge === result.graphs.reduce((total, graph) => total + graph.data.edges.length, 0),
    'metadata.counts.edge',
  )
  expect(
    counts.wait ===
      result.graphs.reduce(
        (total, graph) =>
          total + graph.data.nodes.filter((node) => node.type === 'OutlineWait').length,
        0,
      ),
    'metadata.counts.wait',
  )
  expect(
    (counts.timedWait ?? 0) ===
      result.graphs.reduce(
        (total, graph) =>
          total + graph.data.nodes.filter((node) => node.type === 'OutlineTimedWait').length,
        0,
      ),
    'metadata.counts.timedWait',
  )
  expect(
    result.metadata.counts.retainedSourceNode + result.metadata.counts.collapsedSourceNode ===
      counts.sourceNode,
    'metadata.counts.sourceNode',
  )
  return result
}

export function buildOutlineNodeIndex(
  bundle: StoryOutlineBundle,
): Map<string, OutlineNodeLocation> {
  return new Map(
    bundle.graphs.flatMap((graph) =>
      graph.data.nodes.map((node) => [node.id, { graphId: graph.id, node }] as const),
    ),
  )
}

export function defaultOutlineGraph(bundle: StoryOutlineBundle): StoryOutlineGraph | undefined {
  return bundle.graphs.reduce<StoryOutlineGraph | undefined>(
    (largest, graph) =>
      !largest || graph.data.nodes.length > largest.data.nodes.length ? graph : largest,
    undefined,
  )
}

export function initialOutlineNode(graph: StoryOutlineGraph): OutlineNode | undefined {
  const entries = graph.data.nodes.filter(
    (node) => node.type === 'OutlineStory' && node.data.eventKind === 'sceneEntry',
  )
  const core = graph.data.nodes.filter((node) => node.type !== 'OutlineExternalUnlock')
  return [...(entries.length ? entries : core.length ? core : graph.data.nodes)].sort(
    (first, second) =>
      first.position.y - second.position.y ||
      first.position.x - second.position.x ||
      first.id.localeCompare(second.id),
  )[0]
}

export function initialWaitState(value: boolean | null): 'satisfied' | 'unsatisfied' | 'unknown' {
  return value === null ? 'unknown' : value ? 'satisfied' : 'unsatisfied'
}

export function displayOutlineValue(value: unknown): string {
  return JSON.stringify(value, null, 2) ?? 'undefined'
}

export function displayOutlineCondition(expression: OutlineConditionExpression): string | null {
  if (!expression.parsed) return null
  const operators = { eq: '=', ne: '≠', gt: '>', lt: '<', ge: '≥', le: '≤' }
  const parsed = expression.parsed
  const value =
    typeof parsed.valueAgainst === 'object'
      ? parsed.valueAgainst.variableName
      : displayOutlineValue(parsed.valueAgainst)
  return parsed.variableName + ' ' + operators[parsed.compareOp] + ' ' + value
}

export function detailedOutlineRoute(
  target: General_ActualJumpInfo,
  debug = false,
): RouteLocationRaw {
  return {
    name: 'view_flowchart',
    params: { ...outlineSource, flowchartName: target.flowchartId },
    query: { nodeId: target.nodeId, ...(debug ? { debug: '1' } : {}) },
  }
}

function searchableText(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.map(searchableText).join('\n')
  if (typeof value === 'object') return Object.values(value).map(searchableText).join('\n')
  return String(value)
}

export function buildOutlineSearchIndex(bundle: StoryOutlineBundle) {
  return bundle.graphs.flatMap((graph) =>
    graph.data.nodes.map((node) => {
      const data = node.data
      const text: unknown[] = [
        graph.metadata.title,
        graph.id,
        node.id,
        node.type,
        data.label,
        data.summary,
        data.channelId,
        data.originConversationId,
        data.actualJumpInfo,
        data.actualJumpInfo.flowchartId + ':' + data.actualJumpInfo.nodeId,
        data.sourceRefs,
        ...data.sourceRefs.map((source) => source.flowchartId + ':' + source.nodeId),
        data.relatedJumpTargets,
        data.entryCondition,
        data.variableEffects,
        data.branchInfo,
      ]
      switch (node.type) {
        case 'OutlineStory':
          text.push(
            node.data.sceneTitle,
            node.data.excerpt,
            node.data.inputVariable,
            node.data.activation,
            node.data.afterWait,
          )
          node.data.afterWait?.entries.forEach((entry) => {
            text.push(entry.sourceRef.flowchartId + ':' + entry.sourceRef.nodeId)
            entry.conditions.forEach((expression) =>
              text.push(expression.source.flowchartId + ':' + expression.source.nodeId),
            )
          })
          break
        case 'OutlineDecision':
          text.push(node.data.promptText)
          break
        case 'OutlineChoice':
          text.push(node.data.choiceText, node.data.availabilityCondition, node.data.branchId)
          break
        case 'OutlineCondition':
          text.push(node.data.condition, node.data.branchId)
          break
        case 'OutlineWait':
          text.push(node.data.compareCondition, node.data.initialValue)
          break
        case 'OutlineTimedWait':
          text.push(node.data.waitTime, node.data.totalSeconds)
          break
        case 'OutlineExternalUnlock':
          text.push(node.data.compareCondition, node.data.sourceDescription)
          break
        case 'OutlineEnding':
          text.push(node.data.endingText)
          break
      }
      return { graphId: graph.id, node, text: searchableText(text).normalize('NFKC').toLowerCase() }
    }),
  )
}
