import { Arg, Int, Mutation, Resolver } from "type-graphql";
import { getOldWorkspaceSkillLinks } from "../../../agent-execution/backends/shared/old-workspace-skill-links.js";

@Resolver()
export class OldSkillLinksResolver {
  /**
   * The user's confirmation on a start that old skill links refused (`OLD_SKILL_LINKS`): removes the links offered to
   * that run, and answers how many. The client names only the run.
   */
  @Mutation(() => Int)
  replaceOldSkillLinks(@Arg("agentRunId", () => String) agentRunId: string): number {
    return getOldWorkspaceSkillLinks().replace(agentRunId);
  }
}
