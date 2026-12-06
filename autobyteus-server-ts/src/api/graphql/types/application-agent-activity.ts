import { Arg, Field, ObjectType, Query, Resolver, registerEnumType } from "type-graphql";
import { getStudioApplicationAgentActivity } from "../studio-application-api-services.js";

export enum ApplicationAgentActivityStatusGraph {
  WORKING = "WORKING",
  DONE = "DONE",
  STOPPED = "STOPPED",
  FAILED = "FAILED",
}

export enum ApplicationAgentActivityRunKindGraph {
  AGENT = "AGENT",
  AGENT_TEAM = "AGENT_TEAM",
}

registerEnumType(ApplicationAgentActivityStatusGraph, { name: "ApplicationAgentActivityStatus" });
registerEnumType(ApplicationAgentActivityRunKindGraph, { name: "ApplicationAgentActivityRunKind" });

/** One agent or team run an application started (autobyteus-732, record E). */
@ObjectType()
export class ApplicationAgentActivityRow {
  @Field(() => String)
  runId!: string;

  @Field(() => ApplicationAgentActivityRunKindGraph)
  runKind!: ApplicationAgentActivityRunKindGraph;

  @Field(() => String)
  name!: string;

  @Field(() => String)
  request!: string;

  @Field(() => ApplicationAgentActivityStatusGraph)
  status!: ApplicationAgentActivityStatusGraph;

  @Field(() => String)
  lastActivityAt!: string;
}

@Resolver()
export class ApplicationAgentActivityResolver {
  @Query(() => [ApplicationAgentActivityRow])
  async applicationAgentActivity(
    @Arg("applicationId", () => String) applicationId: string,
  ): Promise<ApplicationAgentActivityRow[]> {
    return (await getStudioApplicationAgentActivity().listActivity(applicationId)).map((row) => ({
      ...row,
      runKind: row.runKind as ApplicationAgentActivityRunKindGraph,
      status: row.status as ApplicationAgentActivityStatusGraph,
    }));
  }
}
