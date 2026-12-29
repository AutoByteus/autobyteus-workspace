/**
 * An application's name and description in other languages (autobyteus-1001): `translations` in `application.json`, by
 * language tag. The manifest's `name` and `description` stay the texts of every language without its own. The signed
 * listing's entries use the same shape.
 */
export type ApplicationTranslations = Readonly<Record<string, Readonly<{ name?: string; description?: string }>>>;

export class ApplicationTranslationsParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApplicationTranslationsParseError";
  }
}

const TEXT_KEYS = ["name", "description"] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The canonical form of a language tag (`zh-cn` → `zh-CN`), or null when it is none. */
const canonicalLanguageTag = (tag: string): string | null => {
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? null;
  } catch {
    return null;
  }
};

/**
 * The one rule for `translations`: absent, `null` or `{}` is none; else each key is a language tag in its canonical
 * form, with a name, a description or both, each a non-empty text (answered trimmed).
 */
export const parseApplicationTranslations = (
  value: unknown,
  fieldName = "translations",
): ApplicationTranslations | null => {
  if (value === undefined || value === null) return null;
  if (!isRecord(value)) throw new ApplicationTranslationsParseError(`${fieldName} must be an object of languages.`);
  const translations = Object.entries(value).map(([language, texts]) => {
    const tag = canonicalLanguageTag(language);
    if (tag !== language) {
      throw new ApplicationTranslationsParseError(
        `${fieldName} has the key '${language}': use ${tag ? `the language tag '${tag}'` : "a language tag such as 'zh-CN'"}.`,
      );
    }
    const languageField = `${fieldName}.${language}`;
    if (!isRecord(texts)) throw new ApplicationTranslationsParseError(`${languageField} must be an object.`);
    const unknownKey = Object.keys(texts).find((key) => !TEXT_KEYS.some((known) => known === key));
    if (unknownKey !== undefined) {
      throw new ApplicationTranslationsParseError(`${languageField} contains unsupported key '${unknownKey}'.`);
    }
    const given = TEXT_KEYS.filter((key) => texts[key] !== undefined);
    if (!given.length) throw new ApplicationTranslationsParseError(`${languageField} must have a name or a description.`);
    return [language, Object.freeze(Object.fromEntries(given.map((key) => {
      const text = texts[key];
      if (typeof text !== "string" || !text.trim()) {
        throw new ApplicationTranslationsParseError(`${languageField}.${key} must be a non-empty text.`);
      }
      return [key, text.trim()];
    })))] as const;
  });
  return translations.length ? Object.freeze(Object.fromEntries(translations)) : null;
};
