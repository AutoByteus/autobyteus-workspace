/**
 * The model every live Antigravity (`agy`) test uses, and the two checks that keep a live AGY test honest (autobyteus-706).
 * A live AGY test is one that runs the real `agy` on the host login; scripted suites (`ANTIGRAVITY_CLI_COMMAND` set to a
 * fixture CLI) keep the fixture's own model list and do not use this.
 *
 * - `AGY_LIVE_MODEL`: `gemini-4-hydrogen-medium` (the fast executor tier that succeeded Gemini 3.8 Flash, retired from
 *   Antigravity on 2026-11-30), overridden by `AGY_E2E_MODEL` only. No model alias exists, so the override is the way out
 *   at the next retirement.
 * - `requireOfferedAgyModel(graphql?)`: before any run, the server's Antigravity catalog (what the product reads from
 *   `agy models`; without a server, the product's own reader of it) must offer the model; otherwise the test FAILS (never skips) and says what to do.
 * - `expectAgyLaunch(launch, label)`: a run, a Team member or a delegated copy must run on `antigravity_cli` with that
 *   model; otherwise the test fails with the launch's fallback (its layer, reason and detail). A delegated copy whose
 *   default is not offered falls back to another runtime (autobyteus-53/646) and would otherwise pass there unseen.
 *
 *   beforeAll: await requireOfferedAgyModel(graphql);
 *   create:    { runtimeKind: "antigravity_cli", llmModelIdentifier: AGY_LIVE_MODEL, ... }
 *   after:     expectAgyLaunch(await agentRunLaunch(graphql, runId), "the run");
 */

import { listAntigravityModels } from "../../../src/runtime-management/antigravity-cli-capability.js";

type Rec = Record<string, any>;
/** Any GraphQL call that returns the response's `data` and throws on errors. */
export type AgyGraphql = (query: string, variables?: Record<string, unknown>) => Promise<any>;
/** A launch as a run's resume config, a Team member's configuration or a run tree row carries it. */
export type AgyLaunch = Readonly<{ runtimeKind?: string | null; llmModelIdentifier?: string | null; source?: Rec | null }> | null | undefined;

export const AGY_RUNTIME_KIND = "antigravity_cli";
export const AGY_LIVE_MODEL = process.env.AGY_E2E_MODEL?.trim() || "gemini-4-hydrogen-medium";
const WHAT_TO_DO = "Run `agy models` and set AGY_E2E_MODEL to an offered model.";

/**
 * The models the installed `agy` offers now: the server's Antigravity catalog (the product lists it from `agy models`), or,
 * for a test with no server, the product's own reader of `agy models`.
 */
export const offeredAgyModels = async (graphql?: AgyGraphql): Promise<string[]> => {
  if (!graphql) return (await listAntigravityModels()).map((model) => model.id);
  const data = await graphql(`query($runtimeKind:String){providerModelCatalogSnapshots(runtimeKind:$runtimeKind){llmModels{modelIdentifier}}}`,
    { runtimeKind: AGY_RUNTIME_KIND });
  return ((data?.providerModelCatalogSnapshots ?? []) as Rec[])
    .flatMap((snapshot) => ((snapshot.llmModels ?? []) as Rec[]).map((model) => String(model.modelIdentifier)));
};

/** For a suite that already read the catalog (`models`): the shared model when offered, else a failure saying what to do. */
export const pickOfferedAgyModel = (models: readonly string[], model: string = AGY_LIVE_MODEL): string => {
  if (!models.includes(model)) {
    throw new Error(`The live AGY model '${model}' is not offered by the installed agy (offered: ${models.join(", ") || "none"}). ${WHAT_TO_DO}`);
  }
  return model;
};

/** Fails unless the installed `agy` offers `model`; returns it. Call before any live AGY run. */
export const requireOfferedAgyModel = async (graphql?: AgyGraphql, model: string = AGY_LIVE_MODEL): Promise<string> => {
  return pickOfferedAgyModel(await offeredAgyModels(graphql), model);
};

const describeFallbacks = (launch: AgyLaunch): string => {
  const fallbacks = ((launch?.source?.fallbacks ?? []) as Rec[]);
  if (fallbacks.length === 0) return "no fallback recorded";
  return fallbacks.map((fallback) => `${String(fallback.layer)} ${String(fallback.runtimeKind)} ${String(fallback.llmModelIdentifier)} was not used `
    + `(${String(fallback.reason)}${fallback.detail ? `: ${String(fallback.detail)}` : ""})`).join("; ");
};

/** Fails unless `launch` is `antigravity_cli` with `model`, naming what it runs on and why (its fallback). */
export const expectAgyLaunch = (launch: AgyLaunch, label: string, model: string = AGY_LIVE_MODEL): void => {
  if (launch?.runtimeKind === AGY_RUNTIME_KIND && launch.llmModelIdentifier === model) return;
  throw new Error(`${label} runs on ${String(launch?.runtimeKind ?? "nothing")} ${String(launch?.llmModelIdentifier ?? "")}, `
    + `not ${AGY_RUNTIME_KIND} ${model}: ${describeFallbacks(launch)}. ${WHAT_TO_DO}`);
};

/** A standalone agent run's launch, from its resume config. */
export const agentRunLaunch = async (graphql: AgyGraphql, runId: string): Promise<AgyLaunch> =>
  (await graphql(`query($runId:String!){getAgentRunResumeConfig(runId:$runId){metadataConfig{runtimeKind llmModelIdentifier}}}`,
    { runId }))?.getAgentRunResumeConfig?.metadataConfig ?? null;
