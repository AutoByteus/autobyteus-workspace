const KEY = 'applications.components.applications.ApplicationLaunchSetupPanel'
const SHELL_KEY = 'applications.components.applications.ApplicationShell'

/** What the setup page asks for (autobyteus-39 DEC-006, DEC-009): decided once, here, from what the app declares. */
export type ApplicationSetupKind = 'loading' | 'slots' | 'settings' | 'both'

/** The setup panel header's texts (localization keys); `null`: not shown. */
export type ApplicationSetupHeader = Readonly<{
  kind: ApplicationSetupKind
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
  if (!input.loaded) return { kind: 'loading', titleKey: `${KEY}.titleAppSetup`, headingKey: null, descriptionKey: null }
  if (input.hasSettings && input.slotCount > 0) {
    return { kind: 'both', titleKey: `${KEY}.titleAppSetup`, headingKey: `${KEY}.headingBoth`, descriptionKey: `${KEY}.descriptionBoth` }
  }
  if (input.hasSettings) {
    return { kind: 'settings', titleKey: `${KEY}.titleAppSetup`, headingKey: `${KEY}.headingSettings`, descriptionKey: `${KEY}.descriptionSettings` }
  }
  return { kind: 'slots', titleKey: `${KEY}.title`, headingKey: `${KEY}.heading`, descriptionKey: `${KEY}.description` }
}

/** The setup page's card pill and entry gate texts (localization keys) for a setup kind (DEC-009). */
export type ApplicationSetupGateTexts = Readonly<{
  pillKey: string
  gateTitleKey: string
  gateDescriptionKey: string
}>

/**
 * The card pill is the panel header's pill for each kind. The gate title and description name what the page asks for;
 * slots only keeps today's texts; while loading the title is neutral (the "both" title) and the description is
 * today's (the shell shows the waiting reason in its place when there is one).
 */
export const applicationSetupGateTexts = (kind: ApplicationSetupKind): ApplicationSetupGateTexts => {
  switch (kind) {
    case 'settings':
      return { pillKey: `${KEY}.titleAppSetup`, gateTitleKey: `${SHELL_KEY}.preEntryGateTitleSettings`, gateDescriptionKey: `${SHELL_KEY}.preEntryGateDescriptionSettings` }
    case 'both':
      return { pillKey: `${KEY}.titleAppSetup`, gateTitleKey: `${SHELL_KEY}.preEntryGateTitleBoth`, gateDescriptionKey: `${SHELL_KEY}.preEntryGateDescriptionBoth` }
    case 'loading':
      return { pillKey: `${KEY}.titleAppSetup`, gateTitleKey: `${SHELL_KEY}.preEntryGateTitleBoth`, gateDescriptionKey: `${SHELL_KEY}.preEntryGateDescription` }
    case 'slots':
      return { pillKey: `${KEY}.title`, gateTitleKey: `${SHELL_KEY}.preEntryGateTitle`, gateDescriptionKey: `${SHELL_KEY}.preEntryGateDescription` }
  }
}
