import { computed, reactive, ref, type Ref } from 'vue'
import {
  validateApplicationConfigurationValue,
  type ApplicationConfigurationChange,
  type ApplicationConfigurationFieldDeclaration,
  type ApplicationConfigurationFieldState,
  type ApplicationConfigurationSaveRequest,
  type ApplicationConfigurationValue,
  type ApplicationConfigurationValueFieldDeclaration,
  type ApplicationConfigurationView,
} from '@autobyteus/application-sdk-contracts'
import { useLocalization } from '~/composables/useLocalization'
import { fetchApplicationJson } from '~/utils/application/applicationRestClient'
import type { ApplicationConfigurationGateInput } from '~/utils/application/applicationSetupGate'

/** What the user is editing for one field. A typed secret lives only here, until save or cancel. */
export type ApplicationConfigurationDraft =
  | { kind: 'text'; value: string }
  | { kind: 'number'; value: string }
  | { kind: 'boolean'; value: boolean | null }
  | { kind: 'choice'; value: string }
  | { kind: 'multiChoice'; value: string[] }
  | { kind: 'secret'; mode: 'keep' | 'replace' | 'remove'; value: string }

const stateOf = (view: ApplicationConfigurationView, key: string): ApplicationConfigurationFieldState | null =>
  view.fields.find((entry) => entry.field.key === key)?.state ?? null

export const buildConfigurationDraft = (
  field: ApplicationConfigurationFieldDeclaration,
  state: ApplicationConfigurationFieldState | null,
): ApplicationConfigurationDraft => {
  if (field.kind === 'secret') return { kind: 'secret', mode: 'keep', value: '' }
  const value = state?.kind === 'VALUE' ? state.value : null
  switch (field.kind) {
    case 'text': return { kind: 'text', value: typeof value === 'string' ? value : '' }
    case 'number': return { kind: 'number', value: typeof value === 'number' ? String(value) : '' }
    case 'boolean': return { kind: 'boolean', value: typeof value === 'boolean' ? value : null }
    case 'choice': return { kind: 'choice', value: typeof value === 'string' ? value : '' }
    case 'multiChoice': return { kind: 'multiChoice', value: Array.isArray(value) ? [...value] : [] }
  }
}

const sameSet = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every((item) => right.includes(item))

/** The value a draft stands for, or `undefined` when it stands for none (an empty text, number or choice). */
const draftValue = (draft: ApplicationConfigurationDraft): ApplicationConfigurationValue | undefined => {
  switch (draft.kind) {
    case 'text': return draft.value === '' ? undefined : draft.value
    case 'number': return draft.value.trim() === '' ? undefined : Number(draft.value)
    case 'boolean': return draft.value ?? undefined
    case 'choice': return draft.value === '' ? undefined : draft.value
    case 'multiChoice': return draft.value
    case 'secret': return undefined
  }
}

const sameValue = (draft: ApplicationConfigurationDraft, baseline: ApplicationConfigurationDraft): boolean => {
  if (draft.kind === 'multiChoice' && baseline.kind === 'multiChoice') return sameSet(draft.value, baseline.value)
  return JSON.stringify(draftValue(draft)) === JSON.stringify(draftValue(baseline))
}

/** The changes that turn the saved view into the drafts; nothing for a field the user did not touch. */
export const buildConfigurationChanges = (
  view: ApplicationConfigurationView,
  drafts: Readonly<Record<string, ApplicationConfigurationDraft>>,
): ApplicationConfigurationChange[] => view.fields.flatMap(({ field, state }): ApplicationConfigurationChange[] => {
  const draft = drafts[field.key]
  if (!draft) return []
  if (draft.kind === 'secret') {
    if (draft.mode === 'remove') return [{ key: field.key, action: 'CLEAR' }]
    if (draft.mode === 'replace' && draft.value !== '') return [{ key: field.key, action: 'SET_SECRET', secret: draft.value }]
    return []
  }
  if (sameValue(draft, buildConfigurationDraft(field, state))) return []
  const value = draftValue(draft)
  return value === undefined
    ? [{ key: field.key, action: 'CLEAR' }]
    : [{ key: field.key, action: 'SET_VALUE', value }]
})

/** A refusal the form can state before saving (the server's validation is the authority). */
export const findConfigurationDraftIssues = (
  view: ApplicationConfigurationView,
  drafts: Readonly<Record<string, ApplicationConfigurationDraft>>,
): Record<string, string> => {
  const issues: Record<string, string> = {}
  for (const { field } of view.fields) {
    const draft = drafts[field.key]
    if (!draft || field.kind === 'secret') continue
    const value = draftValue(draft)
    if (value === undefined) continue
    const issue = validateApplicationConfigurationValue(field as ApplicationConfigurationValueFieldDeclaration, value)
    if (issue) issues[field.key] = issue.message
  }
  return issues
}

/**
 * One application's configuration on the setup page: the value-free view, the drafts, save and cancel, and the
 * input the entry gate needs. A typed secret is held only in its draft and goes only into the PUT body.
 */
export const useApplicationConfiguration = (input: {
  applicationId: Ref<string>
  restBaseUrl: Ref<string>
}) => {
  const { t } = useLocalization()
  const view = ref<ApplicationConfigurationView | null>(null)
  const drafts = ref<Record<string, ApplicationConfigurationDraft>>({})
  const loading = ref(false)
  const loadError = ref<string | null>(null)
  const saving = ref(false)
  const saveError = ref<string | null>(null)
  const saveMessage = ref<string | null>(null)

  const path = (): string => `/applications/${encodeURIComponent(input.applicationId.value)}/configuration`

  const adopt = (next: ApplicationConfigurationView): void => {
    view.value = next
    drafts.value = Object.fromEntries(next.fields.map(({ field, state }) => [field.key, buildConfigurationDraft(field, state)]))
  }

  const load = async (): Promise<void> => {
    loading.value = true
    loadError.value = null
    saveError.value = null
    saveMessage.value = null
    try {
      adopt(await fetchApplicationJson<ApplicationConfigurationView>(input.restBaseUrl.value, path()))
    } catch (error) {
      view.value = null
      drafts.value = {}
      loadError.value = error instanceof Error ? error.message : String(error)
    } finally {
      loading.value = false
    }
  }

  const changes = computed(() => (view.value ? buildConfigurationChanges(view.value, drafts.value) : []))
  const fieldIssues = computed(() => (view.value ? findConfigurationDraftIssues(view.value, drafts.value) : {}))
  const dirty = computed(() => changes.value.length > 0)
  const canSave = computed(() => dirty.value && Object.keys(fieldIssues.value).length === 0 && !saving.value)

  const updateDraft = (key: string, draft: ApplicationConfigurationDraft): void => {
    drafts.value = { ...drafts.value, [key]: draft }
    saveMessage.value = null
    saveError.value = null
  }

  const reset = (): void => {
    if (view.value) adopt(view.value)
    saveMessage.value = null
    saveError.value = null
  }

  const save = async (): Promise<void> => {
    if (!canSave.value) return
    saving.value = true
    saveError.value = null
    saveMessage.value = null
    try {
      adopt(await fetchApplicationJson<ApplicationConfigurationView>(input.restBaseUrl.value, path(), {
        method: 'PUT',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ changes: changes.value } satisfies ApplicationConfigurationSaveRequest),
      }))
      saveMessage.value = t('applications.components.applications.ApplicationConfigurationSection.saved')
    } catch (error) {
      saveError.value = error instanceof Error ? error.message : String(error)
    } finally {
      saving.value = false
    }
  }

  const gateInput = computed<ApplicationConfigurationGateInput>(() => ({
    loading: loading.value,
    loadError: loadError.value,
    saving: saving.value,
    saveError: saveError.value,
    dirty: dirty.value,
    blockingReason: view.value?.readiness.status === 'INCOMPLETE'
      ? view.value.readiness.issues[0]?.message ?? null
      : null,
  }))

  return reactive({
    view, drafts, loading, loadError, saving, saveError, saveMessage,
    fieldIssues, dirty, canSave, gateInput,
    hasFields: computed(() => (view.value?.fields.length ?? 0) > 0),
    stateOf: (key: string) => (view.value ? stateOf(view.value, key) : null),
    load, save, reset, updateDraft,
  })
}
