import appBuilder from '~/localization/messages/en/appBuilder'
import applicationsEn from '~/localization/messages/en/applications'
import applicationsPageEn from '~/localization/messages/en/applicationsPage'
import { translateWith } from '~/test-support/applicationSetupFixtures'

/** autobyteus-774: the Applications page's English texts (its cards, menu and dialogs) as a translate function. */
export const tApplicationsPage = translateWith({ ...appBuilder, ...applicationsEn, ...applicationsPageEn } as Record<string, string>)
