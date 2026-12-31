import { computed, type Ref } from 'vue'
import type { ChatModelSelection, RunDraft, RunDraftActions } from '~/types/chat/RunDraft'
import { useChatModelCatalog } from '~/composables/chat/useChatModelCatalog'
import type { UiModelConfigSchema } from '~/utils/llmConfigSchema'

/**
 * Model, thinking and other-model-setting controls of a draft composer's footer. They edit the draft
 * it shows; after the first message a chat's model settings change only in its run settings (⚙).
 */
export function useChatDraftModelControls(
  draft: Ref<RunDraft>,
  actions: Pick<RunDraftActions, 'setModel' | 'setModelConfig'>,
) {
  const catalog = useChatModelCatalog()

  const config = computed(() => draft.value.context.config)
  const runtimeKind = computed(() => config.value.runtimeKind)
  const llmModelIdentifier = computed(() => config.value.llmModelIdentifier)
  const llmConfig = computed(() => config.value.llmConfig ?? null)
  const modelLabel = computed(() => catalog.modelLabel(runtimeKind.value, llmModelIdentifier.value))
  const thinkingSchema = computed<UiModelConfigSchema | null>(() =>
    catalog.schemaFor(runtimeKind.value, llmModelIdentifier.value))

  const selectModel = (selection: ChatModelSelection) => actions.setModel(selection)
  /** Thinking and the other model settings share the model config; each edit keeps the other's keys. */
  const selectModelConfig = (nextConfig: Record<string, unknown> | null) => actions.setModelConfig(nextConfig)

  return { runtimeKind, llmModelIdentifier, llmConfig, modelLabel, thinkingSchema, selectModel, selectModelConfig }
}
