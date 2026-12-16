export { default as NpcMessage } from '../../tysy_release/nodes/NpcMessage.vue'
export { default as PlayerMessage } from '../../tysy_release/nodes/PlayerMessage.vue'
export { default as SystemPrompt } from '../../tysy_release/nodes/SystemPrompt.vue'
export { default as PhotoMessage } from '../../tysy_release/nodes/PhotoMessage.vue'
export { default as MemeMessage } from '../../tysy_release/nodes/MemeMessage.vue'
export { default as Countdown } from '../../tysy_release/nodes/Countdown.vue'
export { default as ChoicesGroup } from '../../tysy_release/nodes/ChoicesGroup.vue'
export { default as PlayerChoice } from '../../tysy_release/nodes/PlayerChoice.vue'
export { default as PlayerInput } from '../../tysy_release/nodes/PlayerInput.vue'
export { default as StatusChange } from '../../tysy_release/nodes/StatusChange.vue'
export { default as AvatarChange } from '../../tysy_release/nodes/AvatarChange.vue'
export { default as MapTrigger } from '../../tysy_release/nodes/MapTrigger.vue'
export { default as AchievementUnlock } from '../../tysy_release/nodes/AchievementUnlock.vue'
export { default as LocationState } from '../../tysy_release/nodes/LocationState.vue'
export { default as GuideOverlay } from '../../tysy_release/nodes/GuideOverlay.vue'
export { default as Jump } from '../../tysy_release/nodes/Jump.vue'
export { default as BossFailure } from '../../tysy_release/nodes/BossFailure.vue'
export { default as Credits } from '../../tysy_release/nodes/Credits.vue'
export { default as Ending } from '../../tysy_release/nodes/Ending.vue'
export { default as SwitchDay } from '../../tysy_release/nodes/SwitchDay.vue'

export const TYSY_RELEASE_NODE_TYPES = [
  'NpcMessage',
  'PlayerMessage',
  'SystemPrompt',
  'PhotoMessage',
  'MemeMessage',
  'Countdown',
  'ChoicesGroup',
  'PlayerChoice',
  'PlayerInput',
  'StatusChange',
  'AvatarChange',
  'MapTrigger',
  'AchievementUnlock',
  'LocationState',
  'GuideOverlay',
  'Jump',
  'BossFailure',
  'Credits',
  'Ending',
  'SwitchDay',
] as const

export type TysyReleaseNodeType = (typeof TYSY_RELEASE_NODE_TYPES)[number]
