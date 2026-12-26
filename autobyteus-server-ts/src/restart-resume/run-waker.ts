import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { AgentOperationResult } from "../agent-execution/domain/agent-operation-result.js";
import type { AgentRunManager } from "../agent-execution/services/agent-run-manager.js";
import type { AgentRunInputOptions } from "../agent-execution/input/agent-run-input-contract.js";
import type { RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import { rootExecutionIdentityKey } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import type { DelegationIndex } from "../agent-collaboration/delegation/delegation-index.js";
import { runReferenceOf } from "../agent-collaboration/execution/task/task-execution-resource-port.js";
import type { CollaborationRunPlace } from "../agent-collaboration/execution/services/active-collaboration-root-directory.js";
import type { CollaborationRootResolver } from "../compositions/collaboration-root-resolver.js";
import type { StandaloneAgentRunRoot } from "../standalone-agent-run-root/domain/standalone-agent-run-root.js";
import { createConcurrencyLimiter } from "./concurrency-limiter.js";
import type { RootWakeRule } from "./root-wake-rule.js";

/** At most this many wake posts run at once on the node (DEC-002 of autobyteus-285). */
export const WAKE_CONCURRENCY = 3;

/** One stopped run to wake: its root's own agent (`host`) or a member of its root. */
export type WakeTarget = Readonly<{
  root: RootExecutionIdentity; agentRunId: string; place: CollaborationRunPlace;
  /**
   * The Org run that holds `root`, a unit. A unit has no history row of its own, so the Org's says whether it may be
   * woken; and it runs in its Org, which is opened first.
   */
  org?: RootExecutionIdentity;
}>;

/** One run's notice, held while it is posted. */
export type ClaimedWakeNotice = Readonly<{
  /** `continued`: the runs this run delegated to that were woken and are working. */
  message(continued: readonly string[]): AgentInputUserMessage;
  /** `true`: the run accepted the notice; `false`: it did not. */
  settle(delivered: boolean): void;
}>;

/** The notices of one reason to wake runs. */
export type WakeNotices<T extends WakeTarget = WakeTarget> = Readonly<{
  /** `null`: this run is not to be told any more. */
  claim(target: T): Promise<ClaimedWakeNotice | null>;
  /** Why a run is skipped, as the log says it: nothing left to claim, or input reached it first. */
  skipReasons: Readonly<{ unclaimed: string; notFirst: string }>;
}>;

export type WakeOutcome = Readonly<{ kind: "resumed"; displayName: string } | { kind: "skipped" } | { kind: "failed" }>;

/**
 * Wakes stopped runs: starts each with a platform notice as its first input (autobyteus-448, taken out of the restart
 * resumer by autobyteus-959). It does not know why they are woken: the caller names the runs and brings their notices.
 * Runs are woken bottom-up along `delegatedFrom` (a delegated run before the run that delegated to it, autobyteus-461
 * DS-9), at most 3 posts at a time on the node. Each is skipped when it is live, its Task is closed or its root must not
 * be woken; else its root is restored without posting (a unit's Org before the unit), checked again, and its claimed
 * notice is posted as an input the run admits only as its first (input that reached it first stands). Every failure is
 * logged; one run's failure holds up no other.
 */
export class RunWaker {
  private readonly limit: <T>(work: () => Promise<T>) => Promise<T>;

  constructor(private readonly dependencies: Readonly<{
    liveRuns: Pick<AgentRunManager, "getActiveRun">;
    rootRule: Pick<RootWakeRule, "refusal" | "historyRefusal">;
    rootResolver: CollaborationRootResolver;
    /** Who delegated to whom (the Task entries); `null` when the Task records are not loaded (nothing is related). */
    tree: Pick<DelegationIndex, "parentOf">;
    concurrency?: number;
  }>) {
    this.limit = createConcurrencyLimiter(dependencies.concurrency ?? WAKE_CONCURRENCY);
  }

  /** `label` names the reason in the log lines. Outcomes come in no particular order. */
  async wake<T extends WakeTarget>(targets: readonly T[], notices: WakeNotices<T>, label: string): Promise<readonly WakeOutcome[]> {
    const tree = this.dependencies.tree;
    const parentKeyOf = (root: RootExecutionIdentity): string | null => {
      const reference = runReferenceOf(root);
      const parent = reference ? tree.parentOf(reference) : null;
      return parent ? rootExecutionIdentityKey(parent.delegatingRun) : null;
    };
    const byRoot = new Map<string, T[]>();
    for (const target of targets) {
      const key = rootExecutionIdentityKey(target.root);
      byRoot.set(key, [...(byRoot.get(key) ?? []), target]);
    }
    // Depth along `delegatedFrom` among the roots to wake: a delegated run is deeper than its delegator.
    const depth = new Map<string, number>();
    const depthOf = (key: string, root: RootExecutionIdentity, seen = new Set<string>()): number => {
      const known = depth.get(key);
      if (known !== undefined) return known;
      const parentKey = parentKeyOf(root);
      const parentRoot = parentKey && !seen.has(parentKey) ? byRoot.get(parentKey)?.[0]?.root : undefined;
      const value = parentKey && parentRoot ? 1 + depthOf(parentKey, parentRoot, new Set([...seen, key])) : 0;
      depth.set(key, value);
      return value;
    };
    for (const [key, rootTargets] of byRoot) depthOf(key, rootTargets[0]!.root);
    // The woken runs, by the run that delegated to them, for that run's notice.
    const wokenBy = new Map<string, string[]>();
    const outcomes: WakeOutcome[] = [];
    for (const level of [...new Set(depth.values())].sort((a, b) => b - a)) {
      const roots = [...byRoot.entries()].filter(([key]) => depth.get(key) === level);
      const results = await Promise.all(roots.map(async ([key, rootTargets]) => {
        const continued = wokenBy.get(key) ?? [];
        const done = await Promise.all(rootTargets.map((target) => this.limit(() => this.wakeOne(target, continued, notices, label))));
        const parentKey = parentKeyOf(rootTargets[0]!.root);
        const names = done.flatMap((outcome) => outcome.kind === "resumed" ? [outcome.displayName] : []);
        if (parentKey && names.length) wokenBy.set(parentKey, [...(wokenBy.get(parentKey) ?? []), ...names]);
        return done;
      }));
      outcomes.push(...results.flat());
    }
    return outcomes;
  }

  private async wakeOne<T extends WakeTarget>(target: T, continued: readonly string[], notices: WakeNotices<T>, label: string): Promise<WakeOutcome> {
    const run = `${target.place} run '${target.agentRunId}' of ${target.root.rootSubjectKind} '${target.root.rootRunId}'`;
    const skipped = (reason: string): WakeOutcome => {
      console.info(`${label} skipped ${run}: ${reason}`);
      return { kind: "skipped" };
    };
    const failed = (reason: string): WakeOutcome => {
      console.warn(`${label} could not resume ${run}: ${reason}`);
      return { kind: "failed" };
    };
    let claim: ClaimedWakeNotice | null = null;
    try {
      // A cheap pre-filter before restoring; the guards are the re-check after the restore and the first-input rule.
      if (this.dependencies.liveRuns.getActiveRun(target.agentRunId)) return skipped("it is already live (it received new input)");
      const historyRoot = target.org ?? target.root;
      const before = await this.dependencies.rootRule.refusal(target.root, historyRoot);
      if (before) return skipped(before);
      // A unit runs in its Org: restored alone it would run where the node does not show the Org as running.
      if (target.org && !await this.dependencies.rootResolver.resolveOrRestore(target.org)) {
        return failed("its Org is not on this node");
      }
      const resolved = await this.dependencies.rootResolver.resolveOrRestore(target.root);
      if (!resolved) return failed("its root is not on this node");
      if (target.place === "host" && resolved.kind !== "agent") return failed("its root is not a standalone root");
      // Restore without posting: the run's agent is made ready now; a member starts on the notice itself.
      const readyAgent = target.place === "host" && resolved.kind === "agent" ? await resolved.root.ensureAgentReady() : null;
      const after = await this.dependencies.rootRule.historyRefusal(historyRoot);
      if (after) return skipped(`${after} (after the restore)`);
      // Told exactly once: whatever told the run first left nothing to claim.
      claim = await notices.claim(target);
      if (!claim) return skipped(notices.skipReasons.unclaimed);
      const message = claim.message(continued);
      const postOptions: AgentRunInputOptions = {
        onlyAsFirstInput: true,
      };
      // A standalone root has one agent, its own; a Team or Org root posts to its member.
      const result = resolved.kind === "agent"
        ? readyAgent ? postedResult(await resolved.root.postAgentUserMessage({ message, postOptions }))
          : { accepted: false as const, code: "RUN_NOT_FOUND", message: `AgentRun '${target.agentRunId}' is not this Agent run's agent.` }
        : await resolved.root.executeAgentCommand(target.agentRunId, { kind: "post_message", message, postOptions });
      if (result.accepted) {
        claim.settle(true);
        console.info(`${label} resumed ${run}`);
        return { kind: "resumed", displayName: result.displayName ? `${result.displayName} (${target.agentRunId})` : target.agentRunId };
      }
      claim.settle(false);
      if (result.code === "AGENT_RUN_INPUT_NOT_FIRST") return skipped(notices.skipReasons.notFirst);
      return failed(result.message ?? result.code ?? "not accepted");
    } catch (error) {
      claim?.settle(false);
      return failed(String(error));
    }
  }
}

/** An agent post's outcome as an operation result; a mention admission does not apply to the notice. */
const postedResult = (posted: Awaited<ReturnType<StandaloneAgentRunRoot["postAgentUserMessage"]>>): AgentOperationResult =>
  posted.kind === "posted" ? posted.post
    : { accepted: false, code: "WAKE_NOTICE_NOT_POSTED", message: posted.kind === "admission_failed" ? posted.message : posted.kind };
