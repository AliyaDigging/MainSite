/**
 * Raw parsed CSV types for 《她于深渊》 (Her in the Abyss - Release)
 */

export type DayId = "DAY0" | "DAY1" | "DAY2" | "DAY3" | "DAY3A" | "DAY3B";

export type StepCommandType =
  | "npc_message"
  | "player_message"
  | "system_prompt"
  | "photo_message"
  | "meme_message"
  | "countdown"
  | "choices_group"
  | "player_choice"
  | "player_input"
  | "status_change"
  | "set_avatar"
  | "set_avatar_choice"
  | "apply_avatar_choice"
  | "map_trigger"
  | "achievement_unlock"
  | "location_unlock"
  | "loc_state"
  | "guide_show"
  | "guide_hide"
  | "jump"
  | "boss_failure"
  | "credits"
  | "ending";

export type TimeoutAction =
  | { type: "jump"; target: string }
  | { type: "default_choice"; choice_id: string }
  | { type: "hidden_choice"; choice_id: string }
  | { type: "random_choice"; candidates: string[] }
  | { type: "default_input"; input_text: string }
  | Record<string, never>;

export type InputMatchRule = {
  coord?: [number, number] | "c804";
  mask?: string;
  field?: string;
  tolerance?: number;
  next_node: string;
};

export type UrgePhaseItem = {
  duration: number;
  text?: string;
  avatar_id?: string;
  status_drain?: Record<string, number>;
  timeout?: TimeoutAction;
};

export type StatusChangePayload = {
  set?: Record<string, number>;
  suit_worn?: boolean;
  hypothermia?: {
    stop?: boolean;
    start_temp?: number;
    drop?: number;
    interval?: number;
    death_at?: number;
    death_node?: string;
  };
  [key: string]: unknown;
};

export type GuideShowPayload = {
  targets?: Array<{ rect: [number, number, number, number] }>;
  alpha?: number;
  text?: string;
  text_pos?: [number, number];
  text_width?: number;
};

export type ParsedCsvStep = {
  node_id: string;
  step_order: number;
  type: StepCommandType;
  seconds?: number;
  timeout?: TimeoutAction;
  interval?: number;
  speaker?: string;
  avatar_id?: string;
  display_name?: string;
  text?: string;
  next_node?: string;
  choice_id?: string;
  choice_text?: string;
  player_text?: string;
  photo_id?: string;
  meme_id?: string;
  status_change?: StatusChangePayload;
  achievement_id?: string;
  placeholder?: string;
  map_id?: string;
  background?: string;
  required?: boolean;
  return_node?: string;
  death_node?: string;
  ending_type?: string;
  hint?: string;
  match?: Record<string, unknown> | InputMatchRule[];
  icons?: unknown;
  urge_phase?: UrgePhaseItem[];
  bgm?: string;
  sfx?: string;
  location_id?: string | string[];
  group_id?: string;
  feedback_node?: string;
};

export type ParsedDayFile = {
  dayId: DayId;
  nodeOrder: string[];
  nodes: Record<string, ParsedCsvStep[]>;
};
