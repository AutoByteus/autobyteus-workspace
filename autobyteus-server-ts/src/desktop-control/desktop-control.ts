import { errorMessage, ExtensionError, type ExtensionErrorCode } from "../extensions/domain/extension-error.js";
import type { ExtensionRole } from "../extensions/domain/extension-description.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import { DesktopControlError, readActAnswer, readViewAnswer, type DesktopAction, type DesktopPicture } from "./desktop-control-contract.js";

const ROLE: ExtensionRole = "desktop-control";

/** The refusals core gives itself; every other one is the extension's, in its own words. */
const TEXT = Object.freeze({
  notOn: "Desktop Control is not on for this node. Ask the user to open Settings → Extensions, install or turn on "
    + "Desktop Control there, and then try again.",
  application: "Desktop Control is not available to an application's agents.",
});

/** The call failures that mean the provider stopped being usable between resolving it and calling it. */
const NO_LONGER_ON: ReadonlySet<ExtensionErrorCode> = new Set(["EXTENSION_BUSY", "EXTENSION_OFF", "EXTENSION_NOT_INSTALLED"]);

const notOn = () => new DesktopControlError("DESKTOP_CONTROL_UNAVAILABLE", TEXT.notOn);

/**
 * Who may ask for the user's desktop (autobyteus-60 DS-001): refuses an application's run, finds the extension that is on
 * and provides `desktop-control` (core never imports it), names the asking agent and reads the answer strictly. Whether
 * and when something may be done on the desktop is the extension's decision.
 */
export class DesktopControl {
  constructor(private readonly deps: Readonly<{
    extensions: Pick<ExtensionManager, "enabledProvider" | "callAction">;
    isApplicationRun(runId: string): boolean;
    /** The name of a live run's agent; `null` only when its definition cannot be read. */
    agentNameOf(runId: string): Promise<string | null>;
  }>) {}

  /** A picture of the user's screen, saved as a file on this node. */
  async view(runId: string): Promise<DesktopPicture> {
    return readViewAnswer(await this.ask(runId, "view", {}));
  }

  async act(runId: string, action: DesktopAction): Promise<void> {
    readActAnswer(await this.ask(runId, "act", { action }));
  }

  private async ask(runId: string, name: "view" | "act", input: Readonly<Record<string, unknown>>): Promise<unknown> {
    if (this.deps.isApplicationRun(runId)) {
      throw new DesktopControlError("DESKTOP_CONTROL_NOT_FOR_APPLICATIONS", TEXT.application);
    }
    const id = await this.deps.extensions.enabledProvider(ROLE);
    if (!id) throw notOn();
    const run = Object.freeze({ id: runId, agentName: await this.deps.agentNameOf(runId) });
    try {
      return await this.deps.extensions.callAction(id, name, { json: { run, ...input }, bytes: null });
    } catch (error) {
      if (error instanceof ExtensionError && NO_LONGER_ON.has(error.code)) throw notOn();
      throw new DesktopControlError("DESKTOP_CONTROL_FAILED", errorMessage(error));
    }
  }
}
