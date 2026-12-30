import { registerRuntimeSignInTerminal } from "./runtime-sign-in-terminal.js";
import type { FastifyInstance } from "fastify";
import { registerFileExplorerWebsocket } from "./file-explorer.js";
import { registerTerminalWebsocket } from "./terminal.js";
import { registerNodeDesktopWebsocket } from "./node-desktop.js";
import { registerComputerDesktopWebsocket } from "./computer-desktop.js";
import { DesktopViewers } from "../../desktop-streams/desktop-viewers.js";
import type { ComputerManager } from "../../computers/computer-manager.js";
import { registerProjectChangesWebsocket } from "./projects.js";
import { registerRunningApplicationsWebsocket } from "./running-applications.js";
import { registerRunStatusWebsocket } from "./run-status.js";
import { registerUserActionRequestsWebsocket } from "./user-action-requests.js";
import type { UserActionRequestsFeed } from "../../user-action-requests/user-action-requests-feed.js";
import { registerPeerRunWebsocket } from "./peer-run.js";
import type { RunStatusService } from "../../agent-collaboration/execution/run-status-service.js";
import { registerUpdateNotificationsWebsocket } from "./update-notifications.js";
import { registerAgentPackageDefinitionsWebsocket } from "./agent-package-definitions.js";
import type { AgentPackageDefinitionChangeHub } from "../../agent-package-definitions/changes/agent-package-definition-change-hub.js";
import { registerAgentWebsocket } from "./agent.js";
import { registerApplicationPageWebsocketRoutes } from "./application-pages.js";
import type { ApplicationPageTokens } from "../../application-platform/page-access/application-page-tokens.js";
import type { ApplicationPlatformLifecycleReadiness, ApplicationPlatformRealtimeContracts } from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import type { AgentOrgRunService } from "../../agent-org-execution/services/agent-org-run-service.js";
import { AgentOrgStreamHandler } from "../../services/agent-streaming/agent-org-stream-handler.js";
import { AgentCollaborationStreamHandler } from "../../services/agent-streaming/agent-collaboration-stream-handler.js";
import type { StandaloneAgentRunRootManager } from "../../standalone-agent-run-root/services/standalone-agent-run-root-manager.js";
import { AgentTeamSession, AgentTeamStreamHandler } from "../../services/agent-streaming/agent-team-stream-handler.js";
import { AgentSessionManager } from "../../services/agent-streaming/agent-session-manager.js";
import type { AgentStreamHandler } from "../../services/agent-streaming/agent-stream-handler.js";
import type { RemoteRunChannel } from "../../agent-collaboration/execution/remote/remote-run-channel.js";
import type { RunViewSources } from "../../compositions/run-view-composition.js";
import type { FailedTurnContinuation } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";

export async function registerWebsocketRoutes(
  app: FastifyInstance,
  dependencies: {
    lifecycleReadiness: ApplicationPlatformLifecycleReadiness;
    application: ApplicationPlatformRealtimeContracts;
    agentOrgRunService: Pick<AgentOrgRunService, "getActive" | "restoreForInput" | "restoreRefusal" | "recordRunActivity">;
    teamRunService: ConstructorParameters<typeof AgentTeamStreamHandler>[1];
    standaloneRoots: Pick<StandaloneAgentRunRootManager, "resolveRoot" | "getActive">;
    agentPackageDefinitionChangeHub: AgentPackageDefinitionChangeHub;
    /** autobyteus-461 DS-8, SR-046: what the run view streams need (their child rows, the runs' registration, stored trees). */
    views: RunViewSources;
    /** autobyteus-461 SR-082, SR-083: each run's statuses by run ID, and its rows' change notice. */
    runStatus: RunStatusService;
    /** autobyteus-1016: which agents wait for the user, for `/ws/user-action-requests`. */
    userActionRequests: Pick<UserActionRequestsFeed, "subscribe">;
    /** The studio's channel to peer nodes, for `/ws/peer-run` (autobyteus-500 FU-011). */
    remoteChannel: RemoteRunChannel;
    /** The agent stream's handler, with the composed command coordinator (autobyteus-500 FU-011). */
    agentStreamHandler: AgentStreamHandler;
    /** The user's Continue on a failed turn, for the Team and Org streams, with each stream's binder from its restored root to the agent (autobyteus-83). */
    failedTurnContinuation: Pick<FailedTurnContinuation, "continueTurn">;
    teamInputTarget: ConstructorParameters<typeof AgentTeamStreamHandler>[5];
    unitInputTarget: ConstructorParameters<typeof AgentOrgStreamHandler>[3];
    /** Which installed application owns a team run: its view is read-only (autobyteus-80 UC-021). */
    applicationRunOwners: ConstructorParameters<typeof AgentTeamStreamHandler>[3];
    /** The application page tokens: an application page's WebSockets live under its page path. */
    pageTokens: ApplicationPageTokens;
    /** autobyteus-739: the node's computers, for `/ws/computer-desktop`. */
    computers: Pick<ComputerManager, "desktopTarget" | "noteControlInput">;
  },
): Promise<void> {
  await registerFileExplorerWebsocket(app);
  await registerTerminalWebsocket(app);
  registerRuntimeSignInTerminal(app);
  // One viewer count for every desktop stream on this node: the node desktop and the computers (data-contract §2.1).
  const desktopViewers = new DesktopViewers();
  await registerNodeDesktopWebsocket(app, { viewers: desktopViewers });
  await registerComputerDesktopWebsocket(app, { viewers: desktopViewers, computers: dependencies.computers });
  await registerProjectChangesWebsocket(app);
  await registerRunningApplicationsWebsocket(app, dependencies.application.runningApplications);
  await registerRunStatusWebsocket(app, dependencies.runStatus);
  await registerUserActionRequestsWebsocket(app, dependencies.userActionRequests);
  await registerPeerRunWebsocket(app, dependencies.remoteChannel);
  await registerUpdateNotificationsWebsocket(app);
  await registerAgentPackageDefinitionsWebsocket(app, dependencies.agentPackageDefinitionChangeHub);
  const { views } = dependencies;
  await registerAgentWebsocket(
    app,
    dependencies.agentStreamHandler,
    new AgentTeamStreamHandler(new AgentSessionManager(AgentTeamSession), dependencies.teamRunService,
      { streams: views.streams, rows: views.rows, registrations: views.registrations, closedTasks: views.closedTasks,
        restorability: views.restorability, readStoredTree: views.readStoredTeamTree }, dependencies.applicationRunOwners,
      dependencies.failedTurnContinuation, dependencies.teamInputTarget),
    new AgentOrgStreamHandler(dependencies.agentOrgRunService,
      { streams: views.streams, rows: views.rows, registrations: views.registrations, readStoredTree: views.readStoredOrgTree },
      dependencies.failedTurnContinuation, dependencies.unitInputTarget),
    new AgentCollaborationStreamHandler(dependencies.standaloneRoots, views.rows),
  );
  await registerApplicationPageWebsocketRoutes(app, {
    pageTokens: dependencies.pageTokens,
    application: dependencies.application,
    lifecycle: dependencies.lifecycleReadiness,
    viewers: desktopViewers,
  });
}
