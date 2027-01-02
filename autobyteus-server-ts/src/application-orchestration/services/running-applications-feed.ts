import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import { randomUUID } from "node:crypto";
import type { ApplicationEngineStatus } from "@autobyteus/application-sdk-contracts";
import type { ApplicationEngineController } from "../../application-engine/services/application-engine-controller.js";
import type { ApplicationStopMarks } from "../stores/application-stop-marks-store.js";
import type { ApplicationRunObserverService } from "./application-run-observer-service.js";

export type RunningApplicationState = "STARTING" | "RUNNING" | "STOPPING";

/** One running application of the node (record F, autobyteus-732). */
export type RunningApplication = Readonly<{
  applicationId: string;
  state: RunningApplicationState;
  /** The number of the app's bindings whose run is working (the same fact as Agent activity's WORKING). */
  workingAgentCount: number;
  /**
   * Changes when the app's Agent activity loses a row other than by a working change (a deleted binding, autobyteus-80
   * UC-002); 0 at each node start. A window re-reads the app's Agent activity when it changes.
   */
  agentActivityRevision: number;
}>;

/** `/ws/applications/running`, server → client, on connect and on every change. */
export type RunningApplicationsMessage = Readonly<{
  type: "RUNNING_APPLICATIONS";
  payload: Readonly<{
    applications: readonly RunningApplication[];
    /** The apps the user stopped (record C): a window closes a kept page only for an app in this list. */
    stoppedApplicationIds: readonly string[];
    /** Made once when this feed is built, at the node's start: a different ID means the node restarted (autobyteus-781). */
    nodeInstanceId: string;
    installedApplicationsRevision: number;
  }>;
}>;

const STATE_OF: Readonly<Partial<Record<ApplicationEngineStatus["state"], RunningApplicationState>>> = Object.freeze({
  preparing_storage: "STARTING",
  starting_worker: "STARTING",
  ready: "RUNNING",
  stopping: "STOPPING",
});

/** How a running application is listed; `null` when it does not run (stopped, or failed). The one meaning of "running". */
export const runningStateOf = (status: Pick<ApplicationEngineStatus, "state">): RunningApplicationState | null =>
  STATE_OF[status.state] ?? null;

/**
 * The node's running applications (DS-005): engine states (`stopped` and `failed` are not listed), each app's working
 * bindings and the user's stop marks, pushed whole to every connection when any of them changes. While application
 * storage is held (the folder migration not terminal), no app runs: the list is empty, the stop marks still go.
 */
export class RunningApplicationsFeed {
  private readonly listeners = new Set<(message: RunningApplicationsMessage) => void>();
  private lastSent: string | null = null;
  private readonly agentActivityRevisions = new Map<string, number>();
  private readonly nodeInstanceId = randomUUID();

  constructor(private readonly dependencies: Readonly<{
    catalog: Pick<ApplicationBundleService, "catalogRevision" | "onCatalogChanged">;
    controller: Pick<ApplicationEngineController, "listStatuses" | "onStatusChanged">;
    observer: Pick<ApplicationRunObserverService, "countWorkingBindings" | "onWorkingChanged">;
    stopMarks: Pick<ApplicationStopMarks, "list">;
    isStorageReady: () => boolean;
  }>) {
    // For the process's life: the controller drops its listeners when the platform stops.
    dependencies.catalog.onCatalogChanged(() => this.publishIfChanged());
    dependencies.controller.onStatusChanged(() => this.publishIfChanged());
    dependencies.observer.onWorkingChanged(() => this.publishIfChanged());
  }

  current(): RunningApplicationsMessage {
    const applications = this.dependencies.isStorageReady()
      ? this.dependencies.controller.listStatuses().flatMap((status): RunningApplication[] => {
        const state = runningStateOf(status);
        return state ? [Object.freeze({
          applicationId: status.applicationId,
          state,
          workingAgentCount: this.dependencies.observer.countWorkingBindings(status.applicationId),
          agentActivityRevision: this.agentActivityRevisions.get(status.applicationId) ?? 0,
        })] : [];
      }).sort((left, right) => left.applicationId.localeCompare(right.applicationId))
      : [];
    return Object.freeze({
      type: "RUNNING_APPLICATIONS",
      payload: Object.freeze({
        applications,
        installedApplicationsRevision: this.dependencies.catalog.catalogRevision(),
        stoppedApplicationIds: this.dependencies.stopMarks.list(),
        nodeInstanceId: this.nodeInstanceId,
      }),
    });
  }

  /** The app's Agent activity lost a row (its binding was deleted): its revision changes and the windows are told. */
  agentActivityChanged(applicationId: string): void {
    this.agentActivityRevisions.set(applicationId, (this.agentActivityRevisions.get(applicationId) ?? 0) + 1);
    this.publishIfChanged();
  }

  /** Sends the current message at once, then every changed one, until the returned function is called. */
  subscribe(listener: (message: RunningApplicationsMessage) => void): () => void {
    this.listeners.add(listener);
    listener(this.current());
    return () => { this.listeners.delete(listener); };
  }

  private publishIfChanged(): void {
    if (this.listeners.size === 0) {
      this.lastSent = null;
      return;
    }
    const message = this.current();
    const serialized = JSON.stringify(message);
    if (serialized === this.lastSent) return;
    this.lastSent = serialized;
    for (const listener of [...this.listeners]) {
      try {
        listener(message);
      } catch {
        // A failed connection does not stop the others.
      }
    }
  }
}
