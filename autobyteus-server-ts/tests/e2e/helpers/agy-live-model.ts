import { defaultAccount } from "../../helpers/runtime-account-fixtures.js";
/**
 * The model every live Antigravity (`agy`) test uses, and the two checks that keep a live AGY test honest (autobyteus-706).
 * A live AGY test is one that runs the real `agy` on the host login; scripted suites (`ANTIGRAVITY_CLI_COMMAND` set to a
 * fixture CLI) keep the fixture's own model list and do not use this.
 *
 * - `AGY_LIVE_MODEL`: `gemini-4-hydrogen-medium`, overridden by `AGY_E2E_MODEL` only. The default, the override and the
 *   offered-model check live in ONE place the web probes read too: `test-support/live-e2e/agy-live-model.mjs`
 *   (autobyteus-725 B3b).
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
import {
  AGY_LIVE_MODEL,
  AGY_MODEL_CATALOG_QUERY,
  AGY_MODEL_CATALOG_VARIABLES,
  AGY_MODEL_WHAT_TO_DO,
  agyModelsOfCatalog,
  pickOfferedAgyModel,
} from "../../../../test-support/live-e2e/agy-live-model.mjs";

export { AGY_LIVE_MODEL, pickOfferedAgyModel };

type Rec = Record<string, any>;
/** Any GraphQL call that returns the response's `data` and throws on errors. */
export type AgyGraphql = (query: string, variables?: Record<string, unknown>) => Promise<any>;
/** A launch as a run's resume config, a Team member's configuration or a run tree row carries it. */
export type AgyLaunch = Readonly<{ runtimeKind?: string | null; llmModelIdentifier?: string | null; source?: Rec | null }> | null | undefined;

export const AGY_RUNTIME_KIND = "antigravity_cli";

/**
 * The models the installed `agy` offers now: the server's Antigravity catalog (the product lists it from `agy models`), or,
 * for a test with no server, the product's own reader of `agy models`.
 */
export const offeredAgyModels = async (graphql?: AgyGraphql): Promise<string[]> => {
  if (!graphql) return (await listAntigravityModels({ account: defaultAccount })).map((model) => model.id);
  return agyModelsOfCatalog(await graphql(AGY_MODEL_CATALOG_QUERY, { ...AGY_MODEL_CATALOG_VARIABLES }));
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
    + `not ${AGY_RUNTIME_KIND} ${model}: ${describeFallbacks(launch)}. ${AGY_MODEL_WHAT_TO_DO}`);
};

/** A standalone agent run's launch, from its resume config. */
export const agentRunLaunch = async (graphql: AgyGraphql, runId: string): Promise<AgyLaunch> =>
  (await graphql(`query($runId:String!){getAgentRunResumeConfig(runId:$runId){metadataConfig{runtimeKind llmModelIdentifier}}}`,
    { runId }))?.getAgentRunResumeConfig?.metadataConfig ?? null;
