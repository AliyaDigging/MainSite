import type { General_ActualJumpInfo } from "./script3";
import type { StoryOutlineBundle } from "./script14";
import type { L10nSingleLangEntry } from "./script5";
import type { ChatConfig_Channel } from "./script6";
import type { VariableData } from "./script7";

export type OverviewLocalizedText = {
  "zh-cn": string;
  "en-us": string;
};

export type OverviewFlagKind = "outcome" | "gate" | "external";
export type OverviewForkClass = "route" | "consequential" | "divergent" | "cosmetic";
export type OverviewBeatKind = "story" | "fork" | "gate" | "ending";
export type OverviewSectionKind = "standard" | "hub";

export type OverviewDiagnostic = {
  level: "warning";
  code:
    | "overview.orphan"
    | "overview.inferredSection"
    | "overview.unassigned"
    | "overview.chapterConflict"
    | "overview.forkOverride"
    | "overview.placeholderFallback";
  message: string;
  source?: General_ActualJumpInfo;
  details?: Record<string, unknown>;
};

export type OverviewFlagSetterRef = {
  sectionId: string;
  beatId: string;
  outlineNodeId: string;
  label: string;
  choiceText?: string;
  valueAssigned: unknown;
};

export type OverviewFlagCheckerRef = {
  sectionId: string;
  beatId: string;
  outlineNodeId: string;
  label: string;
  checkKind: "gate" | "wait" | "choice" | "afterWait" | "entry";
  expression: string;
};

export type OverviewFlagEntry = {
  name: string;
  kind: OverviewFlagKind;
  initialValue: unknown;
  setBy: OverviewFlagSetterRef[];
  checkedBy: OverviewFlagCheckerRef[];
};

export type OverviewChapterBoundaryReport = {
  layerIndex: number;
  leftSections: string[];
  rightSections: string[];
  leftWeight: number;
  rightWeight: number;
  crossingPairs: { source: string; target: string }[];
  cutWidth: number;
  distinctSources: number;
  distinctTargets: number;
  s1Waist: boolean;
  s2Convergence: boolean;
  s3NumberingChange: boolean;
  numberingConflict: boolean;
  minWeightMet: boolean;
  accepted: boolean;
  reason: string;
};

export type OverviewChapter = {
  id: string;
  index: number;
  title: OverviewLocalizedText;
  sectionIds: string[];
  nodeCount: number;
  beatCount: number;
  bounds: { x: number; y: number; width: number; height: number };
};

export type OverviewHubMemberSummary = {
  id: string;
  title: OverviewLocalizedText;
  channelIds: string[];
  outlineNodes: number;
  beats: number;
};

export type OverviewSectionBadges = {
  outlineNodes: number;
  beats: number;
  routeForks: number;
  majorForks: number;
  cosmeticForks: number;
  flagsSet: number;
  outcomeFlagsSet: number;
  gatesChecked: number;
  waitCount: number;
  waitMinutes: number;
  endings: number;
  waitForeverCount: number;
};

export type OverviewSectionSummary = {
  id: string;
  sectionFile: string;
  chapterId: string;
  kind: OverviewSectionKind;
  rawSectionIds: string[];
  title: OverviewLocalizedText;
  channelIds: string[];
  primaryChannelId: string | null;
  laneIndex: number;
  layerIndex: number;
  position: { x: number; y: number };
  style: { width: string; height: string };
  actualJumpInfo: General_ActualJumpInfo;
  badges: OverviewSectionBadges;
  flagsSetNames: string[];
  flagsCheckedNames: string[];
  hubMembers?: OverviewHubMemberSummary[];
};

export type OverviewSectionEdge = {
  id: string;
  source: string;
  target: string;
  kind: "story" | "gate";
  counts: {
    sequence: number;
    activation: number;
    unlock: number;
    total: number;
  };
  variables: string[];
};

export type OverviewSearchEntry = {
  id: string;
  kind: "section" | "beat" | "choice" | "flag";
  sectionId?: string;
  beatId?: string;
  flagName?: string;
  label: string;
  sublabel: string;
  text: string;
};

export type OverviewBundle = {
  version: 1;
  mainGraphId: string;
  metadata: {
    counts: {
      chapter: number;
      section: number;
      hub: number;
      beat: number;
      outlineNode: number;
      quarantinedGraph: number;
      quarantinedNode: number;
      routeFork: number;
      majorFork: number;
      cosmeticFork: number;
      gate: number;
      flag: number;
      outcomeFlag: number;
      externalFlag: number;
    };
    bounds: { width: number; height: number };
  };
  chapters: OverviewChapter[];
  sections: OverviewSectionSummary[];
  sectionEdges: OverviewSectionEdge[];
  flagLedger: OverviewFlagEntry[];
  searchIndex: OverviewSearchEntry[];
  chapterReport: {
    boundaries: OverviewChapterBoundaryReport[];
  };
  diagnostics: OverviewDiagnostic[];
};

export type OverviewBeatWaitBadge = {
  outlineNodeId: string;
  varName: string;
  condition: string;
  isExternal: boolean;
  initialSatisfied: boolean | null;
};

export type OverviewBeatFlagSetBadge = {
  varName: string;
  kind: OverviewFlagKind;
  valueAssigned: unknown;
  choiceText?: string;
  outlineNodeId: string;
};

export type OverviewBeatFlagCheckBadge = {
  varName: string;
  kind: OverviewFlagKind;
  checkKind: "gate" | "wait" | "choice" | "afterWait" | "entry";
  expression: string;
  outlineNodeId: string;
};

export type OverviewBeatBadges = {
  minorChoices: number;
  waitMinutes: number;
  totalWaitSeconds: number;
  waits: OverviewBeatWaitBadge[];
  flagsSet: OverviewBeatFlagSetBadge[];
  flagsChecked: OverviewBeatFlagCheckBadge[];
  activations: { channelId: string; target: General_ActualJumpInfo | null }[];
};

export type OverviewBeat = {
  id: string;
  sectionId: string;
  swimGroupId: string | null;
  routeGroupId: string | null;
  kind: OverviewBeatKind;
  forkClass?: Exclude<OverviewForkClass, "cosmetic">;
  reconvergesAtBeatId?: string | null;
  reconvergesAtLabel?: string | null;
  endingKind?: "waitForever" | "restartGame" | "terminal";
  label: string;
  summary: string;
  significance: "high" | "normal" | "low";
  channelId: string | null;
  originConversationId: string;
  actualJumpInfo: General_ActualJumpInfo;
  memberNodeIds: string[];
  position: { x: number; y: number };
  style: { width: string; height: string };
  badges: OverviewBeatBadges;
};

export type OverviewBeatEdge = {
  id: string;
  source: string;
  target: string;
  kind: "story" | "choice" | "condition" | "gate" | "declared";
  label?: string;
  choiceKind?: "player" | "default";
  condition?: string;
  flagNames: string[];
  waitSeconds?: number;
};

export type OverviewSwimGroup = {
  id: string;
  title: OverviewLocalizedText;
  channelIds: string[];
  memberBeatIds: string[];
  bounds: { x: number; y: number; width: number; height: number };
};

export type OverviewRouteBox = {
  id: string;
  forkBeatId: string;
  choiceOutlineNodeId: string;
  choiceLabel: string;
  label: string;
  memberBeatIds: string[];
  flagsSet: string[];
  waitMinutes: number;
  bounds: { x: number; y: number; width: number; height: number };
};

export type OverviewCrossSectionLink = {
  otherSectionId: string;
  kind: "sequence" | "activation" | "unlock";
  count: number;
  variables: string[];
  localBeatIds: string[];
};

export type OverviewSectionGraph = {
  version: 1;
  sectionId: string;
  chapterId: string;
  kind: OverviewSectionKind;
  title: OverviewLocalizedText;
  channelIds: string[];
  bounds: { width: number; height: number };
  swimGroups: OverviewSwimGroup[];
  routeBoxes: OverviewRouteBox[];
  incomingLinks: OverviewCrossSectionLink[];
  outgoingLinks: OverviewCrossSectionLink[];
  beats: OverviewBeat[];
  edges: OverviewBeatEdge[];
};

export type OverviewBuildResult = {
  overview: OverviewBundle;
  sections: Record<string, OverviewSectionGraph>;
};

export type OverviewInput = {
  outline: StoryOutlineBundle;
  zhLocalization: L10nSingleLangEntry;
  enLocalization: L10nSingleLangEntry;
  channels: ChatConfig_Channel;
  variables: VariableData;
};

export type OverviewConfig = {
  sectionPins?: Record<string, string>;
  sectionTitles?: Record<string, Partial<OverviewLocalizedText>>;
  chapterPins?: {
    id: string;
    sectionIds: string[];
    title?: Partial<OverviewLocalizedText>;
  }[];
  chapterTitles?: Record<string, Partial<OverviewLocalizedText>>;
  forkOverrides?: Record<string, OverviewForkClass>;
  routeThreshold?: {
    minDominatedNodes?: number;
    minChapterWeightRatio?: number;
  };
  beatLabels?: Record<string, string>;
};

export type OverviewOptions = {
  debug?: boolean;
  outlinePath?: string;
  configPath?: string;
  outputDir?: string;
};
