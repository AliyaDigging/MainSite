/**
 * VueFlow flowchart output types for 《她于深渊》 (Her in the Abyss - Release)
 */

import type { InputMatchRule, StatusChangePayload, TimeoutAction } from "./raw";

export type CommonStepMeta = {
  nodeId: string;
  stepOrder: number;
  interval?: number;
  bgm?: string;
  sfx?: string;
  locationId?: string | string[];
  match?: Record<string, unknown>;
};

export type FlowchartNodeBase<TType extends string, TData extends Record<string, unknown>> = {
  id: string;
  position: { x: number; y: number };
  type: TType;
  data: TData;
};

export type FlowchartDataNode_NpcMessage = FlowchartNodeBase<
  "NpcMessage",
  CommonStepMeta & {
    speaker: string;
    avatarId?: string;
    displayName?: string;
    l10nKey: string;
    displayNameL10nKey?: string;
  }
>;

export type FlowchartDataNode_PlayerMessage = FlowchartNodeBase<
  "PlayerMessage",
  CommonStepMeta & {
    speaker?: string;
    avatarId?: string;
    l10nKey: string;
  }
>;

export type FlowchartDataNode_SystemPrompt = FlowchartNodeBase<
  "SystemPrompt",
  CommonStepMeta & {
    l10nKey: string;
  }
>;

export type FlowchartDataNode_PhotoMessage = FlowchartNodeBase<
  "PhotoMessage",
  CommonStepMeta & {
    photoId: string;
    speaker?: string;
    avatarId?: string;
    displayName?: string;
    displayNameL10nKey?: string;
    photoL10nKey: string;
  }
>;

export type FlowchartDataNode_MemeMessage = FlowchartNodeBase<
  "MemeMessage",
  CommonStepMeta & {
    memeId: string;
    speaker?: string;
    avatarId?: string;
    displayName?: string;
    displayNameL10nKey?: string;
  }
>;

export type RoutePointInfo = {
  id: string;
  x: number;
  y: number;
};

export type FlowchartDataNode_Countdown = FlowchartNodeBase<
  "Countdown",
  CommonStepMeta & {
    seconds: number;
    timeout?: TimeoutAction;
    repairProgress?: boolean;
    routePt?: RoutePointInfo;
    routePath?: RoutePointInfo[];
    routeFrom?: RoutePointInfo;
  }
>;

export type FlowchartDataNode_ChoicesGroup = FlowchartNodeBase<
  "ChoicesGroup",
  CommonStepMeta & {
    groupId: string;
    seconds: number;
    timeout?: TimeoutAction;
    nextNode?: string;
  }
>;

export type FlowchartDataNode_PlayerChoice = FlowchartNodeBase<
  "PlayerChoice",
  CommonStepMeta & {
    choiceId: string;
    groupId?: string;
    nextNode?: string;
    feedbackNode?: string;
    achievementId?: string;
    l10nKey: string;
    playerTextL10nKey?: string;
  }
>;

export type FlowchartDataNode_PlayerInput = FlowchartNodeBase<
  "PlayerInput",
  CommonStepMeta & {
    l10nKey: string;
    rules: InputMatchRule[];
    failNextNode?: string;
  }
>;

export type FlowchartDataNode_StatusChange = FlowchartNodeBase<
  "StatusChange",
  CommonStepMeta & {
    statusChange: StatusChangePayload;
  }
>;

export type FlowchartDataNode_AvatarChange = FlowchartNodeBase<
  "AvatarChange",
  CommonStepMeta & {
    action: "set_avatar" | "set_avatar_choice" | "apply_avatar_choice";
    avatarId?: string;
  }
>;

export type UrgePhaseNodeEntry = {
  duration: number;
  l10nKey?: string;
  avatarId?: string;
  statusDrain?: Record<string, number>;
  timeout?: TimeoutAction;
};

export type FlowchartDataNode_MapTrigger = FlowchartNodeBase<
  "MapTrigger",
  CommonStepMeta & {
    required: boolean;
    returnNode?: string;
    deathNode?: string;
    urgePhases?: UrgePhaseNodeEntry[];
  }
>;

export type FlowchartDataNode_AchievementUnlock = FlowchartNodeBase<
  "AchievementUnlock",
  CommonStepMeta & {
    achievementId: string;
    nextNode?: string;
  }
>;

export type FlowchartDataNode_LocationState = FlowchartNodeBase<
  "LocationState",
  CommonStepMeta & {
    action: "location_unlock" | "loc_state";
    visible?: boolean;
    lit?: boolean;
  }
>;

export type FlowchartDataNode_GuideOverlay = FlowchartNodeBase<
  "GuideOverlay",
  CommonStepMeta & {
    action: "guide_show" | "guide_hide";
    l10nKey?: string;
    rawMatch?: Record<string, unknown>;
  }
>;

export type FlowchartDataNode_Jump = FlowchartNodeBase<
  "Jump",
  CommonStepMeta & {
    nextNode: string;
  }
>;

export type FlowchartDataNode_BossFailure = FlowchartNodeBase<
  "BossFailure",
  CommonStepMeta & {
    l10nKey: string;
    retryTarget: string;
  }
>;

export type FlowchartDataNode_Credits = FlowchartNodeBase<
  "Credits",
  CommonStepMeta & {
    nextNode: string;
  }
>;

export type FlowchartDataNode_Ending = FlowchartNodeBase<
  "Ending",
  CommonStepMeta & {
    endingType: string;
    l10nKey: string;
  }
>;

export type FlowchartDataNode_SwitchDay = FlowchartNodeBase<
  "SwitchDay",
  {
    targetFlowchart: string;
    targetNodeId: string;
    targetVueFlowNodeId: string;
  }
>;

export type FlowchartDataNode =
  | FlowchartDataNode_NpcMessage
  | FlowchartDataNode_PlayerMessage
  | FlowchartDataNode_SystemPrompt
  | FlowchartDataNode_PhotoMessage
  | FlowchartDataNode_MemeMessage
  | FlowchartDataNode_Countdown
  | FlowchartDataNode_ChoicesGroup
  | FlowchartDataNode_PlayerChoice
  | FlowchartDataNode_PlayerInput
  | FlowchartDataNode_StatusChange
  | FlowchartDataNode_AvatarChange
  | FlowchartDataNode_MapTrigger
  | FlowchartDataNode_AchievementUnlock
  | FlowchartDataNode_LocationState
  | FlowchartDataNode_GuideOverlay
  | FlowchartDataNode_Jump
  | FlowchartDataNode_BossFailure
  | FlowchartDataNode_Credits
  | FlowchartDataNode_Ending
  | FlowchartDataNode_SwitchDay;

export type FlowchartEdgeColor = "green" | "red" | "orange" | "#08B9EC";

export type FlowchartDataEdge = {
  id: string;
  type: "default";
  source: string;
  target: string;
  markerEnd: "arrow";
  animated: boolean;
  label?: string;
  style?: { stroke: FlowchartEdgeColor };
  labelBgStyle?: { fill: FlowchartEdgeColor };
};

export type FlowchartMetadata = {
  counts: {
    node: number;
    edge: number;
    otherFlowcharts: number;
  };
  flowchartRefs: string[];
  currName: string;
  entryNodeId: string;
  storyNodeCount: number;
};

export type FlowchartData = {
  metadata: FlowchartMetadata;
  data: {
    nodes: FlowchartDataNode[];
    edges: FlowchartDataEdge[];
  };
};

export type CatalogData = {
  catalog: Record<string, FlowchartMetadata>;
  flowchartBeingRefed: Record<string, string[]>;
};
