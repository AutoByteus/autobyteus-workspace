const KEY = 'applications.components.applications.ApplicationLaunchSetupPanel'

/** The setup panel header's texts (localization keys); `null`: not shown. */
export type ApplicationSetupHeader = Readonly<{
  titleKey: string
  headingKey: string | null
  descriptionKey: string | null
}>

/**
 * The header for what the application declares (autobyteus-39 DEC-006): slots only keeps today's texts; settings only
 * and slots with settings have their own. Until both the slots and the settings have loaded, only the pill
 * "App setup" shows. An application with neither keeps the slots texts, as before.
 */
export const buildApplicationSetupHeader = (input: {
  loaded: boolean
  slotCount: number
  hasSettings: boolean
}): ApplicationSetupHeader => {
  if (!input.loaded) return { titleKey: `${KEY}.titleAppSetup`, headingKey: null, descriptionKey: null }
  if (input.hasSettings && input.slotCount > 0) {
    return { titleKey: `${KEY}.titleAppSetup`, headingKey: `${KEY}.headingBoth`, descriptionKey: `${KEY}.descriptionBoth` }
  }
  if (input.hasSettings) {
    return { titleKey: `${KEY}.titleAppSetup`, headingKey: `${KEY}.headingSettings`, descriptionKey: `${KEY}.descriptionSettings` }
  }
  return { titleKey: `${KEY}.title`, headingKey: `${KEY}.heading`, descriptionKey: `${KEY}.description` }
}
