// The one live Antigravity (`agy`) model of every live AGY test and probe, and its preflight (autobyteus-706; one place
// for both packages since autobyteus-725 B3b). The server's `tests/e2e/helpers/agy-live-model.ts` and the web probes
// under `autobyteus-web/tests/e2e/agy-*-probe.mjs` read it; scripted suites (`ANTIGRAVITY_CLI_COMMAND` set to a fixture
// CLI) keep the fixture's own model list.
//
// - `AGY_LIVE_MODEL`: `gemini-4-hydrogen-medium` (the fast executor tier that succeeded Gemini 3.8 Flash, retired from
//   Antigravity on 2026-11-30), overridden by `AGY_E2E_MODEL` only. No model alias exists, so the override is the way out
//   at the next retirement.
// - `pickOfferedAgyModel(models)`: the model when the installed agy offers it; otherwise a failure (never a skip, never
//   another model) that says what to do.

export const AGY_LIVE_MODEL_DEFAULT = 'gemini-4-hydrogen-medium';
export const AGY_LIVE_MODEL = process.env.AGY_E2E_MODEL?.trim() || AGY_LIVE_MODEL_DEFAULT;
export const AGY_MODEL_WHAT_TO_DO = 'Run `agy models` and set AGY_E2E_MODEL to an offered model.';

/** The server's Antigravity catalog query (the product lists it from `agy models`); read its `data` with `agyModelsOfCatalog`. */
export const AGY_MODEL_CATALOG_QUERY =
  'query($runtimeKind:String){providerModelCatalogSnapshots(runtimeKind:$runtimeKind){llmModels{modelIdentifier}}}';
export const AGY_MODEL_CATALOG_VARIABLES = Object.freeze({ runtimeKind: 'antigravity_cli' });

/** The model identifiers in a catalog query's `data`. */
export const agyModelsOfCatalog = (data) => (data?.providerModelCatalogSnapshots ?? [])
  .flatMap((snapshot) => (snapshot?.llmModels ?? []).map((model) => String(model.modelIdentifier)));

/** The live model when `models` offers it; otherwise throws, naming the offered models and what to do. */
export const pickOfferedAgyModel = (models, model = AGY_LIVE_MODEL) => {
  if (!models.includes(model)) {
    throw new Error(`The live AGY model '${model}' is not offered by the installed agy (offered: ${models.join(', ') || 'none'}). ${AGY_MODEL_WHAT_TO_DO}`);
  }
  return model;
};
