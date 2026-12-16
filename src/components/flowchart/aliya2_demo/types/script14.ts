import type {
  FlowchartData, FlowchartDataNode, FlowchartNode_WaitForCondition,
  General_ActualJumpInfo, NodeData_SpecifiedTime,
} from "./script3";
import type { Artisy_VariableOp_Assign, Artisy_VariableOp_Compare } from "./script3_var";
import type { L10nSingleLangEntry } from "./script5";
import type { ChatConfig_Channel } from "./script6";
import type { VariableData } from "./script7";

export type OutlineSourceRef = General_ActualJumpInfo & { nodeType: FlowchartDataNode["type"] };
export type OutlineEdgeSource = {
  flowchartId: string;
  edgeId: string;
  sourceNodeId: string;
  targetNodeId: string;
};
export type OutlineHandle = {
  id: "prev" | "next" | "activate-out" | "activate-in" | "unlock-out" | "unlock-in";
  type: "source" | "target";
  position: "top" | "bottom" | "left" | "right";
  offsetPercent: number;
};
export type OutlineConditionExpression = {
  raw: string;
  parsed: Artisy_VariableOp_Compare | null;
  referencedVariables: string[];
};
export type OutlineBranchInfo = {
  decisionKind: "playerChoice" | "condition" | "story" | "mixed";
  branchIds: string[];
  majorReasons: string[];
};
export type OutlineNodeDataBase = {
  label: string;
  summary: string;
  actualJumpInfo: General_ActualJumpInfo;
  relatedJumpTargets: General_ActualJumpInfo[];
  sourceRefs: OutlineSourceRef[];
  channelId: string | null;
  originConversationId: string;
  handles: OutlineHandle[];
  entryCondition?: OutlineConditionExpression;
  variableEffects?: Artisy_VariableOp_Assign[];
  branchInfo?: OutlineBranchInfo;
};
export type OutlineActivation = {
  channelId: string;
  target: General_ActualJumpInfo | null;
  unresolvedReason?: string;
};
export type OutlineWaitCondition = FlowchartNode_WaitForCondition["data"]["compareCondition"];
export type OutlineUnlockSource = {
  outlineNodeId: string;
  sourceKind: "storyAssignment" | "external" | "initialState";
  certainty: "potential" | "initial";
  assignment?: Artisy_VariableOp_Assign;
};
export type OutlineAfterWait = {
  waitNodeIds: string[];
  mode: "linear" | "mergedMinor" | "branch" | "forcedMerged";
  branchIds: string[];
  entries: {
    sourceRef: OutlineSourceRef;
    kind: "story" | "playerChoice" | "defaultChoice" | "condition";
    text: string;
    conditions: (OutlineConditionExpression & { source: OutlineSourceRef })[];
    timeoutTime?: NodeData_SpecifiedTime;
  }[];
};
type OutlineNodeShape<TypeName extends string, SpecificData> = {
  id: string;
  type: TypeName;
  position: { x: number; y: number };
  data: OutlineNodeDataBase & SpecificData;
  style: { width: string; height: string };
};
export type OutlineStoryNode = OutlineNodeShape<"OutlineStory", {
  eventKind: "sceneEntry" | "conversationStart" | "playerInput" | "summary";
  sceneTitle: string;
  excerpt: string;
  collapsedNodeCount: number;
  activation?: OutlineActivation;
  inputVariable?: string;
  afterWait?: OutlineAfterWait;
}>;
export type OutlineDecisionNode = OutlineNodeShape<"OutlineDecision", {
  promptText: string;
  branchInfo: OutlineBranchInfo;
}>;
export type OutlineChoiceNode = OutlineNodeShape<"OutlineChoice", {
  choiceKind: "player" | "default";
  choiceText: string;
  branchId: string | null;
  branchSourceNodeId: string | null;
  availabilityCondition: OutlineConditionExpression | null;
  timeoutTime?: NodeData_SpecifiedTime;
}>;
export type OutlineConditionNode = OutlineNodeShape<"OutlineCondition", {
  condition: OutlineConditionExpression;
  branchId: string | null;
  branchSourceNodeId: string | null;
}>;
export type OutlineWaitNode = OutlineNodeShape<"OutlineWait", {
  compareCondition: OutlineWaitCondition;
  initialValue: unknown;
  initialSatisfied: boolean | null;
  unlockSources: OutlineUnlockSource[];
}>;
export type OutlineTimedWaitNode = OutlineNodeShape<"OutlineTimedWait", {
  waitTime: NodeData_SpecifiedTime;
  totalSeconds: number;
}>;
export type OutlineStateChangeNode = OutlineNodeShape<"OutlineStateChange", {
  variableEffects: Artisy_VariableOp_Assign[];
  affectedWaitIds: string[];
  affectedConditionIds: string[];
}>;
export type OutlineExternalUnlockNode = OutlineNodeShape<"OutlineExternalUnlock", {
  sourceKind: "external" | "initialState";
  compareCondition: OutlineWaitCondition;
  waitNodeId: string;
  sourceDescription?: string;
}>;
export type OutlineEndingNode = OutlineNodeShape<"OutlineEnding", {
  endingKind: "waitForever" | "restartGame" | "terminal";
  endingText: string;
  originalNodeType: FlowchartDataNode["type"];
  declaredNextTargets: General_ActualJumpInfo[];
}>;
export type OutlineNode = OutlineStoryNode | OutlineDecisionNode | OutlineChoiceNode
  | OutlineConditionNode | OutlineWaitNode | OutlineTimedWaitNode | OutlineStateChangeNode
  | OutlineExternalUnlockNode | OutlineEndingNode;
export type OutlineEdgeKind = "sequence" | "branch" | "activation" | "unlock" | "declaredContinuation";
export type OutlineEdge = {
  id: string;
  source: string;
  target: string;
  sourceHandle: OutlineHandle["id"];
  targetHandle: OutlineHandle["id"];
  type: "default" | "smoothstep";
  markerEnd: "arrowclosed";
  animated: false;
  label?: string;
  style: { stroke: string; strokeDasharray?: string };
  data: {
    kind: OutlineEdgeKind;
    branchId?: string;
    conditions: (OutlineConditionExpression & { source: OutlineSourceRef })[];
    sourceEdges: OutlineEdgeSource[];
    collapsedSourceRefs: OutlineSourceRef[];
    compareCondition?: OutlineWaitCondition;
    assignment?: Artisy_VariableOp_Assign;
    certainty?: "potential" | "initial";
    executionStatus?: "unverified";
  };
};
export type OutlineDiagnostic = {
  level: "warning";
  code: string;
  message: string;
  source?: General_ActualJumpInfo;
};
export type OutlineSuppressedSequenceEdge = {
  edge: OutlineEdge;
  reason: "stateChangeToWait" | "stateChangeToEntryWait";
  waitNodeId: string;
  entryPrefixSourceRefs: OutlineSourceRef[];
  message: string;
};
export type StoryOutlineGraph = {
  id: string;
  metadata: {
    title: string;
    sourceFlowchartIds: string[];
    channelIds: string[];
    counts: { node: number; edge: number };
    bounds: { width: number; height: number };
  };
  data: { nodes: OutlineNode[]; edges: OutlineEdge[] };
};
export type StoryOutlineBundle = {
  version: 1;
  metadata: {
    counts: {
      flowchart: number;
      sourceNode: number;
      retainedSourceNode: number;
      collapsedSourceNode: number;
      wait: number;
      timedWait: number;
      graph: number;
      node: number;
      edge: number;
    };
    suppressedSequenceEdges?: OutlineSuppressedSequenceEdge[];
  };
  diagnostics: OutlineDiagnostic[];
  graphs: StoryOutlineGraph[];
};
export type StoryOutlineInput = {
  flowcharts: Record<string, FlowchartData>;
  catalogOrder: string[];
  localization: L10nSingleLangEntry;
  channels: ChatConfig_Channel;
  variables: VariableData;
};
export type StoryOutlineConfig = {
  ignored_flowchart?: string[];
  keepNodes?: string[];
  overrides?: Record<string, { title?: string; summary?: string; branch?: "auto" | "keep" | "collapse" }>;
  externalSources?: Record<string, string>;
};
export type StoryOutlineOptions = { debug?: boolean; configPath?: string; outputPath?: string };

export * from "./script14_overview";

import type { OverviewBuildResult } from "./script14_overview";

export type Script14Options = {
  debug?: boolean;
  configPath?: string;
  outputPath?: string;
  overviewConfigPath?: string;
  overviewOutputDir?: string;
  outlineOnly?: boolean;
  overviewOnly?: boolean;
};

export type Script14Result = {
  outline: StoryOutlineBundle;
  overview: OverviewBuildResult | null;
};
