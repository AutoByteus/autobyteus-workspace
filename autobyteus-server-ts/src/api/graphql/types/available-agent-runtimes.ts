import { GraphQLError } from "graphql";
import { GraphQLJSON } from "graphql-scalars";
import { Query, Resolver } from "type-graphql";
import { findAvailableAgentRuntimesService } from "../../../available-agent-runtimes/available-agent-runtimes-service.js";
import type { AvailableAgentRuntimesReport } from "../../../available-agent-runtimes/available-agent-runtimes-report.js";

/** Live node report for Settings and failed-turn cards. Only the UI gets the reset's account selector. */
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
}
