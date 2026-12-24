import { setTimeout as delay } from "node:timers/promises";
import type { RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import { rootExecutionIdentityKey } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import type { BusyRunEntry } from "./busy-run-record.js";
import type { PreviousSession, RestartResumer } from "./restart-resumer.js";
import type { RunningRunRestorer } from "./running-run-restorer.js";

/** How often a share that runs wait for is asked whether it can be used. */
const ASK_EVERY_MS = 5_000;

export type RunsBackDependencies = Readonly<{
  /** The folders a run's agents work in; none when they cannot be read (the check before the start still guards it). */
  foldersOf(root: RootExecutionIdentity): Promise<readonly string[]>;
  /** Whether a run could work in a folder now; `outside` when the folder is in no share. */
  availability(folder: string): Promise<Readonly<{ state: "outside" | "usable" | "coming" | "away" }>>;
  resumer: Pick<RestartResumer, "resumeAfterRestart">;
  restorer: Pick<RunningRunRestorer, "pending" | "restore" | "leave">;
  askEveryMs?: number;
}>;

/** The runs of one set of shared folders, and what is to be done with them. */
type Group = { folders: readonly string[]; entries: BusyRunEntry[]; running: RootExecutionIdentity[] };

/**
 * When the runs of the previous session come back (autobyteus-834). Runs whose folders are in no file share come back at
 * once; the others wait until every share they work in can be used, as long as the node runs. For each group the woken
 * runs go first and then the idle ones (`RestartResumer`, then `RunningRunRestorer`), so a reminder is not lost. A share
 * that is no longer known ends the wait: its runs are left as stopped, with their reminder for their next message.
 */
export class RunsBackAfterRestart {
  private readonly ending = new AbortController();

  constructor(private readonly deps: RunsBackDependencies) {}

  /** Never throws. Resolves when every run has come back, was left, or the node ends. */
  async run(previous: PreviousSession | null): Promise<void> {
    try {
      const groups = await this.groups(previous?.updateEntries ?? [], this.deps.restorer.pending());
      await Promise.all(groups.map((group) => this.bringBack(group)));
    } catch (error) {
      console.warn(`Runs after the restart: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /** The node ends: the waits end. Runs still waiting stay in the running-run record and keep their reminders. */
  stop(): void {
    this.ending.abort();
  }

  private async groups(entries: readonly BusyRunEntry[], running: readonly RootExecutionIdentity[]): Promise<Group[]> {
    const groups = new Map<string, Group>();
    const known = new Map<string, Promise<readonly string[]>>();
    const groupOf = async (root: RootExecutionIdentity): Promise<Group> => {
      const key = rootExecutionIdentityKey(root);
      let shared = known.get(key);
      if (!shared) {
        shared = this.sharedFoldersOf(root);
        known.set(key, shared);
      }
      const folders = await shared;
      const groupKey = JSON.stringify(folders);
      let group = groups.get(groupKey);
      if (!group) {
        group = { folders, entries: [], running: [] };
        groups.set(groupKey, group);
      }
      return group;
    };
    for (const entry of entries) (await groupOf(entry.root)).entries.push(entry);
    for (const root of running) (await groupOf(root)).running.push(root);
    return [...groups.values()];
  }

  private async sharedFoldersOf(root: RootExecutionIdentity): Promise<readonly string[]> {
    const folders = [...new Set(await this.deps.foldersOf(root))].sort();
    const states = await Promise.all(folders.map(async (folder) => (await this.deps.availability(folder)).state));
    return folders.filter((_, index) => states[index] !== "outside");
  }

  private async bringBack({ folders, entries, running }: Group): Promise<void> {
    const found = folders.length ? await this.waitFor(folders) : "usable";
    if (found === "ended") return;
    if (found === "gone") {
      this.deps.restorer.leave(running, "its folder is no longer shared");
      return;
    }
    if (entries.length) await this.deps.resumer.resumeAfterRestart({ recorded: entries.length, updateEntries: entries });
    if (running.length) await this.deps.restorer.restore(running);
  }

  private async waitFor(folders: readonly string[]): Promise<"usable" | "gone" | "ended"> {
    let told = false;
    while (!this.ending.signal.aborted) {
      const states = await Promise.all(folders.map(async (folder) => (await this.deps.availability(folder)).state));
      if (states.includes("outside")) return "gone";
      if (states.every((state) => state === "usable")) return "usable";
      if (!told) console.info("Runs after the restart: some wait until their shared folder can be used.");
      told = true;
      await delay(this.deps.askEveryMs ?? ASK_EVERY_MS, undefined, { signal: this.ending.signal }).catch(() => undefined);
    }
    return "ended";
  }
}
