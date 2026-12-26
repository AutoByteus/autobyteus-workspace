<template>
  <GroupableTagInput
    :model-value="modelValue"
    :source="source"
    :placeholder="$t('agents.components.agents.AgentDefinitionForm.add_tools')"
    :loading="toolStore.loading"
    @update:model-value="emit('update:modelValue', $event)"
    @add-all="addAll"
  />
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import GroupableTagInput, { type GroupedSource } from '~/components/definitions/GroupableTagInput.vue'
import { useToolManagementStore } from '~/stores/toolManagementStore'

/**
 * The tool picker of a definition: the node's local tools by category and each MCP server's tools,
 * loaded here when the store does not have them yet. The names are the host form's.
 */
const props = defineProps<{ modelValue: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [names: string[]] }>()

const toolStore = useToolManagementStore()
const MCP_GROUP_PREFIX = 'MCP: '

onMounted(async () => {
  if (toolStore.getLocalToolsByCategory.length === 0) {
    toolStore.fetchLocalToolsGroupedByCategory()
  }
  if (toolStore.getMcpServers.length === 0) {
    await toolStore.fetchMcpServers()
  }
  toolStore.getMcpServers.forEach((server) => {
    if (toolStore.getToolsForServer(server.serverId).length === 0) {
      toolStore.fetchToolsForServer(server.serverId)
    }
  })
})

const source = computed((): GroupedSource => {
  const localToolGroups = toolStore.getLocalToolsByCategory.map((group) => ({
    name: group.categoryName,
    tags: group.tools.map((tool) => tool.name),
    allowAll: true,
  }))
  const mcpServerGroups = toolStore.getMcpServers.map((server) => ({
    name: `${MCP_GROUP_PREFIX}${server.serverId}`,
    tags: toolStore.getToolsForServer(server.serverId).map((tool) => tool.name),
    allowAll: true,
  }))
  return { type: 'grouped', groups: [...localToolGroups, ...mcpServerGroups] }
})

const addAll = (groupName: string) => {
  const groupTools = source.value.groups.find((group) => group.name === groupName)?.tags ?? []
  emit('update:modelValue', Array.from(new Set([...props.modelValue, ...groupTools])))
}
</script>
