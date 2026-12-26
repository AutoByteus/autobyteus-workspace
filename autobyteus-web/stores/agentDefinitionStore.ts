import { defineStore } from 'pinia'
import { useDefinitionAvatarStore } from '~/stores/definitionAvatarStore'
import { computed, ref } from 'vue'
import { getApolloClient } from '~/utils/apolloClient'
import { GetAgentDefinitions } from '~/graphql/queries/agentDefinitionQueries'
import {
  CreateAgentDefinition,
  DeleteAgentDefinition,
  ResetAgentPersonalSetting,
  UpdateAgentDefinition,
} from '~/graphql/mutations/agentDefinitionMutations'
import { ReloadAgentPackageDefinitions } from '~/graphql/mutations/agentPackageDefinitionMutations'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import type { DefaultLaunchConfig } from '~/types/launch/defaultLaunchConfig'
import {
  normalizeDefinitionOwnershipScope,
  type DefinitionOwnershipScope,
} from '~/utils/definitionOwnership'
import { createLoadedListReloader } from '~/utils/agentPackages/loadedListReloader'
import type { DefinitionLoadIssue } from '~/types/agentPackageDefinitions'
import type { PersonalSetting, PersonalSettingsFields } from '~/types/personalSettings'

export type AgentDefinitionOwnershipScope = DefinitionOwnershipScope

/** CONFIGURED: the agent's own skillNames. ALL_INSTALLED: every installed, enabled skill. */
export type AgentSkillScope = 'CONFIGURED' | 'ALL_INSTALLED'

export interface AgentDefinition extends PersonalSettingsFields {
  __typename?: 'AgentDefinition'
  id: string
  name: string
  role?: string | null
  description: string
  instructions: string
  category?: string | null
  avatarUrl?: string | null
  /** The user's own picture (autobyteus-669): the one the forms edit; `avatarUrl` is what is shown. */
  userAvatarUrl?: string | null
  toolNames: string[]
  inputProcessorNames: string[]
  llmResponseProcessorNames: string[]
  toolExecutionResultProcessorNames: string[]
  toolInvocationPreprocessorNames: string[]
  lifecycleProcessorNames: string[]
  skillNames: string[]
  skillScope: AgentSkillScope
  /** The extensions ticked for this agent, in the order ticked; it gets their tools and skills. */
  extensionIds: string[]
  ownershipScope?: AgentDefinitionOwnershipScope | null
  ownerTeamId?: string | null
  ownerTeamName?: string | null
  ownerApplicationId?: string | null
  ownerApplicationName?: string | null
  ownerPackageId?: string | null
  ownerLocalApplicationId?: string | null
  defaultLaunchConfig?: DefaultLaunchConfig | null
  /** An internal agent (the system's own helper); the server lists it only while "Show internal agents" is on. */
  internal?: boolean
  /** The agent's absolute semantic memory folder on this node: every agent has one (autobyteus-554). */
  semanticMemoryPath?: string
  /** Set when the agent is served from its last working version (file and reason). */
  loadIssue?: DefinitionLoadIssue | null
}

export interface CreateAgentDefinitionInput {
  name: string
  role?: string | null
  description: string
  instructions: string
  category?: string | null
  avatarUrl?: string | null
  toolNames?: string[]
  inputProcessorNames?: string[]
  llmResponseProcessorNames?: string[]
  toolExecutionResultProcessorNames?: string[]
  toolInvocationPreprocessorNames?: string[]
  lifecycleProcessorNames?: string[]
  skillNames?: string[]
  skillScope?: AgentSkillScope
  extensionIds?: string[]
  defaultLaunchConfig?: DefaultLaunchConfig | null
}

export interface UpdateAgentDefinitionInput {
  id: string
  name?: string | null
  role?: string | null
  description?: string | null
  instructions?: string | null
  category?: string | null
  avatarUrl?: string | null
  toolNames?: string[]
  inputProcessorNames?: string[]
  llmResponseProcessorNames?: string[]
  toolExecutionResultProcessorNames?: string[]
  toolInvocationPreprocessorNames?: string[]
  lifecycleProcessorNames?: string[]
  skillNames?: string[]
  skillScope?: AgentSkillScope
  extensionIds?: string[]
  defaultLaunchConfig?: DefaultLaunchConfig | null
}

interface DeleteResult {
  success: boolean
  message: string
}

export const useAgentDefinitionStore = defineStore('agentDefinition', () => {
  const agentDefinitions = ref<AgentDefinition[]>([])
  const loading = ref(false)
  const error = ref<unknown>(null)
  const deleteResult = ref<DeleteResult | null>(null)
  const listReloader = createLoadedListReloader('agent definitions', async () => {
    const { data, errors } = await getApolloClient().query({ query: GetAgentDefinitions, fetchPolicy: 'network-only' })
    if (errors && errors.length > 0) {
      throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
    }
    agentDefinitions.value = data.agentDefinitions || []
  })

  const fetchAllAgentDefinitions = async () => {
    if (agentDefinitions.value.length > 0) {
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
        query: GetAgentDefinitions,
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      agentDefinitions.value = data.agentDefinitions || []
      listReloader.markLoaded()
    } catch (cause) {
      error.value = cause
      console.error('Failed to fetch agent definitions:', cause)
    } finally {
      loading.value = false
    }
  }

  const reloadAllAgentDefinitions = async () => {
    loading.value = true
    error.value = null
    try {
      const client = getApolloClient()
      const { data, errors } = await client.query({
        query: GetAgentDefinitions,
        fetchPolicy: 'network-only',
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      agentDefinitions.value = data.agentDefinitions || []
      listReloader.markLoaded()
    } catch (cause) {
      error.value = cause
      console.error('Failed to reload agent definitions:', cause)
      throw cause
    } finally {
      loading.value = false
    }
  }

  const refreshAndReloadAllAgentDefinitions = async () => {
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

      const { data, errors } = await client.query({
        query: GetAgentDefinitions,
        fetchPolicy: 'network-only',
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      agentDefinitions.value = data.agentDefinitions || []
      listReloader.markLoaded()
    } catch (cause) {
      error.value = cause
      console.error('Failed to reload agent package definitions:', cause)
      throw cause
    } finally {
      loading.value = false
    }
  }

  const createAgentDefinition = async (
    input: CreateAgentDefinitionInput,
  ): Promise<AgentDefinition | null> => {
    try {
      const client = getApolloClient()
      const { data, errors } = await client.mutate({
        mutation: CreateAgentDefinition,
        variables: { input },
        update: (cache, result: { data?: { createAgentDefinition?: AgentDefinition | null } | null }) => {
          if (!result.data?.createAgentDefinition) {
            return
          }

          const existingData = cache.readQuery({
            query: GetAgentDefinitions,
          }) as { agentDefinitions: AgentDefinition[] } | null
          if (!existingData) {
            return
          }

          const nextAgentDefinitions = [
            result.data.createAgentDefinition,
            ...existingData.agentDefinitions,
          ]

          cache.writeQuery({
            query: GetAgentDefinitions,
            data: {
              agentDefinitions: nextAgentDefinitions,
            },
          })

          agentDefinitions.value = nextAgentDefinitions as AgentDefinition[]
        },
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      return data?.createAgentDefinition || null
    } catch (cause) {
      error.value = cause
      console.error('Failed to create agent definition:', cause)
      throw cause
    }
  }

  const updateAgentDefinition = async (
    input: UpdateAgentDefinitionInput,
  ): Promise<AgentDefinition | null> => {
    try {
      const client = getApolloClient()
      const { data, errors } = await client.mutate({
        mutation: UpdateAgentDefinition,
        variables: { input },
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      if (!data?.updateAgentDefinition) {
        return null
      }

      replaceInList(data.updateAgentDefinition)
      // The rows show its picture by its ID (autobyteus-669 W-3): read again after this window's own save.
      void useDefinitionAvatarStore().reloadIfLoaded(['agent'])
      return data.updateAgentDefinition
    } catch (cause) {
      error.value = cause
      console.error('Failed to update agent definition:', cause)
      throw cause
    }
  }

  /** Replaces the listed definition with the server's returned (effective) one. */
  const replaceInList = (updated: AgentDefinition) => {
    const index = agentDefinitions.value.findIndex((definition) => definition.id === updated.id)
    if (index === -1) return
    const nextAgentDefinitions = [...agentDefinitions.value]
    nextAgentDefinitions[index] = { ...nextAgentDefinitions[index], ...updated }
    agentDefinitions.value = nextAgentDefinitions
  }

  /** "Reset to the package's setting" / "Reset to the built-in setting": the agent's base value applies again. */
  const resetAgentPersonalSetting = async (definitionId: string, setting: PersonalSetting): Promise<AgentDefinition> => {
    const { data, errors } = await getApolloClient().mutate({
      mutation: ResetAgentPersonalSetting,
      variables: { definitionId, setting },
    })
    if (errors && errors.length > 0) {
      throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
    }
    const reset = data?.resetAgentPersonalSetting as AgentDefinition | undefined
    if (!reset) throw new Error(`The personal setting of agent ${definitionId} was not reset.`)
    replaceInList(reset)
    void useDefinitionAvatarStore().reloadIfLoaded(['agent'])
    return reset
  }

  const deleteAgentDefinition = async (id: string): Promise<DeleteResult | null> => {
    deleteResult.value = null
    try {
      const client = getApolloClient()
      const { data, errors } = await client.mutate({
        mutation: DeleteAgentDefinition,
        variables: { id },
      })

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      if (!data?.deleteAgentDefinition) {
        return null
      }

      deleteResult.value = data.deleteAgentDefinition
      if (data.deleteAgentDefinition.success) {
        agentDefinitions.value = agentDefinitions.value.filter((definition) => definition.id !== id)
        await reloadAllAgentDefinitions()
      }

      return data.deleteAgentDefinition
    } catch (cause) {
      error.value = cause
      console.error('Failed to delete agent definition:', cause)
      throw cause
    }
  }

  const clearDeleteResult = () => {
    deleteResult.value = null
  }

  /** An agent package definitions change notification: reload the list in place if this window has loaded it. */
  const reloadIfLoaded = (): Promise<void> => listReloader.reloadIfLoaded()

  const invalidateAgentDefinitions = (): void => {
    listReloader.markUnloaded()
    agentDefinitions.value = []
    loading.value = false
    error.value = null
    deleteResult.value = null
  }

  const getAgentDefinitionById = computed(() => (
    (id: string) => agentDefinitions.value.find((definition) => definition.id === id)
  ))

  const sharedAgentDefinitions = computed(() => (
    agentDefinitions.value.filter(
      (definition) => normalizeDefinitionOwnershipScope(definition) === 'SHARED',
    )
  ))

  const teamLocalAgentDefinitions = computed(() => (
    agentDefinitions.value.filter(
      (definition) => normalizeDefinitionOwnershipScope(definition) === 'TEAM_LOCAL',
    )
  ))

  const applicationOwnedAgentDefinitions = computed(() => (
    agentDefinitions.value.filter(
      (definition) => normalizeDefinitionOwnershipScope(definition) === 'APPLICATION_OWNED',
    )
  ))

  const getTeamLocalAgentDefinitionsByOwnerTeamId = computed(() => (
    (ownerTeamId: string): AgentDefinition[] => teamLocalAgentDefinitions.value.filter(
      (definition) => (definition.ownerTeamId || '').trim() === ownerTeamId.trim(),
    )
  ))

  const getApplicationOwnedAgentDefinitionsByOwnerApplicationId = computed(() => (
    (ownerApplicationId: string): AgentDefinition[] => applicationOwnedAgentDefinitions.value.filter(
      (definition) => (definition.ownerApplicationId || '').trim() === ownerApplicationId.trim(),
    )
  ))

  const getDeleteResult = computed(() => deleteResult.value)

  return {
    agentDefinitions,
    sharedAgentDefinitions,
    teamLocalAgentDefinitions,
    applicationOwnedAgentDefinitions,
    loading,
    error,
    deleteResult,
    fetchAllAgentDefinitions,
    reloadAllAgentDefinitions,
    refreshAndReloadAllAgentDefinitions,
    reloadIfLoaded,
    createAgentDefinition,
    updateAgentDefinition,
    resetAgentPersonalSetting,
    deleteAgentDefinition,
    clearDeleteResult,
    invalidateAgentDefinitions,
    getAgentDefinitionById,
    getTeamLocalAgentDefinitionsByOwnerTeamId,
    getApplicationOwnedAgentDefinitionsByOwnerApplicationId,
    getDeleteResult,
  }
})
