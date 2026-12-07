import agentRuntimesSettingsEn from '~/localization/messages/en/agentRuntimesSettings'
import en from '~/localization/messages/en/applications'
import type {
  ApplicationConfigurationView,
  ApplicationLaunchConfigurationView,
  ApplicationLaunchIssue,
  ApplicationLaunchSlotView,
} from '@autobyteus/application-sdk-contracts'
import { parseApplicationConfigurationFields } from '@autobyteus/application-sdk-contracts'

/** A catalog as a translate function: keys resolve to its texts, `{{name}}` to the parameters; a missing key throws. */
export const translateWith = (catalog: Record<string, string>) => (key: string, params: Record<string, string | number> = {}): string => {
  const template = catalog[key]
  if (template === undefined) throw new Error(`missing text: ${key}`)
  return template.replace(/\{\{(\w+)\}\}/g, (_match, name: string) => String(params[name] ?? ''))
}

/** The English catalog as the page's translate function: keys resolve to the approved texts (autobyteus-55 TXT-*). */
export const tEn = translateWith({ ...agentRuntimesSettingsEn, ...en } as Record<string, string>)

/**
 * Makes the template's `$t` (a global mock in `tests/setup/localization.ts` that humanizes the key) resolve to the approved
 * English texts for one spec file. Pair it with `vi.mock('~/composables/useLocalization', ...)` returning `tEn`.
 */
export const useEnglishTemplateTexts = (hooks: { beforeAll: typeof import('vitest').beforeAll; afterAll: typeof import('vitest').afterAll }, config: { global: { mocks?: Record<string, unknown> } }): void => {
  let previous: unknown
  hooks.beforeAll(() => { previous = config.global.mocks?.$t; config.global.mocks = { ...(config.global.mocks ?? {}), $t: tEn } })
  hooks.afterAll(() => { config.global.mocks = { ...(config.global.mocks ?? {}), $t: previous } })
}

/**
 * Fixtures of one application's setup (autobyteus-55): launch views and settings views as the server returns them, and a
 * route-based fetch that serves them, records every request and lets a test make one route fail.
 */

export const APP_ID = 'pkg::lead-radar'
export const REST = 'http://127.0.0.1:43123/rest'

const bundleAgent = (localId: string) => ({ source: 'bundle', kind: 'AGENT', localId }) as const
const bundleTeam = (localId: string) => ({ source: 'bundle', kind: 'AGENT_TEAM', localId }) as const

export const signedOutIssue = (slotKey: string, runtimeKind = 'codex_app_server', memberAddress: string | null = null): ApplicationLaunchIssue => ({
  severity: 'blocking',
  scope: 'HOST_CAPABILITY',
  code: 'RUNTIME_AUTHENTICATION_UNAVAILABLE',
  slotKey,
  memberAddress,
  message: 'Codex App Server authentication is unavailable: no logged-in account.',
  cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind },
} as ApplicationLaunchIssue)

/** One slot as the launch view returns it: an agent slot (or a team slot) with the application's own default selected. */
export const slotViewFixture = (
  slotKey: string,
  name: string,
  options: { kind?: 'AGENT' | 'AGENT_TEAM'; issues?: ApplicationLaunchIssue[]; runtimeKind?: string; model?: string; workspace?: boolean } = {},
): ApplicationLaunchSlotView => {
  const kind = options.kind ?? 'AGENT'
  const ref = kind === 'AGENT' ? bundleAgent(`${slotKey}-agent`) : bundleTeam(`${slotKey}-team`)
  const supports = { runtimeKind: true, llmModelIdentifier: true, workspaceRootPath: options.workspace ?? false, llmConfig: false }
  const leaf = {
    memberAddress: kind === 'AGENT' ? null : '/writer', displayName: 'Writer', agentDefinitionId: 'writer-agent',
    runtimeKind: options.runtimeKind ?? 'codex_app_server', llmModelIdentifier: options.model ?? 'gpt-5', llmConfig: null,
    provenance: {
      runtimeKind: { kind: 'PACKAGE_AGENT_DEFAULT', agentDefinitionId: 'writer-agent' },
      llmModelIdentifier: { kind: 'PACKAGE_AGENT_DEFAULT', agentDefinitionId: 'writer-agent' },
      llmConfig: null,
      workspaceRootPath: 'APPLICATION_RUNTIME',
    },
  }
  return {
    slot: {
      slotKey, name, description: `${name} description`, required: true,
      allowedExecutionResourceKinds: [kind], allowedExecutionResourceSources: ['bundle', 'shared'],
      defaultExecutionResourceRef: ref,
      supportedLaunchConfig: kind === 'AGENT'
        ? { AGENT: supports }
        : { AGENT_TEAM: { ...supports, memberOverrides: { runtimeKind: true, llmModelIdentifier: true, llmConfig: false } } },
    },
    packageBaseline: null,
    selectedResourceBaseline: { executionResourceRef: ref, resourceKind: kind, leaves: [leaf] },
    savedOverride: null,
    savedOverrideState: 'NONE',
    effectiveConfiguration: { leaves: [leaf] },
    issues: options.issues ?? [],
    canResetToPackageDefaults: false,
    updatedAt: null,
  } as unknown as ApplicationLaunchSlotView
}

export const launchViewFixture = (slots: ApplicationLaunchSlotView[]): ApplicationLaunchConfigurationView => {
  const issues = slots.flatMap((view) => view.issues)
  return {
    applicationId: APP_ID,
    slots,
    readiness: issues.length === 0 ? { status: 'RUNNABLE', issues: [] } : { status: 'HOST_REQUIREMENT_MISSING', issues },
    defaultWorkspaceRootPath: '/data/applications/lead-radar/workspace',
  } as ApplicationLaunchConfigurationView
}

const fields = parseApplicationConfigurationFields([
  { key: 'maxLeads', label: 'Max leads', kind: 'number', integer: true, min: 1, max: 50, default: 10 },
  { key: 'tavilyApiKey', label: 'Tavily API key', kind: 'secret', required: true },
])

/** The settings view: Max leads at its default and the Tavily key set or not. */
export const settingsViewFixture = (keySet = false, maxLeads?: number): ApplicationConfigurationView => ({
  fields: fields.map((field) => ({
    field,
    state: field.kind === 'secret'
      ? { kind: 'SECRET' as const, secretState: keySet ? 'SET' as const : 'NOT_SET' as const }
      : { kind: 'VALUE' as const, source: maxLeads === undefined ? 'DEFAULT' as const : 'SAVED' as const, value: maxLeads ?? 10, issue: null },
  })),
  readiness: keySet
    ? { status: 'READY', issues: [] }
    : { status: 'INCOMPLETE', issues: [{ fieldKey: 'tavilyApiKey', code: 'SECRET_NOT_SET', message: 'Tavily API key is required.' }] },
}) as ApplicationConfigurationView

export type FakeNode = {
  fetch: ReturnType<typeof import('vitest').vi.fn>
  /** Every request as `METHOD path` (without the application id) in order. */
  requests: () => string[]
  setLaunchView: (view: ApplicationLaunchConfigurationView) => void
  /** The shared agents the node offers (summaries as `available-execution-resources` returns them). */
  setResources: (resources: unknown[]) => void
  /** Makes every selection preview answer `INVALID` with this server sentence (`null`: resolve again). */
  setInvalidPreview: (message: string | null) => void
  /** Makes the next request whose `METHOD path` starts with `route` fail with `detail`. */
  failNext: (route: string, detail: string) => void
}

/** A fake node for one application: serves the launch view, the resources and the settings; PUT and DELETE answer with the current views. */
export const createFakeNode = (vi: typeof import('vitest').vi, initial: { launch: ApplicationLaunchConfigurationView; settings: ApplicationConfigurationView }): FakeNode => {
  let launch = initial.launch
  const settings = initial.settings
  let resources: unknown[] = []
  let invalidPreview: string | null = null
  const log: string[] = []
  const failures: Array<{ route: string; detail: string }> = []
  // A fresh object for every answer, as a real response body parses to.
  const json = (body: unknown) => ({ ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(body)) as unknown })
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    const path = String(url).replace(REST, '')
    const route = `${init?.method ?? 'GET'} ${path.replace(/^\/applications\/[^/]+/, '')}`
    log.push(route)
    const failure = failures.findIndex((entry) => route.startsWith(entry.route))
    if (failure >= 0) {
      const { detail } = failures.splice(failure, 1)[0]!
      return { ok: false, status: 409, json: async () => ({ detail }) }
    }
    if (route === 'GET /execution-resource-configurations') return json(launch)
    if (route === 'GET /available-execution-resources') return json(resources)
    if (route.endsWith('/selection-preview')) {
      const { executionResourceRef } = JSON.parse(String(init?.body)) as { executionResourceRef: { kind: 'AGENT' | 'AGENT_TEAM' } }
      const slotKey = decodeURIComponent(route.split('/')[2]!)
      const previewView = launch.slots.find((view) => view.slot.slotKey === slotKey)!
      const applicationId = decodeURIComponent(path.split('/')[2] ?? '')
      if (invalidPreview) {
        return json({
          applicationId, slotKey, executionResourceRef, status: 'INVALID', selectedResourceBaseline: null,
          issues: [{ severity: 'blocking', scope: 'HOST_OVERRIDE', code: 'SAVED_RESOURCE_UNAVAILABLE', slotKey, memberAddress: null, message: invalidPreview }],
        })
      }
      return json({
        applicationId, slotKey, executionResourceRef, status: 'RESOLVED', issues: [],
        selectedResourceBaseline: { ...previewView.selectedResourceBaseline, executionResourceRef, resourceKind: executionResourceRef.kind },
      })
    }
    if (route === 'GET /configuration' || route === 'PUT /configuration') return json(settings)
    if (route.startsWith('PUT /execution-resource-configurations/') || route.startsWith('DELETE /execution-resource-configurations/')) return json(launch)
    throw new Error(`unexpected request ${route}`)
  })
  return {
    fetch,
    requests: () => [...log],
    setLaunchView: (view) => { launch = view },
    setResources: (next) => { resources = next },
    setInvalidPreview: (message) => { invalidPreview = message },
    failNext: (route, detail) => { failures.push({ route, detail }) },
  }
}

/**
 * A fake `useAgentRuntimes` (Studio's runtime reading and sign-in): the rows it reports, the calls made to it, and a way to
 * announce a finished sign-in. Used through `vi.mock('~/composables/settings/useAgentRuntimes', ...)`.
 */
export type FakeRuntimeRow = { runtimeKind: string; signInRoute?: 'BROWSER' | 'COMMAND' | null; operation?: { kind: string; state: string } | null }

export const createFakeAgentRuntimes = (vue: typeof import('vue'), vi: typeof import('vitest').vi) => {
  const runtimes = vue.shallowRef<FakeRuntimeRow[] | null>(null)
  const announcements = vue.shallowRef<Array<{ kind: string; runtimeKind: string }>>([])
  const signInBrowserAvailable = vue.ref(true)
  const calls: string[] = []
  const refresh = vi.fn(async () => { calls.push('refresh') })
  /** Resolves whether the node started the sign-in, as `useAgentRuntimes` does. */
  const signIn = vi.fn(async (runtimeKind: string) => { calls.push(`signIn:${runtimeKind}`); return true })
  const cancelSignIn = vi.fn(async (runtimeKind: string) => { calls.push(`cancel:${runtimeKind}`) })
  return {
    state: { runtimes, announcements, signInBrowserAvailable, refresh, signIn, cancelSignIn },
    calls,
    /** The rows the node reports from now on (a first reading having happened). */
    report: (rows: FakeRuntimeRow[]) => { runtimes.value = rows },
    announceSignedIn: (runtimeKind: string) => { announcements.value = [{ kind: 'signedIn', runtimeKind }] },
  }
}
