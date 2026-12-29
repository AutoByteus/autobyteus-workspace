/**
 * autobyteus-770 C-2, C-3: `ComputerEngineRole` with a scripted Extension Manager. The refusal rule in its order (a node
 * in a container without the catalog; a provider that is on; the provider's item from the list in memory, else from one
 * catalog fetch; each item state; no item with the list verified or not), `start` (its input, its answer read strictly,
 * each extension error) and `stop` (nothing to stop with no provider on).
 */
import { describe, expect, it, vi } from "vitest";
import { ComputerEngineRole } from "../../../src/computers/computer-engine-role.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";
import { ExtensionError } from "../../../src/extensions/domain/extension-error.js";
import type { ExtensionItem, ExtensionList } from "../../../src/extensions/domain/extension-item.js";

const ENDPOINT = { dockerCommand: "/engine/bin/docker", dockerHost: "unix:///engine/sock/docker.sock", dockerConfig: "/engine/docker-config" };
const FOLDERS = [{ path: "/Users/ann/Tax", writable: false, mountPoint: "/host/r/Users/ann/Tax" }];

const item = (overrides: Partial<ExtensionItem> = {}): ExtensionItem => ({
  id: "computer-engine", name: "Computer Engine", description: "Runs computers.", translations: null,
  platforms: ["darwin-arm64"], provides: "computer-engine", networkKind: null, state: "notInstalled", catalogVersion: "1.0.0",
  notAvailableReason: null, progress: null, installedVersion: null, enabled: null, ready: null, message: null,
  messageTranslations: null, turnOffWarning: null, starting: false, update: null, failureMessage: null, updateFailure: null,
  ownerRun: false, needsSetup: false, removeWarning: null, agentTools: [], agentSkills: [], requiredDesktops: [], ...overrides,
});
const listOf = (extensions: ExtensionItem[], catalog: ExtensionList["catalog"] = "verified"): ExtensionList =>
  ({ catalog, platform: "darwin-arm64", userDesktop: null, extensions });

const scripted = (lists: { memory: ExtensionList; fetched?: ExtensionList }, provider: string | null = null) => {
  const extensions = {
    roleUnavailableHere: vi.fn((): "container" | null => null),
    enabledProvider: vi.fn(async () => provider),
    list: vi.fn(async ({ refreshCatalog }: { refreshCatalog: boolean }) => (refreshCatalog ? lists.fetched ?? lists.memory : lists.memory)),
    callAction: vi.fn(async (): Promise<unknown> => ENDPOINT),
  };
  return { role: new ComputerEngineRole(extensions as never), extensions };
};

const refusal = async (promise: Promise<unknown>) => {
  const error = await promise.catch((caught) => caught);
  expect(error).toBeInstanceOf(ComputerRefusal);
  return { code: (error as ComputerRefusal).code, message: (error as ComputerRefusal).message };
};

describe("ComputerEngineRole.unavailable (C-3)", () => {
  it("a node in a container is refused first, without the catalog", async () => {
    const h = scripted({ memory: listOf([]) }, "computer-engine");
    h.extensions.roleUnavailableHere.mockReturnValue("container");
    expect(await h.role.unavailable()).toMatchObject({ code: "COMPUTER_PLATFORM_NOT_SUPPORTED",
      message: "Computers are not available on this node: it runs in Docker, where the Computer Engine cannot run a virtual machine." });
    expect(h.extensions.roleUnavailableHere).toHaveBeenCalledWith("computer-engine");
    expect(h.extensions.list).not.toHaveBeenCalled();
  });

  it("a provider that is on: no refusal, no list read", async () => {
    const h = scripted({ memory: listOf([]) }, "computer-engine");
    expect(await h.role.unavailable()).toBeNull();
    expect(h.extensions.list).not.toHaveBeenCalled();
  });

  it.each([
    [item({ state: "notInstalled" }), "COMPUTER_ENGINE_UNAVAILABLE", "Computers need the Computer Engine: install it in Settings → Extensions."],
    [item({ state: "installed", enabled: false }), "COMPUTER_ENGINE_UNAVAILABLE", "The Computer Engine is turned off: turn it on in Settings → Extensions."],
    [item({ state: "updating", enabled: false }), "COMPUTER_ENGINE_UNAVAILABLE", "The Computer Engine is turned off: turn it on in Settings → Extensions."],
    [item({ state: "installing" }), "COMPUTER_ENGINE_UNAVAILABLE", "The Computer Engine is being installed: try again when it is ready."],
    [item({ state: "failed", failureMessage: "The package cannot be read." }), "COMPUTER_ENGINE_UNAVAILABLE",
      "The Computer Engine failed: The package cannot be read. Install it again in Settings → Extensions."],
    [item({ state: "notAvailableHere", notAvailableReason: "platform" }), "COMPUTER_PLATFORM_NOT_SUPPORTED",
      "Computers are not available on this computer: the Computer Engine has no build for darwin-arm64."],
    [item({ state: "notAvailableHere", notAvailableReason: "newerAutoByteus" }), "COMPUTER_PLATFORM_NOT_SUPPORTED",
      "Computers need a newer AutoByteus: this Computer Engine needs it."],
    [item({ state: "notAvailableHere", notAvailableReason: "container" }), "COMPUTER_PLATFORM_NOT_SUPPORTED",
      "Computers are not available on this node: it runs in Docker, where the Computer Engine cannot run a virtual machine."],
  ])("the provider's item %# from the list in memory decides the refusal", async (providerItem, code, message) => {
    const h = scripted({ memory: listOf([item({ id: "other", provides: null }), providerItem]) });
    expect(await h.role.unavailable()).toMatchObject({ code, message });
    expect(h.extensions.list).toHaveBeenCalledTimes(1);
    expect(h.extensions.list).toHaveBeenCalledWith({ refreshCatalog: false });
  });

  it("no item in memory: one catalog fetch; its item decides", async () => {
    const h = scripted({ memory: listOf([], "unreachable"), fetched: listOf([item()]) });
    expect(await h.role.unavailable()).toMatchObject({ code: "COMPUTER_ENGINE_UNAVAILABLE",
      message: "Computers need the Computer Engine: install it in Settings → Extensions." });
    expect(h.extensions.list.mock.calls).toEqual([[{ refreshCatalog: false }], [{ refreshCatalog: true }]]);
  });

  it("no item after the fetch: not offered when the list is verified, else it cannot be read now", async () => {
    const verified = scripted({ memory: listOf([], "unreachable"), fetched: listOf([], "verified") });
    expect(await verified.role.unavailable()).toMatchObject({ code: "COMPUTER_PLATFORM_NOT_SUPPORTED",
      message: "Computers are not available on this node: the list of extensions does not offer the Computer Engine." });
    for (const status of ["unreachable", "unverified"] as const) {
      const offline = scripted({ memory: listOf([], status), fetched: listOf([], status) });
      expect(await offline.role.unavailable()).toMatchObject({ code: "COMPUTER_ENGINE_UNAVAILABLE",
        message: "Computers need the Computer Engine, and the list of extensions cannot be read now: try again when this computer is online." });
    }
  });
});

describe("ComputerEngineRole.start and stop (C-2)", () => {
  it("start calls the provider's start with the host folders and reads its endpoint", async () => {
    const h = scripted({ memory: listOf([]) }, "computer-engine");
    expect(await h.role.start(FOLDERS)).toEqual(ENDPOINT);
    expect(h.extensions.callAction).toHaveBeenCalledWith("computer-engine", "start", { json: { hostFolders: FOLDERS }, bytes: null });
  });

  it("no provider on: start refuses as unavailable does", async () => {
    const h = scripted({ memory: listOf([item({ state: "installed", enabled: false })]) });
    expect(await refusal(h.role.start(FOLDERS))).toEqual({ code: "COMPUTER_ENGINE_UNAVAILABLE",
      message: "The Computer Engine is turned off: turn it on in Settings → Extensions." });
    expect(h.extensions.callAction).not.toHaveBeenCalled();
  });

  it.each([
    ["EXTENSION_BUSY", "COMPUTER_ENGINE_UNAVAILABLE", "The Computer Engine is being updated or removed: try again when it is ready."],
    ["EXTENSION_OFF", "COMPUTER_ENGINE_UNAVAILABLE", "The Computer Engine is turned off: turn it on in Settings → Extensions."],
    ["EXTENSION_NOT_INSTALLED", "COMPUTER_ENGINE_UNAVAILABLE", "Computers need the Computer Engine: install it in Settings → Extensions."],
    ["ACTION_FAILED", "COMPUTER_START_FAILED", "The Computer Engine could not start: the virtual machine did not boot"],
  ] as const)("start's %s is %s", async (extensionCode, code, message) => {
    const h = scripted({ memory: listOf([]) }, "computer-engine");
    h.extensions.callAction.mockRejectedValueOnce(new ExtensionError(extensionCode, "the virtual machine did not boot"));
    expect(await refusal(h.role.start(FOLDERS))).toEqual({ code, message });
  });

  it.each([
    [null],
    ["unix:///engine/sock"],
    [{ ...ENDPOINT, dockerCommand: "docker" }],
    [{ ...ENDPOINT, dockerHost: "tcp://127.0.0.1:2375" }],
    [{ ...ENDPOINT, dockerHost: "unix://relative/docker.sock" }],
    [{ ...ENDPOINT, dockerConfig: undefined }],
  ])("an answer this node does not read is COMPUTER_START_FAILED: %j", async (answer) => {
    const h = scripted({ memory: listOf([]) }, "computer-engine");
    h.extensions.callAction.mockResolvedValueOnce(answer);
    expect(await refusal(h.role.start(FOLDERS))).toEqual({ code: "COMPUTER_START_FAILED",
      message: "The Computer Engine could not start: it answered start in a form this node does not read." });
  });

  it("stop calls the provider's stop; with no provider on there is nothing to stop; its failure rejects", async () => {
    const h = scripted({ memory: listOf([]) }, "computer-engine");
    await h.role.stop();
    expect(h.extensions.callAction).toHaveBeenCalledWith("computer-engine", "stop", { json: {}, bytes: null });
    const none = scripted({ memory: listOf([]) });
    await none.role.stop();
    expect(none.extensions.callAction).not.toHaveBeenCalled();
    h.extensions.callAction.mockRejectedValueOnce(new ExtensionError("EXTENSION_BUSY", "busy"));
    await expect(h.role.stop()).rejects.toBeInstanceOf(ExtensionError);
  });
});
