import { defineStore } from 'pinia'
import { useDefinitionAvatarStore } from '~/stores/definitionAvatarStore'
import { computed, ref } from 'vue'
import { getApolloClient } from '~/utils/apolloClient'
import { GetAgentTeamDefinitions } from '~/graphql/queries/agentTeamDefinitionQueries'
import {
  CreateAgentTeamDefinition,
  DeleteAgentTeamDefinition,
  ResetAgentTeamPersonalSetting,
  UpdateAgentTeamDefinition,
} from '~/graphql/mutations/agentTeamDefinitionMutations'
import { ReloadAgentPackageDefinitions } from '~/graphql/mutations/agentPackageDefinitionMutations'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import type { DefaultLaunchConfig } from '~/types/launch/defaultLaunchConfig'
import { createLoadedListReloader } from '~/utils/agentPackages/loadedListReloader'
import type { DefinitionLoadIssueEntry } from '~/types/agentPackageDefinitions'
import type { PersonalSetting, PersonalSettingsFields } from '~/types/personalSettings'

export type AgentTeamDefinitionOwnershipScope = 'SHARED' | 'APPLICATION_OWNED' | 'AGENT_ORG_OWNED'
export type AgentMemberRefScope = 'SHARED' | 'TEAM_LOCAL' | 'APPLICATION_OWNED' | null

export interface TeamMemberInput {
  __typename?: string
  memberName: string
  ref: string
  refScope?: AgentMemberRefScope
}

export interface AgentTeamDefinition extends PersonalSettingsFields {
  __typename?: 'AgentTeamDefinition'
  id: string
  name: string
  description: string
  instructions: string
  category?: string | null
  avatarUrl?: string | null
  /** The user's own picture (autobyteus-669): the one the forms edit; `avatarUrl` is what is shown. */
  userAvatarUrl?: string | null
  revision?: string | null
  handoffs?: TeamDefinitionHandoff[]
  /** Team tools: every member gets them, on top of its own. */
  toolNames?: string[]
  coordinatorMemberName: string
  nodes: TeamMemberInput[]
  ownershipScope?: AgentTeamDefinitionOwnershipScope | null
  ownerOrgId?: string | null
  ownerOrgName?: string | null
  ownerTeamId?: string | null
  ownerTeamName?: string | null
  ownerApplicationId?: string | null
  ownerApplicationName?: string | null
  ownerPackageId?: string | null
  ownerLocalApplicationId?: string | null
  defaultLaunchConfig?: DefaultLaunchConfig | null
  /** Issues of the Team and its team-local agents (Team first, then path order); empty when clean. */
  loadIssues?: DefinitionLoadIssueEntry[]
}

export interface TeamDefinitionHandoff { from: string; to: string; rules: string[] }

export interface CreateAgentTeamDefinitionInput {
  name: string
  description: string
  instructions: string
  category?: string | null
  coordinatorMemberName: string
  avatarUrl?: string | null
  nodes: TeamMemberInput[]
  handoffs?: TeamDefinitionHandoff[]
  toolNames?: string[]
  defaultLaunchConfig?: DefaultLaunchConfig | null
}

export interface UpdateAgentTeamDefinitionInput {
  id: string
  expectedRevision: string
  name?: string | null
  description?: string | null
  instructions?: string | null
  category?: string | null
  coordinatorMemberName?: string | null
  avatarUrl?: string | null
  nodes?: TeamMemberInput[] | null
  handoffs?: TeamDefinitionHandoff[] | null
  toolNames?: string[] | null
  defaultLaunchConfig?: DefaultLaunchConfig | null
}

const normalizeOwnershipScope = (
  value: AgentTeamDefinitionOwnershipScope | null | undefined,
): AgentTeamDefinitionOwnershipScope => (
  value === 'APPLICATION_OWNED' || value === 'AGENT_ORG_OWNED' ? value : 'SHARED'
)

export const useAgentTeamDefinitionStore = defineStore('agentTeamDefinition', () => {
  const agentTeamDefinitions = ref<AgentTeamDefinition[]>([])
  const loading = ref(false)
  const error = ref<unknown>(null)
  const listReloader = createLoadedListReloader('agent team definitions', async () => {
    const { data, errors } = await getApolloClient().query({ query: GetAgentTeamDefinitions, fetchPolicy: 'network-only' })
    if (errors && errors.length > 0) {
      throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
    }
    agentTeamDefinitions.value = (data.agentTeamDefinitions || []) as AgentTeamDefinition[]
  })

  const fetchAllAgentTeamDefinitions = async () => {
    if (agentTeamDefinitions.value.length > 0) {
      return
    }

    const windowNodeContextStore = useWindowNodeContextStore()
    const isReady = await windowNodeContextStore.waitForBoundBackendReady()
    if (!isReady) {
      error.value = new Error('Bound backend is not ready')
      return
    }

    loading.value = true
    error.value = null
    try {
      const client = getApolloClient()
      const { data, errors } = await client.query({
        query: GetAgentTeamDefinitions,
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      agentTeamDefinitions.value = (data.agentTeamDefinitions || []) as AgentTeamDefinition[]
      listReloader.markLoaded()
    } catch (cause) {
      error.value = cause
      console.error('Failed to fetch agent team definitions:', cause)
    } finally {
      loading.value = false
    }
  }

  const reloadAllAgentTeamDefinitions = async () => {
    loading.value = true
    error.value = null
    try {
      const client = getApolloClient()
      const { data, errors } = await client.query({
        query: GetAgentTeamDefinitions,
        fetchPolicy: 'network-only',
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      agentTeamDefinitions.value = (data.agentTeamDefinitions || []) as AgentTeamDefinition[]
      listReloader.markLoaded()
    } catch (cause) {
      error.value = cause
      console.error('Failed to reload agent team definitions:', cause)
      throw cause
    } finally {
      loading.value = false
    }
  }

  const refreshAndReloadAllAgentTeamDefinitions = async () => {
    loading.value = true
    error.value = null
    try {
      const client = getApolloClient()
      const mutationResult = await client.mutate({
        mutation: ReloadAgentPackageDefinitions,
      })

      if (mutationResult.errors && mutationResult.errors.length > 0) {
        throw new Error(mutationResult.errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      // The reload covers agents too; publish members before completing Reload so warmed
      // detail views use current definitions.
      await useAgentDefinitionStore().reloadAllAgentDefinitions()

      const { data, errors } = await client.query({
        query: GetAgentTeamDefinitions,
        fetchPolicy: 'network-only',
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      agentTeamDefinitions.value = (data.agentTeamDefinitions || []) as AgentTeamDefinition[]
      listReloader.markLoaded()
    } catch (cause) {
      error.value = cause
      console.error('Failed to reload agent package definitions:', cause)
      throw cause
    } finally {
      loading.value = false
    }
  }

  const createAgentTeamDefinition = async (
    input: CreateAgentTeamDefinitionInput,
  ): Promise<AgentTeamDefinition | null> => {
    try {
      const client = getApolloClient()
      const cleanedInput = JSON.parse(JSON.stringify(input))
      if (cleanedInput.nodes) {
        cleanedInput.nodes.forEach((node: { __typename?: string }) => delete node.__typename)
      }

      const { data, errors } = await client.mutate({
        mutation: CreateAgentTeamDefinition,
        variables: { input: cleanedInput },
        refetchQueries: [{ query: GetAgentTeamDefinitions }],
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      if (!data?.createAgentTeamDefinition) {
        return null
      }

      await client.query({ query: GetAgentTeamDefinitions, fetchPolicy: 'network-only' }).then((result: { data: { agentTeamDefinitions?: AgentTeamDefinition[] } }) => {
        agentTeamDefinitions.value = (result.data.agentTeamDefinitions || []) as AgentTeamDefinition[]
      })
      return getCatalogAgentTeamDefinitionById.value(data.createAgentTeamDefinition.id)
    } catch (cause) {
      error.value = cause
      console.error('Failed to create agent team definition:', cause)
      throw cause
    }
  }

  const updateAgentTeamDefinition = async (
    input: UpdateAgentTeamDefinitionInput,
  ): Promise<AgentTeamDefinition | null> => {
    try {
      const client = getApolloClient()
      const cleanedInput = JSON.parse(JSON.stringify(input))
      if (cleanedInput.nodes) {
        cleanedInput.nodes.forEach((node: { __typename?: string }) => delete node.__typename)
      }

      const { data, errors } = await client.mutate({
        mutation: UpdateAgentTeamDefinition,
        variables: { input: cleanedInput },
        refetchQueries: [{ query: GetAgentTeamDefinitions }],
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      if (!data?.updateAgentTeamDefinition) {
        return null
      }

      await client.query({ query: GetAgentTeamDefinitions, fetchPolicy: 'network-only' }).then((result: { data: { agentTeamDefinitions?: AgentTeamDefinition[] } }) => {
        agentTeamDefinitions.value = (result.data.agentTeamDefinitions || []) as AgentTeamDefinition[]
      })
      // The rows show its picture by its ID (autobyteus-669 W-3): read again after this window's own save.
      void useDefinitionAvatarStore().reloadIfLoaded(['team'])
      return getCatalogAgentTeamDefinitionById.value(data.updateAgentTeamDefinition.id)
    } catch (cause) {
      error.value = cause
      console.error('Failed to update agent team definition:', cause)
      throw cause
    }
  }

  /** "Reset to the package's setting": the Team's base value applies again; returns the refreshed catalog entry. */
  const resetAgentTeamPersonalSetting = async (definitionId: string, setting: PersonalSetting): Promise<AgentTeamDefinition | null> => {
    const client = getApolloClient()
    const { data, errors } = await client.mutate({
      mutation: ResetAgentTeamPersonalSetting,
      variables: { definitionId, setting },
    })
    if (errors && errors.length > 0) {
      throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
    }
    if (!data?.resetAgentTeamPersonalSetting) throw new Error(`The personal setting of Team ${definitionId} was not reset.`)
    const result = await client.query({ query: GetAgentTeamDefinitions, fetchPolicy: 'network-only' })
    agentTeamDefinitions.value = (result.data.agentTeamDefinitions || []) as AgentTeamDefinition[]
    void useDefinitionAvatarStore().reloadIfLoaded(['team'])
    return getCatalogAgentTeamDefinitionById.value(definitionId)
  }

  const deleteAgentTeamDefinition = async (id: string): Promise<boolean> => {
    try {
      const client = getApolloClient()
      const { data, errors } = await client.mutate({
        mutation: DeleteAgentTeamDefinition,
        variables: { id },
        update: (cache: any) => {
          cache.modify({
            fields: {
              agentTeamDefinitions(existingDefinitions: unknown[] = [], { readField }: { readField: (fieldName: string, ref: unknown) => unknown }) {
                return existingDefinitions.filter((definitionRef) => readField('id', definitionRef) !== id)
              },
            },
          })
          cache.evict({ id: cache.identify({ __typename: 'AgentTeamDefinition', id }) })
          cache.gc()
        },
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      const success = Boolean(data?.deleteAgentTeamDefinition?.success)
      if (success) {
        agentTeamDefinitions.value = agentTeamDefinitions.value.filter((definition) => definition.id !== id)
      }
      return success
    } catch (cause) {
      error.value = cause
      console.error('Failed to delete agent team definition:', cause)
      throw cause
    }
  }

  // Synchronous catalog lookups only. A miss does not mean absent storage or
  // invalid ownership; selected Org references use the exact scoped reader.
  const getCatalogAgentTeamDefinitionById = computed(() => (
    (id: string) => agentTeamDefinitions.value.find((definition) => definition.id === id) || null
  ))

  const getCatalogAgentTeamDefinitionByName = computed(() => (
    (name: string) => agentTeamDefinitions.value.find((definition) => definition.name === name) || null
  ))

  const sharedAgentTeamDefinitions = computed(() => (
    agentTeamDefinitions.value.filter(
      (definition) => normalizeOwnershipScope(definition.ownershipScope) === 'SHARED',
    )
  ))

  const applicationOwnedAgentTeamDefinitions = computed(() => (
    agentTeamDefinitions.value.filter(
      (definition) => normalizeOwnershipScope(definition.ownershipScope) === 'APPLICATION_OWNED',
    )
  ))

  const rootAgentTeamDefinitions = computed(() => (
    [...agentTeamDefinitions.value]
  ))

  const getApplicationOwnedTeamDefinitionsByOwnerApplicationId = computed(() => (
    (ownerApplicationId: string): AgentTeamDefinition[] => applicationOwnedAgentTeamDefinitions.value.filter(
      (definition) => (definition.ownerApplicationId || '').trim() === ownerApplicationId.trim(),
    )
  ))

  /** An agent package definitions change notification: reload the list in place if this window has loaded it. */
  const reloadIfLoaded = (): Promise<void> => listReloader.reloadIfLoaded()

  const invalidateAgentTeamDefinitions = (): void => {
    listReloader.markUnloaded()
    agentTeamDefinitions.value = []
    loading.value = false
    error.value = null
  }

  return {
    agentTeamDefinitions,
    sharedAgentTeamDefinitions,
    applicationOwnedAgentTeamDefinitions,
    rootAgentTeamDefinitions,
    loading,
    error,
    fetchAllAgentTeamDefinitions,
    reloadAllAgentTeamDefinitions,
    refreshAndReloadAllAgentTeamDefinitions,
    createAgentTeamDefinition,
    updateAgentTeamDefinition,
    resetAgentTeamPersonalSetting,
    deleteAgentTeamDefinition,
    invalidateAgentTeamDefinitions,
    reloadIfLoaded,
    getCatalogAgentTeamDefinitionById,
    getCatalogAgentTeamDefinitionByName,
    getApplicationOwnedTeamDefinitionsByOwnerApplicationId,
  }
})
