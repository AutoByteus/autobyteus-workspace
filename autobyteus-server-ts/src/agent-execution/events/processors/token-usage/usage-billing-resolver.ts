import type { ProviderApiKeySlot } from "autobyteus-ts/secrets/provider-api-key-resolver.js";
import type { ProviderRelayAccess, RelayedRuntimeKind } from "../../../../credential-proxy/provider-relays/provider-relay-access.js";
import { createServerLogger } from "../../../../logging/server-app-logger.js";
import { RuntimeKind } from "../../../../runtime-management/runtime-kind-enum.js";
import type { RunKeys } from "../../../../secret-management/run-keys.js";
import type { SecretManagementService } from "../../../../secret-management/services/secret-management-service.js";
import type { Billing } from "../../../../token-usage/domain/runtime-model.js";
import { isLocalModel } from "../../../../token-usage/pricing/token-price-config-provider.js";

const logger = createServerLogger("agent-execution.usage-billing");

export type UsageBilling = Readonly<{ billing: Billing; providerOrganizationId: string | null }>;

export type UsageBillingSources = Readonly<{
  runKeys: () => Pick<RunKeys, "heldOrganizationIdOf">;
  keyringOf: SecretManagementService["keyringOf"];
  /** `null`: this process runs no credential proxy, so nothing is relayed. */
  providerRelays: () => Pick<ProviderRelayAccess, "isRelayed" | "routeFor" | "routeForNativeProvider"> | null;
}>;

type Call = Readonly<{ runId: string; runtimeKind: string; modelProvider: string | null; reported: Billing }>;

const keySlotsOf = (provider: string): readonly ProviderApiKeySlot[] =>
  provider.toUpperCase() === "GEMINI" ? ["geminiAiStudioApiKey", "geminiVertexExpressApiKey"] : ["apiKey"];

/**
 * Who paid a model call: how it was billed and which organization paid (data contract C-4). The one rule for all runtimes. It
 * never fails a call: what cannot be read is `unknown`.
 */
export class UsageBillingResolver {
  private readonly loggedRuns = new Set<string>();

  constructor(private readonly sources: UsageBillingSources) {}

  async resolve(call: Call): Promise<UsageBilling> {
    try {
      return await this.billingOf(call);
    } catch (error) {
      if (!this.loggedRuns.has(call.runId)) {
        this.loggedRuns.add(call.runId);
        logger.warn(`Run '${call.runId}': how its model calls are paid cannot be read: ${error instanceof Error ? error.message : String(error)}`);
      }
      return { billing: "unknown", providerOrganizationId: null };
    }
  }

  private async billingOf(call: Call): Promise<UsageBilling> {
    const native = call.runtimeKind === RuntimeKind.AUTOBYTEUS;
    const relays = this.sources.providerRelays();
    // DeepSeek Harness has a relay route on every node, so the node itself must be relayed too.
    if (relays?.isRelayed()) {
      const route = native
        ? relays.routeForNativeProvider(call.modelProvider ?? "")
        : relays.routeFor(call.runtimeKind as RelayedRuntimeKind);
      if (route.kind === "relay") {
        // The key is the relay node's: this node does not know it.
        return { billing: route.relayCredentialKind === "loginToken" ? "subscription" : "per_token", providerOrganizationId: null };
      }
    }
    if (isLocalModel(call)) return { billing: "local", providerOrganizationId: null };
    if (native || call.runtimeKind === RuntimeKind.DEEPSEEK_HARNESS) {
      return { billing: "per_token", providerOrganizationId: call.modelProvider ? await this.heldOrganizationId(call.runId, call.modelProvider) : null };
    }
    return { billing: call.reported, providerOrganizationId: null };
  }

  /** Attribute usage only when one held key identifies the payer. Two Gemini services can make the organization ambiguous. */
  private async heldOrganizationId(runId: string, provider: string): Promise<string | null> {
    const held = await Promise.all(keySlotsOf(provider).map(async (credentialSlot) => {
      const keyring = this.keyringOf(provider, credentialSlot);
      return keyring ? this.sources.runKeys().heldOrganizationIdOf(runId, keyring) : null;
    }));
    const ids = held.filter((id): id is string => id !== null);
    return ids.length === 1 ? ids[0]! : null;
  }

  /** `null` for a provider without a keyring, such as a custom provider with a single key. */
  private keyringOf(providerId: string, credentialSlot: ProviderApiKeySlot): string | null {
    try {
      return this.sources.keyringOf({ kind: "llm", providerId, credentialSlot });
    } catch {
      return null;
    }
  }
}
