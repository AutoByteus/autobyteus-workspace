import type { TranslationCatalog } from '../../runtime/types';

const apiKeySettingsMessages = {
  'settings.components.settings.ProviderAPIKeyManager.models': '模型',
  'settings.components.settings.ProviderAPIKeyManager.loading_models': '正在加载模型…',
  'settings.components.settings.ProviderAPIKeyManager.refreshing_models': '正在刷新模型…',
  'settings.components.settings.ProviderAPIKeyManager.models_unavailable': '模型不可用',
  'settings.components.settings.ProviderAPIKeyManager.models_unavailable_description': '无法加载模型。提供商凭据仍然可用。',
  'settings.components.settings.ProviderAPIKeyManager.some_model_sources_unavailable': '部分模型来源不可用',
  'settings.components.settings.ProviderAPIKeyManager.showing_last_known_models': '无法刷新模型，正在显示上次可用的模型。',
  'settings.components.settings.ProviderAPIKeyManager.video_models': '视频模型',
  'settings.components.settings.ProviderAPIKeyManager.vertex_project_id': '项目 ID',
  'settings.components.settings.ProviderAPIKeyManager.vertex_location': '位置',
  'settings.components.settings.ProviderAPIKeyManager.vertex_location_e_g_us_central1': '例如 us-central1',
  'settings.components.settings.ProviderAPIKeyManager.models_reloaded_for_provider': '已为 {{provider}} 重新加载模型',
  'settings.components.settings.ProviderAPIKeyManager.failed_to_reload_models_for_provider': '为 {{provider}} 重新加载模型失败',
  'settings.components.settings.ProviderAPIKeyManager.failed_to_load_providers_and_models': '加载提供商凭据失败',
  'settings.components.settings.ProviderAPIKeyManager.new_custom_provider': '新的提供商',
  'settings.components.settings.ProviderAPIKeyManager.custom_provider_saved_successfully': '提供商已保存',
  'settings.components.settings.ProviderAPIKeyManager.failed_to_save_custom_provider': '无法保存提供商',
  'settings.components.settings.ProviderAPIKeyManager.remove_custom_provider': '移除提供商',
  'settings.components.settings.ProviderAPIKeyManager.custom_provider_deleted_successfully': '已移除 {{provider}}',
  'settings.components.settings.ProviderAPIKeyManager.failed_to_delete_custom_provider': '无法移除 {{provider}}',
} satisfies TranslationCatalog;

export default apiKeySettingsMessages;
