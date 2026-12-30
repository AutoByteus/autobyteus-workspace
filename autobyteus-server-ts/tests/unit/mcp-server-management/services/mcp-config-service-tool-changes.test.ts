import "reflect-metadata";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { McpConfigService as CoreMcpConfigService, McpToolRegistrar } from "autobyteus-ts";
import { McpTransportType } from "autobyteus-ts/tools/mcp/types.js";
import { McpConfigService } from "../../../../src/mcp-server-management/services/mcp-config-service.js";
import type { McpServerSecretFields } from "../../../../src/mcp-server-management/services/mcp-server-secret-fields.js";
import type { McpServerDraft } from "../../../../src/mcp-server-management/domain/mcp-server-draft.js";
import { forgetProcessInstance } from "../../../helpers/forget-process-instance.js";

// autobyteus-741 (DS-004): McpConfigService signals every change of configured MCP tools in the
// registry, and says whether they are settled (no declared startup load pending, no replacement running).

const provider = vi.hoisted(() => ({
  getAll: vi.fn(),
  getByServerId: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  deleteByServerId: vi.fn(),
  replaceWithReferences: vi.fn(),
}));

vi.mock("../../../../src/mcp-server-management/providers/cached-provider.js", () => ({
  CachedMcpServerConfigProvider: class {
    getAll = provider.getAll;
    getByServerId = provider.getByServerId;
    create = provider.create;
    update = provider.update;
    deleteByServerId = provider.deleteByServerId;
    replaceWithReferences = provider.replaceWithReferences;
  },
}));

const config = (serverId: string, enabled = true) => ({
  server_id: serverId, enabled, transport_type: McpTransportType.STDIO, tool_name_prefix: null, command: "node", args: [], env: {},
}) as never;

const draft = (serverId: string, enabled: boolean): McpServerDraft => ({
  serverId, enabled, toolNamePrefix: null, transportType: McpTransportType.STDIO, command: "node", args: [], cwd: null, env: [],
});

/** A deferred step of a fake registrar: the test decides when it ends. */
const deferred = <T = void>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};

let registrar: {
  reloadAllMcpTools: ReturnType<typeof vi.fn>;
  registerServer: ReturnType<typeof vi.fn>;
  isServerRegistered: ReturnType<typeof vi.fn>;
  unregisterToolsFromServer: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  forgetProcessInstance(McpConfigService);
  for (const fn of Object.values(provider)) fn.mockReset();
  provider.getAll.mockResolvedValue([]);
  provider.getByServerId.mockResolvedValue(null);
  registrar = {
    reloadAllMcpTools: vi.fn(async () => undefined),
    registerServer: vi.fn(async () => []),
    isServerRegistered: vi.fn(() => true),
    unregisterToolsFromServer: vi.fn(),
  };
  vi.spyOn(McpToolRegistrar, "getInstance").mockReturnValue(registrar as never);
  vi.spyOn(CoreMcpConfigService, "getInstance").mockReturnValue({
    clearConfigs: vi.fn(), addConfig: vi.fn(), removeConfig: vi.fn(),
  } as never);
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const secretFields = {
  store: vi.fn(async (input: McpServerDraft) => ({ config: config(input.serverId, input.enabled), created: [], obsolete: [] })),
  remove: vi.fn(async () => undefined),
  statesOf: vi.fn(async () => new Map()),
  referencesOf: vi.fn(() => []),
  storePlainAsSecret: vi.fn(async () => ({ vaultSecretId: "secret-1" })),
} as unknown as McpServerSecretFields;

/** The service, and what each listener call saw: whether the tools were settled when it was told. */
const createService = () => {
  const service = new McpConfigService(secretFields);
  const told: boolean[] = [];
  service.toolChanges.subscribe(() => { told.push(service.toolChanges.isSettled()); });
  return { service, told };
};

describe("McpConfigService configured MCP tool changes", () => {
  it("is settled when created, and a declared startup load keeps it unsettled until the load ends (AR-002)", async () => {
    const { service, told } = createService();
    expect(service.toolChanges.isSettled()).toBe(true);
    service.declareStartupLoad();
    expect(service.toolChanges.isSettled()).toBe(false);
    expect(told).toEqual([]);

    const reload = deferred();
    registrar.reloadAllMcpTools.mockReturnValueOnce(reload.promise);
    const load = service.loadAllAndRegister();
    await vi.waitFor(() => expect(registrar.reloadAllMcpTools).toHaveBeenCalledOnce());
    expect(service.toolChanges.isSettled()).toBe(false);
    reload.resolve();
    await load;
    expect(service.toolChanges.isSettled()).toBe(true);
    expect(told).toEqual([true]);
  });

  it("ends the startup load and settles when the config read fails (AR-003)", async () => {
    const { service, told } = createService();
    service.declareStartupLoad();
    provider.getAll.mockRejectedValueOnce(new Error("mcps.json unreadable"));
    await service.loadAllAndRegister();
    expect(registrar.reloadAllMcpTools).not.toHaveBeenCalled();
    expect(service.toolChanges.isSettled()).toBe(true);
    expect(told).toEqual([true]);
  });

  it("is unsettled during a re-discovery and tells its listeners after it, also when it fails (AC-002)", async () => {
    const { service, told } = createService();
    provider.getByServerId.mockResolvedValue(config("ssh_remote"));
    const discovery = deferred<unknown[]>();
    registrar.registerServer.mockReturnValueOnce(discovery.promise);
    const rediscovered = service.discoverAndRegisterToolsForServer("ssh_remote");
    await vi.waitFor(() => expect(registrar.registerServer).toHaveBeenCalledOnce());
    expect(service.toolChanges.isSettled()).toBe(false);
    discovery.resolve([]);
    await rediscovered;
    expect(told).toEqual([true]);

    registrar.registerServer.mockRejectedValueOnce(new Error("connect ECONNREFUSED"));
    await expect(service.discoverAndRegisterToolsForServer("ssh_remote")).rejects.toThrow("ECONNREFUSED");
    expect(service.toolChanges.isSettled()).toBe(true);
    expect(told).toEqual([true, true]);
  });

  it("tells its listeners when a disabled server's tools are unregistered: discovery, save as disabled, delete (AC-006)", async () => {
    const { service, told } = createService();
    provider.getByServerId.mockResolvedValue(config("ssh_remote", false));
    expect(await service.discoverAndRegisterToolsForServer("ssh_remote")).toEqual([]);
    expect(told).toEqual([true]);

    provider.update.mockImplementation(async (saved: unknown) => saved);
    await service.configureMcpServer(draft("ssh_remote", false));
    expect(registrar.unregisterToolsFromServer).toHaveBeenCalledTimes(2);
    expect(told).toEqual([true, true]);

    provider.deleteByServerId.mockResolvedValue(true);
    expect(await service.deleteMcpServer("ssh_remote")).toBe(true);
    expect(registrar.unregisterToolsFromServer).toHaveBeenCalledTimes(3);
    expect(told).toEqual([true, true, true]);
  });

  it("tells no one when nothing was unregistered: an enabled server saved, a server with no registered tools deleted", async () => {
    const { service, told } = createService();
    provider.create.mockImplementation(async (saved: unknown) => saved);
    await service.configureMcpServer(draft("new_server", true));
    registrar.isServerRegistered.mockReturnValue(false);
    provider.deleteByServerId.mockResolvedValue(true);
    await service.deleteMcpServer("never_registered");
    expect(told).toEqual([]);
  });

  it("re-registers the servers whose values moved to the vault as one replacement", async () => {
    const { service, told } = createService();
    provider.getAll.mockResolvedValue([config("a"), config("b")]);
    provider.replaceWithReferences.mockResolvedValue({ backupPath: null, configs: [config("a"), config("b")] });
    const first = deferred<unknown[]>();
    registrar.registerServer.mockReturnValueOnce(first.promise);
    const moved = service.moveSecretsToVault([{ serverId: "a", field: "env:TOKEN" }, { serverId: "b", field: "env:TOKEN" }] as never);
    await vi.waitFor(() => expect(registrar.registerServer).toHaveBeenCalledOnce());
    expect(service.toolChanges.isSettled()).toBe(false);
    first.resolve([]);
    await moved;
    expect(registrar.registerServer).toHaveBeenCalledTimes(2);
    expect(told).toEqual([true]);
  });
});
