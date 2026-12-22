import { resolve as resolvePath } from "node:path";
import { LLMRuntime } from "autobyteus-ts/llm/runtimes.js";
import { describe, expect, it, vi } from "vitest";
import {
  ApplicationProviderCredentialReadinessAdapter,
  type ApplicationCredentialAuthority,
} from "../../../src/application-platform/launch-configuration/application-provider-credential-readiness-adapter.js";
import {
  AgentRuntimeSignInReader,
  type SignInReading,
} from "../../../src/runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import type { AgentRuntimeStrategy } from "../../../src/runtime-management/agent-runtimes/agent-runtime-strategy.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";

const model = (runtime: string, providerId = "provider-a") => ({
  runtime,
  provider_id: providerId,
}) as never;

const buildAdapter = (input?: {
  apiKeyConfigured?: boolean;
  codex?: SignInReading;
  /** The reading of every runtime signed in by its own login (Claude, Antigravity, Grok). */
  claude?: SignInReading;
}) => {
  const getProviderCredentialSetting = vi.fn(async (providerId: string) => ({
    provider: { id: providerId, name: `Provider ${providerId}` },
    apiKeyConfigured: input?.apiKeyConfigured ?? true,
  }));
  const read = vi.fn(async (runtimeKind: RuntimeKind): Promise<SignInReading> =>
    runtimeKind === RuntimeKind.CODEX_APP_SERVER
      ? input?.codex ?? { state: "notRequired" }
      : input?.claude ?? { state: "signedIn" });
  return {
    adapter: new ApplicationProviderCredentialReadinessAdapter({
      llmProviderService: { getProviderCredentialSetting },
      signInReader: { read },
    }),
    getProviderCredentialSetting,
    read,
  };
};

describe("ApplicationProviderCredentialReadinessAdapter", () => {
  it.each([
    [LLMRuntime.API, "creator-provider", "creator-provider"],
    [LLMRuntime.OPENAI_COMPATIBLE, "custom:provider|one", "custom:provider|one"],
  ])("maps %s models to the exact credential-owning provider", async (
    runtime,
    modelProviderId,
    expectedProviderId,
  ) => {
    const { adapter, getProviderCredentialSetting } = buildAdapter();
    const authority = adapter.resolveAuthority({
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      model: model(runtime, modelProviderId),
      workspaceRootPath: "/runtime/app",
    });

    expect(authority).toEqual({ kind: "provider", providerId: expectedProviderId });
    expect(adapter.getAuthorityCacheKey(authority)).toBe(
      JSON.stringify(["provider", expectedProviderId]),
    );
    await expect(adapter.getReadiness(authority)).resolves.toEqual({
      configured: true,
      reason: null,
      missing: null,
    });
    expect(getProviderCredentialSetting).toHaveBeenCalledExactlyOnceWith(
      expectedProviderId,
      RuntimeKind.AUTOBYTEUS,
    );
  });

  it.each([LLMRuntime.OLLAMA, LLMRuntime.LMSTUDIO])(
    "treats exact available %s models as not requiring an API credential",
    async (runtime) => {
      const { adapter, getProviderCredentialSetting } = buildAdapter();
      const authority = adapter.resolveAuthority({
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        model: model(runtime),
        workspaceRootPath: "/runtime/app",
      });

      expect(authority).toEqual({ kind: "no_credential", runtime });
      expect(adapter.getAuthorityCacheKey(authority)).toBe(
        JSON.stringify(["no_credential", runtime]),
      );
      await expect(adapter.getReadiness(authority)).resolves.toEqual({
        configured: true,
        reason: null,
        missing: null,
      });
      expect(getProviderCredentialSetting).not.toHaveBeenCalled();
    },
  );

  it("reports a missing credential without performing model discovery", async () => {
    const { adapter, getProviderCredentialSetting } = buildAdapter({ apiKeyConfigured: false });
    const authority = adapter.resolveAuthority({
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      model: model(LLMRuntime.API, "provider-a"),
      workspaceRootPath: "/runtime/app",
    });

    await expect(adapter.getReadiness(authority)).resolves.toEqual({
      configured: false,
      reason: "Provider 'Provider provider-a' has no configured credential.",
      missing: { kind: "API_KEY", providerName: "Provider provider-a" },
    });
    expect(getProviderCredentialSetting).toHaveBeenCalledOnce();
  });

  it("normalizes Codex workspace authority and reads its sign-in in that workspace", async () => {
    const { adapter, read } = buildAdapter();
    const authority = adapter.resolveAuthority({
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      model: model(LLMRuntime.API),
      workspaceRootPath: "./relative-workspace",
    });

    expect(authority).toEqual({
      kind: "codex_workspace",
      workspaceRootPath: resolvePath("./relative-workspace"),
    });
    expect(adapter.getAuthorityCacheKey(authority)).toBe(JSON.stringify([
      "codex_workspace",
      resolvePath("./relative-workspace"),
    ]));
    await expect(adapter.getReadiness(authority)).resolves.toEqual({
      configured: true,
      reason: null,
      missing: null,
    });
    expect(read).toHaveBeenCalledExactlyOnceWith(RuntimeKind.CODEX_APP_SERVER, {
      cwd: resolvePath("./relative-workspace"),
      account: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, accountId: "default", signInRevision: 0, build: expect.any(Function) },
    });
  });

  it.each([
    [{ state: "signedIn" } as const, { configured: true, reason: null, missing: null }],
    [{ state: "notRequired" } as const, { configured: true, reason: null, missing: null }],
    [
      { state: "signedOut", detail: "no logged-in account." } as const,
      {
        configured: false,
        reason: "Codex App Server authentication is unavailable: no logged-in account.",
        missing: { kind: "SIGN_IN" },
      },
    ],
    [
      { state: "unknown", detail: "spawn codex ENOENT" } as const,
      { configured: false, reason: "Codex App Server authentication is unavailable: spawn codex ENOENT", missing: null },
    ],
  ])("maps the Codex reading %o to launch readiness", async (reading, expected) => {
    const { adapter } = buildAdapter({ codex: reading });
    await expect(adapter.getReadiness({ kind: "codex_workspace", workspaceRootPath: "/w" }))
      .resolves.toEqual(expected);
  });

  it("keeps Claude's failure text in its reason and says nothing is missing when the reading is unknown", async () => {
    const { adapter } = buildAdapter({ claude: { state: "unknown", detail: "Command timed out after 10000ms." } });
    await expect(adapter.getReadiness({ kind: "runtime_sign_in", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK })).resolves.toEqual({
      configured: false,
      reason: "Claude Agent SDK authentication is unavailable: Command timed out after 10000ms.",
      missing: null,
    });
  });

  it("says a signed-out Claude lacks its sign-in", async () => {
    const { adapter } = buildAdapter({ claude: { state: "signedOut", detail: "" } });
    await expect(adapter.getReadiness({ kind: "runtime_sign_in", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK })).resolves.toEqual({
      configured: false,
      reason: "Claude Agent SDK authentication is unavailable: ",
      missing: { kind: "SIGN_IN" },
    });
  });

  it("says a signed-out DeepSeek Harness lacks its own key, not a provider's", async () => {
    const read = vi.fn(async (_runtimeKind: RuntimeKind): Promise<SignInReading> => ({ state: "signedOut", detail: "no DeepSeek key in the vault." }));
    const adapter = new ApplicationProviderCredentialReadinessAdapter({
      llmProviderService: { getProviderCredentialSetting: vi.fn() },
      signInReader: { read },
    });
    await expect(adapter.getReadiness({ kind: "deepseek_harness_key" })).resolves.toEqual({
      configured: false,
      reason: "DeepSeek Harness authentication is unavailable: no DeepSeek key in the vault.",
      missing: { kind: "API_KEY", providerName: null },
    });
    expect(read.mock.calls[0]?.[0]).toBe(RuntimeKind.DEEPSEEK_HARNESS);
  });

  it("says nothing is missing when the provider's credential cannot be read", async () => {
    const adapter = new ApplicationProviderCredentialReadinessAdapter({
      llmProviderService: { getProviderCredentialSetting: vi.fn(async () => { throw new Error("vault locked"); }) },
      signInReader: { read: vi.fn() },
    });
    await expect(adapter.getReadiness({ kind: "provider", providerId: "provider-a" })).resolves.toEqual({
      configured: false,
      reason: "Provider credential readiness could not be determined: vault locked",
      missing: null,
    });
  });

  it("keys Claude once per process and reads its sign-in through the reader", async () => {
    const { adapter, read } = buildAdapter();
    const authority = adapter.resolveAuthority({
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      model: model(LLMRuntime.API),
      workspaceRootPath: "/runtime/app",
    });

    expect(authority).toEqual({ kind: "runtime_sign_in", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK });
    expect(adapter.getAuthorityCacheKey(authority)).toBe(JSON.stringify(["runtime_sign_in", RuntimeKind.CLAUDE_AGENT_SDK]));
    await expect(adapter.getReadiness(authority)).resolves.toEqual({
      configured: true,
      reason: null,
      missing: null,
    });
    expect(read).toHaveBeenCalledOnce();
    expect(read.mock.calls[0]?.[0]).toBe(RuntimeKind.CLAUDE_AGENT_SDK);
  });

  describe("Antigravity and Grok: their own login decides (autobyteus-774 SR-008, CRR-002 CR-005)", () => {
    const runtimes = [
      [RuntimeKind.ANTIGRAVITY_CLI, "Antigravity CLI"],
      [RuntimeKind.GROK_BUILD, "Grok Build"],
    ] as const;
    const authorityOf = (adapter: ApplicationProviderCredentialReadinessAdapter, runtimeKind: RuntimeKind) =>
      adapter.resolveAuthority({ runtimeKind, model: model(LLMRuntime.API), workspaceRootPath: "/runtime/app" });

    it.each(runtimes)("%s signed in is configured, keyed once per runtime, read in the process folder", async (runtimeKind) => {
      const { adapter, read, getProviderCredentialSetting } = buildAdapter({ claude: { state: "signedIn" } });
      const authority = authorityOf(adapter, runtimeKind);
      expect(authority).toEqual({ kind: "runtime_sign_in", runtimeKind });
      expect(adapter.getAuthorityCacheKey(authority)).toBe(JSON.stringify(["runtime_sign_in", runtimeKind]));
      await expect(adapter.getReadiness(authority)).resolves.toEqual({ configured: true, reason: null, missing: null });
      expect(read).toHaveBeenCalledExactlyOnceWith(runtimeKind, {
        cwd: process.cwd(),
        account: { runtimeKind, accountId: "default", signInRevision: 0, build: expect.any(Function) },
      });
      expect(getProviderCredentialSetting).not.toHaveBeenCalled();
    });

    it.each(runtimes)("%s signed out lacks its sign-in, named by the runtime", async (runtimeKind, label) => {
      const { adapter } = buildAdapter({ claude: { state: "signedOut", detail: "Not signed in on this node." } });
      await expect(adapter.getReadiness(authorityOf(adapter, runtimeKind))).resolves.toEqual({
        configured: false,
        reason: `${label} authentication is unavailable: Not signed in on this node.`,
        missing: { kind: "SIGN_IN" },
      });
    });

    it.each(runtimes)("%s with an unknown reading is not configured and says nothing is missing", async (runtimeKind, label) => {
      const { adapter } = buildAdapter({ claude: { state: "unknown", detail: "exited with code 1." } });
      await expect(adapter.getReadiness(authorityOf(adapter, runtimeKind))).resolves.toEqual({
        configured: false,
        reason: `${label} authentication is unavailable: exited with code 1.`,
        missing: null,
      });
    });

    it("keeps Antigravity and Grok apart from Claude in the cache keys", () => {
      const { adapter } = buildAdapter();
      const keys = [RuntimeKind.CLAUDE_AGENT_SDK, ...runtimes.map(([kind]) => kind)]
        .map((runtimeKind) => adapter.getAuthorityCacheKey(authorityOf(adapter, runtimeKind)));
      expect(new Set(keys).size).toBe(3);
    });

    it("on a relayed node passes on the reader's relayed reading: Antigravity and Grok ask the relay", async () => {
      const readSignIn = vi.fn();
      const strategy = (runtimeKind: RuntimeKind) => ({ runtimeKind, resolveExecutable: () => "x", readSignIn }) as unknown as AgentRuntimeStrategy;
      const statusOf = vi.fn(async () => ({ state: "signedIn" }) as const);
      const adapter = new ApplicationProviderCredentialReadinessAdapter({
        llmProviderService: { getProviderCredentialSetting: vi.fn() },
        signInReader: new AgentRuntimeSignInReader(
          [strategy(RuntimeKind.ANTIGRAVITY_CLI), strategy(RuntimeKind.GROK_BUILD)],
          () => ({ routeFor: vi.fn(), keyOf: vi.fn(), statusOf }),
        ),
      });
      await expect(adapter.getReadiness(authorityOf(adapter, RuntimeKind.ANTIGRAVITY_CLI))).resolves.toEqual({
        configured: true, reason: null, missing: null,
      });
      await expect(adapter.getReadiness(authorityOf(adapter, RuntimeKind.GROK_BUILD)))
        .resolves.toEqual({ configured: true, reason: null, missing: null });
      expect(statusOf.mock.calls).toEqual([[RuntimeKind.ANTIGRAVITY_CLI], [RuntimeKind.GROK_BUILD]]);
      expect(readSignIn).not.toHaveBeenCalled();
    });
  });

  it("fails unknown runtimes closed without caching or reading provider credentials", async () => {
    const { adapter, getProviderCredentialSetting } = buildAdapter();
    const authority = adapter.resolveAuthority({
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      model: model("future-runtime"),
      workspaceRootPath: "/runtime/app",
    });

    expect(authority).toEqual({ kind: "unsupported", runtime: "future-runtime" });
    expect(adapter.getAuthorityCacheKey(authority)).toBeNull();
    await expect(adapter.getReadiness(authority)).resolves.toEqual({
      configured: false,
      reason: "Credential readiness is unsupported for model runtime 'future-runtime'.",
      missing: null,
    });
    expect(getProviderCredentialSetting).not.toHaveBeenCalled();
  });

  it("keeps typed tuple keys collision-safe", () => {
    const { adapter } = buildAdapter();
    const left: ApplicationCredentialAuthority = {
      kind: "provider",
      providerId: "a|b:c",
    };
    const right: ApplicationCredentialAuthority = {
      kind: "provider",
      providerId: "a:b|c",
    };

    expect(adapter.getAuthorityCacheKey(left)).not.toBe(
      adapter.getAuthorityCacheKey(right),
    );
  });
});
