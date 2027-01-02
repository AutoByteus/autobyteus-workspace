import { AgentBackgroundTaskViewResolver } from './types/agent-background-task-view.js';
import { buildSchema } from 'type-graphql';
import { HealthResolver } from './types/health.js';
import { ServerSettingsResolver } from './types/server-settings.js';
import { PersonProfileResolver } from './types/person-profile.js';
import { ApplicationResolver } from './types/application.js';
import { ApplicationAgentActivityResolver } from './types/application-agent-activity.js';
import { SkillResolver } from './types/skills.js';
import { AgentRunResolver } from './types/agent-run.js';
import { AgentTeamRunResolver } from './types/agent-team-run.js';
import { WorkspaceResolver } from './types/workspace.js';
import { AgentDefinitionResolver } from './types/agent-definition.js';
import { AgentTeamDefinitionResolver } from './types/agent-team-definition.js';
import { AgentOrgDefinitionResolver } from './types/agent-org-definition.js';
import { AgentOrgRunResolver } from './types/agent-org-run.js';
import { AgentRunCollaborationResolver } from './types/agent-run-collaboration.js';
import { RunTreeResolver } from './types/run-tree.js';
import { CollaborationParticipantMessagesResolver } from './types/collaboration-participant-messages.js';
import { TokenUsageStatisticsResolver } from './types/token-usage-stats.js';
import { TokenUsageAnalyticsResolver } from './types/token-usage-analytics.js';
import { AgentCustomizationOptionsResolver } from './types/agent-customization-options.js';
import { FileExplorerResolver } from './types/file-explorer.js';
import { LlmProviderResolver } from './types/llm-provider.js';
import { ToolManagementResolver } from './types/tool-management.js';
import { McpServerResolver } from './types/mcp-server.js';
import { MemoryExplorerResolver } from './types/memory-explorer.js';
import { SemanticMemoryViewResolver } from './types/semantic-memory-view.js';
import { MemoryViewResolver } from './types/memory-view.js';
import { MemorySearchResolver } from './types/memory-search.js';
import { MemorySyncResolver } from './types/memory-sync.js';
import { RemoteCollaborationSettingsResolver } from './types/remote-collaboration-settings.js';
import { PrivateNetworkResolver } from './types/private-network.js';
import { RunHistoryResolver } from './types/run-history.js';
import { ProjectRunHistoryResolver } from './types/project-run-history.js';
import { RunFileChangesResolver } from './types/run-file-changes.js';
import { TeamRunHistoryResolver } from './types/team-run-history.js';
import { AgentRunHistoryPageResolver } from './types/agent-run-history-page.js';
import { RuntimeAvailabilityResolver } from './types/runtime-availability.js';
import { AgentPackageResolver } from './types/agent-packages.js';
import { ApplicationListingResolver } from './types/application-listing.js';
import { ApplicationPackageResolver } from './types/application-packages.js';
import { AppDataMigrationResolver } from './types/app-data-migrations.js';
import { DateTimeScalar } from './scalars/date-time.js';
import { SecretStorageResolver } from './types/secret-storage.js';
import { IntegrationsResolver } from './types/integrations.js';
import { DefinitionProblemsResolver } from './types/definition-problems.js';
import { AgentPackageDefinitionsResolver } from './types/agent-package-definitions.js';
import { CollaborationRootHistoryResolver } from './types/collaboration-root-history.js';
import { ProjectResolver } from './types/projects.js';
import { ProjectTaskResolver } from './types/project-tasks.js';
import { ProjectTaskSearchResolver } from './types/project-task-search.js';
import { EmbeddingModelResolver } from './types/embeddings.js';
import { UpdateNotificationResolver } from './types/update-notifications.js';
import { AgentRuntimesResolver } from './types/agent-runtimes.js';
import { AvailableAgentRuntimesResolver } from './types/available-agent-runtimes.js';
import { ModelRoutingResolver } from './types/model-routing.js';
import { SwitchProposalResolver } from './types/switch-proposal.js';
import { PendingRemoteStartsResolver } from './types/pending-remote-starts.js';
import { ExtensionsResolver } from './types/extensions.js';
import { FileSharesResolver } from './types/file-shares.js';
import { OldSkillLinksResolver } from './types/old-skill-links.js';

export async function buildGraphqlSchema() {
  return buildSchema({
    resolvers: [
      HealthResolver,
      ServerSettingsResolver,
      PersonProfileResolver,
      ApplicationResolver,
      ApplicationAgentActivityResolver,
      SkillResolver,
      AgentRunResolver,
      AgentBackgroundTaskViewResolver,
      AgentTeamRunResolver,
      WorkspaceResolver,
      AgentDefinitionResolver,
      AgentTeamDefinitionResolver,
      AgentOrgDefinitionResolver,
      AgentOrgRunResolver,
      AgentRunCollaborationResolver,
      RunTreeResolver,
      CollaborationParticipantMessagesResolver,
      TokenUsageStatisticsResolver,
      TokenUsageAnalyticsResolver,
      AgentCustomizationOptionsResolver,
      FileExplorerResolver,
      LlmProviderResolver,
      ToolManagementResolver,
      McpServerResolver,
      MemoryExplorerResolver,
      SemanticMemoryViewResolver,
      MemoryViewResolver,
      MemorySearchResolver,
      MemorySyncResolver,
      RemoteCollaborationSettingsResolver,
      PrivateNetworkResolver,
      ExtensionsResolver,
      FileSharesResolver,
      RunHistoryResolver,
      ProjectRunHistoryResolver,
      RunFileChangesResolver,
      TeamRunHistoryResolver,
      AgentRunHistoryPageResolver,
      RuntimeAvailabilityResolver,
      AgentPackageResolver,
      ApplicationPackageResolver,
      ApplicationListingResolver,
      AppDataMigrationResolver,
      UpdateNotificationResolver,
      SecretStorageResolver,
      IntegrationsResolver,
      DefinitionProblemsResolver,
      AgentPackageDefinitionsResolver,
      CollaborationRootHistoryResolver,
      ProjectResolver,
      ProjectTaskResolver,
      ProjectTaskSearchResolver,
      EmbeddingModelResolver,
      AgentRuntimesResolver,
      AvailableAgentRuntimesResolver,
      ModelRoutingResolver,
      SwitchProposalResolver,
      PendingRemoteStartsResolver,
      OldSkillLinksResolver,
    ],
    scalarsMap: [{ type: Date, scalar: DateTimeScalar }],
  });
}
