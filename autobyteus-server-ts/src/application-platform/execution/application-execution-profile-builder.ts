import { AgentRunPlatformNotices, type AgentRunPlatformNoticeSource } from "../../agent-execution/domain/agent-run-platform-notices.js";
import { backendFactoriesOf, type AgentRunExecutionProfile } from "../../agent-execution/runtime/agent-run-execution-profile.js";
import type { AgentDefinitionService } from "../../agent-definition/services/agent-definition-service.js";
import type { AgentProviderFactoryBuilder } from "../../agent-execution/providers/agent-provider-factory-builder.js";
import { readPendingRuntimeHandover } from "../../agent-memory/services/runtime-handover-reader.js";
import type {
  AgentToolMcpSessionAuthorityFactory,
  ScopedAgentToolMcpSessionAuthority,
} from "../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import { getWorkJournalService } from "../../agent-work-journal/services/work-journal-service.js";
import type { PeerDiscoveryAccess } from "../../agent-collaboration/execution/remote/peer-discovery-channel.js";
import type { ApplicationAgentToolCapability } from "../../application-agent-tools/services/application-agent-tool-capability.js";
import {
  ApplicationPublishedArtifactRelayService,
  type ApplicationPublishedArtifactBindingReader,
  type ApplicationPublishedArtifactDeliverySink,
} from "../../application-orchestration/services/application-published-artifact-relay-service.js";
import type { ProviderRelayAccess } from "../../credential-proxy/provider-relays/provider-relay-access.js";
import { RuntimeHandoverNoticeService } from "../../runtime-handover-notices/services/runtime-handover-notice-service.js";
import type { PublishedArtifactPublisher } from "../../services/published-artifacts/published-artifact-publisher.js";

export type ApplicationExecutionProfileInput = Readonly<{
  scopeIdentity: string;
  agentDefinitionService: AgentDefinitionService;
  agentToolMcpSessionAuthorities: AgentToolMcpSessionAuthorityFactory;
  agentProviderFactoryBuilder: AgentProviderFactoryBuilder;
  /** The process's one artifact publisher (from `ApplicationRunAccess`): the app's sessions publish through it. */
  publisher: PublishedArtifactPublisher;
  applicationAgentTools: ApplicationAgentToolCapability;
  bindingReader: ApplicationPublishedArtifactBindingReader;
  artifactDeliverySink: ApplicationPublishedArtifactDeliverySink;
  /** The host's provider relays for application runs (`null`: the host runs no credential proxy). */
  providerRelayAccess: ProviderRelayAccess | null;
  peerDiscovery: PeerDiscoveryAccess;
  /**
   * The host's other observers of an application's runs (autobyteus-771 AR-004: the studio's usage-limit detector, so an
   * application's run gets a proposal at its card); none on a host that does not compose them.
   */
  platformNoticeSources: readonly AgentRunPlatformNoticeSource[];
}>;

export type ApplicationExecutionProfile = Readonly<{
  profile: AgentRunExecutionProfile;
  /** The Agent Tools MCP authority of the applications' runs: blocked when the platform quiesces, closed when it closes. */
  authority: ScopedAgentToolMcpSessionAuthority;
}>;

/**
 * The rules an application's run runs with (autobyteus-80, the Application profile): runtime sessions with the
 * application's tools and no integration access, its own Agent Tools MCP sessions, the relay of its published artifacts
 * to the application, and the runtime hand-over notice of a session renewal (autobyteus-599) as its only platform notice, with the
 * host's other observers of its runs (the studio's usage-limit detector).
 */
export const buildApplicationExecutionProfile = (input: ApplicationExecutionProfileInput): ApplicationExecutionProfile => {
  const assembly = input.agentToolMcpSessionAuthorities.begin({ scopeIdentity: input.scopeIdentity });
  let authority: ScopedAgentToolMcpSessionAuthority | null = null;
  try {
    authority = assembly.complete({
      executionCapabilities: {
        publishedArtifactPublisher: input.publisher,
        applicationAgentTools: input.applicationAgentTools,
      },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const providerFactories = input.agentProviderFactoryBuilder.createForExecution({
      agentDefinitionService: input.agentDefinitionService,
      agentToolMcpRunSessions: authority.runSessions,
      applicationAgentTools: input.applicationAgentTools,
      // Application runs get no integration access.
      integrationRunAccess: null,
      providerRelayAccess: input.providerRelayAccess,
      peerDiscovery: input.peerDiscovery,
    });
    const notices = new AgentRunPlatformNotices([new RuntimeHandoverNoticeService({
      journals: getWorkJournalService(),
      readPending: readPendingRuntimeHandover,
    }), ...input.platformNoticeSources]);
    const profile: AgentRunExecutionProfile = Object.freeze({
      kind: "application",
      backendFactories: backendFactoriesOf(providerFactories),
      runSessions: authority.runSessions,
      artifactRelay: new ApplicationPublishedArtifactRelayService({
        bindingReader: input.bindingReader,
        artifactDeliverySink: input.artifactDeliverySink,
      }),
      inputPreface: notices,
      lifecycleObserver: notices,
    });
    return Object.freeze({ profile, authority });
  } catch (error) {
    if (authority) authority.close();
    else assembly.abort();
    throw error;
  }
};
