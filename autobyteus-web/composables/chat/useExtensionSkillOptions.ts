import { computed, ref, watch, type Ref } from 'vue'
import { GET_AGENT_EXTENSION_SKILLS } from '~/graphql/skills'
import type { AgentDefinition } from '~/stores/agentDefinitionStore'
import { getApolloClient } from '~/utils/apolloClient'
import type { SkillTagOption } from '~/utils/skills/skillTagMenu'

/**
 * The skills the addressed agent gets from its ticked extensions, as the node gives them to its runs (which extension
 * is off, and whose skill wins a name, are decided there). Asked only for an agent with ticks, when the composer opens
 * or the agent or its ticks change; without an answer the menu shows the agent's other skills.
 */
export function useExtensionSkillOptions(agentDefinition: Ref<AgentDefinition | null>) {
  const skills = ref<SkillTagOption[]>([])
  const asked = computed(() => {
    const definition = agentDefinition.value
    return definition?.extensionIds?.length ? JSON.stringify([definition.id, definition.extensionIds]) : ''
  })

  watch(asked, async (key) => {
    skills.value = []
    const agentDefinitionId = agentDefinition.value?.id
    if (!key || !agentDefinitionId) return
    try {
      const { data } = await getApolloClient().query<{ agentExtensionSkills: SkillTagOption[] }>({
        query: GET_AGENT_EXTENSION_SKILLS, variables: { agentDefinitionId }, fetchPolicy: 'no-cache',
      })
      // An answer for an agent the composer no longer addresses is dropped.
      if (asked.value === key) skills.value = data.agentExtensionSkills.map(({ name, description }) => ({ name, description }))
    } catch (error) {
      console.warn('The skills of the agent\'s extensions could not be read:', error)
    }
  }, { immediate: true })

  return skills
}
