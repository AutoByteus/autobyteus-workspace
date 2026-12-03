// autobyteus-725 B3a, read only and free: does Vertex Express (the three native suites' mode) know gemini-3.8-flash?
// countTokens generates nothing. Prints the result only; never a key.
import { resolveProviderApiKeyResolver } from "<worktree>/autobyteus-ts/dist/secrets/provider-api-key-resolver.js";
import { initializeGeminiClientWithRuntime } from "<worktree>/autobyteus-ts/dist/utils/gemini-helper.js";

const { client } = await initializeGeminiClientWithRuntime({ kind: "vertexExpress" }, resolveProviderApiKeyResolver(), { singleAttempt: true });
for (const model of ["gemini-3.8-flash", "gemini-3.8-flash-retired-control-725"]) {
  try {
    const result = await client.models.countTokens({ model, contents: "ping" });
    console.log(`vertexExpress countTokens ${model}: ok, totalTokens ${result.totalTokens}`);
  } catch (error) {
    console.log(`vertexExpress countTokens ${model}: ${error?.status ?? ""} ${String(error?.message ?? error).slice(0, 200)}`);
  }
}
