/**
 * The provider's model behind an Antigravity model id. `agy` offers one model once per effort and
 * names the effort at the end: `gemini-3.8-flash-low`, `claude-opus-4-6-thinking`.
 */
export const antigravityBaseModelId = (modelId: string): string =>
  modelId.replace(/-(?:low|medium|high|xhigh|thinking)$/, "");
