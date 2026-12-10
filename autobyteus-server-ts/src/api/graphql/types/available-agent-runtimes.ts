import { GraphQLError } from "graphql";
import { GraphQLJSON } from "graphql-scalars";
import { Arg, Field, ObjectType, Query, Resolver } from "type-graphql";
import { PROCESS_FALLBACK_LAUNCH } from "../../../launch-preferences/launch-fallback-ports.js";
import { findAvailableAgentRuntimesService } from "../../../available-agent-runtimes/available-agent-runtimes-service.js";
import type { AvailableAgentRuntimesReport } from "../../../available-agent-runtimes/available-agent-runtimes-report.js";

/** A runtime and model to suggest (autobyteus-83 REQ-010). */
@ObjectType()
export class FallbackLaunchSuggestion {
  @Field(() => String) runtimeKind!: string;
  @Field(() => String) llmModelIdentifier!: string;
}

/**
 * Settings → Model Routing → "Agent runtimes now": this node's report, the same object `list_available_agent_runtimes`
 * returns. One JSON value, because `limits` and `models` are a list or a text ("not reported", "unknown: …"); the page
 * reads it exactly as the tool shows it. Each query reads the runtimes live.
 */
@Resolver()
export class AvailableAgentRuntimesResolver {
  @Query(() => GraphQLJSON)
  async availableAgentRuntimes(): Promise<AvailableAgentRuntimesReport> {
    const service = findAvailableAgentRuntimesService();
    if (!service) {
      throw new GraphQLError("Available agent runtimes are not available on this server.", {
        extensions: { code: "AVAILABLE_AGENT_RUNTIMES_UNAVAILABLE" },
      });
    }
    return service.read();
  }

  /**
   * Where a failed turn's agent could continue (the picker's suggested model, autobyteus-83 REQ-010): the node's fallback
   * choice among what is usable now (this agent's history, then the node's), never the launch that just failed; `null`
   * when nothing fits. It reads and changes nothing.
   */
  @Query(() => FallbackLaunchSuggestion, { nullable: true })
  async fallbackLaunchSuggestion(
    @Arg("agentDefinitionId", () => String) agentDefinitionId: string,
    @Arg("failedRuntimeKind", () => String) failedRuntimeKind: string,
    @Arg("failedLlmModelIdentifier", () => String) failedLlmModelIdentifier: string,
  ): Promise<FallbackLaunchSuggestion | null> {
    const chosen = await PROCESS_FALLBACK_LAUNCH.fallbackLaunch(agentDefinitionId.trim(), true,
      { runtimeKind: failedRuntimeKind.trim(), llmModelIdentifier: failedLlmModelIdentifier.trim() });
    return chosen ? { runtimeKind: chosen.runtimeKind, llmModelIdentifier: chosen.llmModelIdentifier } : null;
  }
}
