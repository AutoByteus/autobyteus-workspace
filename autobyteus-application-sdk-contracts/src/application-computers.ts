/**
 * Computers for applications (autobyteus-752): the computers an application's agents created, as its page and its
 * backend see them, the events its backend receives about them, and the one error both sides get.
 */

/** One of an application's computers while it starts or is ready (a computer being removed is not listed). */
export type ApplicationComputer = {
  /** The computer (`cmp_…`). */
  computerId: string;
  /** Show the screen of a `ready` computer only. */
  state: "starting" | "ready";
  /** `autobyteus`: a computer with AutoByteus (its own node); `plain`: a desktop. */
  kind: "plain" | "autobyteus";
  /** The run that created it: for a team, the member's run (find it with `applicationMemberOfRun`). */
  agentRunId: string;
  /** The application's binding that owns that run. */
  bindingId: string;
};

/** Why a computer was removed, as `COMPUTER_REMOVED`'s `payload.reason` says. */
export type ApplicationComputerRemovalReason =
  | "destroyed_by_agent"
  | "idle"
  | "removed_by_application"
  | "application_stopped"
  | "node_restarted"
  /** The Computer Engine (the extension computers run in) was turned off, updated or removed while it ran. */
  | "computer_engine_stopped";

/** `COMPUTER_READY`'s payload: the computer is ready (its screen can be shown). */
export type ApplicationComputerReadyPayload = {
  computerId: string;
  kind: ApplicationComputer["kind"];
};

/**
 * `COMPUTER_REMOVED`'s payload: the computer is gone. Only a computer that was ready is reported; after a crash, a
 * `removed` may name a computer whose `ready` the backend never received.
 */
export type ApplicationComputerRemovedPayload = {
  computerId: string;
  kind: ApplicationComputer["kind"];
  reason: ApplicationComputerRemovalReason;
};

/** How a page shows a computer's screen: watch it, or operate it too (autobyteus-752). */
export type ApplicationComputerScreenMode = "view" | "control";

/**
 * What a page asks about its host's viewer. `watch`: tell me that you have one. A view is named by the page's `viewId`
 * from `open` to its end; `computerId` is one of the application's computers, never an address.
 */
export type ApplicationComputerViewerRequest =
  | { kind: "watch" }
  | { kind: "open"; viewId: string; computerId: string; mode: ApplicationComputerScreenMode }
  | { kind: "close"; viewId: string };

/**
 * What AutoByteus tells a page. `available` answers `watch`. An `open` is followed by exactly one `closed` when the view
 * is over: the user left it, the page closed it, or it could not open. Nothing else about the view reaches the page.
 */
export type ApplicationComputerViewerUpdate =
  | { kind: "available" }
  | { kind: "closed"; viewId: string };

/** `context.computers`: the application's own computers. */
export type ApplicationComputers = {
  /** Oldest first. */
  list: () => Promise<ApplicationComputer[]>;
  /** Removes one of the application's computers; another's, or an unknown one, is `COMPUTER_NOT_FOUND`. */
  remove: (computerId: string) => Promise<void>;
};

export const APPLICATION_COMPUTERS_ERROR_CODES = [
  "COMPUTERS_NEED_STUDIO",
  "COMPUTERS_UNAVAILABLE",
  "COMPUTER_NOT_FOUND",
] as const;

/**
 * `COMPUTERS_NEED_STUDIO`: a standalone host has no computers. `COMPUTERS_UNAVAILABLE` (page only): the AutoByteus
 * has no computer service or could not be reached. `COMPUTER_NOT_FOUND` (backend `remove` only).
 */
export type ApplicationComputersErrorCode = (typeof APPLICATION_COMPUTERS_ERROR_CODES)[number];

export const isApplicationComputersErrorCode = (value: unknown): value is ApplicationComputersErrorCode =>
  typeof value === "string" && (APPLICATION_COMPUTERS_ERROR_CODES as readonly string[]).includes(value);

/**
 * The failure of `computers.list()` / `computers.remove()`, in the page and in the backend.
 *
 * `instanceof` recognises an error by its name and code, not by class identity: an application's self-contained bundle
 * carries its own copy of this class, and the worker's host bridge throws the host's copy.
 */
export class ApplicationComputersError extends Error {
  readonly code: ApplicationComputersErrorCode;

  static [Symbol.hasInstance](value: unknown): boolean {
    return value instanceof Error
      && value.name === "ApplicationComputersError"
      && isApplicationComputersErrorCode((value as { code?: unknown }).code);
  }

  constructor(code: ApplicationComputersErrorCode, message: string) {
    super(message);
    this.name = "ApplicationComputersError";
    this.code = code;
  }
}
