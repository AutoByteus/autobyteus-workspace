import { computed, inject, onScopeDispose, provide, ref, type InjectionKey } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { USE_SEARCH_PROVIDER } from '~/graphql/mutations/server_settings_mutations'
import { ACTIVE_SEARCH_PROVIDER } from '~/graphql/queries/server_settings_queries'
import { keyVaultApi, VaultRefusal } from '~/services/keyVaultApi'
import { useLLMProviderConfigStore, type GeminiConfigurationOption } from '~/stores/llmProviderConfig'
import {
  vaultOption, type Sharing, type ConnectProblem, type KeyForm, type KeyVaultView, type OtherSecret, type SecretOwner, type VaultKeyring,
} from '~/types/keyVault'
import { getApolloClient } from '~/utils/apolloClient'

const comparable = (label: string) => label.replace(/\s+/g, '').toLowerCase()
const hostOf = (url?: string) => {
  try { return new URL(url ?? '').host } catch { return '' }
}
const modeOption = (mode: GeminiConfigurationOption | null) =>
  mode && mode !== 'VERTEX_PROJECT' ? 'GEMINI_' + mode : mode
const refusalCode = (error: unknown) => {
  if (error instanceof VaultRefusal) return error.code
  const graph = error as { graphQLErrors?: { extensions?: { code?: string } }[] } | null
  return graph?.graphQLErrors?.[0]?.extensions?.code
}

/** One store per open panel, discarded on close or rebind. Only metadata lives here, never a draft value. */
function createKeyVaultStore() {
  const api = keyVaultApi()
  const providers = useLLMProviderConfigStore()
  const { t, resolvedLocale } = useLocalization()
  const page = ref<KeyVaultView | null>(null)
  const other = ref<SecretOwner[]>([])
  const searchService = ref<string | null>(null)
  const checking = ref(true)
  const sharing = ref<Sharing | null>(null)
  const loadingSharing = ref(false)
  const connection = computed(() => page.value?.vault.kind === 'connected' ? page.value.vault : null)
  const vaultName = computed(() => connection.value?.name || connection.value?.address || '')
  const connected = computed(() => connection.value !== null)
  const problem = computed(() => {
    switch (connection.value?.state) {
      case 'NOT_REACHABLE': return 'UNREACHABLE'
      case 'ACCESS_KEY_REFUSED': return 'REFUSED'
      case 'SHARING_OFF': return 'SHARING_OFF'
      default: return null
    }
  })
  const loadingOthers = ref(false)
  const othersFailed = ref(false)
  const busy = ref(false)
  const toast = ref<{ type: 'success' | 'error'; message: string } | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined
  let closed = false
  onScopeDispose(() => { closed = true; clearTimeout(timer) })
  const current = () => !closed && api.current()
  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    if (!current()) return
    clearTimeout(timer)
    toast.value = { type, message }
    timer = setTimeout(() => { toast.value = null }, 6000)
  }
  const node = computed(() => ({
    unavailable: !page.value,
    readable: connected.value || page.value?.vault.state === 'READY',
    sharingReady: sharing.value !== null,
    sharing: sharing.value?.sharing ?? false,
    addresses: sharing.value?.addresses ?? [],
    accessKeys: sharing.value?.accessKeys ?? [],
    noOtherComputers: sharing.value?.noOtherComputersReason,
    geminiMode: modeOption(providers.geminiSetup.activeMode),
    vertexProject: providers.geminiSetup.vertexProject,
    searchService: searchService.value,
    other: other.value,
  }))
  const testKeysShown = computed(() => page.value?.showTestKeys ?? false)
  const view = (id: string) => {
    const ring = page.value?.keyrings.find(ring => vaultOption(ring.id) === id)
    const organizations = ring?.organizations ?? []
    const choice = ring?.choice
    const vaultInUse = ring?.inUse ?? null
    const choiceRemoved = Boolean(choice && !organizations.some(entry => entry.id === choice))
    const unknown = Boolean(problem.value && !connection.value?.lastReachedAt)
    const inUse = choiceRemoved ? null : choice ?? vaultInUse
    /** The one in use can lack its key. */
    const ready = organizations.some(entry => entry.id === inUse && entry.key)
    return { organizations, vaultInUse, ownChoice: Boolean(choice), choiceRemoved, unknown, inUse, ready }
  }
  const keyringName = (id: string) => t('settings.vault.keyring.' + id)
  const dateText = (iso: string) => new Intl.DateTimeFormat(resolvedLocale.value, { dateStyle: 'medium' }).format(new Date(iso))
  const names = (ids: string[]) => ids.map(vaultOption).filter((option): option is string => !!option)
    .map(keyringName).join(String(resolvedLocale.value).startsWith('zh') ? '、' : ', ')
  const timeText = (iso: string | number) => new Intl.DateTimeFormat(resolvedLocale.value,
    { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
  const labelTaken = (id: string, label: string, except?: string) =>
    view(id).organizations.some(entry => entry.id !== except && comparable(entry.label) === comparable(label))

  const readSearch = async () => {
    const { data } = await getApolloClient().query({ query: ACTIVE_SEARCH_PROVIDER, fetchPolicy: 'no-cache' })
    if (current()) searchService.value = data.activeSearchProvider?.toUpperCase() ?? null
  }
  const checkAgain = async () => {
    checking.value = true
    try {
      const result = connected.value ? await api.check() : await api.read()
      if (current() && (result.vault.kind === 'connected' || result.vault.state === 'READY')) {
        await Promise.all([providers.fetchGeminiSetupConfig(), readSearch()])
      }
      if (current()) page.value = result
    } catch { page.value = null }
    finally { checking.value = false }
  }
  const readSharing = async () => {
    if (loadingSharing.value || busy.value) return
    loadingSharing.value = true
    try { sharing.value = await api.sharing() }
    catch { sharing.value = null }
    finally { loadingSharing.value = false }
  }
  const readOthers = async () => {
    if (loadingOthers.value) return
    loadingOthers.value = true
    othersFailed.value = false
    try { other.value = (await api.others()).owners }
    catch { othersFailed.value = true }
    finally { loadingOthers.value = false }
  }

  // A blur may save a name on the way to a click on Use or Save. Keep that click and apply replies in order.
  let pending = Promise.resolve()
  const change = (
    work: () => Promise<void>,
    refused?: (code: string | undefined) => boolean,
    rename = false,
  ): Promise<boolean> => {
    if (!current() || (busy.value && !rename)) return Promise.resolve(false)
    if (!rename) busy.value = true
    const result = pending.then(async () => {
      try {
        if (!current()) return false
        await work()
        return current()
      } catch (error) {
        if (error instanceof VaultRefusal && error.notice) notify(error.notice, 'error')
        else if (!refused?.(refusalCode(error))) notify(t('settings.vault.saveFailed'), 'error')
        return false
      } finally {
        if (!rename) busy.value = false
      }
    })
    pending = result.then(() => undefined)
    return result
  }

  const setSharing = (enabled: boolean) => change(async () => { sharing.value = await api.setSharing(enabled) })
  const accessKeyTaken = (name: string, except?: string) =>
    node.value.accessKeys.some(key => key.id !== except && comparable(key.name) === comparable(name))
  const createAccessKey = async () => {
    let created: { id: string; token: string } | null = null
    const saved = await change(async () => {
      let number = 1
      const name = () => t('settings.vault.access.newName', { number })
      while (accessKeyTaken(name())) number++
      const { record, accessKey } = await api.createAccessKey(name())
      if (!current() || !sharing.value) return
      sharing.value.accessKeys.push(record)
      created = { id: record.id, token: accessKey }
    })
    return saved ? created as { id: string; token: string } | null : null
  }
  const renameAccessKey = (id: string, name: string) => change(async () => {
    const updated = await api.renameAccessKey(id, name)
    if (sharing.value) sharing.value.accessKeys = updated
  }, code => {
    if (code !== 'VAULT_LABEL_TAKEN') return false
    notify(t('settings.vault.access.nameTaken', { name }), 'error')
    return true
  }, true)
  const revokeAccessKey = (id: string) => change(async () => {
    const updated = await api.revokeAccessKey(id)
    if (sharing.value) sharing.value.accessKeys = updated
  })
  const connect = async (address: string, token: string): Promise<ConnectProblem | null> => {
    let refusal: ConnectProblem = 'UNREACHABLE'
    checking.value = true
    try {
      const connected = await change(async () => {
        try {
          page.value = await api.connect(address.trim(), token.trim())
        } catch (error) {
          if (error instanceof VaultRefusal && error.reason) refusal = error.reason
          throw error
        }
        if (current()) await Promise.all([providers.fetchGeminiSetupConfig(), readSearch()]).catch(() => { page.value = null })
      }, () => true)
      return connected ? null : refusal
    } finally { checking.value = false }
  }
  const disconnect = () => change(async () => { page.value = await api.disconnect() })

  const accept = (updated: VaultKeyring) => {
    if (!page.value || !current()) return
    page.value.keyrings = [...page.value.keyrings.filter(ring => ring.id !== updated.id), updated]
  }
  const saveKey = async (id: string, organizationId: string | undefined, form: KeyForm, address: string) => {
    let error = ''
    const saved = await change(async () => {
      accept(await (organizationId ? api.edit(id, organizationId, form) : api.add(id, form)))
      if (!current()) return
      // Adding the first option can select it on the node. A failed refresh must not invite a second add.
      const refresh = id.startsWith('GEMINI_') ? providers.fetchGeminiSetupConfig()
        : ['SERPER', 'SERPAPI', 'VERTEX_AI_SEARCH'].includes(id) ? readSearch() : null
      if (refresh) await refresh.catch(() => { page.value = null })
    }, code => {
      if (code === 'QWEN_ADDRESS_NO_ANSWER') error = t('settings.vault.qwenTest.address', { address: hostOf(address) })
      if (code === 'QWEN_KEY_REFUSED') error = t('settings.vault.qwenTest.key')
      if (code === 'VAULT_LABEL_TAKEN') error = t('settings.vault.labelTaken', { label: form.label ?? '', provider: keyringName(id) })
      return Boolean(error)
    })
    return { saved, error }
  }
  const renameOrganization = (id: string, organizationId: string, label: string) => change(async () => {
    accept(await api.edit(id, organizationId, { label }))
  }, code => {
    if (code !== 'VAULT_LABEL_TAKEN') return false
    notify(t('settings.vault.labelTaken', { label, provider: keyringName(id) }), 'error')
    return true
  }, true)
  const useOrganization = (id: string, organizationId: string) => change(async () => accept(await api.use(id, organizationId)))
  /** Its organization stays, with its label and usage history. */
  const removeKey = (id: string, organizationId: string) => change(async () => accept(await api.removeKey(id, organizationId)))
  const removeOrganization = (id: string, organizationId: string) => change(async () => accept(await api.remove(id, organizationId)))

  const setGeminiMode = (id: string) => change(async () => {
    await providers.activateGeminiConfigurationOption(id.replace(/^GEMINI_/, '') as GeminiConfigurationOption)
  })
  const saveVertexProject = (project: string, location: string) => change(async () => {
    await providers.saveGeminiVertexProject(project, location, !node.value.geminiMode)
  })
  const setSearchService = (id: string) => change(async () => {
    const { data } = await getApolloClient().mutate({ mutation: USE_SEARCH_PROVIDER, variables: { provider: id.toLowerCase() } })
    if (!data?.useSearchProvider) throw new Error('Search service not changed')
    searchService.value = data.useSearchProvider.toUpperCase()
  })
  const saveSecret = async (owner: SecretOwner, entry: OtherSecret, value: string) => {
    let refused = ''
    const saved = await change(async () => {
      if (owner.kind === 'custom') await providers.replaceCustomProviderKey(owner.ownerId, value.trim())
      else other.value = (await api.replace(owner, entry.field, value.trim())).owners
    }, code => {
      const fields = { name: owner.name, address: hostOf(owner.address) }
      if (code === 'TOKEN_REJECTED' || code === 'CUSTOM_PROVIDER_KEY_REFUSED') {
        refused = t('settings.vault.other.refused.' + owner.kind, fields)
      } else if (code === 'TOKEN_CHECK_FAILED' || code === 'CUSTOM_PROVIDER_NO_ANSWER') {
        refused = t('settings.vault.other.noAnswer.' + owner.kind, fields)
      }
      return Boolean(refused)
    })
    return { saved, refused }
  }
  return {
    t, node, view, keyringName, dateText, testKeysShown, toast, notify, checking, checkAgain,
    connection, connected, problem, vaultName, names, timeText, loadingSharing, readSharing, setSharing,
    accessKeyTaken, createAccessKey, renameAccessKey, revokeAccessKey, connect, disconnect,
    loadingOthers, othersFailed, readOthers, busy, labelTaken, saveKey, renameOrganization, useOrganization, removeKey, removeOrganization,
    setGeminiMode, saveVertexProject, setSearchService, saveSecret,
  }
}

const vault: InjectionKey<ReturnType<typeof createKeyVaultStore>> = Symbol('key-vault')
export function provideKeyVault() {
  const store = createKeyVaultStore()
  provide(vault, store)
  return store
}
export function useVault() {
  const store = inject(vault)
  if (!store) throw new Error('Missing Key Vault panel')
  return store
}
