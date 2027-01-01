import type {
  ApplicationEffectiveLaunchConfiguration,
  ApplicationExecutionResourceKind,
  ApplicationExecutionResourceSource,
  ApplicationExecutionResourceRef,
  ApplicationExecutionResourceSummary,
} from "./execution-resources.js";
import type {
  ApplicationAgentContinueResult,
  ApplicationAgentContinueTurnInput,
  ApplicationAgentEventStreamObserver,
  ApplicationAgentEventStreamOptions,
  ApplicationAgentEventStreamSubscription,
  ApplicationAgentSwitchModelInput,
  ApplicationAgentSwitchResult,
} from "./application-agent-communication.js";
import type {
  ApplicationAgentBinding,
  ApplicationAgentBindingListFilter,
  ApplicationAgentInput,
  ApplicationAgentTeamBinding,
  ApplicationAgentTargetAddress,
  ApplicationExecutionProducer,
  ApplicationRuntimeInputContextFile,
} from "./application-agent-bindings.js";
import type { ApplicationWebSocketRouteDefinition } from "./application-websockets.js";
import type { ApplicationConfiguration } from "./application-configuration.js";
import type { ApplicationDeclaredAgentToolInputs } from "./application-declared-types.js";
import type { ApplicationComputers } from "./application-computers.js";
import type {
  ApplicationAgentToolHandlerContext,
  ApplicationAgentToolResult,
} from "./application-agent-tools.js";

export * from "./manifests.js";
export * from "./execution-resources.js";
export * from "./application-iframe-contract.js";
export * from "./application-agent-bindings.js";
export * from "./application-agent-member-address.js";
export * from "./application-agent-events.js";
export * from "./application-agent-communication.js";
export * from "./application-agent-target-url.js";
export * from "./application-websockets.js";
export * from "./application-runtime-bootstrap.js";
export * from "./standalone-application-bootstrap.js";
export * from "./application-agent-tools.js";
export * from "./application-configuration.js";
export * from "./application-page.js";
export * from "./application-computers.js";
export * from "./application-required-extensions.js";
export * from "./application-translations.js";
export * from "./application-declared-types.js";
export * from "./application-backend-calls.js";

export const APPLICATION_BACKEND_BUNDLE_CONTRACT_VERSION = "1" as const;
export const APPLICATION_BACKEND_DEFINITION_CONTRACT_VERSION = "7" as const;
export const APPLICATION_FRONTEND_SDK_CONTRACT_VERSION = "7" as const;
export const APPLICATION_EVENT_DELIVERY_SEMANTICS = "AT_LEAST_ONCE" as const;

export type ApplicationRouteMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";

export type ApplicationBackendSupportedExposures = {
  queries: boolean;
  commands: boolean;
  routes: boolean;
  graphql: boolean;
  notifications: boolean;
  eventHandlers: boolean;
  webSockets: boolean;
};

export type ApplicationBackendBundleManifest = {
  contractVersion: typeof APPLICATION_BACKEND_BUNDLE_CONTRACT_VERSION;
  entryModule: string;
  moduleFormat: "esm";
  distribution: "self-contained";
  targetRuntime: {
    engine: "node";
    semver: string;
  };
  sdkCompatibility: {
    backendDefinitionContractVersion: typeof APPLICATION_BACKEND_DEFINITION_CONTRACT_VERSION;
    frontendSdkContractVersion: typeof APPLICATION_FRONTEND_SDK_CONTRACT_VERSION;
  };
  supportedExposures: ApplicationBackendSupportedExposures;
  migrationsDir?: string | null;
  assetsDir?: string | null;
};

export type ApplicationRequestContext = {
  applicationId: string;
};

export type ApplicationStorageContext = {
  rootPath: string;
  runtimePath: string;
  logsPath: string;
  appDatabasePath: string;
  appDatabaseUrl: string;
  assetsPath: string | null;
};

export type ApplicationNotificationMessage = {
  applicationId: string;
  topic: string;
  payload: unknown;
  publishedAt: string;
};

export type ApplicationRuntimeInput = {
  text: string;
  targetMemberAddress?: string | null;
  contextFiles?: ApplicationRuntimeInputContextFile[] | null;
  metadata?: Record<string, unknown> | null;
};

export type ApplicationAgentRunLaunch = {
  kind: "AGENT";
  workspaceRootPath: string;
  workspaceId?: string | null;
  llmModelIdentifier: string;
  autoExecuteTools?: boolean | null;
  llmConfig?: Record<string, unknown> | null;
  runtimeKind?: string | null;
};

export type ApplicationTeamRunPreset = {
  workspaceRootPath: string;
  llmModelIdentifier: string;
  autoExecuteTools?: boolean | null;
  runtimeKind?: string | null;
  llmConfig?: Record<string, unknown> | null;
};

export type ApplicationTeamScopeLaunchConfig = Readonly<{
  teamAddress: string;
  llmModelIdentifier: string;
  autoExecuteTools: boolean;
  workspaceRootPath: string;
  llmConfig?: Record<string, unknown> | null;
  runtimeKind: string;
}>;

export type ApplicationTeamMemberLaunchConfig = Readonly<{
  memberAddress: string;
  displayName: string;
  agentDefinitionId: string;
  llmModelIdentifier: string;
  autoExecuteTools: boolean;
  workspaceRootPath: string;
  llmConfig?: Record<string, unknown> | null;
  runtimeKind: string;
}>;

export type ApplicationTeamRunLaunch =
  | {
      kind: "AGENT_TEAM";
      mode: "preset";
      launchPreset: ApplicationTeamRunPreset;
    }
  | {
      kind: "AGENT_TEAM";
      mode: "memberConfigs";
      teamConfigs: readonly ApplicationTeamScopeLaunchConfig[];
      memberConfigs: readonly ApplicationTeamMemberLaunchConfig[];
    };

export type ApplicationStartAgentInput = {
  launchRequestId: string;
  executionResourceRef: ApplicationExecutionResourceRef;
  launch: ApplicationAgentRunLaunch;
  initialInput?: ApplicationRuntimeInput | null;
};

export type ApplicationStartAgentTeamInput = {
  launchRequestId: string;
  executionResourceRef: ApplicationExecutionResourceRef;
  launch: ApplicationTeamRunLaunch;
  initialInput?: ApplicationRuntimeInput | null;
};

export type ApplicationPublishedArtifactFileKind =
  | "file"
  | "image"
  | "audio"
  | "video"
  | "pdf"
  | "csv"
  | "excel"
  | "other";

export type ApplicationPublishedArtifactEvent = {
  runId: string;
  artifactId: string;
  revisionId: string;
  path: string;
  description: string | null;
  fileKind: ApplicationPublishedArtifactFileKind;
  publishedAt: string;
  binding: ApplicationAgentBinding | ApplicationAgentTeamBinding;
  producer: ApplicationExecutionProducer | null;
};

export type ApplicationExecutionEventFamily =
  | "RUN_STARTED"
  | "RUN_TERMINATED"
  | "RUN_FAILED"
  | "RUN_ORPHANED"
  | "COMPUTER_READY"
  | "COMPUTER_REMOVED";

export type ApplicationExecutionEvent<TPayload = unknown> = {
  eventId: string;
  journalSequence: number;
  applicationId: string;
  family: ApplicationExecutionEventFamily;
  publishedAt: string;
  binding: ApplicationAgentBinding | ApplicationAgentTeamBinding;
  producer: ApplicationExecutionProducer | null;
  payload: TPayload;
};

export type ApplicationExecutionEventEnvelope<TPayload = unknown> = {
  event: ApplicationExecutionEvent<TPayload>;
  delivery: {
    semantics: typeof APPLICATION_EVENT_DELIVERY_SEMANTICS;
    attemptNumber: number;
    dispatchedAt: string;
  };
};

export type ApplicationAgentExecution = {
  startAgent: (input: ApplicationStartAgentInput) => Promise<ApplicationAgentBinding>;
  startAgentTeam: (input: ApplicationStartAgentTeamInput) => Promise<ApplicationAgentTeamBinding>;
  sendInput: (input: {
    address: ApplicationAgentTargetAddress;
    input: ApplicationAgentInput;
  }) => Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding>;
  subscribeEventStream: (
    address: ApplicationAgentTargetAddress,
    observer: ApplicationAgentEventStreamObserver,
    options?: ApplicationAgentEventStreamOptions,
  ) => Promise<ApplicationAgentEventStreamSubscription>;
  terminate: (bindingId: string) => Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null>;
  /**
   * Reopens one of this application's ended (TERMINATED) bindings: its run is restored with its conversation, and the
   * binding is ATTACHED when this resolves. An ATTACHED, TERMINATING or FAILED binding is returned as it is. Rejects with
   * `ApplicationAgentTargetError`: `RUN_NOT_RESTORED` with the node's reason (the binding stays TERMINATED), or
   * `TARGET_NOT_AVAILABLE` (not this application's, ORPHANED, or its run ended again meanwhile). The event stream of the
   * ended binding closed (`BINDING_ENDED`): subscribe again after reopening, before sending input.
   */
  reopen: (bindingId: string) => Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding>;
  /**
   * Idle shutdown: ends the binding's run only when the run is quiet (no turn running, no input waiting, no pending
   * command, no running background task). Then the binding is TERMINATED with `RUN_TERMINATED` `payload.reason`
   * `"idle_shutdown"`, and `reopen` continues the conversation later. A binding that is not ATTACHED or FAILED, or a run
   * that is not quiet or no longer active, is left as it is: `shutDown: false`.
   */
  shutDownIfIdle: (bindingId: string) => Promise<{
    shutDown: boolean;
    binding: ApplicationAgentBinding | ApplicationAgentTeamBinding | null;
  }>;
  /**
   * Deletes one of this application's bindings with its runs: a running one is stopped first, then its runs' history,
   * folders and memory, its event journal and the binding itself go. Resolves when the application has no binding with
   * that ID (deleted now, or none, or another application's: nothing changes). Rejects with an `Error` whose message says
   * why its run could not be deleted (it is still stopping, a run it delegated to is working, a storage failure); the
   * binding then stays, and a later call finishes the delete. Events of the binding may still arrive after it resolves.
   */
  delete: (bindingId: string) => Promise<void>;
  /**
   * Switches the runtime and model one conversation runs on; a team conversation switches only its member. The agent must
   * not be working. The agent binding stays attached and the choice is saved in Configure. An older AutoByteus instead
   * ends an ATTACHED agent binding, and applies the switch with the next input: so reopen and subscribe again before that
   * input, which is right on both. Absent on an AutoByteus without switching.
   */
  switchModel?: (input: ApplicationAgentSwitchModelInput) => Promise<ApplicationAgentSwitchResult>;
  /**
   * Continues a conversation's failed turn on its current model: the agent gets one continue notice; no message is sent
   * again. An ended binding is reopened first; to see the turn's events, reopen and subscribe before calling. Absent on an
   * AutoByteus without it.
   */
  continueTurn?: (input: ApplicationAgentContinueTurnInput) => Promise<ApplicationAgentContinueResult>;
  get: (bindingId: string) => Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null>;
  list: (filter?: ApplicationAgentBindingListFilter | null) => Promise<Array<ApplicationAgentBinding | ApplicationAgentTeamBinding>>;
  findByLaunchRequestId: (launchRequestId: string) => Promise<ApplicationAgentBinding | ApplicationAgentTeamBinding | null>;
};

export type ApplicationAgentResources = {
  listAvailable: (filter?: {
    source?: ApplicationExecutionResourceSource | null;
    kind?: ApplicationExecutionResourceKind | null;
  } | null) => Promise<ApplicationExecutionResourceSummary[]>;
  /**
   * The entry's saved configuration. Refused when the package or a saved choice is not valid. It asks no agent
   * runtime: a runtime that cannot run it fails the start or the turn with its reason.
   */
  requireRunnable: (slotKey: string) => Promise<ApplicationEffectiveLaunchConfiguration>;
};

export type ApplicationPublishedArtifactSummary = {
  id: string;
  runId: string;
  path: string;
  type: ApplicationPublishedArtifactFileKind;
  status: "available";
  description: string | null;
  revisionId: string;
  createdAt: string;
  updatedAt: string;
};

export type ApplicationPublishedArtifacts = {
  list: (runId: string) => Promise<ApplicationPublishedArtifactSummary[]>;
  readRevision: (input: {
    runId: string;
    revisionId: string;
  }) => Promise<string | null>;
};

/**
 * What every handler receives. `M` is the application's declared manifest (autobyteus-810, see
 * `application-declared-types.ts`): it types `configuration`. The default (`undefined`) is the untyped context the host
 * builds; the backend SDK passes the app's declarations.
 */
export type ApplicationHandlerContext<M = undefined> = {
  requestContext: ApplicationRequestContext | null;
  storage: ApplicationStorageContext;
  publishNotification: (topic: string, payload: unknown) => Promise<void>;
  agentExecution: ApplicationAgentExecution;
  agentResources: ApplicationAgentResources;
  publishedArtifacts: ApplicationPublishedArtifacts;
  configuration: ApplicationConfiguration<M>;
  /** The application's computers (Studio only; a standalone host answers `COMPUTERS_NEED_STUDIO`). */
  computers: ApplicationComputers;
};

export type ApplicationAgentToolContext<M = undefined> = ApplicationHandlerContext<M>
  & ApplicationAgentToolHandlerContext;

/**
 * The handler of agent tool `N`. Its input is the tool's declared `inputSchema` as a type when `M` declares it, else
 * an input record. Declared as a method, so a handler may name a narrower input; the host has already checked the
 * input against the declared schema.
 */
export type ApplicationAgentToolHandler<
  M = undefined,
  N extends keyof ApplicationDeclaredAgentToolInputs<M> & string = keyof ApplicationDeclaredAgentToolInputs<M> & string,
> = {
  bivarianceHack(
    input: ApplicationDeclaredAgentToolInputs<M>[N],
    context: ApplicationAgentToolContext<M>,
  ): Promise<ApplicationAgentToolResult> | ApplicationAgentToolResult;
}["bivarianceHack"];

/** One handler per declared tool (any names while `M` is untyped). */
export type ApplicationAgentToolHandlerMap<M = undefined> = {
  readonly [N in keyof ApplicationDeclaredAgentToolInputs<M> & string]: ApplicationAgentToolHandler<M, N>;
};

export type ApplicationRouteRequest = {
  method: ApplicationRouteMethod;
  path: string;
  headers: Record<string, string | string[] | undefined>;
  query: Record<string, string | string[]>;
  params: Record<string, string>;
  body: unknown;
};

export type ApplicationRouteResponse = {
  status?: number;
  headers?: Record<string, string>;
  body?: unknown;
};

export type ApplicationGraphqlRequest = {
  query: string;
  operationName?: string | null;
  variables?: Record<string, unknown> | null;
};

/**
 * A query's handler. The input is what the caller sent, unchecked (`unknown`). Declared as a method, so a handler may
 * declare the input type its page sends (`async (input: { limit: number }, context) => …`); that type is a promise
 * about the callers, not a check. The result goes back to the caller as JSON.
 */
export type ApplicationQueryHandler<M = undefined> = {
  bivarianceHack(input: unknown, context: ApplicationHandlerContext<M>): unknown;
}["bivarianceHack"];

/** A command's handler; the same shape as a query's. */
export type ApplicationCommandHandler<M = undefined> = {
  bivarianceHack(input: unknown, context: ApplicationHandlerContext<M>): unknown;
}["bivarianceHack"];

export type ApplicationRouteHandler<TBody = unknown, TResult = unknown, M = undefined> = (
  request: ApplicationRouteRequest & { body: TBody },
  context: ApplicationHandlerContext<M>,
) => Promise<ApplicationRouteResponse | TResult> | ApplicationRouteResponse | TResult;

export type ApplicationGraphqlExecutor<M = undefined> = (
  request: ApplicationGraphqlRequest,
  context: ApplicationHandlerContext<M>,
) => Promise<unknown> | unknown;

export type ApplicationEventHandler<M = undefined> = (
  event: ApplicationExecutionEventEnvelope,
  context: ApplicationHandlerContext<M>,
) => Promise<void> | void;

export type ApplicationArtifactHandler<M = undefined> = (
  event: ApplicationPublishedArtifactEvent,
  context: ApplicationHandlerContext<M>,
) => Promise<void> | void;

export type ApplicationEventHandlerKey =
  | "runStarted"
  | "runTerminated"
  | "runFailed"
  | "runOrphaned"
  | "computerReady"
  | "computerRemoved";

export type ApplicationLifecycleHook<M = undefined> = (
  context: Omit<ApplicationHandlerContext<M>, "requestContext"> & { requestContext: null },
) => Promise<void> | void;

export type ApplicationRouteDefinition<M = undefined> = {
  method: ApplicationRouteMethod;
  path: string;
  handler: ApplicationRouteHandler<unknown, unknown, M>;
};

/**
 * An application backend. `M` (the declared manifest, autobyteus-810) types every handler's context and the agent tool
 * handlers; the default is the untyped definition the host runs.
 */
export type ApplicationBackendDefinition<M = undefined> = {
  definitionContractVersion: typeof APPLICATION_BACKEND_DEFINITION_CONTRACT_VERSION;
  lifecycle?: {
    onStart?: ApplicationLifecycleHook<M>;
    onStop?: ApplicationLifecycleHook<M>;
  };
  queries?: Record<string, ApplicationQueryHandler<M>>;
  commands?: Record<string, ApplicationCommandHandler<M>>;
  routes?: ApplicationRouteDefinition<M>[];
  webSocketRoutes?: ApplicationWebSocketRouteDefinition<M>[];
  graphql?: {
    execute: ApplicationGraphqlExecutor<M>;
  };
  eventHandlers?: Partial<Record<ApplicationEventHandlerKey, ApplicationEventHandler<M>>>;
  artifactHandlers?: {
    persisted?: ApplicationArtifactHandler<M>;
  };
  agentToolHandlers?: ApplicationAgentToolHandlerMap<M>;
};

export type ApplicationBackendExposureSummary = {
  supportedExposures: ApplicationBackendSupportedExposures;
  queries: string[];
  commands: string[];
  routes: Array<Pick<ApplicationRouteDefinition, "method" | "path">>;
  webSocketRoutes: Array<Pick<ApplicationWebSocketRouteDefinition, "path">>;
  graphql: boolean;
  notifications: boolean;
  eventHandlers: ApplicationExecutionEventFamily[];
  agentTools: string[];
};

export type ApplicationEngineState =
  | "stopped"
  | "preparing_storage"
  | "starting_worker"
  | "ready"
  | "failed"
  | "stopping";

export type ApplicationEngineStatus = {
  applicationId: string;
  state: ApplicationEngineState;
  ready: boolean;
  startedAt: string | null;
  lastFailure: string | null;
  exposures: ApplicationBackendExposureSummary | null;
};
export * from "./local-application-install.js";
