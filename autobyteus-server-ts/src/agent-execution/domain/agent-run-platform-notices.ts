import type { AgentRun } from "./agent-run.js";
import type {
  AgentRunInputPreface,
  AgentRunPreface,
  AgentRunPrefaceContext,
} from "./agent-run-input-preface.js";
import type { AgentRunActivationKind, AgentRunLifecycleObserver } from "./agent-run-lifecycle-observer.js";

/** A source of platform notices for a run's next external input, that also follows run lifetimes. */
export type AgentRunPlatformNoticeSource = Omit<AgentRunInputPreface, "takePrefaces"> & AgentRunLifecycleObserver & {
  takePreface(run: AgentRun, context: AgentRunPrefaceContext): Promise<AgentRunPreface | null>;
};

const logger = { warn: (...args: unknown[]) => console.warn(...args) };

/**
 * Ask each source once, in registration order. Settle each notice with the source that gave
 * it. All calls are guarded so one failing source never stops the input or the other notices.
 */
export class AgentRunPlatformNotices implements AgentRunInputPreface, AgentRunLifecycleObserver {
  private readonly sources: readonly AgentRunPlatformNoticeSource[];
  private readonly owners = new Map<string, AgentRunPlatformNoticeSource>();

  constructor(sources: readonly AgentRunPlatformNoticeSource[]) {
    this.sources = Object.freeze([...sources]);
  }

  async takePrefaces(run: AgentRun, context: AgentRunPrefaceContext): Promise<readonly AgentRunPreface[]> {
    const prefaces: AgentRunPreface[] = [];
    for (const source of this.sources) {
      try {
        const preface = await source.takePreface(run, context);
        if (!preface) continue;
        this.owners.set(preface.id, source);
        prefaces.push(preface);
      } catch (error) {
        logger.warn(`AGENT_RUN_PLATFORM_NOTICE_TAKE_FAILED:${run.runId}: ${String(error)}`);
      }
    }
    return prefaces;
  }

  prefaceDelivered(run: AgentRun, preface: AgentRunPreface, turnId: string | null): void {
    const source = this.release(preface);
    if (!source) return;
    try {
      source.prefaceDelivered(run, preface, turnId);
    } catch (error) {
      logger.warn(`AGENT_RUN_PLATFORM_NOTICE_SETTLE_FAILED:${run.runId}: ${String(error)}`);
    }
  }

  prefaceReturned(run: AgentRun, preface: AgentRunPreface): void {
    const source = this.release(preface);
    if (!source) return;
    try {
      source.prefaceReturned(run, preface);
    } catch (error) {
      logger.warn(`AGENT_RUN_PLATFORM_NOTICE_SETTLE_FAILED:${run.runId}: ${String(error)}`);
    }
  }

  runPublished(run: AgentRun, activationKind: AgentRunActivationKind): void {
    for (const source of this.sources) {
      try {
        source.runPublished(run, activationKind);
      } catch (error) {
        logger.warn(`AGENT_RUN_PLATFORM_NOTICE_OBSERVER_FAILED:${run.runId}: ${String(error)}`);
      }
    }
  }

  runReleased(run: AgentRun): void {
    for (const source of this.sources) {
      try {
        source.runReleased(run);
      } catch (error) {
        logger.warn(`AGENT_RUN_PLATFORM_NOTICE_OBSERVER_FAILED:${run.runId}: ${String(error)}`);
      }
    }
  }

  private release(preface: AgentRunPreface): AgentRunPlatformNoticeSource | null {
    const source = this.owners.get(preface.id) ?? null;
    this.owners.delete(preface.id);
    return source;
  }
}
