import { GraphQLError } from "graphql";
import { GraphQLJSON } from "graphql-scalars";
import { Arg, Int, Mutation, Query, Resolver } from "type-graphql";
import { readModelRouterLaunch } from "../../../model-routing/model-routing-settings.js";
import { findModelRouting, type ModelRouting } from "../../../model-routing/services/model-routing-binding.js";
import type { ModelRoutingStatus } from "../../../model-routing/services/model-router.js";
import type { RouterRequestPage } from "../../../model-routing/domain/router-request.js";

const routing = (): ModelRouting => {
  const found = findModelRouting();
  if (!found) {
    throw new GraphQLError("Model Routing is not available on this server.", { extensions: { code: "MODEL_ROUTING_UNAVAILABLE" } });
  }
  return found;
};

const invalid = (message: string): GraphQLError => new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });

@Resolver()
export class ModelRoutingResolver {
  @Query(() => GraphQLJSON)
  async modelRoutingStatus(): Promise<ModelRoutingStatus> {
    return routing().router.status();
  }

  @Query(() => GraphQLJSON)
  async modelRoutingRequests(
    @Arg("limit", () => Int) limit: number,
    @Arg("before", () => String, { nullable: true }) before?: string | null,
    @Arg("kind", () => String, { nullable: true }) kind?: string | null,
    @Arg("outcome", () => String, { nullable: true }) outcome?: string | null,
  ): Promise<RouterRequestPage> {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw invalid("limit must be 1-100.");
    if (kind != null && kind !== "start" && kind !== "usage_limit") throw invalid("Invalid request kind.");
    if (outcome != null && outcome !== "answered" && outcome !== "failed" && outcome !== "cancelled") {
      throw invalid("Invalid request outcome.");
    }
    return routing().requests.page({ before, limit, kind, outcome });
  }

  @Mutation(() => GraphQLJSON)
  async setModelRoutingEnabled(@Arg("enabled", () => Boolean) enabled: boolean): Promise<ModelRoutingStatus> {
    const current = routing();
    try { current.settings.setEnabled(enabled); } catch (error) { throw invalid(error instanceof Error ? error.message : String(error)); }
    return current.router.status();
  }

  @Mutation(() => GraphQLJSON)
  async setModelRoutingTimeLimit(@Arg("minutes", () => Int) minutes: number): Promise<ModelRoutingStatus> {
    const current = routing();
    try { current.settings.setTimeLimit(minutes); } catch (error) { throw invalid(error instanceof Error ? error.message : String(error)); }
    return current.router.status();
  }

  /** Auto-approve (contract § 3): a root-held run switches to the router's proposal by itself at a usage limit. */
  @Mutation(() => GraphQLJSON)
  async setModelRoutingAutoApprove(@Arg("enabled", () => Boolean) enabled: boolean): Promise<ModelRoutingStatus> {
    const current = routing();
    try { current.settings.setAutoApprove(enabled); } catch (error) { throw invalid(error instanceof Error ? error.message : String(error)); }
    return current.router.status();
  }

  @Mutation(() => GraphQLJSON)
  async setModelRouterLaunch(
    @Arg("runtimeKind", () => String) runtimeKind: string,
    @Arg("llmModelIdentifier", () => String) llmModelIdentifier: string,
    @Arg("llmConfig", () => GraphQLJSON, { nullable: true }) llmConfig?: Record<string, unknown> | null,
  ): Promise<ModelRoutingStatus> {
    const current = routing();
    try { await current.settings.setRouterLaunch({ runtimeKind, llmModelIdentifier, llmConfig: llmConfig ?? null }); }
    catch (error) { throw invalid(error instanceof Error ? error.message : String(error)); }
    return current.router.status();
  }

  /** "Talk to the router": the node's Model Router agent's run (created or restored), opened by its ID. */
  @Mutation(() => String)
  async openModelRouterAgent(): Promise<string> {
    const current = routing();
    const launch = readModelRouterLaunch();
    if (!launch) throw invalid("Choose the Model Router's runtime and model first.");
    return (await current.agent.ensureRun(launch)).runId;
  }
}
