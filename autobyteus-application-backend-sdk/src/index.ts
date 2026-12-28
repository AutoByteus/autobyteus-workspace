import type * as Contracts from "@autobyteus/application-sdk-contracts";

/**
 * The application's own declarations (autobyteus-810). Empty here; the devkit's generated
 * `.autobyteus/types/application-declarations.d.ts` augments it with `manifest`: a copy of `application.json`'s
 * `agentTools` and `configurationFields`. Then tool inputs and configuration values are typed; without it every type
 * below is the untyped one. Do not augment it by hand.
 */
export interface ApplicationDeclarations {}

/** The declared manifest the types below follow, or `undefined` (untyped). */
type M = ApplicationDeclarations extends {
  manifest: infer Declared extends Contracts.ApplicationDeclaredManifest;
} ? Declared : undefined;

export type ApplicationHandlerContext = Contracts.ApplicationHandlerContext<M>;
export type ApplicationAgentToolContext = Contracts.ApplicationAgentToolContext<M>;
export type ApplicationAgentToolHandler<
  N extends keyof Contracts.ApplicationDeclaredAgentToolInputs<M> & string =
    keyof Contracts.ApplicationDeclaredAgentToolInputs<M> & string,
> = Contracts.ApplicationAgentToolHandler<M, N>;
export type ApplicationAgentToolHandlerMap = Contracts.ApplicationAgentToolHandlerMap<M>;
/** The declared input of each agent tool, by name. */
export type ApplicationAgentToolInputs = Contracts.ApplicationDeclaredAgentToolInputs<M>;
export type ApplicationBackendDefinition = Contracts.ApplicationBackendDefinition<M>;
export type ApplicationQueryHandler = Contracts.ApplicationQueryHandler<M>;
export type ApplicationCommandHandler = Contracts.ApplicationCommandHandler<M>;
export type ApplicationEventHandler = Contracts.ApplicationEventHandler<M>;
export type ApplicationArtifactHandler = Contracts.ApplicationArtifactHandler<M>;
export type ApplicationGraphqlExecutor = Contracts.ApplicationGraphqlExecutor<M>;
export type ApplicationLifecycleHook = Contracts.ApplicationLifecycleHook<M>;
export type ApplicationRouteDefinition = Contracts.ApplicationRouteDefinition<M>;
export type ApplicationWebSocketRouteDefinition = Contracts.ApplicationWebSocketRouteDefinition<M>;
export type ApplicationConfiguration = Contracts.ApplicationConfiguration<M>;
export type ApplicationConfigurationSnapshot = Contracts.ApplicationConfigurationSnapshot<M>;

/** A definition whose `agentToolHandlers` name a tool `application.json` does not declare is refused. */
type NoUndeclaredAgentTools<D> = D extends { agentToolHandlers: infer H }
  ? { agentToolHandlers: { [K in Exclude<keyof H, keyof ApplicationAgentToolInputs>]: never } }
  : unknown;

/**
 * Defines the application's backend. It returns the definition unchanged, so its type (`typeof backend`) keeps each
 * handler's declared input and result for the page's typed client.
 */
export const defineApplication = <D extends ApplicationBackendDefinition>(
  definition: D & NoUndeclaredAgentTools<D>,
): DefinedApplication<D> => definition as DefinedApplication<D>;

/**
 * The definition as `defineApplication` gives it back: each query and command takes `(input, context)` (so a test
 * can call `backend.commands.echo(input, createTestHandlerContext())` even when the handler names only its input),
 * with the input and result the handler declares.
 */
export type DefinedApplication<D> = {
  [K in keyof D]: K extends "queries" | "commands" ? { [N in keyof D[K]]: DefinedHandler<D[K][N]> } : D[K];
};
type DefinedHandler<H> = H extends (input: infer I, ...rest: never[]) => infer R
  ? (input: I, context: ApplicationHandlerContext) => R
  : H;

export * from "./launch-profile.js";
export * from "./application-agent-target-address.js";

export {
  ApplicationAgentTargetError,
  ApplicationComputersError,
  ApplicationConfigurationError,
  applicationMemberOfRun,
} from "@autobyteus/application-sdk-contracts";

export type {
  ApplicationAgentRunLaunch,
  ApplicationAgentEventStreamObserver,
  ApplicationAgentEventStreamOptions,
  ApplicationAgentEventStreamSubscription,
  ApplicationAgentEventStreamSubscribeErrorCode,
  ApplicationAgentMemberAddress,
  ApplicationAgentTargetAddress,
  ApplicationAgentTargetErrorCode,
  ApplicationAgentToolOutcome,
  ApplicationAgentEvent,
  ApplicationAgentEventStreamError,
  ApplicationAgentEventStreamClose,
  ApplicationAgentExecution,
  ApplicationAgentModelRef,
  ApplicationAgentModelChoice,
  ApplicationAgentSwitchModelInput,
  ApplicationAgentContinueTurnInput,
  ApplicationAgentSwitchResult,
  ApplicationAgentContinueResult,
  ApplicationAgentResources,
  ApplicationBackendExposureSummary,
  ApplicationComputer,
  ApplicationComputerReadyPayload,
  ApplicationComputerRemovalReason,
  ApplicationComputerRemovedPayload,
  ApplicationComputers,
  ApplicationComputersErrorCode,
  ApplicationAgentLaunchOverride,
  ApplicationLaunchOverride,
  ApplicationExecutionResourceOverride,
  ApplicationTeamLaunchOverride,
  ApplicationTeamMemberLaunchOverride,
  ApplicationEventHandlerKey,
  ApplicationExecutionEvent,
  ApplicationExecutionEventEnvelope,
  ApplicationExecutionEventFamily,
  ApplicationExecutionProducer,
  ApplicationLaunchConfigurationView,
  ApplicationEffectiveLaunchConfiguration,
  ApplicationExecutionResourceSlotDeclaration,
  ApplicationExecutionResourceRef,
  ApplicationExecutionResourceSummary,
  ApplicationPublishedArtifactEvent,
  ApplicationPublishedArtifactSummary,
  ApplicationPublishedArtifacts,
  ApplicationGraphqlRequest,
  ApplicationNotificationMessage,
  ApplicationRequestContext,
  ApplicationRouteMethod,
  ApplicationRouteRequest,
  ApplicationRouteResponse,
  ApplicationWebSocketFrame,
  ApplicationWebSocketRequest,
  ApplicationWebSocketSession,
  ApplicationWebSocketSessionHandler,
  ApplicationAgentBinding,
  ApplicationAgentTeamBinding,
  ApplicationAgentTeamBindingMember,
  ApplicationAgentBindingStatus,
  ApplicationAgentInput,
  ApplicationAgentToolCaller,
  ApplicationAgentToolContent,
  ApplicationAgentToolResult,
  ApplicationConfigurationErrorCode,
  ApplicationConfigurationSecretState,
  ApplicationConfigurationValue,
  ApplicationSecret,
  ApplicationRuntimeInput,
  ApplicationRuntimeInputContextFile,
  ApplicationStartAgentInput,
  ApplicationStartAgentTeamInput,
  ApplicationStorageContext,
  ApplicationTeamScopeLaunchConfig,
  ApplicationTeamMemberLaunchConfig,
  ApplicationTeamRunLaunch,
  ApplicationTeamRunPreset,
} from "@autobyteus/application-sdk-contracts";
