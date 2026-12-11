/** One computer of this node while it starts or is ready (a `removing` one is not listed): `ComputerManager`'s one projection. */
export type ComputerSummary = Readonly<{
  computerId: string;
  state: "starting" | "ready";
  /** `autobyteus`: a computer with AutoByteus (its own node); `plain`: a desktop only. */
  kind: "plain" | "autobyteus";
  /** The run that created it (for a team, the member's run). */
  createdByRunId: string;
  createdAt: string;
}>;

/**
 * Why a computer was removed. The first six are reported to applications (`computer_engine_stopped`, autobyteus-770: the
 * Computer Engine's extension was turned off, updated or removed while it ran); `application_removed` (its application's
 * package was removed: nobody receives the event), `run_deleted` (the backend deleted the run that created it,
 * autobyteus-752 SR-004) and `start_failed` (it never was ready) are not.
 */
export type ComputerRemovalReason =
  | "destroyed_by_agent" | "idle" | "removed_by_application" | "application_stopped" | "node_restarted" | "computer_engine_stopped"
  | "application_removed" | "run_deleted" | "start_failed";

/**
 * What `ComputerManager` announces (autobyteus-752, AR-001): `ready` when a computer's record became `ready`, and
 * `removed` only for a computer whose `ready` was announced (its record was `ready` when its removal was claimed).
 */
export type ComputerLifecycleEvent =
  | Readonly<{ type: "ready"; computer: ComputerSummary }>
  | Readonly<{ type: "removed"; computer: ComputerSummary; reason: ComputerRemovalReason }>;

/** Called in the manager's serialized step; must return at once and never throw (the manager logs a throw). */
export type ComputerLifecycleListener = (event: ComputerLifecycleEvent) => void;
