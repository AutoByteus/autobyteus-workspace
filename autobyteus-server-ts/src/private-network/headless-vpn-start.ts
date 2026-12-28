import { ExtensionError } from "../extensions/domain/extension-error.js";
import type { ExtensionManager } from "../extensions/services/extension-manager.js";

/** The extension whose VPN the cloud command starts. */
export const AUTOBYTEUS_VPN_EXTENSION_ID = "private-network-autobyteus";

export type VpnStartError =
  | "PROVIDER_ON" | "MEMBER" | "PORT_IN_USE" | "PORT_INVALID" | "ADDRESS_INVALID" | "NO_ADDRESS" | "FAILED";

/** What one `vpn-start` answers (contract C7). */
export type VpnStartAnswer =
  | Readonly<{ state: "installing" | "starting" }>
  | Readonly<{ state: "running"; joinCode: string; expiresAt: string; port: number; address: string }>
  | Readonly<{ error: VpnStartError; message: string }>;

type Request = Readonly<{ port: number | null; address: string | null }>;

/** The extension's `page` answer, as far as this start reads it (contract C8). */
type ServerPage = Readonly<{ state: "server"; address: string | null; port: number; problem: string | null; domainUpdate: unknown }>;
type Page = ServerPage | Readonly<{ state: "new" }> | Readonly<{ state: "starting" }> | Readonly<{ state: "member"; server: string }>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const failed = (error: VpnStartError, message: string): VpnStartAnswer => Object.freeze({ error, message });
const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** What a refused action of the page means to the command; a code it does not name is a plain failure. */
const refusalOf = (code: string): VpnStartAnswer => {
  if (code === "PORT_INVALID") return failed(code, "The port must be a number from 1024 to 65535.");
  if (code === "ADDRESS_INVALID") return failed(code, "This is not an IP address or a domain name.");
  if (code === "NO_ADDRESS") return failed(code, "The public address of this computer could not be found.");
  return failed("FAILED", `The VPN refused the change (${code}).`);
};

const pageOf = (answer: unknown): Page => {
  if (isRecord(answer)) {
    if (answer.state === "new" || answer.state === "starting") return { state: answer.state };
    if (answer.state === "member" && typeof answer.server === "string") return { state: "member", server: answer.server };
    if (answer.state === "server" && Number.isInteger(answer.port) && (answer.address === null || typeof answer.address === "string")) {
      return {
        state: "server", address: answer.address, port: answer.port as number,
        problem: typeof answer.problem === "string" ? answer.problem : null, domainUpdate: answer.domainUpdate ?? null,
      };
    }
  }
  throw new Error("The VPN extension answered in a form this node does not read.");
};

/**
 * From "nothing installed" to "running with a join code", one look per call (autobyteus-945, the cloud command's
 * `vpn-start`; design DS-6). The launcher asks every second, so an answer never waits for a slow step: installing,
 * turning on, starting and saving an address run behind it. A failure is told once; the next call tries again.
 * It uses the Extension Manager and the actions the extension's own page uses, and refuses while another network
 * provider is on.
 */
export class HeadlessVpnStart {
  private step: Readonly<{ state: "installing" | "starting" }> | null = null;
  private failure: VpnStartAnswer | null = null;
  /** The install failure already told, so that the next call installs again. */
  private toldInstallFailure: string | null = null;

  constructor(private readonly dependencies: Readonly<{
    extensions: Pick<ExtensionManager, "enabledProvider" | "list" | "install" | "setEnabled" | "callAction">;
  }>) {}

  async advance(request: Readonly<{ port: unknown; address: unknown }>): Promise<VpnStartAnswer> {
    const { port, address } = request;
    if (!(port === null || port === undefined || (Number.isInteger(port) && (port as number) >= 1024 && (port as number) <= 65535))) {
      return refusalOf("PORT_INVALID");
    }
    if (!(address === null || address === undefined || (typeof address === "string" && address.trim() && address.length <= 253))) {
      return refusalOf("ADDRESS_INVALID");
    }
    const told = this.failure;
    if (told) {
      this.failure = null;
      return told;
    }
    if (this.step) return this.step;
    try {
      return await this.next(Object.freeze({
        port: (port as number | null | undefined) ?? null, address: (address as string | null | undefined)?.trim() ?? null,
      }));
    } catch (error) {
      if (error instanceof ExtensionError && error.code === "EXTENSION_BUSY") return Object.freeze({ state: "installing" });
      return failed("FAILED", messageOf(error));
    }
  }

  private async next(request: Request): Promise<VpnStartAnswer> {
    const { extensions } = this.dependencies;
    const { extensions: items } = await extensions.list({ refreshCatalog: false });
    const on = await extensions.enabledProvider("private-network");
    if (on && on !== AUTOBYTEUS_VPN_EXTENSION_ID) {
      const name = items.find((item) => item.id === on)?.name ?? on;
      return failed("PROVIDER_ON", `${name} is this node's network provider. Turn it off in AutoByteus, then run this again.`);
    }
    const item = items.find((entry) => entry.id === AUTOBYTEUS_VPN_EXTENSION_ID);
    const install = () => this.begin("installing", () => extensions.install(AUTOBYTEUS_VPN_EXTENSION_ID));
    if (!item || item.state === "notInstalled") return install();
    if (item.state === "installing" || item.state === "updating") return Object.freeze({ state: "installing" });
    if (item.state === "notAvailableHere") return failed("FAILED", "AutoByteus VPN is not available on this node.");
    if (item.state === "failed") {
      const message = item.failureMessage ?? "AutoByteus VPN could not be installed.";
      if (this.toldInstallFailure === message) {
        this.toldInstallFailure = null;
        return install();
      }
      this.toldInstallFailure = message;
      return failed("FAILED", message);
    }
    if (!item.enabled) return this.begin("starting", () => extensions.setEnabled(AUTOBYTEUS_VPN_EXTENSION_ID, true));
    if (item.starting) return Object.freeze({ state: "starting" });
    const page = pageOf(await this.act("page"));
    if (page.state === "starting") return Object.freeze({ state: "starting" });
    if (page.state === "member") {
      return failed("MEMBER", `This computer is on the VPN of ${page.server}. Leave it in AutoByteus, then run this again.`);
    }
    if (page.state === "new") {
      return this.begin("starting", () => this.change("start", {
        ...(request.port === null ? {} : { port: request.port }),
        ...(request.address === null ? {} : { address: request.address }),
      }));
    }
    return this.running(page, request);
  }

  private async running(page: ServerPage, request: Request): Promise<VpnStartAnswer> {
    const newPort = request.port !== null && request.port !== page.port;
    const newAddress = request.address !== null && request.address.toLowerCase() !== page.address?.toLowerCase();
    if (newPort || newAddress) {
      const address = newAddress ? request.address : page.address;
      if (address === null) return refusalOf("NO_ADDRESS");
      // The domain update belongs to the name: it stays with the same address, and ends with another one.
      return this.begin("starting", () => this.change("setAddress", {
        address, port: request.port ?? page.port, domainUpdate: newAddress ? null : page.domainUpdate,
      }));
    }
    if (page.problem === "portInUse") return failed("PORT_IN_USE", `Another program uses UDP port ${page.port}.`);
    if (page.address === null) return refusalOf("NO_ADDRESS");
    const code = await this.act("addComputer");
    if (isRecord(code) && typeof code.refused === "string") return refusalOf(code.refused);
    if (!isRecord(code) || typeof code.code !== "string" || typeof code.expiresAt !== "string") {
      throw new Error("The VPN extension answered no join code.");
    }
    return Object.freeze({ state: "running", joinCode: code.code, expiresAt: code.expiresAt, port: page.port, address: page.address });
  }

  private act(action: string, input: unknown = {}): Promise<unknown> {
    return this.dependencies.extensions.callAction(AUTOBYTEUS_VPN_EXTENSION_ID, action, { json: input, bytes: null });
  }

  /** A change of the VPN; its refusal is told at the next call. */
  private async change(action: "start" | "setAddress", input: unknown): Promise<void> {
    const answer = await this.act(action, input);
    // ALREADY_SET_UP: it was started meanwhile (from the page); the next look reads it.
    if (isRecord(answer) && typeof answer.refused === "string" && answer.refused !== "ALREADY_SET_UP") {
      this.failure = refusalOf(answer.refused);
    }
  }

  /** Runs a slow step behind the answer. */
  private begin(state: "installing" | "starting", run: () => Promise<unknown>): VpnStartAnswer {
    const step = Object.freeze({ state });
    this.step = step;
    void run()
      .catch((error: unknown) => {
        if (!(error instanceof ExtensionError && error.code === "EXTENSION_BUSY")) this.failure = failed("FAILED", messageOf(error));
      })
      .finally(() => { this.step = null; });
    return step;
  }
}
