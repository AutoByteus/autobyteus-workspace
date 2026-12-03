// autobyteus-725 B3a, read only: the Gemini models the test vault's Vertex Express key (and AI Studio key, when present)
// can list. Prints model names only; never a key.
import { resolveProviderApiKeyResolver } from "<worktree>/autobyteus-ts/dist/secrets/provider-api-key-resolver.js";
import { initializeGeminiClientWithRuntime } from "<worktree>/autobyteus-ts/dist/utils/gemini-helper.js";

const resolver = resolveProviderApiKeyResolver();
for (const kind of ["vertexExpress", "aiStudio"]) {
  try {
    const { client } = await initializeGeminiClientWithRuntime({ kind }, resolver, { singleAttempt: true });
    const names = [];
    const pager = await client.models.list({ config: { pageSize: 1000 } });
    for await (const model of pager) names.push(String(model.name ?? ""));
    const gemini = names.filter((name) => /gemini/i.test(name)).map((name) => name.replace(/^.*models\//, "")).sort();
    console.log(`${kind}: ${gemini.length} gemini models of ${names.length}`);
    for (const name of gemini) console.log(`  ${name}`);
    console.log(`${kind}: gemini-3.8-flash listed: ${gemini.includes("gemini-3.8-flash")}`);
  } catch (error) {
    const e = error;
    console.log(`${kind}: not listed: ${e.name ?? "Error"} ${e.status ?? ""} ${String(e.code ?? "")} ${String(e.message ?? "").slice(0, 300)}`);
  }
}
