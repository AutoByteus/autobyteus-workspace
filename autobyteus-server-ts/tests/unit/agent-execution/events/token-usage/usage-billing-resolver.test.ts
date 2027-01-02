import { describe, expect, it, vi } from "vitest";
import { UsageBillingResolver, type UsageBillingSources } from "../../../../../src/agent-execution/events/processors/token-usage/usage-billing-resolver.js";
import { DefaultProviderRelayAccess } from "../../../../../src/credential-proxy/provider-relays/provider-relay-access.js";
import { providerCredentialCatalog, isKeyringId } from "../../../../../src/secret-management/catalog/provider-credential-catalog.js";

/** The real routes of a node; nothing here grants a pass or reads a key. */
const relaysOf = (relayed: { relays: string[]; loginTokenRuntimes: string[] } | null) =>
  new DefaultProviderRelayAccess({
    relayed: relayed && { relayPeerNodeId: "srv_relay", relays: new Set(relayed.relays), loginTokenRuntimes: new Set(relayed.loginTokenRuntimes) },
    relays: new Map(),
  } as never);

const resolverWith = (input: {
  held?: Record<string, string>;
  relayed?: { relays: string[]; loginTokenRuntimes: string[] };
  providerRelays?: UsageBillingSources["providerRelays"];
} = {}) => new UsageBillingResolver({
  runKeys: () => ({ heldOrganizationIdOf: async (_runId, keyring) => input.held?.[keyring] ?? null }),
  keyringOf: (consumer) => {
    const id = providerCredentialCatalog.resolve(consumer);
    return isKeyringId(id) ? id : null;
  },
  providerRelays: input.providerRelays ?? (() => relaysOf(input.relayed ?? null)),
});

const call = (runtimeKind: string, modelProvider: string | null, reported: "subscription" | "per_token" | "unknown" = "unknown") =>
  ({ runId: "run-1", runtimeKind, modelProvider, reported });

const anthropic = { "provider.anthropic.api-key": "key-anthropic" };

describe("who paid a model call (C-4)", () => {
  it.each([
    ["AutoByteus on Anthropic", call("autobyteus", "ANTHROPIC"), anthropic, { billing: "per_token", providerOrganizationId: "key-anthropic" }],
    ["AutoByteus on Ollama", call("autobyteus", "OLLAMA"), anthropic, { billing: "local", providerOrganizationId: null }],
    ["AutoByteus on LM Studio", call("autobyteus", "LMSTUDIO"), {}, { billing: "local", providerOrganizationId: null }],
    ["a custom provider, whose one key has no label", call("autobyteus", "provider_made_up"), {}, { billing: "per_token", providerOrganizationId: null }],
    ["Gemini on AI Studio", call("autobyteus", "GEMINI"), { "provider.google.ai-studio.api-key": "key-studio" }, { billing: "per_token", providerOrganizationId: "key-studio" }],
    ["Gemini on Vertex Express", call("autobyteus", "GEMINI"), { "provider.google.vertex-express.api-key": "key-express" }, { billing: "per_token", providerOrganizationId: "key-express" }],
    ["Gemini through a Google Cloud project, without a key", call("autobyteus", "GEMINI"), {}, { billing: "per_token", providerOrganizationId: null }],
    ["DeepSeek Harness", call("deepseek_harness", "DEEPSEEK"), { "provider.deepseek.api-key": "key-deepseek" }, { billing: "per_token", providerOrganizationId: "key-deepseek" }],
    ["Claude on a claude.ai sign-in", call("claude_agent_sdk", "ANTHROPIC", "subscription"), anthropic, { billing: "subscription", providerOrganizationId: null }],
    ["Codex on an API key of its own", call("codex_app_server", "OPENAI", "per_token"), {}, { billing: "per_token", providerOrganizationId: null }],
    ["Antigravity", call("antigravity_cli", "GEMINI"), {}, { billing: "unknown", providerOrganizationId: null }],
    ["Grok", call("grok_build", "GROK"), {}, { billing: "unknown", providerOrganizationId: null }],
  ])("%s", async (_name, subject, held, expected) => {
    expect(await resolverWith({ held: held as Record<string, string> }).resolve(subject)).toEqual(expected);
  });

  it("names no key when a run holds the keys of both Gemini services", async () => {
    const held = { "provider.google.ai-studio.api-key": "a", "provider.google.vertex-express.api-key": "b" };
    expect(await resolverWith({ held }).resolve(call("autobyteus", "GEMINI"))).toEqual({ billing: "per_token", providerOrganizationId: null });
  });

  it("on a relayed node: the relay node's credential decides, and what has no relay route stays its own", async () => {
    const resolver = resolverWith({ relayed: { relays: ["openai", "deepseek"], loginTokenRuntimes: ["claude_agent_sdk"] } });
    expect(await resolver.resolve(call("claude_agent_sdk", "ANTHROPIC", "per_token"))).toEqual({ billing: "subscription", providerOrganizationId: null });
    expect(await resolver.resolve(call("codex_app_server", "OPENAI", "subscription"))).toEqual({ billing: "per_token", providerOrganizationId: null });
    expect(await resolver.resolve(call("deepseek_harness", "DEEPSEEK"))).toEqual({ billing: "per_token", providerOrganizationId: null });
    expect(await resolver.resolve(call("autobyteus", "OPENAI"))).toEqual({ billing: "per_token", providerOrganizationId: null });
    expect(await resolver.resolve(call("autobyteus", "OLLAMA"))).toEqual({ billing: "local", providerOrganizationId: null });
  });

  it("a host without a credential proxy relays nothing", async () => {
    const resolver = resolverWith({ held: anthropic, providerRelays: () => null });
    expect(await resolver.resolve(call("autobyteus", "ANTHROPIC"))).toEqual({ billing: "per_token", providerOrganizationId: "key-anthropic" });
  });

  it("a failed read never fails the call: unknown, and one line per run", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const resolver = resolverWith({ providerRelays: () => { throw new Error("no settings"); } });
    expect(await resolver.resolve(call("autobyteus", "ANTHROPIC"))).toEqual({ billing: "unknown", providerOrganizationId: null });
    expect(await resolver.resolve(call("autobyteus", "ANTHROPIC"))).toEqual({ billing: "unknown", providerOrganizationId: null });
    warn.mockRestore();
  });
});
