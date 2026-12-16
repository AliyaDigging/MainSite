/**
 * Localization types for 《她于深渊》 (Her in the Abyss - Release)
 */

export type L10nLangCode = "zh-cn" | "en-us" | "ja-jp";

export type L10nSingleLang = Record<string, string>;

export type L10nAllLangEntry = {
  "zh-cn": string;
  "en-us": string;
  "ja-jp": string;
};

export type L10nAllLang = Record<string, L10nAllLangEntry>;
