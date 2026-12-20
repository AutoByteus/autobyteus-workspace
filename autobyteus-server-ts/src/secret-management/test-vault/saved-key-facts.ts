import type { SavedKeyFacts } from "../keyrings/keyring-index.js";

/** What a test instance's settings say about keys the test vault holds without labels. */
export const readSavedKeyFacts = (read: (setting: string) => string | undefined): SavedKeyFacts => {
  const baseUrl = read("QWEN_BASE_URL")?.trim();
  const servingConfig = read("VERTEX_AI_SEARCH_SERVING_CONFIG")?.trim();
  return {
    ...(baseUrl ? { "provider.qwen.api-key": { baseUrl } } : {}),
    ...(servingConfig ? { "search.vertex-ai.api-key": { servingConfig } } : {}),
  };
};
