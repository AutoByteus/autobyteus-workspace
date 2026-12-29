import type { TranslationCatalog } from "../../runtime/types";

const messages = {
  "workspace.components.workspace.tools.BrowserPanel.back": "Back",
  "workspace.components.workspace.tools.BrowserPanel.forward": "Forward",
  "workspace.components.conversation.SkillRequestChips.sentToTheAgentAs": "Sent to the agent as",
  "workspace.components.conversation.segments.SystemTaskNotificationSegment.skillUpdated": "Skill updated",
  "workspace.components.conversation.segments.SystemTaskNotificationSegment.runtimeChanged": "Agent runtime changed",
  "workspace.components.conversation.segments.SystemTaskNotificationSegment.toolsUpdated": "Tools updated",
  "workspace.components.conversation.segments.SystemTaskNotificationSegment.applicationRestarted": "Application restarted",
  "workspace.components.conversation.segments.SystemTaskNotificationSegment.accountChange": "Account change",
  "workspace.components.conversation.segments.SystemTaskNotificationSegment.runtimeOrModelChanged": "Agent runtime or model changed",
  "workspace.components.conversation.segments.SystemTaskNotificationSegment.backgroundTasksFinished": "Background tasks finished",
  "workspace.components.conversation.segments.SystemTaskNotificationSegment.platformNotice": "Platform notice",
  "workspace.components.conversation.UserMessage.peerOwner": "Owner of node {{name}}",
  "workspace.components.conversation.segments.SystemTaskNotificationSegment.newTask": "New task",
  "fileExplorer.workspaceUnavailable": "Workspace details are unavailable. Refresh or reopen Settings to load the saved workspace.",
  "workspace.teamCopy.loading": "Reading saved Team configuration…",
  "workspace.runModelConfig.orgOwnershipUnavailable": "This Org run is application-owned. Its model settings cannot be edited here.",
  "workspace.agentOrg.inspectionUnavailable": "Saved Agent Org data is unavailable. No run was started.",
  "workspace.runModelConfig.loading": "Loading run configuration…",
  "workspace.runModelConfig.loadingModels": "Loading model options…",
  "workspace.runModelConfig.catalogError": "Model options could not be loaded. Saved settings were not changed.",
  "workspace.runModelConfig.selectedModelUnavailable": "The selected model is unavailable for the current runtime.",
  "workspace.runModelConfig.retry": "Retry",
  "workspace.runModelConfig.noAdjustableSettings": "This model has no adjustable settings.",
  "workspace.runModelConfig.nativeModelHelp": "A model with a smaller or unknown context window starts a fresh session that continues from the work journal.",
  "workspace.runModelConfig.externalModelHelp": "Choose any model offered by this runtime. The runtime handles context limits when the run resumes.",
  "workspace.runModelConfig.unknownModelHelp": "Replacement models for this runtime are unavailable.",
  "workspace.runModelConfig.optionsUnavailable": "Runtime model options are unavailable. Refresh this run to retry; its saved model identity remains visible.",
  "workspace.runModelConfig.validation.required": "A value is required.",
  "workspace.runModelConfig.validation.type": "Enter a value of type {expected}.",
  "workspace.runModelConfig.validation.enum": "Choose one of the supported options.",
  "workspace.runModelConfig.validation.minimum": "Value must be at least {expected}.",
  "workspace.runModelConfig.validation.maximum": "Value must be at most {expected}.",
  "workspace.runModelConfig.validation.pattern": "Value does not match the required format.",
  "workspace.runModelConfig.validation.schema_pattern": "The current model schema contains an invalid format rule.",
  "workspace.runModelConfig.thinkingAdvancedOnly": "Use the model settings below to control thinking.",
  "workspace.team.recovery.exhausted":
    "Live updates could not recover automatically. Select this Team member again to reload the complete conversation.",
  "workspace.components.workspace.history.RunSectionPanel.stream_recovery_wait":
    "This Team is still working. Wait for it to finish, then select this Team member again.",
  "workspace.components.workspace.history.RunSectionPanel.stream_recovery_retry":
    "Team activity changed while the conversation was being reloaded. Select this Team member again to retry.",
  "workspace.agentOrg.recovery.exhausted":
    "Live updates could not recover automatically. Select this Agent Org again to reload a verified complete conversation.",
  "workspace.agentOrg.connecting": "Connecting to Agent Org…",
  "workspace.agentOrg.stoppedHistory.title": "Stopped Agent Org",
  "workspace.agentOrg.stoppedHistory.description":
    "Select a member from the historical run in the sidebar to continue from its saved state.",
  "workspace.agentOrg.activeUnfocused.title": "Choose an Agent or Team",
  "workspace.agentOrg.activeUnfocused.description":
    "Select a member from the active Agent Org in the sidebar. Teams focus their coordinator first.",
  "workspace.agentOrg.history.refreshLabel": "Refresh Agent Org history",
  "workspace.collaboration.identity.details": "Participant details",
  "workspace.collaboration.identity.address": "Address",
  "workspace.collaboration.identity.agentRun": "Agent run",
  "workspace.collaboration.identity.hostRun": "Host run",
  "workspace.collaboration.identity.executionRun": "Execution run",
  "workspace.collaboration.identity.teamRun": "Team run",
  "workspace.collaboration.identity.node": "Node",
  "workspace.agentOrg.history.collectionLabel": "Orgs",
  "workspace.agentOrg.history.stopLabel": "Stop Agent Org",
  "workspace.agentOrg.history.archiveLabel": "Archive Agent Org history",
  "workspace.agentOrg.history.deleteLabel": "Delete Agent Org history permanently",
  "workspace.agentOrg.history.deleteConfirmation": "Delete this Agent Org history permanently? This removes only this run and cannot be undone; its task agents' memory is kept.",
  "workspace.agentOrg.history.archived": "Agent Org history archived.",
  "workspace.agentOrg.history.archiveFailed": "Failed to archive Agent Org history. Please try again.",
  "workspace.agentOrg.history.deleted": "Agent Org history deleted permanently.",
  "workspace.agentOrg.history.deleteFailed": "Failed to delete Agent Org history. Please try again.",
  "workspace.agentOrg.history.navigationCleanupFailed": "The Agent Org history changed, but the workspace could not leave the removed run. Select another item to continue.",
  "workspace.history.groupArchive.archiveAll": "Archive all runs",
  "workspace.history.groupArchive.stopRunningFirst": "Stop running runs first.",
  "workspace.history.groupArchive.confirmTitle": "Archive all runs?",
  "workspace.history.groupArchive.confirmAllRuns": "{{name}} — all runs will be hidden from history.",
  "workspace.history.groupArchive.confirmCountedRuns": "{{name}} · {{runs}} will be hidden from history.",
  "workspace.history.groupArchive.confirmButton": "Archive all",
  "workspace.history.groupArchive.runCountOne": "1 run",
  "workspace.history.groupArchive.runCountOther": "{{count}} runs",
  "workspace.history.groupArchive.archived": "Archived {{runs}}.",
  "workspace.history.groupArchive.archivedWithFailures": "Archived {{runs}}. {{failed}} failed.",
  "workspace.history.groupArchive.failed": "Archive failed. Try again.",
  "workspace.agentOrg.history.workspaces": "Workspaces",
  "workspace.agentOrg.history.running": "Running",
  "workspace.agentOrg.history.stopped": "Stopped",
  "workspace.agentOrg.history.error": "Error",
  "workspace.agentOrg.history.newRun": "New - {{name}}",
  "workspace.agentOrg.history.expandRun": "Expand {{name}} descendants",
  "workspace.agentOrg.history.collapseRun": "Collapse {{name}} descendants",
  "workspace.agentOrg.history.executionHierarchy": "{{name}} execution hierarchy",
  "workspace.agentOrg.history.empty": "No Agent Org run history yet.",
  "workspace.agentOrg.history.relativeNow": "now",
  "workspace.agentOrg.history.relativeMinutes": "{{count}}m",
  "workspace.agentOrg.history.relativeHours": "{{count}}h",
  "workspace.agentOrg.history.relativeDays": "{{count}}d",
  "workspace.agentOrg.runConfig.orgLabel": "Agent Org",
  "workspace.components.conversation.segments.renderer.MermaidDiagram.expand_diagram":
    "Expand diagram",
  "workspace.components.conversation.segments.renderer.MermaidDiagram.viewer":
    "Diagram viewer",
  "workspace.components.conversation.segments.renderer.MermaidDiagram.zoom_out":
    "Zoom out",
  "workspace.components.conversation.segments.renderer.MermaidDiagram.zoom_in":
    "Zoom in",
  "workspace.components.conversation.segments.renderer.MermaidDiagram.fit_diagram":
    "Fit diagram",
  "workspace.components.conversation.segments.renderer.MermaidDiagram.close_viewer":
    "Close diagram viewer",
  "workspace.components.conversation.segments.renderer.MarkdownRenderer.open_file":
    "Open {{file}} in Files",
  "workspace.components.conversation.segments.renderer.MarkdownRenderer.file_on_other_node":
    "This file is on {{node}}, where this run runs.",
  "workspace.components.conversation.segments.renderer.MarkdownRenderer.file_preview_failed":
    "The file preview could not be opened.",
  "workspace.components.mobile.views.MobileFiles.node_file_not_found":
    "This file was not found on the computer.",
  "workspace.components.mobile.views.MobileFiles.node_file_is_folder":
    "This path is a folder, not a file.",
  "workspace.components.mobile.views.MobileFileViewer.retry":
    "Retry",
  "workspace.components.workspace.config.RunConfigPanel.title.agentConfiguration":
    "Agent Configuration",
  "workspace.components.workspace.config.RunConfigPanel.title.teamConfiguration":
    "Team Configuration",
  "workspace.components.workspace.config.RunConfigPanel.title.configuration":
    "Configuration",
  "workspace.components.workspace.config.TeamRunConfigForm.member_overrides_count":
    "{{count}} overridden",
  "workspace.components.workspace.config.TeamScopeConfigEditor.customized": "Customized",
  "workspace.components.workspace.config.TeamScopeConfigEditor.inherited": "Inherited",
  "workspace.components.mobile.views.MobileActivityDetail.logs":
    "Logs ({{count}})",
  "workspace.components.mobile.views.MobileActivityDetail.status":
    "Status",
  "workspace.components.mobile.views.MobileActivityDetail.call":
    "Call",
  "workspace.components.mobile.views.MobileActivityDetail.no_longer_available":
    "This activity is no longer available.",
  "workspace.components.progress.CompactionActivityItem.memory_compaction":
    "Memory compaction",
  "workspace.components.progress.BackgroundTaskPanel.trackedExplanation": "Tracked commands continuing beyond their turn. Recent runtime observations, not all system processes.",
  "workspace.components.progress.BackgroundTaskPanel.lastKnown": "Recorded / last-known rows; running counts are unconfirmed.",
  "workspace.components.progress.BackgroundTaskPanel.loading": "Checking this agent’s background tasks…",
  "workspace.components.progress.BackgroundTaskPanel.unavailable": "Current background-task inspection is unavailable.",
  "workspace.components.progress.BackgroundTaskPanel.recordedCounts": "{{running}} last-known running · {{total}} recorded",
  "workspace.components.progress.BackgroundTaskPanel.unconfirmedCounts": "Current count unavailable",
  "workspace.components.progress.BackgroundTaskPanel.trackedEmpty": "No tracked background commands",
  "workspace.components.progress.BackgroundTaskPanel.shellCommand": "Shell command",
  "workspace.components.progress.BackgroundTaskPanel.status.unknown": "Unknown",
  "workspace.components.progress.BackgroundTaskPanel.observed": "{{id}} · observed {{time}}",
  "workspace.components.progress.BackgroundTaskPanel.exitCode": "Exit code {{code}}",
  "workspace.components.progress.BackgroundTaskPanel.end.timeLimit": "Stopped: it reached its time limit — not a failure of the command",
  "workspace.components.progress.BackgroundTaskPanel.end.lowMemory": "Stopped: the computer was low on memory",
  "workspace.components.progress.BackgroundTaskPanel.end.runEnded": "Stopped: the run ended",
  "workspace.components.progress.BackgroundTaskPanel.noRun": "Select an agent to see its background tasks.",
  "workspace.components.progress.BackgroundTaskPanel.title":
    "Background Tasks",
  "workspace.components.progress.BackgroundTaskPanel.counts":
    "{{running}} running · {{total}} total",
  "workspace.components.progress.BackgroundTaskPanel.empty":
    "No background tasks",
  "workspace.components.progress.BackgroundTaskPanel.untitled":
    "Background task",
  "workspace.components.progress.BackgroundTaskPanel.kind.shell":
    "Shell",
  "workspace.components.progress.BackgroundTaskPanel.kind.subagent":
    "Subagent",
  "workspace.components.progress.BackgroundTaskPanel.kind.monitor":
    "Monitor",
  "workspace.components.progress.BackgroundTaskPanel.kind.workflow":
    "Workflow",
  "workspace.components.progress.BackgroundTaskPanel.kind.other":
    "Task",
  "workspace.components.progress.BackgroundTaskPanel.status.running":
    "Running",
  "workspace.components.progress.BackgroundTaskPanel.status.completed":
    "Completed",
  "workspace.components.progress.BackgroundTaskPanel.status.failed":
    "Failed",
  "workspace.components.progress.BackgroundTaskPanel.status.stopped":
    "Stopped",
  "workspace.components.progress.SystemInstructionActivityItem.title":
    "System instructions",
  "workspace.components.progress.SystemInstructionActivityItem.available":
    "Available",
  "workspace.components.progress.SystemInstructionActivityItem.character_count":
    "{{count}} characters",
  "workspace.components.progress.SystemInstructionActivityItem.captured_at":
    "Captured {{time}}",
  "workspace.components.progress.SystemInstructionActivityItem.aria_label":
    "{{title}}. {{source}}. {{availability}}. Captured {{time}}. {{count}} characters.",
  "workspace.components.progress.SystemInstructionActivityItem.source.native":
    "AutoByteus-supplied · AutoByteus configured system prompt",
  "workspace.components.progress.SystemInstructionActivityItem.source.claude":
    "AutoByteus-supplied · Claude Agent SDK systemPrompt",
  "workspace.components.progress.SystemInstructionActivityItem.source.codex":
    "AutoByteus-supplied · Codex App Server baseInstructions",
  "workspace.components.progress.SystemInstructionActivityItem.source.grok":
    "AutoByteus-supplied · Grok Build rules",
  "workspace.components.progress.SystemInstructionActivityItem.source.deepseekHarness":
    "AutoByteus-supplied · DeepSeek Harness instructions plugin",
  "workspace.components.progress.SystemInstructionActivityItem.source.unknown":
    "AutoByteus-supplied system instructions",
  "workspace.components.workspace.team.TeamOverviewPanel.messages": "Messages",
  "workspace.components.workspace.team.TeamOverviewPanel.messages_count":
    "Messages",
  "workspace.components.workspace.team.TeamCommunicationPanel.sent_messages":
    "Sent",
  "workspace.components.workspace.team.TeamCommunicationPanel.received_messages":
    "Received",
  "workspace.components.workspace.team.TeamCommunicationPanel.to_counterpart":
    "to",
  "workspace.components.workspace.team.TeamCommunicationPanel.from_counterpart":
    "from",
  "workspace.components.workspace.team.TeamCommunicationPanel.unknown_teammate":
    "Unknown teammate",
  "workspace.components.workspace.team.TeamCommunicationPanel.no_focused_member":
    "Select a team member to view communication.",
  "workspace.components.workspace.team.TeamCommunicationPanel.loading_messages":
    "Loading messages…",
  "workspace.components.workspace.team.TeamCommunicationPanel.messages_unavailable":
    "These messages can't be shown",
  "workspace.components.workspace.team.TeamCommunicationPanel.empty_title":
    "No team messages yet",
  "workspace.components.workspace.team.TeamCommunicationPanel.empty_detail":
    "Accepted inter-agent messages will appear here with their reference files.",
  "workspace.components.workspace.team.TeamCommunicationPanel.empty_title_own":
    "No messages yet",
  "workspace.components.workspace.team.TeamCommunicationPanel.empty_detail_own":
    "Messages this agent sends or receives will appear here with their reference files.",
  "workspace.components.workspace.team.TeamCommunicationPanel.load_more":
    "Load more",
  "workspace.components.workspace.team.TeamCommunicationPanel.loading_more":
    "Loading…",
  "workspace.components.workspace.team.TeamCommunicationPanel.load_more_failed":
    "Couldn't load more messages",
  "workspace.components.workspace.team.TeamCommunicationPanel.select_message":
    "Select a message to read the full content.",
  "workspace.components.workspace.team.TeamCommunicationPanel.loading_reference":
    "Loading reference file...",
  "workspace.components.workspace.team.TeamCommunicationPanel.reference_unavailable":
    "Reference file unavailable",
  "workspace.components.workspace.team.TeamCommunicationPanel.reference_unavailable_detail":
    "The file may have been deleted, moved, or become unreadable.",
  "workspace.components.workspace.team.TeamCommunicationPanel.reference_not_found_detail":
    "This file's message could not be found in this conversation.",
  "workspace.components.workspace.team.TeamCommunicationPanel.preview":
    "Preview",
  "workspace.components.workspace.team.TeamCommunicationPanel.raw": "Raw",
  "workspace.components.workspace.team.TeamCommunicationPanel.maximize_view":
    "Maximize view",
  "workspace.components.workspace.team.TeamCommunicationPanel.restore_view":
    "Restore view",
  "workspace.components.workspace.team.TeamCommunicationPanel.reference_count_label":
    "{{count}} reference files",
  "workspace.components.workspace.team.TeamCommunicationPanel.show_all_references":
    "Show all {{count}} files",
  "workspace.components.workspace.team.AgentTeamEventMonitor.no_activity_yet":
    "No activity yet.",
  "workspace.components.workspace.team.TeamTaskAgentActivityBar.active_task_agents":
    "Active task agents",
  "workspace.components.workspace.team.TeamTaskAgentActivityBar.task_agent_badge":
    "Task agent",
  "workspace.components.workspace.team.TeamTaskAgentActivityBar.approval_required":
    "Approval required",
  "workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.temporary_execution_title":
    "Temporary task execution",
  "workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.team_status_running":
    "Team status: Running",
  "workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.team_status_error":
    "Team status: Error",
  "workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.team_status_idle":
    "Team status: Idle",
  "workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.team_status_offline":
    "Team status: Offline",
  "workspace.history.hierarchy.tree_label": "{{name}} organization tree",
  "workspace.history.hierarchy.role.agent": "Agent",
  "workspace.history.hierarchy.leaving": "Leaving",
  "workspace.history.hierarchy.leaving_title": "Removed from the team; finishing its current turn",
  "workspace.history.delegatedRunTask.locate": "Show Task in Projects: {{title}}",
  "workspace.history.delegatedRunTask.accessible": "Task: {{title}}",
  "workspace.history.hierarchy.role.temporary_task_team": "Temporary task team",
  "workspace.history.hierarchy.role.temporary_task_agent": "Temporary task agent",
  "workspace.history.hierarchy.identity": "{{role}} · {{name}} · {{address}}",
  "workspace.history.hierarchy.tree_item": "{{role}}, {{name}}, level {{level}}, {{status}}, {{address}}",
  "workspace.history.hierarchy.expand": "Expand {{name}}",
  "workspace.history.hierarchy.collapse": "Collapse {{name}}",
  "workspace.history.hierarchy.status.running": "running",
  "workspace.history.hierarchy.status.initializing": "initializing",
  "workspace.history.hierarchy.status.error": "error",
  "workspace.history.hierarchy.status.idle": "idle",
  "workspace.history.hierarchy.status.offline": "offline",
  "workspace.agentActivity.initializing": "Initializing",
  "workspace.agentActivity.running": "Running",
  "workspace.agentActivity.backgroundOne": "Background task running",
  "workspace.agentActivity.backgroundOther": "{{count}} background tasks running",
  "workspace.agentActivity.idle": "Idle",
  "workspace.agentActivity.error": "Error",
  "workspace.agentActivity.offline": "Offline",
  "workspace.members.started_by": "Started by {{name}}",
  "workspace.task_monitor.loading": "Loading activity…",
  "workspace.task_monitor.load_error": "Couldn't load activity.",
  "workspace.task_monitor.retry": "Retry",
  "workspace.task_monitor.retry_accessible": "Retry loading activity",
  "workspace.components.workspace.agent.ArtifactContentViewer.content_not_available_yet":
    "Content not available yet",
  "workspace.components.workspace.agent.ArtifactContentViewer.preview_unavailable":
    "Preview unavailable",
  "workspace.components.workspace.agent.ArtifactContentViewer.failed_before_final_content_could_be_captured":
    "This file change failed before the final content could be captured.",
  "workspace.components.workspace.agent.ArtifactContentViewer.file_change_will_become_viewable_after_the_edit_completes":
    "This file change will become viewable after the edit completes and the server captures the final content.",
  "workspace.components.workspace.agent.ArtifactContentViewer.preview_is_currently_available_only_for_text_file_changes":
    "Preview is currently available only for text file changes.",
  "workspace.components.workspace.agent.ArtifactContentViewer.file_change_is_still_pending_server_side_capture":
    "This file change is still pending server-side capture.",
  "workspace.components.workspace.agent.ArtifactContentViewer.failed_to_fetch_artifact_content":
    "Failed to fetch artifact content",
  "workspace.components.workspace.agent.ArtifactList.agent_artifacts":
    "Agent Artifacts",
  "workspace.components.workspace.agent.AgentConversationFeed.jump_to_latest":
    "Jump to latest activity",
  "workspace.components.workspace.agent.AgentConversationFeed.retry_earlier":
    "Retry",
  "workspace.components.workspace.tools.Terminal.retry_workspace_load":
    "Retry workspace load",
  "workspace.components.launchConfig.DefinitionLaunchPreferencesSection.title":
    "LLM config",
  "workspace.components.launchConfig.DefinitionLaunchPreferencesSection.help":
    "Optional runtime, model, and LLM settings.",
  "workspace.components.launchConfig.DefinitionLaunchPreferencesSection.clear":
    "Clear config",
  "workspace.components.launchConfig.DefinitionLaunchPreferencesSection.blankRuntime":
    "Choose when launching",
  "workspace.components.launchConfig.RuntimeModelConfigFields.runtimeLabel":
    "Runtime",
  "workspace.components.launchConfig.RuntimeModelConfigFields.modelLabel":
    "Model",
  "workspace.components.launchConfig.RuntimeModelConfigFields.modelPlaceholder":
    "Select a model",
  "workspace.components.workspace.tools.DesktopTile.title": "Node desktop",
  "workspace.components.workspace.tools.DesktopTile.computer_title": "Computer {{computerId}}",
  "workspace.components.workspace.tools.DesktopTile.computer_gone": "This computer was removed",
  "workspace.components.workspace.tools.DesktopTile.computer_disconnected": "The computer disconnected",
  "workspace.components.workspace.tools.DesktopTile.connecting": "Connecting…",
  "workspace.components.workspace.tools.DesktopTile.connected_view_only": "Connected · View only",
  "workspace.components.workspace.tools.DesktopTile.connected_control": "Connected · Control",
  "workspace.components.workspace.tools.DesktopTile.disconnected": "Disconnected",
  "workspace.components.workspace.tools.DesktopTile.desktop_disconnected": "The node's desktop disconnected",
  "workspace.components.workspace.tools.DesktopTile.connection_refused": "The connection was refused",
  "workspace.components.workspace.tools.DesktopTile.cannot_reach_node": "Cannot reach the node",
  "workspace.components.workspace.tools.DesktopTile.not_allowed": "This viewer is not allowed on this node",
  "workspace.components.workspace.tools.DesktopTile.needs_connecting": "This desktop is not connected to this node. Connect it on the Nodes page.",
  "workspace.components.workspace.tools.DesktopTile.no_shared_desktop": "This node has no shared desktop",
  "workspace.components.workspace.tools.DesktopTile.connect": "Connect",
  "workspace.components.workspace.tools.DesktopTile.reconnect": "Reconnect",
  "workspace.components.workspace.tools.DesktopTile.disconnect": "Disconnect",
  "workspace.components.workspace.tools.DesktopTile.view_only": "View only",
  "workspace.components.workspace.tools.DesktopTile.control": "Control",
  "workspace.components.workspace.tools.DesktopTile.switch_to_control": "Switch to Control: your keyboard and mouse reach the agent's desktop",
  "workspace.components.workspace.tools.DesktopTile.switch_to_view_only": "Switch to View only",
  "workspace.components.workspace.tools.DesktopTile.maximize_view": "Maximize view",
  "workspace.components.workspace.tools.DesktopTile.restore_view": "Restore view (Esc)",
  "workspace.components.workspace.tools.ComputersPanel.checking": "Checking this run's computers…",
  "workspace.components.workspace.tools.ComputersPanel.no_computers": "This run has no computers.",
  "workspace.components.workspace.tools.ComputersPanel.cannot_list_computers": "Cannot get this run's computers.",
  "workspace.components.conversation.DelegatedLaunchList.team": "Team launches · {count}",
  "workspace.components.conversation.ToolCallIndicator.open": "Open",
  "workspace.components.conversation.ToolCallIndicator.open_computer": "Open computer",
  "workspace.components.workspace.tools.ComputersPanel.cannot_reach_node": "Cannot reach the node.",
  "workspace.components.workspace.tools.ComputersPanel.retry": "Retry",
  "workspace.components.workspace.tools.DesktopTile.too_many_viewers": "Too many viewers on this node right now",
  "workspace.components.workspace.tools.DesktopTile.retry": "Retry",
  "workspace.pathRefusal.notAbsolute": "Enter a full path, starting with /.",
  "workspace.pathRefusal.notAbsoluteWindows": "Enter a full path, starting with a drive like C:\\.",
  "workspace.pathRefusal.missing": "No folder at this path.",
  "workspace.pathRefusal.notAFolder": "This path is a file, not a folder.",
  "workspace.components.conversation.segments.MediaSegment.play_video": "Play video",
  "workspace.components.conversation.segments.MediaSegment.loading_video": "Loading video…",
  "workspace.components.conversation.segments.MediaSegment.play_audio": "Play audio",
  "workspace.components.conversation.segments.MediaSegment.loading_audio": "Loading audio…",
  "workspace.components.progress.ToolActivityItem.note": "Note",
  "workspace.components.progress.ToolActivityItem.interrupted_note": "Tool execution interrupted.",
} satisfies TranslationCatalog;

export default messages;
