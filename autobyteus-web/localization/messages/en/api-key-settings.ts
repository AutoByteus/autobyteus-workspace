import type { TranslationCatalog } from '../../runtime/types';

const apiKeySettingsMessages = {
  'settings.components.settings.ProviderAPIKeyManager.models': 'Models',
  'settings.components.settings.ProviderAPIKeyManager.loading_models': 'Loading models…',
  'settings.components.settings.ProviderAPIKeyManager.refreshing_models': 'Refreshing models…',
  'settings.components.settings.ProviderAPIKeyManager.models_unavailable': 'Models unavailable',
  'settings.components.settings.ProviderAPIKeyManager.models_unavailable_description': 'Could not load models. Your provider credentials remain available.',
  'settings.components.settings.ProviderAPIKeyManager.some_model_sources_unavailable': 'Some model sources were unavailable',
  'settings.components.settings.ProviderAPIKeyManager.showing_last_known_models': 'Could not refresh models. Showing last known models.',
  'settings.components.settings.ProviderAPIKeyManager.video_models': 'Video Models',
  'settings.components.settings.ProviderAPIKeyManager.vertex_project_id': 'Project ID',
  'settings.components.settings.ProviderAPIKeyManager.vertex_location': 'Location',
  'settings.components.settings.ProviderAPIKeyManager.vertex_location_e_g_us_central1': 'e.g. us-central1',
  'settings.components.settings.ProviderAPIKeyManager.models_reloaded_for_provider': 'Models reloaded for {{provider}}',
  'settings.components.settings.ProviderAPIKeyManager.failed_to_reload_models_for_provider': 'Failed to reload models for {{provider}}',
  'settings.components.settings.ProviderAPIKeyManager.failed_to_load_providers_and_models': 'Failed to load provider credentials',
  'settings.components.settings.ProviderAPIKeyManager.new_custom_provider': 'New Provider',
  'settings.components.settings.ProviderAPIKeyManager.custom_provider_saved_successfully': 'Provider saved',
  'settings.components.settings.ProviderAPIKeyManager.failed_to_save_custom_provider': "Couldn't save the provider",
  'settings.components.settings.ProviderAPIKeyManager.remove_custom_provider': 'Remove Provider',
  'settings.components.settings.ProviderAPIKeyManager.custom_provider_deleted_successfully': '{{provider}} removed',
  'settings.components.settings.ProviderAPIKeyManager.failed_to_delete_custom_provider': "Couldn't remove {{provider}}",
} satisfies TranslationCatalog;

export default apiKeySettingsMessages;
