import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { composeExtensions } from "../../../src/compositions/extensions-composition.js";
import { ExtensionError } from "../../../src/extensions/domain/extension-error.js";
import type { ExtensionManager } from "../../../src/extensions/services/extension-manager.js";
import { AUTOBYTEUS_VPN_EXTENSION_ID, HeadlessVpnStart } from "../../../src/private-network/headless-vpn-start.js";
import { CATALOG_URL, describeTestExtension, TEST_PLATFORM, TestCatalogPublisher, TestWeb } from "../../fixtures/extension-packages.js";

/**
 * autobyteus-945, the cloud command's `vpn-start` (contract C7, design DS-6): one look per call, from nothing installed
 * to a join code. The extension manager is a stand-in that keeps what the real one would.
 */

const ID = AUTOBYTEUS_VPN_EXTENSION_ID;
const CODE = { id: "code-1", code: "abvpn_test", expiresAt: "2026-12-24T12:30:00.000Z" };
const serverPage = (extra: Record<string, unknown> = {}) =>
  ({ state: "server", address: "203.0.113.7", port: 51820, problem: null, domainUpdate: null, ...extra });
const tick = () => new Promise((resolve) => setImmediate(resolve));

const node = (initial: {
  item?: Record<string, unknown> | null; on?: string | null; page?: unknown; answers?: Record<string, unknown>;
} = {}) => {
  const state = {
    item: initial.item === undefined ? { id: ID, name: "AutoByteus VPN", state: "installed", enabled: true, starting: false } : initial.item,
    on: initial.on === undefined ? ID : initial.on,
    page: initial.page ?? serverPage(),
  };
  const calls: unknown[][] = [];
  const failing: Record<string, Error> = {};
  /** A slow step waits here until the test lets it end. */
  let release: () => void = () => undefined;
  const slow = (name: string, run: () => void) => new Promise<null>((resolve, reject) => {
    release = () => {
      const error = failing[name];
      if (error) reject(error);
      else { run(); resolve(null); }
    };
  });
  const extensions = {
    enabledProvider: async () => state.on,
    list: async () => ({ catalog: "verified", platform: "linux-arm64",
      extensions: [...(state.item ? [state.item] : []), { id: "private-network-tailscale", name: "Tailscale" }] }) as never,
    install: async (id: string) => {
      calls.push(["install", id]);
      return slow("install", () => { state.item = { id: ID, state: "installed", enabled: false, starting: false }; });
    },
    setEnabled: async (id: string, on: boolean) => {
      calls.push(["setEnabled", id, on]);
      return slow("setEnabled", () => { state.item = { ...state.item, enabled: true }; state.on = ID; });
    },
    callAction: async (id: string, action: string, input: { json: unknown }) => {
      if (action !== "page") calls.push([action, input.json]);
      if (failing[action]) throw failing[action];
      if (action === "page") return state.page;
      if (action === "addComputer") return initial.answers?.addComputer ?? CODE;
      return initial.answers?.[action] ?? serverPage();
    },
  };
  return { start: new HeadlessVpnStart({ extensions }), state, calls, failing, release: () => release() };
};

const ask = (start: HeadlessVpnStart, port: unknown = null, address: unknown = null) => start.advance({ port, address });

describe("HeadlessVpnStart", () => {
  it("goes from nothing installed to a join code, answering at once while each slow step runs", async () => {
    const f = node({ item: null, on: null, page: { state: "new" } });
    await expect(ask(f.start, 51821, " vpn.example.com ")).resolves.toEqual({ state: "installing" });
    await expect(ask(f.start, 51821, "vpn.example.com")).resolves.toEqual({ state: "installing" });
    f.release(); await tick();
    await expect(ask(f.start, 51821, "vpn.example.com")).resolves.toEqual({ state: "starting" });
    f.release(); await tick();
    await expect(ask(f.start, 51821, " vpn.example.com ")).resolves.toEqual({ state: "starting" });
    await tick();
    f.state.page = serverPage({ port: 51821, address: "vpn.example.com" });
    await expect(ask(f.start, 51821, "vpn.example.com")).resolves.toEqual(
      { state: "running", joinCode: CODE.code, expiresAt: CODE.expiresAt, port: 51821, address: "vpn.example.com" });
    expect(f.calls).toEqual([
      ["install", ID], ["setEnabled", ID, true], ["start", { port: 51821, address: "vpn.example.com" }], ["addComputer", {}],
    ]);
  });

  it("starts with no port and no address when the command names neither", async () => {
    const f = node({ page: { state: "new" } });
    await ask(f.start);
    await tick();
    expect(f.calls).toEqual([["start", {}]]);
  });

  it("waits while the extension or its program is starting", async () => {
    await expect(ask(node({ item: { id: ID, state: "installed", enabled: true, starting: true } }).start)).resolves.toEqual({ state: "starting" });
    await expect(ask(node({ page: { state: "starting" } }).start)).resolves.toEqual({ state: "starting" });
    await expect(ask(node({ item: { id: ID, state: "updating" } }).start)).resolves.toEqual({ state: "installing" });
  });

  it("refuses while another network provider is on, and on a computer that joined another's network", async () => {
    const other = node({ on: "private-network-tailscale" });
    await expect(ask(other.start)).resolves.toMatchObject({ error: "PROVIDER_ON", message: expect.stringContaining("Tailscale") });
    expect(other.calls).toEqual([]);
    await expect(ask(node({ page: { state: "member", server: "Home Mac" } }).start)).resolves.toMatchObject(
      { error: "MEMBER", message: expect.stringContaining("Home Mac") });
  });

  it("refuses a port or an address it cannot use, before touching anything", async () => {
    const f = node({ item: null });
    for (const port of [80, 70000, 1.5, "51820"]) await expect(ask(f.start, port)).resolves.toMatchObject({ error: "PORT_INVALID" });
    for (const address of ["", "   ", "a".repeat(254), 7]) await expect(ask(f.start, null, address)).resolves.toMatchObject({ error: "ADDRESS_INVALID" });
    expect(f.calls).toEqual([]);
  });

  it("says when the running VPN has no free port or no public address", async () => {
    await expect(ask(node({ page: serverPage({ problem: "portInUse" }) }).start)).resolves.toMatchObject({ error: "PORT_IN_USE" });
    await expect(ask(node({ page: serverPage({ address: null }) }).start)).resolves.toMatchObject({ error: "NO_ADDRESS" });
    await expect(ask(node({ page: serverPage({ address: null }) }).start, 51821)).resolves.toMatchObject({ error: "NO_ADDRESS" });
    await expect(ask(node({ answers: { addComputer: { refused: "NO_ADDRESS" } } }).start)).resolves.toMatchObject({ error: "NO_ADDRESS" });
  });

  it("applies a new port or address to a running VPN; a domain update stays only with its own address", async () => {
    const domainUpdate = { provider: "noip", updateAddress: null, user: "someone" };
    const running = () => node({ page: serverPage({ address: "vpn.example.com", domainUpdate }) });

    const port = running();
    await expect(ask(port.start, 51821)).resolves.toEqual({ state: "starting" });
    expect(port.calls).toEqual([["setAddress", { address: "vpn.example.com", port: 51821, domainUpdate }]]);

    const address = running();
    await ask(address.start, null, "198.51.100.4");
    expect(address.calls).toEqual([["setAddress", { address: "198.51.100.4", port: 51820, domainUpdate: null }]]);

    const same = running();
    await expect(ask(same.start, 51820, "VPN.example.com")).resolves.toMatchObject({ state: "running" });
    expect(same.calls).toEqual([["addComputer", {}]]);
  });

  it("tells a failed install once, then installs again", async () => {
    const f = node({ item: { id: ID, state: "failed", failureMessage: "The download did not match." }, on: null });
    await expect(ask(f.start)).resolves.toEqual({ error: "FAILED", message: "The download did not match." });
    expect(f.calls).toEqual([]);
    await expect(ask(f.start)).resolves.toEqual({ state: "installing" });
    expect(f.calls).toEqual([["install", ID]]);
  });

  it("tells what a step behind the answer failed with, or what the VPN refused, at the next look", async () => {
    const install = node({ item: null, on: null });
    install.failing.install = new Error("No space left.");
    await ask(install.start);
    install.release(); await tick();
    await expect(ask(install.start)).resolves.toEqual({ error: "FAILED", message: "No space left." });
    await expect(ask(install.start)).resolves.toEqual({ state: "installing" });

    const refused = node({ page: { state: "new" }, answers: { start: { refused: "ADDRESS_INVALID" } } });
    await ask(refused.start);
    await tick();
    await expect(ask(refused.start)).resolves.toMatchObject({ error: "ADDRESS_INVALID" });

    const raced = node({ page: { state: "new" }, answers: { start: { refused: "ALREADY_SET_UP" } } });
    await ask(raced.start);
    await tick();
    raced.state.page = serverPage();
    await expect(ask(raced.start)).resolves.toMatchObject({ state: "running" });
  });

  it("keeps waiting while the extension is busy, and fails on an answer it cannot read", async () => {
    const busy = node();
    busy.failing.page = new ExtensionError("EXTENSION_BUSY", "busy");
    await expect(ask(busy.start)).resolves.toEqual({ state: "installing" });
    await expect(ask(node({ page: { state: "server", port: "x" } }).start)).resolves.toMatchObject({ error: "FAILED" });
  });
});

/** As the VPN's server part does it: until `start` ran, its actions say that the VPN is turned off. */
const VPN_PART = `
const steer = () => globalThis.__vpnPartTest;
let on = false;
export default {
  async install() {},
  async start() { on = true; steer().starts += 1; await steer().gate; if (steer().failure) throw new Error(steer().failure); },
  async status() { return { ready: false, message: "" }; },
  async stop() { on = false; },
  actions: {
    async page() {
      if (!on) throw new Error("AutoByteus VPN is turned off on this node.");
      if (steer().failure) throw new Error(steer().failure);
      return { state: "server", address: "203.0.113.7", port: 51820, problem: null, domainUpdate: null };
    },
    async addComputer() { return { code: "abvpn_test", expiresAt: "2026-12-24T12:30:00.000Z" }; },
  },
};
`;

/**
 * The start on the node's own Extension Manager, from the moment the node answers it: the control socket opens before the
 * node listens, and the extensions that are on are started after that.
 */
describe("vpn-start on a node that has just started", () => {
  type Part = { starts: number; gate?: Promise<void>; failure?: string };
  const part = (): Part => (globalThis as unknown as { __vpnPartTest: Part }).__vpnPartTest;
  let root: string;
  let web: TestWeb;
  let publisher: TestCatalogPublisher;
  let manager: ExtensionManager;
  const newManager = () => composeExtensions({
    dataDir: root, platform: TEST_PLATFORM, isDesktopNode: false, runsInContainer: false,
    catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, fetch: web.fetch,
    readUserDesktop: async () => null,
  });
  const ask = (start: HeadlessVpnStart) => start.advance({ port: null, address: null });
  const until = async (check: () => Promise<boolean>) => {
    const deadline = Date.now() + 5_000;
    while (!(await check())) {
      if (Date.now() > deadline) throw new Error("timed out");
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  };

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-vpn-start-"));
    web = new TestWeb();
    publisher = new TestCatalogPublisher(web);
    publisher.publishCatalog([await publisher.publishPackage(
      describeTestExtension({ id: ID, name: "AutoByteus VPN", contractVersion: 6, provides: "private-network", ownerRun: true }),
      { serverSource: VPN_PART },
    )]);
    (globalThis as unknown as { __vpnPartTest: Part }).__vpnPartTest = { starts: 0 };
    // The VPN is installed and on; then the node is restarted.
    manager = newManager();
    await manager.install(ID);
    await until(async () => (await manager.list({ refreshCatalog: false })).extensions.some((item) => item.state === "installed" && !item.starting));
    await manager.stopAll();
    part().starts = 0;
    manager = newManager();
  });

  afterEach(async () => {
    await manager.stopAll();
    await fs.rm(root, { recursive: true, force: true });
  });

  it("answers \"starting\" until the node has started the VPN, then gives the code", async () => {
    const start = new HeadlessVpnStart({ extensions: manager });
    await expect(ask(start)).resolves.toEqual({ state: "starting" });
    let release!: () => void;
    part().gate = new Promise((resolve) => { release = resolve; });
    await manager.startEnabled();
    await until(async () => part().starts === 1);
    await expect(ask(start)).resolves.toEqual({ state: "starting" });
    release();
    await until(async () => (await manager.list({ refreshCatalog: false })).extensions.every((item) => !item.starting));
    await expect(ask(start)).resolves.toMatchObject({ state: "running", joinCode: "abvpn_test", port: 51820 });
    expect(part().starts).toBe(1);
  });

  it("a start that failed still ends the command with its reason", async () => {
    part().failure = "The network program did not start within 20 seconds.";
    const start = new HeadlessVpnStart({ extensions: manager });
    await expect(ask(start)).resolves.toEqual({ state: "starting" });
    await manager.startEnabled();
    await until(async () => (await manager.list({ refreshCatalog: false })).extensions.every((item) => !item.starting));
    await expect(ask(start)).resolves.toEqual({ error: "FAILED", message: part().failure });
  });
});
