/**
 * External index & resource list types for 《她于深渊》 (Her in the Abyss - Release)
 */

export type BgmEntry = {
  id: string;
  title: string;
  originalPath: string;
  originalFile: string;
  webFile: string;
  webPath: string;
};

export type SfxEntry = {
  id: string;
  originalFile: string;
  webFile: string;
  webPath: string;
  usedInCsv: boolean;
};

export type PhotoEntry = {
  id: string;
  title: string;
  l10nKey: string;
  originalPath: string;
  fileName: string;
  webPath: string;
};

export type AchievementEntry = {
  id: string;
  name: string;
  description: string;
  hint: string;
  nameL10nKey: string;
  descL10nKey: string;
  hintL10nKey: string;
  iconPath: string;
};

export type SpeakerEntry = {
  id: string;
  zh: string;
  en: string;
  ja: string;
  avatarFile?: string;
  avatarPath?: string;
};

export type ResourceEntry = {
  name: string;
  path: string;
  id?: string;
  title?: string;
};

export type ResourceList = {
  image: {
    cg: ResourceEntry[];
    avatar: ResourceEntry[];
    meme: ResourceEntry[];
    achieve: ResourceEntry[];
  };
  audio: {
    bgm: ResourceEntry[];
    sfx: ResourceEntry[];
  };
};

export type TysyReleaseExternalIndex = {
  bgm: Record<string, BgmEntry>;
  sfx: Record<string, SfxEntry>;
  photos: Record<string, PhotoEntry>;
  achievements: Record<string, AchievementEntry>;
  speakers: Record<string, SpeakerEntry>;
};
