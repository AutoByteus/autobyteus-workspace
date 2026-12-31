import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  createRootExecutionIdentity,
  rootExecutionIdentityKey,
  type RootExecutionIdentity,
} from "../agent-collaboration/execution/domain/root-execution-identity.js";
import type { AgentRun } from "../agent-execution/domain/agent-run.js";
import { AgentRunEventType } from "../agent-execution/domain/agent-run-event.js";
import type { AgentRunPlatformNoticeSource } from "../agent-execution/domain/agent-run-platform-notices.js";
import { atomicWriteJsonFile } from "../run-history/store/atomic-json-file-writer.js";
import { parseUserActionRequest, type UserActionRequest } from "@autobyteus/agent-presentation-contracts";

export type OpenUserActionRequest = Readonly<{
  requestId: string;
  agentRunId: string;
  run: RootExecutionIdentity;
  request: UserActionRequest;
}>;

const DIRECTORY = "user-action-requests";
const FILE_NAME = "open-requests.json";

const failureCodeOf = (error: unknown): string =>
  (error as NodeJS.ErrnoException)?.code ?? (error instanceof Error ? error.name : "UNKNOWN");

const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value : null;

/** A stored entry, or `null` when one of its four fields is not valid; anything else in it is ignored. */
const storedRequestOf = (value: unknown): OpenUserActionRequest | null => {
  const entry = value as Record<string, unknown> | null;
  if (!entry || typeof entry !== "object") return null;
  const requestId = text(entry.requestId);
  const agentRunId = text(entry.agentRunId);

  const run = entry.run as Record<string, unknown> | null | undefined;
  if (!requestId || !/^ua_[a-f0-9]{10}$/.test(requestId) || !agentRunId || !run || typeof run !== "object") return null;
  try {
    return Object.freeze({ requestId, agentRunId, request: parseUserActionRequest(entry.request), run: createRootExecutionIdentity({
      rootSubjectKind: run.rootSubjectKind as RootExecutionIdentity["rootSubjectKind"], rootRunId: run.rootRunId as string,
    }) });
  } catch {
    return null;
  }
};

/**
 * The node's open requests that agents made of the user (`request_user_action`), and the one place that says when one is
 * asked, answered and gone. It follows the live runs as a run-lifecycle observer in the notice slots and hands over no
 * notice. Only a person's input (`USER_MESSAGE`) in the asking agent's run answers; putting a run away removes its
 * requests. They are stored in `<appDataDir>/user-action-requests/open-requests.json`, so they survive a restart.
 */
export class UserActionRequests implements AgentRunPlatformNoticeSource {
  /** Replaced on every change, never mutated: each queued write keeps the list it was asked to write. */
  private requests: readonly OpenUserActionRequest[] = [];
  private readonly runs = new Map<string, Readonly<{ run: AgentRun; off: () => void }>>();
  private readonly changeListeners = new Set<() => void>();
  private readonly queuedAtAsk = new Map<string, Set<string>>();
  // Serialize changes to the set, not just file writes: two agents can ask during the same write.
  private pending = Promise.resolve();

  private constructor(private readonly filePath: string) {}

  /** Reads the stored requests once. No file means nobody waits; an unreadable one is empty, with a warning. */
  static async load(appDataDir: string): Promise<UserActionRequests> {
    const requests = new UserActionRequests(path.join(appDataDir, DIRECTORY, FILE_NAME));
    requests.requests = await requests.read();
    return requests;
  }

  takePreface(): Promise<null> { return Promise.resolve(null); }
  prefaceDelivered(): void { /* hands over no notice */ }
  prefaceReturned(): void { /* hands over no notice */ }

  runPublished(run: AgentRun): void {
    this.runs.get(run.runId)?.off();
    this.runs.set(run.runId, { run, off: run.subscribeToEvents((event) => {
      if (event.eventType === AgentRunEventType.USER_MESSAGE) {
        void this.remove(open => open.agentRunId === run.runId &&
          !this.queuedAtAsk.get(run.runId)?.has(String(event.payload.message_id)));
      }
    }) });
  }

  /** A released run stops being followed; its requests stay. A later run of the same ID keeps its own following. */
  runReleased(run: AgentRun): void {
    const followed = this.runs.get(run.runId);
    if (followed?.run !== run) return;
    followed.off();
    this.runs.delete(run.runId);
  }

  /** Records a live agent's request and returns at once; refused when the run is not live or the request is not stored. */
  async ask(agentRunId: string, request: UserActionRequest): Promise<{ requestId: string; replaced: boolean }> {
    const run = this.runs.get(agentRunId)?.run;
    const root = run?.config.memberExecutionContext?.identity.root;
    if (!run || !root || run.config.applicationExecutionContext) {
      throw new Error("The user can't be asked from here. Say in your reply what you need.");
    }
    const queued = new Set(run.getInputStateSnapshot().entries.flatMap(entry =>
      entry.sender_type === "user" && entry.state === "queued" && entry.message_id ? [entry.message_id] : []));
    const requestId = `ua_${randomBytes(5).toString("hex")}`;
    const open = Object.freeze({ requestId, agentRunId, run: root, request });
    let replaced = false;
    await this.change(async () => {
      replaced = this.openRequestOf(agentRunId) !== null;
      const requests = [...this.requests.filter(other => other.agentRunId !== agentRunId), open];
      try {
        await atomicWriteJsonFile(this.filePath, { requests });
      } catch (error) {
        console.warn(`Request '${requestId}' of '${agentRunId}' was not stored: ${failureCodeOf(error)}`);
        throw new Error("The request could not be stored, so the user was not asked.");
      }
      this.requests = requests;
      this.queuedAtAsk.set(agentRunId, queued);
      this.tellChanged();
    });
    return { requestId, replaced };
  }

  openRequestOf(agentRunId: string): UserActionRequest | null {
    return this.requests.find(entry => entry.agentRunId === agentRunId)?.request ?? null;
  }

  open(): readonly OpenUserActionRequest[] {
    return this.requests;
  }

  /** One change for all the runs a committed archive or delete put away. */
  runsPutAway(runs: readonly RootExecutionIdentity[]): Promise<void> {
    const gone = new Set(runs.map(rootExecutionIdentityKey));
    return this.remove(request => gone.has(rootExecutionIdentityKey(request.run)));
  }

  /** Told after every change of the open requests. */
  onChange(listener: () => void): () => void {
    this.changeListeners.add(listener);
    return () => { this.changeListeners.delete(listener); };
  }

  private change(apply: () => Promise<void>): Promise<void> {
    const result = this.pending.then(apply);
    this.pending = result.catch(() => undefined);
    return result;
  }

  private remove(isGone: (request: OpenUserActionRequest) => boolean): Promise<void> {
    return this.change(async () => {
      const gone = this.requests.filter(isGone);
      if (!gone.length) return;
      this.requests = this.requests.filter(request => !gone.includes(request));
      for (const request of gone) this.queuedAtAsk.delete(request.agentRunId);
      this.tellChanged();
      try {
        await atomicWriteJsonFile(this.filePath, { requests: this.requests });
      } catch (error) {
        console.warn(`Requests of ${gone.map(r => r.agentRunId).join(", ")} could not be removed from disk: ${failureCodeOf(error)}`);
      }
    });
  }

  private tellChanged(): void {
    for (const listener of [...this.changeListeners]) {
      try { listener(); }
      catch (error) { console.warn(`A change of the user action requests was not told: ${failureCodeOf(error)}`); }
    }
  }

  private async read(): Promise<readonly OpenUserActionRequest[]> {
    const unreadable = (reason: string): readonly OpenUserActionRequest[] => {
      console.warn(`The open user action requests could not be read, so none are shown: ${reason}`);
      return [];
    };
    let stored: unknown;
    try {
      stored = JSON.parse(await fs.readFile(this.filePath, "utf-8"));
    } catch (error) {
      return failureCodeOf(error) === "ENOENT" ? [] : unreadable(failureCodeOf(error));
    }
    const entries = (stored as { requests?: unknown } | null)?.requests;
    if (!Array.isArray(entries)) return unreadable("the file has no list of requests");
    return entries.flatMap((entry, index) => {
      const valid = storedRequestOf(entry);
      if (!valid) console.warn(`Ignoring invalid user action request at index ${index} (run ${text(entry?.agentRunId) ?? "unknown"}).`);
      return valid ?? [];
    });
  }
}
