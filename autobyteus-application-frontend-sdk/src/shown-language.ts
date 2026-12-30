/** The languages the SDK's own controls have words for. */
export type ShownLanguage = "en" | "zh-CN";

export const shownLanguageOf = (tag: string): ShownLanguage =>
  /^zh(?:-cn|-sg|-hans(?:-.+)?)?$/i.test(tag) ? "zh-CN" : "en";

/** Keep regional conventions (e.g. 24-hour time in en-GB) only for the language being shown. */
export const dateLocaleOf = (shown: ShownLanguage): string => {
  const browser = navigator.language;
  return browser.split("-")[0]!.toLowerCase() === shown.split("-")[0] ? browser : shown;
};
