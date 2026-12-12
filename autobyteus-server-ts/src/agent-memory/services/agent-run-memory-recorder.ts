import type { AgentRun } from "../../agent-execution/domain/agent-run.js";
import { AgentRunEventType, isAgentRunEvent, type AgentRunEvent } from "../../agent-execution/domain/agent-run-event.js";
import { readTurnFailedPayload } from "../../agent-execution/domain/turn-failure-payload.js";
import type { AgentRunConfig } from "../../agent-execution/domain/agent-run-config.js";
import {
  isExternalProviderRuntimeKind,
  type RuntimeKind,
} from "../../runtime-management/runtime-kind-enum.js";
import { RuntimeMemoryEventAccumulator } from "./runtime-memory-event-accumulator.js";
import { ExternalRuntimeMemoryWriter } from "../store/external-runtime-memory-writer.js";

const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
};

type RecorderState = {
  /** Where the run's raw traces are. */
  memoryDir: string;
  /** An external runtime's recorder (every record), else a native run's (its failures only). */
  external: boolean;
  /** Writes what the run published into its traces: an external runtime's every record, a native run's failures only. */
  record: (event: AgentRunEvent) => void;
  queue: Promise<void>;
  unsubscribe: (() => void) | null;
  detached: boolean;
};

const noop = (): void => undefined;

/** Codex and Claude: the run's writer and accumulator, which record every event the run publishes. */
const externalRuntimeRecord = (runId: string, memoryDir: string): RecorderState["record"] => {
  const writer = new ExternalRuntimeMemoryWriter({ memoryDir });
  const accumulator = new RuntimeMemoryEventAccumulator({
    runId,
    writer,
    toolTraceLifecycleGroups: writer.readToolTraceLifecycleGroups(),
  });
  return (event) => accumulator.recordRunEvent(event);
};

/**
 * A native run (autobyteus-83 SR-009): its raw traces are written by the native runtime, and its failure's record is the
 * server's, since the fact (and its usage-limit classification, found afterwards) is decided here. The record is appended into
 * the native file, after the turn's records (the native runtime writes a call when it settles, before it reports the error
 * answer); a rewrite of the file reads it from disk and keeps it. The writer reads the file's sequence numbers, so it is
 * created at the first failure: attaching a run reads nothing.
 */
const nativeFailureRecord = (runId: string, memoryDir: string): RecorderState["record"] => {
  let writer: ExternalRuntimeMemoryWriter | null = null;
  return (event) => {
    if (event.eventType !== AgentRunEventType.TURN_FAILED) return;
    const failure = readTurnFailedPayload(event);
    if (!failure) {
      logger.warn(`[AgentRunMemoryRecorder] run '${runId}' published an invalid TURN_FAILED event; it is not stored.`);
      return;
    }
    writer ??= new ExternalRuntimeMemoryWriter({ memoryDir });
    writer.appendTurnFailure(failure, event.occurredAt);
  };
};

export class AgentRunMemoryRecorder {
  private readonly states = new Map<string, RecorderState>();
  private readonly warnedMissingMemoryDir = new Set<string>();

  attachToRun(run: AgentRun): () => void {
    if (!this.isRecordable(run.runId, run.runtimeKind, run.config)) {
      return noop;
    }
    const state = this.getOrCreateState(run.runId, run.runtimeKind, run.config);
    state.detached = false;
    state.unsubscribe?.();
    state.unsubscribe = run.subscribeToEvents((event) => {
      if (!isAgentRunEvent(event)) {
        return;
      }
      this.enqueue(run.runId, () => state.record(event));
    });
    return () => this.detachRun(run.runId);
  }

  /**
   * Resolves once every record enqueued for the run so far is written (autobyteus-461 SR-087). Asked from a run listener
   * subscribed after the recorder's, at a turn's `TURN_COMPLETED`, it covers every record of that turn: the recorder has
   * already enqueued them, the event's own included. A native run's own records are written by the native runtime when a
   * call settles, before its turn completes; the recorder writes only its failed turn's record (autobyteus-83 SR-009), and
   * that is in this queue too. A run that is not attached resolves at once.
   */
  whenPersisted(runId: string): Promise<void> {
    return this.states.get(runId)?.queue ?? Promise.resolve();
  }

  /** Where an attached run's raw traces are; null for a run that is not attached. */
  memoryDirOf(runId: string): string | null {
    return this.states.get(runId)?.memoryDir ?? null;
  }

  async waitForIdle(runId?: string | null): Promise<void> {
    if (runId) {
      await (this.states.get(runId)?.queue ?? Promise.resolve());
      return;
    }
    await Promise.all([...this.states.values()].map((state) => state.queue));
  }

  private detachRun(runId: string): void {
    const state = this.states.get(runId);
    if (!state) {
      return;
    }
    state.unsubscribe?.();
    state.unsubscribe = null;
    state.detached = true;
    void state.queue.finally(() => {
      const latest = this.states.get(runId);
      if (latest?.detached) {
        this.states.delete(runId);
      }
    });
  }

  private enqueue(runId: string, work: () => void | Promise<void>): void {
    const state = this.states.get(runId);
    if (!state) {
      return;
    }
    state.queue = state.queue
      .then(() => Promise.resolve(work()))
      .catch((error: unknown) => {
        logger.error(`[AgentRunMemoryRecorder] failed for run '${runId}': ${String(error)}`);
      });
  }

  private getOrCreateState(runId: string, runtimeKind: RuntimeKind, config: AgentRunConfig): RecorderState {
    const external = isExternalProviderRuntimeKind(runtimeKind);
    const existing = this.states.get(runId);
    // A run switched between a native and an external runtime keeps its queue but not the other kind's recorder.
    if (existing && existing.external === external && existing.memoryDir === config.memoryDir) {
      return existing;
    }
    const memoryDir = config.memoryDir;
    if (!memoryDir) {
      throw new Error("Cannot create memory recorder state without memoryDir.");
    }
    existing?.unsubscribe?.();
    const state: RecorderState = {
      memoryDir,
      external,
      record: external ? externalRuntimeRecord(runId, memoryDir) : nativeFailureRecord(runId, memoryDir),
      queue: existing?.queue ?? Promise.resolve(),
      unsubscribe: null,
      detached: false,
    };
    this.states.set(runId, state);
    return state;
  }

  /** An external runtime's records need the recorder; a native run's own records are written by the native runtime, its failure's is the recorder's. */
  private isRecordable(runId: string, runtimeKind: RuntimeKind, config: AgentRunConfig): boolean {
    if (config.memoryDir?.trim()) {
      return true;
    }
    if (!isExternalProviderRuntimeKind(runtimeKind)) {
      return false;
    }
    if (!this.warnedMissingMemoryDir.has(runId)) {
      this.warnedMissingMemoryDir.add(runId);
      logger.warn(
        `[AgentRunMemoryRecorder] skipping run '${runId}' because AgentRunConfig.memoryDir is missing.`,
      );
    }
    return false;
  }
}

let cachedAgentRunMemoryRecorder: AgentRunMemoryRecorder | null = null;

export const getAgentRunMemoryRecorder = (): AgentRunMemoryRecorder => {
  if (!cachedAgentRunMemoryRecorder) {
    cachedAgentRunMemoryRecorder = new AgentRunMemoryRecorder();
  }
  return cachedAgentRunMemoryRecorder;
};
