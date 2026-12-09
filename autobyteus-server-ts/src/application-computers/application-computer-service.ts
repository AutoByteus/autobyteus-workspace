import type { ApplicationComputer } from "@autobyteus/application-sdk-contracts";
import type { ComputerManager } from "../computers/computer-manager.js";
import type { DesktopTarget } from "../desktop-streams/desktop-stream.js";
import type { ApplicationComputerRemoval } from "../application-orchestration/domain/application-computer-removal.js";

/** One application's ready computer's screen, for its page's desktop stream (DS-002). */
export type ApplicationComputerDesktop = Readonly<{
  target: DesktopTarget;
  /** Control input on the screen: that is use (739 DS-005). */
  noteControlInput: () => void;
}>;

/**
 * The application side of computers (autobyteus-752): every application-scoped computer operation. Page routes and the
 * backend's capability handler depend only on this; Stop, package removal and run deletion only on the removal port it
 * extends (SR-006). The application is always the caller's own (page path or host binding), never an input.
 */
export interface ApplicationComputerService extends ApplicationComputerRemoval {
  /** The application's computers while they start or are ready, oldest first. */
  list(applicationId: string): Promise<ApplicationComputer[]>;
  /** The application's ready computer's screen; `null`: unknown, not ready, removed or another application's. */
  desktopOf(applicationId: string, computerId: string): Promise<ApplicationComputerDesktop | null>;
  /** Removes one of the application's computers (`removed_by_application`); `COMPUTER_NOT_FOUND` for any other. */
  remove(applicationId: string, computerId: string): Promise<void>;
}

/** What each composition root gives the application runtime: Studio's computers, or none (the standalone host). */
export type ApplicationComputersHost =
  | Readonly<{ kind: "studio"; manager: ComputerManager }>
  | Readonly<{ kind: "standalone" }>;
