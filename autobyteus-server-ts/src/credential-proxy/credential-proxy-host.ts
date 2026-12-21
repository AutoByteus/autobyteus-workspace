import { AgentToolsMcpLocalAccessGate } from "../agent-tools/mcp/agent-tools-mcp-local-access.js";
import { getSecretVaultRuntime } from "../secret-management/secret-vault-runtime.js";
import type { RunKeys } from "../secret-management/run-keys.js";
import type { SecretManagementService } from "../secret-management/services/secret-management-service.js";
import type { AgentDefinition } from "../agent-definition/domain/models.js";
import type { SkillSourceChangeObserver } from "../skills/domain/skill-source.js";
import { SkillService } from "../skills/services/skill-service.js";
import { SkillSourceService } from "../skills/services/skill-source-service.js";
import type { CredentialProxyRouteDependencies } from "./credential-proxy-routes.js";
import { CredentialProxyForwarder } from "./credential-proxy-forwarder.js";
import { CredentialProxyLocalServer } from "./credential-proxy-local-server.js";
import { DeliveryDefinitions } from "./delivery-definitions.js";
import { IntegrationAccessRule } from "./integration-access-rule.js";
import { IntegrationActivityLog } from "./integration-activity-log.js";
import { getIntegrationCatalog, type IntegrationCatalog } from "./integration-catalog.js";
import { integrationsDirectory } from "./integration-connection-service.js";
import { DefaultIntegrationRunAccess, type IntegrationRunAccess } from "./integration-run-access.js";
import {
  DefaultProviderRelayAccess,
  ProviderCallObservers,
  type ProviderRelayAccess,
} from "./provider-relays/provider-relay-access.js";
import { ProviderRelays } from "./provider-relays/provider-relays.js";
import { ProviderRelayPeerForwarder } from "./provider-relays/provider-relay-peer-forwarder.js";
import {
  relayedNodeSettings,
  relayLoginTokensEnabled,
  type RelayedNodeSettings,
} from "./provider-relays/provider-relay-settings.js";
import { ProviderRelayPeerHandler } from "./provider-relay-peer/provider-relay-peer-handler.js";
import { ProviderRelayActivityLog } from "./provider-relay-peer/provider-relay-activity-log.js";
import { RelayLoginTokenReader } from "./provider-relay-peer/relay-login-token-reader.js";
import { readRelayOffer } from "./provider-relay-peer/relay-offer.js";
import type { PeerRelayClient } from "../remote-collaboration/channel/peer-relay-client.js";
import { appConfigProvider } from "../config/app-config-provider.js";
import { RunPassRegistry } from "./run-pass-registry.js";
import { RegistryRunPassRevocation, type RunPassRevocation } from "./run-pass-revocation.js";

/**
 * The credential proxy as the studio server composes it: the integration access and the provider relay access for
 * backends, the end of a run's pass for the run managers, and the listener lifecycle.
 */
export interface CredentialProxyHost {
  readonly runAccess: IntegrationRunAccess;
  readonly providerRelayAccess: ProviderRelayAccess;
  /** The relay node's side of relayed calls from peers (C4), behind `/rest/remote/provider-relays`. */
  readonly providerRelayPeerHandler: ProviderRelayPeerHandler;
  /** C1's relay lists this node offers a node it starts now (a computer with AutoByteus, DEC-109). */
  relayOffer(): Promise<Readonly<Record<string, string>>>;
  readonly runPasses: RunPassRevocation;
  listen(): Promise<void>;
  close(): Promise<void>;
}

type AgentDefinitionLookup = Readonly<{ getAgentDefinitionById(id: string): Promise<AgentDefinition | null> }>;

/** The access rule is built from the composition's agent definitions, or given whole (tests). */
type AccessInput =
  | Readonly<{ agentDefinitions: AgentDefinitionLookup; access?: undefined }>
  | Readonly<{ access: Pick<IntegrationAccessRule, "grantsForAgent" | "allowsCall">; agentDefinitions?: undefined }>;

export const createCredentialProxyHost = (input: AccessInput & Readonly<{
  integrationsDir?: string;
  definitions?: DeliveryDefinitions;
  management?: () => SecretManagementService;
  /** The keys this process's runs work with; the vault runtime's by default. */
  runKeys?: RunKeys;
  fetchImpl?: typeof fetch;
  catalog?: Pick<IntegrationCatalog, "entries" | "isSourceRegistered" | "describe"> & SkillSourceChangeObserver;
  relays?: ProviderRelays;
  /** Told before a source changes, so a removed source takes its integrations' connections with it (DEC-015). */
  skillSources?: Pick<SkillSourceService, "setSourceChangeObserver"> | null;
  /** C1 of this node; read from the settings by default. */
  relayed?: RelayedNodeSettings | null;
  /** The remote collaboration's relay client, read on use (it is composed later, FU-011); needed on a relayed node. */
  peerRelayClient: () => Pick<PeerRelayClient, "relay">;
  /** Where the relay node keeps its activity log (C5); the app data folder by default. */
  appDataDir?: string;
  logins?: Pick<RelayLoginTokenReader, "readCodexLogin" | "readGrokLogin">;
  loginTokensEnabled?: () => boolean;
}>): CredentialProxyHost => {
  const integrationsDir = input.integrationsDir ?? integrationsDirectory();
  const definitions = input.definitions ?? new DeliveryDefinitions();
  const catalog = input.catalog ?? getIntegrationCatalog();
  const access = input.access ?? new IntegrationAccessRule({
    catalog, definitions, agentDefinitions: input.agentDefinitions, skills: SkillService.getInstance(),
  });
  const skillSources = input.skillSources === undefined ? SkillSourceService.getInstance() : input.skillSources;
  skillSources?.setSourceChangeObserver(catalog);
  const settings = input.relayed === undefined ? relayedNodeSettings() : input.relayed;
  const { server, relays, forwarder, management, passes, providerRelayAccess, runPasses } = createRunProxy({
    integrations: { definitions, access, catalog, activity: new IntegrationActivityLog(integrationsDir) },
    peer: settings ? { settings, client: input.peerRelayClient } : null,
    relays: input.relays, runKeys: input.runKeys, management: input.management, fetchImpl: input.fetchImpl,
  });
  const runAccess = new DefaultIntegrationRunAccess({
    access, definitions, passes, catalog, proxyBaseUrl: () => server.requireBaseUrl(),
  });
  const logins = input.logins ?? new RelayLoginTokenReader();
  const loginTokensEnabled = input.loginTokensEnabled ?? relayLoginTokensEnabled;
  const providerRelayPeerHandler = new ProviderRelayPeerHandler({
    relays,
    forwarder,
    management,
    logins,
    activity: new ProviderRelayActivityLog(input.appDataDir ?? appConfigProvider.config.getAppDataDir()),
    loginTokensEnabled,
  });
  return Object.freeze({
    runAccess,
    providerRelayAccess,
    providerRelayPeerHandler,
    relayOffer: () => readRelayOffer({ relays, management, logins, loginTokensEnabled }),
    runPasses,
    listen: () => server.listen(),
    close: async () => {
      skillSources?.setSourceChangeObserver(null);
      await server.close();
    },
  });
};

/** A standalone application host has only the run relays, no integration routes, skills or peer services. */
export const createProviderOnlyProxy = (): Pick<CredentialProxyHost, "providerRelayAccess" | "runPasses" | "listen" | "close"> => {
  const { server, providerRelayAccess, runPasses } = createRunProxy({ integrations: null, peer: null });
  return { providerRelayAccess, runPasses, listen: () => server.listen(), close: () => server.close() };
};

/** One loopback listener and pass registry per process, shared by its enabled routes. */
const createRunProxy = (input: Readonly<{
  integrations: Pick<CredentialProxyRouteDependencies, "definitions" | "access" | "catalog" | "activity"> | null;
  peer: { settings: RelayedNodeSettings; client: () => Pick<PeerRelayClient, "relay"> } | null;
  relays?: ProviderRelays;
  runKeys?: RunKeys;
  management?: () => SecretManagementService;
  fetchImpl?: typeof fetch;
}>) => {
  const passes = new RunPassRegistry();
  const relays = input.relays ?? new ProviderRelays();
  const observers = new ProviderCallObservers();
  const management = input.management ?? (() => getSecretVaultRuntime().requireService());
  const runKeys = input.runKeys ?? getSecretVaultRuntime().runKeys;
  const relayed = input.peer?.settings ?? null;
  const forwarder = new CredentialProxyForwarder(input.fetchImpl);
  const peerForwarder = input.peer
    ? new ProviderRelayPeerForwarder({ relayNodeId: input.peer.settings.relayPeerNodeId, client: input.peer.client })
    : null;
  const server = new CredentialProxyLocalServer((self) => {
    const gate = new AgentToolsMcpLocalAccessGate();
    const proxyBaseUrl = () => self.requireBaseUrl();
    return Object.freeze({
      integrations: input.integrations
        ? { ...input.integrations, gate, passes, management, forwarder, proxyBaseUrl }
        : null,
      relays: Object.freeze({ gate, passes, relays, observers, management, runKeys, forwarder, proxyBaseUrl, peerForwarder }),
    });
  });
  const proxyBaseUrl = () => server.requireBaseUrl();
  const providerRelayAccess = new DefaultProviderRelayAccess({ relayed, relays, passes, observers, management, runKeys, proxyBaseUrl });
  const runPasses = new RegistryRunPassRevocation(passes, runKeys);
  return { server, relays, forwarder, management, passes, providerRelayAccess, runPasses };
};
