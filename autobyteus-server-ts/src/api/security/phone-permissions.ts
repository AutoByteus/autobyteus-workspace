/**
 * What a paired phone's credential may call (node access model NA-7): these REST routes, WebSocket routes and GraphQL
 * root fields, and nothing else. An endpoint or operation added later is closed to phones until it is listed here.
 * The lists are what the phone page uses; its GraphQL part equals the operations the web records as sent by a phone
 * (`tests/architecture/others/phone-permissions-match-phone-page.test.ts`). Which files those calls may read is a
 * separate rule (`src/node-files/phone-file-access.ts`).
 */

/** `<METHOD> <registered route pattern>`. HEAD counts as GET. */
export const PHONE_REST_ROUTES: ReadonlySet<string> = new Set([
  "POST /graphql",

  // Files: a viewer, an avatar, one file of the node by its path.
  "GET /rest/files/:category/:filename",
  "GET /rest/workspaces/:workspaceId/content",
  "GET /rest/workspaces/:workspaceId/static/*",
  "GET /rest/node-files/content",
  "GET /rest/definition-avatars/:kind/:definitionId",

  // Attachments of a message.
  "POST /rest/context-files/upload",
  "POST /rest/context-files/finalize",
  "GET /rest/drafts/*",
  "DELETE /rest/drafts/*",
  "GET /rest/runs/:runId/context-files/:storedFilename",
  "GET /rest/team-runs/:teamRunId/agent-runs/:agentRunId/context-files/:storedFilename",
  "GET /rest/agent-org-runs/:orgRunId/agent-runs/:agentRunId/context-files/:storedFilename",

  // What a run changed and what its messages reference.
  "GET /rest/runs/:runId/file-change-content",
  "GET /rest/team-runs/:teamRunId/agent-runs/:agentRunId/file-change-content",
  "GET /rest/agent-org-runs/:orgRunId/agent-runs/:agentRunId/file-change-content",
  "GET /rest/collaboration-messages/:rootKind/:rootRunId/messages/:messageId/references/:referenceId/content",

  // Applications: open, start and configure (autobyteus-781); never stop, reload or link trust.
  "GET /rest/application-bundles/:applicationId/assets/*",
  "GET /rest/applications/:applicationId/page",
  "GET /rest/applications/:applicationId/backend/status",
  "POST /rest/applications/:applicationId/backend/ensure-ready",
  "GET /rest/applications/:applicationId/configuration",
  "GET /rest/applications/:applicationId/required-extensions",
  "PUT /rest/applications/:applicationId/configuration",
  "GET /rest/applications/:applicationId/execution-resource-configurations",
  "PUT /rest/applications/:applicationId/execution-resource-configurations/:slotKey",
  "DELETE /rest/applications/:applicationId/execution-resource-configurations/:slotKey",

  // An application's own page, with the list of its own computers (autobyteus-986). Never the node's computers: those are
  // the Computers view's routes below.
  "GET /rest/application-pages/:applicationId/:pageToken/assets/*",
  "GET /rest/application-pages/:applicationId/:pageToken/required-extensions",
  "POST /rest/application-pages/:applicationId/:pageToken/backend/queries/:queryName",
  "POST /rest/application-pages/:applicationId/:pageToken/backend/commands/:commandName",
  "POST /rest/application-pages/:applicationId/:pageToken/backend/graphql",
  "GET /rest/application-pages/:applicationId/:pageToken/backend/routes/*",
  "POST /rest/application-pages/:applicationId/:pageToken/backend/routes/*",
  "PUT /rest/application-pages/:applicationId/:pageToken/backend/routes/*",
  "PATCH /rest/application-pages/:applicationId/:pageToken/backend/routes/*",
  "DELETE /rest/application-pages/:applicationId/:pageToken/backend/routes/*",
  "GET /rest/application-pages/:applicationId/:pageToken/agent-conversations/:bindingId",
  "GET /rest/application-pages/:applicationId/:pageToken/agent-conversations/:bindingId/switch-options",
  "POST /rest/application-pages/:applicationId/:pageToken/agent-conversations/:bindingId/continue",
  "POST /rest/application-pages/:applicationId/:pageToken/agent-conversations/:bindingId/interrupt",
  "POST /rest/application-pages/:applicationId/:pageToken/agent-conversations/:bindingId/model",
  "POST /rest/application-pages/:applicationId/:pageToken/agent-conversations/:bindingId/reopen",
  "GET /rest/application-pages/:applicationId/:pageToken/computers",

  // The phone's Computers view (autobyteus-996): the list the desktop's tab reads, and Start of a computer that stays.
  // Creating, stopping, editing, deleting and closing a computer, its access code, the shared folders and the Computer
  // Engine stay the owner's.
  "GET /rest/computers",
  "POST /rest/computers/:computerId/start",

  // Dictation and the node's desktop.
  "GET /rest/voice-input",
  "POST /rest/voice-input/transcribe",
  "GET /rest/node-desktop",
]);

/** The WebSocket route patterns a paired phone's credential may open. */
export const PHONE_WEBSOCKET_ROUTES: ReadonlySet<string> = new Set([
  "/ws/agent/:runId",
  "/ws/agent-team/:teamRunId",
  "/ws/agent-org/:orgRunId",
  "/ws/agent-collaboration/:runId",
  "/ws/projects",
  "/ws/run-status",
  // autobyteus-1016: which agents wait for the user.
  "/ws/user-action-requests",
  "/ws/peer-run/:nodeId/:runKind/:runId/:agentRunId",
  "/ws/agent-package-definitions",
  "/ws/file-explorer/:workspaceId",
  "/ws/node-desktop",
  // autobyteus-996: the screen of a computer, watched or controlled.
  "/ws/computer-desktop",
  // autobyteus-781: an application page's WebSockets, among them the screens of its own computers (autobyteus-986),
  // and the running applications.
  "/ws/application-pages/:applicationId/:pageToken/backend/notifications",
  "/ws/application-pages/:applicationId/:pageToken/backend/routes/*",
  "/ws/application-pages/:applicationId/:pageToken/agent-communication/*",
  "/ws/application-pages/:applicationId/:pageToken/computers/:computerId/desktop",
  "/ws/applications/running",
]);

/** The root fields of `Query` a phone may select. */
export const PHONE_QUERIES: ReadonlySet<string> = new Set([
  "agentBackgroundTaskView",
  "agentDefinitions",
  "agentOrgDefinitions",
  "agentOrgRunModelOptions",
  "agentRunCollaboration",
  "agentRunHistoryPage",
  "agentRunModelOptions",
  "agentRuntimeAccountIdentities",
  "agentRuntimes",
  "agentTeamDefinitions",
  "application",
  "availableAgentRuntimes",
  "collaborationParticipantMessages",
  "collaboratorMentionCandidates",
  "fileContent",
  "fileShares",
  "folderChildren",
  "getAgentOrgExecutionCheckpoint",
  "getAgentOrgMemberFileChanges",
  "getAgentOrgRootHistory",
  "getAgentOrgRunConfig",
  "getAgentOrgRunInspection",
  "getAgentRunResumeConfig",
  "getRunFileChanges",
  "getTeamMemberFileChanges",
  "getTeamRunExecutionCheckpoint",
  "getTeamRunResumeConfig",
  "listApplications",
  "listCollaborationRootHistory",
  "listUnavailableApplications",
  "listWorkspaceRunHistory",
  "pendingRemoteStarts",
  "personProfile",
  "providerModelCatalogSnapshots",
  "remoteLaunchOptions",
  "runTree",
  "runtimeAvailability",
  "runtimeAvailabilityKinds",
  "runtimeCurrentModelDescriptors",
  "searchFiles",
  "switchProposal",
  "taskWorkerTasks",
  "teamRunModelOptions",
  "workspaceMetadata",
  "workspaces",
]);

/** The root fields of `Mutation` a phone may select. */
export const PHONE_MUTATIONS: ReadonlySet<string> = new Set([
  "cancelPendingRemoteStart",
  "cancelPreparedAgentRun",
  "checkAgentRuntimes",
  "createWorkspace",
  "ensureProviderModelCatalog",
  "prepareAgentRun",
  "reloadProviderModelCatalog",
  "replaceOldSkillLinks",
  "startPendingRemoteStart",
  "stopTeamRunMember",
  "terminateAgentOrgRun",
  "terminateAgentRun",
  "terminateAgentTeamRun",
  "updateStoppedAgentOrgRunConfig",
  "updateStoppedAgentRunSelection",
  "updateTeamRunSelections",
  "useAgentRuntimeAccount",
]);
