import type { ApplicationTranslations } from '@autobyteus/application-sdk-contracts'

/**
 * The name and description an application, listed or installed, shows in AutoByteus's language: each its own default
 * text when it has no translation. `lang` is the language the texts are marked with.
 */
export const applicationTextOf = (
  record: { name: string; description: string | null; translations: ApplicationTranslations | null },
  locale: string,
): { name: string; description: string | null; lang: string } => {
  const translated = record.translations?.[locale]
  return translated
    ? { name: translated.name ?? record.name, description: translated.description ?? record.description, lang: locale }
    : { name: record.name, description: record.description, lang: 'en' }
}
