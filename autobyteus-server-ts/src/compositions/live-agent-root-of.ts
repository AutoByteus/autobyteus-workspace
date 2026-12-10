import type { LiveAgentRoot } from "../agent-collaboration/execution/services/live-agent-roots.js";
import { presentAsNoticePostOptions } from "../agent-execution/input/post-as-notice.js";
import type { ResolvedRoot } from "./collaboration-root-resolver.js";

/**
 * A resolved root as a `LiveAgentRoot` (autobyteus-83 DS-007): the one translation per root kind between what the continuation
 * and Model Routing ask (switch an agent's runtime in place, post a notice to it) and each root's own API. An Org
 * container claims no unit agent (its units are roots of their own), so it is none.
 */
export const liveAgentRootOf = (resolved: ResolvedRoot): LiveAgentRoot | null => {
  switch (resolved.kind) {
    case "agent": {
      const root = resolved.root;
      return {
        switchAgentRuntime: (agentRunId, request) => root.switchAgentRuntime(agentRunId, request),
        postNotice: async (agentRunId, notice) => {
          if (agentRunId.trim() !== root.agentRunId) return { accepted: false, reason: "it is not this run's agent" };
          const posted = await root.postAgentUserMessage({ message: notice, postOptions: presentAsNoticePostOptions(notice) });
          if (posted.kind === "posted") return posted.post.accepted ? { accepted: true } : { accepted: false, reason: posted.post.message ?? posted.post.code ?? "not accepted" };
          return { accepted: false, reason: posted.kind === "refused" ? posted.refusal.message : posted.kind };
        },
      };
    }
    case "agent_team": {
      const root = resolved.root;
      return {
        switchAgentRuntime: (agentRunId, request) => root.switchAgentRuntime(agentRunId, request),
        postNotice: async (agentRunId, notice) => {
          const result = await root.executeAgentCommand(agentRunId, { kind: "post_message", message: notice, postOptions: presentAsNoticePostOptions(notice) });
          return result.accepted ? { accepted: true } : { accepted: false, reason: result.message ?? result.code ?? "not accepted" };
        },
      };
    }
    case "agent_org":
      return null;
  }
};
