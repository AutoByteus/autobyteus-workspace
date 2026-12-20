import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import ProviderModelSection from '../ProviderModelSection.vue'

const createProps = (overrides: Record<string, unknown> = {}) => ({
  llmModels: [{ modelIdentifier: 'gpt-4o', name: 'GPT-4o', providerType: 'OPENAI' }],
  audioModels: [{ modelIdentifier: 'whisper-1', name: 'Whisper', providerType: 'OPENAI' }],
  imageModels: [],
  videoModels: [{ modelIdentifier: 'gemini-omni-flash-preview', name: 'Gemini Omni Flash Preview', providerType: 'GEMINI' }],
  isLoading: false,
  isRefreshing: false,
  hasSuccessfulPayload: true,
  hasPartialResult: false,
  hasStaleResult: false,
  hasUnavailableSource: false,
  modelErrorMessage: null,
  isReloadingSelectedProvider: false,
  ...overrides,
})

const mountComponent = (overrides: Record<string, unknown> = {}) =>
  mount(ProviderModelSection, {
    props: createProps(overrides),
    global: {
      mocks: {
        $t: (key: string) => ({
          'settings.components.settings.ProviderAPIKeyManager.providers': 'Providers',
          'settings.components.settings.ProviderAPIKeyManager.configured': 'Configured',
          'settings.components.settings.ProviderAPIKeyManager.not_configured': 'Not Configured',
          'settings.components.settings.ProviderAPIKeyManager.reload_models_for_selected_provider': 'Reload models for selected provider',
          'settings.components.settings.ProviderAPIKeyManager.reload_models': 'Reload Models',
          'settings.components.settings.ProviderAPIKeyManager.reloading_models': 'Reloading models...',
          'settings.components.settings.ProviderAPIKeyManager.models': 'Models',
          'settings.components.settings.ProviderAPIKeyManager.loading_models': 'Loading models...',
          'settings.components.settings.ProviderAPIKeyManager.refreshing_models': 'Refreshing models...',
          'settings.components.settings.ProviderAPIKeyManager.retry': 'Retry',
          'settings.components.settings.ProviderAPIKeyManager.some_model_sources_unavailable': 'Some model sources are unavailable.',
          'settings.components.settings.ProviderAPIKeyManager.showing_last_known_models': 'Could not refresh models. Showing last known models.',
          'settings.components.settings.ProviderAPIKeyManager.models_unavailable': 'Models unavailable',
          'settings.components.settings.ProviderAPIKeyManager.models_unavailable_description': 'Try again.',
          'settings.components.settings.ProviderAPIKeyManager.llm_models': 'LLM Models',
          'settings.components.settings.ProviderAPIKeyManager.audio_models': 'Audio Models',
          'settings.components.settings.ProviderAPIKeyManager.image_models': 'Image Models',
          'settings.components.settings.ProviderAPIKeyManager.video_models': 'Video Models',
          'settings.components.settings.ProviderAPIKeyManager.no_models_found': 'No Models Found',
          'settings.components.settings.ProviderAPIKeyManager.this_provider_doesn_t_have_any': 'No models yet.',
        }[key] ?? key),
      },
    },
  })

describe('ProviderModelSection', () => {
  it('keeps built-in AutoByteus labels on model identifiers', () => {
    const wrapper = mountComponent()

    expect(wrapper.text()).toContain('LLM Models')
    expect(wrapper.text()).toContain('Audio Models')
    expect(wrapper.text()).toContain('Video Models')
    expect(wrapper.text()).toContain('gpt-4o')
    expect(wrapper.text()).toContain('whisper-1')
    expect(wrapper.text()).toContain('gemini-omni-flash-preview')
    expect(wrapper.text()).not.toContain('GPT-4o')
  })

  it('shows friendly labels for saved custom-provider models', () => {
    const wrapper = mountComponent({
      llmModels: [
        {
          modelIdentifier: 'openai-compatible:provider_gateway:model-a',
          name: 'Model A',
          providerType: 'OPENAI_COMPATIBLE',
        },
      ],
      audioModels: [],
    })

    expect(wrapper.text()).toContain('Model A')
    expect(wrapper.text()).not.toContain('openai-compatible:provider_gateway:model-a')
  })

  it('shows friendly labels for Qwen-served duplicates in Settings', () => {
    const wrapper = mountComponent({
      llmModels: [
        {
          modelIdentifier: 'qwen:deepseek-v4-pro',
          name: 'DeepSeek V4 Pro (Qwen)',
          providerType: 'QWEN',
        },
        {
          modelIdentifier: 'qwen:deepseek-v4-flash-0731',
          name: 'DeepSeek V4 Flash 0731 (Qwen)',
          providerType: 'QWEN',
        },
        {
          modelIdentifier: 'qwen:glm-5.2',
          name: 'GLM-5.2 (Qwen)',
          providerType: 'QWEN',
        },
      ],
      audioModels: [],
      videoModels: [],
    })

    expect(wrapper.text()).toContain('DeepSeek V4 Pro (Qwen)')
    expect(wrapper.text()).toContain('DeepSeek V4 Flash 0731 (Qwen)')
    expect(wrapper.text()).toContain('GLM-5.2 (Qwen)')
    expect(wrapper.text()).not.toContain('qwen:deepseek-v4-pro')
    expect(wrapper.text()).not.toContain('qwen:deepseek-v4-flash-0731')
    expect(wrapper.text()).not.toContain('qwen:glm-5.2')
  })

  it('retains rows and reports model-only progress during refresh', () => {
    const wrapper = mountComponent({ isRefreshing: true })
    expect(wrapper.text()).toContain('Refreshing models...')
    expect(wrapper.text()).toContain('gpt-4o')
  })

  it('shows partial, unavailable, and successful empty states in the model area', async () => {
    const partial = mountComponent({ hasPartialResult: true })
    expect(partial.text()).toContain('Some model sources are unavailable.')
    expect(partial.find('[role="status"]').exists()).toBe(true)

    const emptyPartial = mountComponent({
      llmModels: [], audioModels: [], imageModels: [], videoModels: [],
      hasSuccessfulPayload: true,
      hasPartialResult: true,
    })
    expect(emptyPartial.get('[role="alert"]').text()).toContain('Models unavailable')
    expect(emptyPartial.get('[role="alert"]').text()).toContain('Some model sources are unavailable.')
    expect(emptyPartial.text()).not.toContain('No Models Found')

    const stale = mountComponent({
      hasStaleResult: true,
    })
    expect(stale.text()).toContain('Could not refresh models. Showing last known models.')

    const unavailable = mountComponent({
      llmModels: [], audioModels: [], imageModels: [], videoModels: [],
      hasSuccessfulPayload: false,
      hasUnavailableSource: true,
      modelErrorMessage: 'OLLAMA_MODEL_DISCOVERY_UNAVAILABLE',
    })
    expect(unavailable.get('[role="alert"]').text()).toContain('Models unavailable')
    expect(unavailable.text()).toContain('Try again.')
    expect(unavailable.text()).not.toContain('OLLAMA_MODEL_DISCOVERY_UNAVAILABLE')
    const empty = mountComponent({
      llmModels: [], audioModels: [], imageModels: [], videoModels: [],
      hasSuccessfulPayload: true,
    })
    expect(empty.text()).toContain('No Models Found')
    expect(empty.find('[role="alert"]').exists()).toBe(false)
  })
})
