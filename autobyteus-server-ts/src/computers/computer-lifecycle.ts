import type { ComputerOwner } from "./computer-records-store.js";

/** One computer of this node while it starts or is ready (any other state is not listed): what `ComputerManager` announces. */
export type ComputerSummary = Readonly<{
  computerId: string;
  state: "starting" | "ready";
  /** `autobyteus`: a computer with AutoByteus (its own node); `plain`: a desktop only. */
  kind: "plain" | "autobyteus";
  /** A run's temporary computer (for a team, the member's run), or the user's kept one (never an application's). */
  owner: ComputerOwner;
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
  | "application_removed" | "run_deleted" | "start_failed"
  // autobyteus-808: the user closed a temporary computer of his own run (an application's is never closed by the user).
  | "closed_by_user";

/** Why a kept computer stopped (it is never removed by a stop): logged only, never announced. */
export type ComputerStopReason = "user" | "idle" | "engine_stopped" | "node_restarted";

/**
 * What `ComputerManager` announces (autobyteus-752, AR-001): `ready` when a computer's record became `ready`, and
 * `removed` only for a computer whose `ready` was announced (its record was `ready` when its removal was claimed).
 */
export type ComputerLifecycleEvent =
  | Readonly<{ type: "ready"; computer: ComputerSummary }>
  | Readonly<{ type: "removed"; computer: ComputerSummary; reason: ComputerRemovalReason }>;

/** Called in the manager's serialized step; must return at once and never throw (the manager logs a throw). */
export type ComputerLifecycleListener = (event: ComputerLifecycleEvent) => void;
