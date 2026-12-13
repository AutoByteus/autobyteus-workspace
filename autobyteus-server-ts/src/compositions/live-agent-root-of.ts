import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { NoticePostOutcome } from "../agent-collaboration/execution/domain/agent-runtime-switch-request.js";
import type { AgentInputTarget } from "../agent-collaboration/execution/services/failed-turn-continuation.js";
import type { LiveAgentRoot } from "../agent-collaboration/execution/services/live-agent-roots.js";
import { presentAsNoticePostOptions } from "../agent-execution/input/post-as-notice.js";
import type { RootTeamRun } from "../agent-team-execution/domain/root-team-run.js";
import type { StandaloneAgentRunRoot } from "../standalone-agent-run-root/domain/standalone-agent-run-root.js";
import type { ResolvedRoot } from "./collaboration-root-resolver.js";

/** What a root does to one of its agents, the two things a notice and a switch need (private: `liveAgentRootOf` uses the switch, `agentInputTargetOf` both). */
type RootActions = Readonly<{
  switchAgentRuntime: LiveAgentRoot["switchAgentRuntime"];
  /** Posts `notice` (an input tagged `present_as_notice`) to the agent, in the root's own gate. */
  postNotice(agentRunId: string, notice: AgentInputUserMessage): Promise<NoticePostOutcome>;
}>;

export type LaunchChanged = (run: StandaloneAgentRunRoot["rootIdentity"]) => void;

/** The commit stands even if posting the continuation failed. Refusals leave the held rows alone. */
const switchReportingTo = (root: StandaloneAgentRunRoot | RootTeamRun, launchChanged: LaunchChanged): LiveAgentRoot["switchAgentRuntime"] =>
  async (agentRunId, request) => {
    const result = await root.switchAgentRuntime(agentRunId, request);
    if (result.kind === "switched" || result.kind === "switched_not_posted") launchChanged(root.rootIdentity);
    return result;
  };

/** A standalone agent root: switches its own agent in place and posts it a notice in the root's gate. */
const agentRootActions = (root: StandaloneAgentRunRoot, launchChanged: LaunchChanged): RootActions => ({
  switchAgentRuntime: switchReportingTo(root, launchChanged),
  postNotice: async (_agentRunId, notice) => {
    const posted = await root.postAgentUserMessage({ message: notice, postOptions: presentAsNoticePostOptions(notice) });
    if (posted.kind === "posted") return posted.post.accepted ? { accepted: true } : { accepted: false, reason: posted.post.message ?? posted.post.code ?? "not accepted" };
    return { accepted: false, reason: posted.kind === "refused" ? posted.refusal.message : posted.kind };
  },
});

/** A Team root: the same two things for one of its members, as the root's own commands. */
const teamRootActions = (root: RootTeamRun, launchChanged: LaunchChanged): RootActions => ({
  switchAgentRuntime: switchReportingTo(root, launchChanged),
  postNotice: async (agentRunId, notice) => {
    const result = await root.executeAgentCommand(agentRunId, { kind: "post_message", message: notice, postOptions: presentAsNoticePostOptions(notice) });
    return result.accepted ? { accepted: true } : { accepted: false, reason: result.message ?? result.code ?? "not accepted" };
  },
});

const switching = (actions: RootActions): LiveAgentRoot => ({ switchAgentRuntime: actions.switchAgentRuntime });

/**
 * A resolved root as a `LiveAgentRoot` (autobyteus-83 DS-007): Model Routing's way to switch an agent's runtime in place on
 * the root `LiveAgentRoots` found for an event of a live run. An Org container claims no unit agent (its units are roots of
 * their own), so it is none.
 */
export const liveAgentRootOf = (resolved: ResolvedRoot, launchChanged: LaunchChanged): LiveAgentRoot | null => {
  switch (resolved.kind) {
    case "agent": return switching(agentRootActions(resolved.root, launchChanged));
    case "agent_team": return switching(teamRootActions(resolved.root, launchChanged));
    case "agent_org": return null;
  }
};

/** Where an agent of a standalone run keeps its traces, from its stored location; `null` when the run has none. */
export type StandaloneMemoryDirs = (agentRunId: string) => Promise<string | null>;

/**
 * One agent of a root as the continuation acts on it (autobyteus-83 SR-014): the second use of this file's per-kind
 * translation, beside `liveAgentRootOf` (which uses only the switch). The root is the one the user's input restored
 * (a handler's admission, as for a message), so nothing is looked up again. `null` when the root does not hold the agent or
 * names no memory directory for it. An Org container hosts no agent of its own: its handler hands over the unit's root.
 * The folder is the stored one, which holds before the agent is ready: a standalone run's and an Org agent unit's (both are
 * `StandaloneAgentRunRoot`s) from the run's stored location, a Team member's from the root's placement.
 */
export const agentInputTargetOf = async (
  resolved: Extract<ResolvedRoot, { kind: "agent" | "agent_team" }>,
  agentRunId: string,
  standaloneMemoryDir: StandaloneMemoryDirs,
  launchChanged: LaunchChanged,
): Promise<AgentInputTarget | null> => {
  const id = agentRunId.trim();
  const memoryDir = resolved.kind === "agent_team" ? resolved.root.memberMemoryDirOf(id)
    : id === resolved.root.agentRunId ? await standaloneMemoryDir(id) : null;
  if (!memoryDir) return null;
  const actions = resolved.kind === "agent_team" ? teamRootActions(resolved.root, launchChanged) : agentRootActions(resolved.root, launchChanged);
  return { agentRunId: id, memoryDir,
    postNotice: (notice) => actions.postNotice(id, notice),
    switchAgentRuntime: (request) => actions.switchAgentRuntime(id, request) };
};
