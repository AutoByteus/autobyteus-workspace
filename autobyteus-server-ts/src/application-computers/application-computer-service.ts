import type { ApplicationComputer } from "@autobyteus/application-sdk-contracts";
import type { ComputerManager } from "../computers/computer-manager.js";
import type { DesktopTarget } from "../desktop-streams/desktop-stream.js";

/** One application's ready computer's screen, for its page's desktop stream (DS-002). */
export type ApplicationComputerDesktop = Readonly<{
  target: DesktopTarget;
  /** Control input on the screen: that is use (739 DS-005). */
  noteControlInput: () => void;
}>;

/** Why all of an application's computers go: it was stopped (reported), or its package was removed (not reported). */
export type ApplicationComputersRemovalReason = "application_stopped" | "application_removed";

/** A computer that could not be removed; `computerId: null`: the application's computers could not be listed. */
export type ApplicationComputerRemovalFailure = Readonly<{ computerId: string | null; error: unknown }>;

/**
 * The application side of computers (autobyteus-752): every application-scoped computer operation. Page routes, the
 * backend's capability handler, Stop and package removal depend only on this; the application is always the caller's
 * own (page path or host binding), never an input.
 */
export interface ApplicationComputerService {
  /** The application's computers while they start or are ready, oldest first. */
  list(applicationId: string): Promise<ApplicationComputer[]>;
  /** The application's ready computer's screen; `null`: unknown, not ready, removed or another application's. */
  desktopOf(applicationId: string, computerId: string): Promise<ApplicationComputerDesktop | null>;
  /** Removes one of the application's computers (`removed_by_application`); `COMPUTER_NOT_FOUND` for any other. */
  remove(applicationId: string, computerId: string): Promise<void>;
  /** Removes all of the application's computers; never throws, returns the ones that could not be removed. */
  removeAll(applicationId: string, reason: ApplicationComputersRemovalReason): Promise<readonly ApplicationComputerRemovalFailure[]>;
  /**
   * Removes the computers one binding's runs created (`run_deleted`, not reported; SR-004), for the backend's deletion
   * of that binding before its lookup rows go; never throws, returns the ones that could not be removed.
   */
  removeBindingComputers(applicationId: string, bindingId: string): Promise<readonly ApplicationComputerRemovalFailure[]>;
}

/** What each composition root gives the application runtime: Studio's computers, or none (the standalone host). */
export type ApplicationComputersHost =
  | Readonly<{ kind: "studio"; manager: ComputerManager }>
  | Readonly<{ kind: "standalone" }>;
