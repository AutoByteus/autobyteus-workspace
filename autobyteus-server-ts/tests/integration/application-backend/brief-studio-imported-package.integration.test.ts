import fs from "node:fs/promises";
import { NO_APPLICATION_RUN_REMOVAL } from "../../helpers/run-routing-fakes.js";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import fastify, { type FastifyInstance } from "fastify";
import websocket from "@fastify/websocket";
import WebSocket from "ws";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ApplicationNotificationMessage,
  ApplicationPublishedArtifactEvent,
  ApplicationAgentBinding,
  ApplicationAgentTeamBinding,
} from "@autobyteus/application-sdk-contracts";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { ApplicationBundleService } from "../../../src/application-bundles/services/application-bundle-service.js";
import {
  BUILT_IN_APPLICATION_PACKAGE_ID,
  FileApplicationBundleProvider,
} from "../../../src/application-bundles/providers/file-application-bundle-provider.js";
import type { ApplicationStorageLifecycleService } from "../../../src/application-storage/services/application-storage-lifecycle-service.js";
import { ApplicationEngineController } from "../../../src/application-engine/services/application-engine-controller.js";
import { ApplicationBackendApiGatewayService } from "../../../src/application-backend-api-gateway/services/application-backend-api-gateway-service.js";
import {
  ApplicationBackendNotificationHub,
  type ApplicationBackendNotificationStreamMessage,
} from "../../../src/application-backend-api-gateway/notifications/application-backend-notification-hub.js";
import { ApplicationExecutionEventDispatchService } from "../../../src/application-orchestration/services/application-execution-event-dispatch-service.js";
import { ApplicationExecutionEventDispatchQueue } from "../../../src/application-orchestration/services/application-execution-event-dispatch-queue.js";
import { ApplicationExecutionEventIngressService } from "../../../src/application-orchestration/services/application-execution-event-ingress-service.js";
import { ApplicationAvailabilityService } from "../../../src/application-orchestration/services/application-availability-service.js";
import { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";
import { ApplicationBindingOperationQueue } from "../../../src/application-orchestration/services/application-binding-operation-queue.js";
import { ApplicationOrchestrationStartupGate } from "../../../src/application-orchestration/services/application-orchestration-startup-gate.js";
import { ApplicationRunBindingLaunchService } from "../../../src/application-orchestration/services/application-run-binding-launch-service.js";
import { ApplicationCurrentModelSelectionPolicy } from "../../../src/application-platform/launch-configuration/application-current-model-selection-policy.js";
import { ApplicationRunObserverService } from "../../../src/application-orchestration/services/application-run-observer-service.js";
import { ApplicationPublishedArtifactRelayService } from "../../../src/application-orchestration/services/application-published-artifact-relay-service.js";
import type { ObservedRunLifecycleEvent } from "../../../src/runtime-management/domain/observed-run-lifecycle-event.js";
import { ApplicationRunBindingLifecycleHub } from "../../../src/application-orchestration/services/application-run-binding-lifecycle-hub.js";
import { ApplicationRunBindingTerminalTransitionService } from "../../../src/application-orchestration/services/application-run-binding-terminal-transition-service.js";
import { ApplicationAgentTargetAuthorizationService } from "../../../src/application-orchestration/services/application-agent-target-authorization-service.js";
import { ApplicationExecutionResourceResolver } from "../../../src/application-orchestration/services/application-execution-resource-resolver.js";
import { ApplicationExecutionContext, toPublicApplicationAgentBinding } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationExecutionEventJournalStore } from "../../../src/application-orchestration/stores/application-execution-event-journal-store.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { ApplicationRunLookupStore } from "../../../src/application-orchestration/stores/application-run-lookup-store.js";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../src/config/fastify-runtime-config.js";
import { registerApplicationPageRestRoutes } from "../../../src/api/rest/application-pages.js";
import { ApplicationPageTokens } from "../../../src/application-platform/page-access/application-page-tokens.js";
import { registerApplicationAvailabilityRoutes } from "../../../src/api/rest/application-availability.js";
import { registerApplicationPageWebsocketRoutes } from "../../../src/api/websocket/application-pages.js";
import { DesktopViewers } from "../../../src/desktop-streams/desktop-viewers.js";
import { AgentRunMetadataStore } from "../../../src/run-history/store/agent-run-metadata-store.js";
import { AgentRunMetadataService } from "../../../src/run-history/services/agent-run-metadata-service.js";
import { PublishedArtifactProjectionService } from "../../../src/run-history/services/published-artifact-projection-service.js";
import { buildTeamLocalAgentDefinitionId } from "../../../src/agent-team-definition/utils/team-local-definition-id.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { PublishedArtifactProjectionStore } from "../../../src/services/published-artifacts/published-artifact-projection-store.js";
import { PublishedArtifactSnapshotStore } from "../../../src/services/published-artifacts/published-artifact-snapshot-store.js";
import { buildPublishedArtifactId } from "../../../src/services/published-artifacts/published-artifact-types.js";
import { ApplicationAvailabilityStateRegistry } from "../../../src/application-platform/runtime/application-availability-state-registry.js";
import { createApplicationEngineTestRuntime } from "./application-engine-test-runtime.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const applicationBackendState = vi.hoisted(() => ({
  apiGatewayService: null as ApplicationBackendApiGatewayService | null,
  notificationHub: null as ApplicationBackendNotificationHub | null,
}));

vi.mock("../../../src/application-backend-api-gateway/services/application-backend-api-gateway-service.js", async () => {
  const actual = await vi.importActual<
    typeof import("../../../src/application-backend-api-gateway/services/application-backend-api-gateway-service.js")
  >("../../../src/application-backend-api-gateway/services/application-backend-api-gateway-service.js");
  return {
    ...actual,
    getApplicationBackendApiGatewayService: () => {
      if (!applicationBackendState.apiGatewayService) {
        throw new Error("Integration test API gateway service was not initialized.");
      }
      return applicationBackendState.apiGatewayService;
    },
  };
});

vi.mock("../../../src/application-backend-api-gateway/notifications/application-backend-notification-hub.js", async () => {
  const actual = await vi.importActual<
    typeof import("../../../src/application-backend-api-gateway/notifications/application-backend-notification-hub.js")
  >("../../../src/application-backend-api-gateway/notifications/application-backend-notification-hub.js");
  return {
    ...actual,
    getApplicationBackendNotificationHub: () => {
      if (!applicationBackendState.notificationHub) {
        throw new Error("Integration test notification hub was not initialized.");
      }
      return applicationBackendState.notificationHub;
    },
  };
});

const IMPORTABLE_PACKAGE_ROOT = path.resolve(
  process.cwd(),
  "..",
  "applications/brief-studio/dist/importable-package",
);

const buildBaseUrl = (address: string | { port: number; address: string }): string => {
  if (typeof address === "string") {
    return address;
  }
  return `http://127.0.0.1:${address.port}`;
};

const pageTokens = new ApplicationPageTokens();
/** An application's page path: its backend routes and WebSockets live under it. */
const pagePathOf = (applicationId: string): string =>
  `/application-pages/${encodeURIComponent(applicationId)}/${pageTokens.tokenFor(applicationId)}`;

const buildHostedBackendBaseUrl = (applicationId: string, baseUrl: string): string =>
  `${baseUrl}/rest${pagePathOf(applicationId)}/backend`;

const buildHostedBackendNotificationsUrl = (applicationId: string, baseUrl: string): string =>
  `${baseUrl.replace("http://", "ws://")}/ws${pagePathOf(applicationId)}/backend/notifications`;

const createHostedBriefStudioClient = async (
  applicationId: string,
  baseUrl: string,
  requestContext: { applicationId: string },
) => {
  // The page's own GraphQL client. Its TypeScript is bundled into the package's `ui/app.js`, so it is read from source.
  const { createBriefStudioGraphqlClient } = await import(
    "../../../../applications/brief-studio/frontend-src/generated/graphql-client.ts"
  );
  const {
    createApplicationBackendMountTransport,
    createApplicationClient,
  } = await import(
    "../../../../autobyteus-application-frontend-sdk/src/index.ts"
  );

  const applicationClient = createApplicationClient({
    applicationId,
    requestContext,
    transport: createApplicationBackendMountTransport({
      backendBaseUrl: buildHostedBackendBaseUrl(applicationId, baseUrl),
      backendNotificationsUrl: buildHostedBackendNotificationsUrl(applicationId, baseUrl),
    }),
  });
  return createBriefStudioGraphqlClient(applicationClient);
};

const waitForSocketOpen = async (socket: WebSocket): Promise<void> =>
  new Promise((resolve, reject) => {
    if (socket.readyState === WebSocket.OPEN) {
      resolve();
      return;
    }

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("Timed out waiting for websocket open."));
    }, 5_000);

    const cleanup = () => {
      clearTimeout(timer);
      socket.off("open", onOpen);
      socket.off("error", onError);
    };

    const onOpen = () => {
      cleanup();
      resolve();
    };

    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    socket.once("open", onOpen);
    socket.once("error", onError);
  });

const waitForMessage = async (
  messages: ApplicationBackendNotificationStreamMessage[],
  socket: WebSocket,
  predicate: (message: ApplicationBackendNotificationStreamMessage) => boolean,
  label: string,
): Promise<ApplicationBackendNotificationStreamMessage> =>
  new Promise((resolve, reject) => {
    const existing = messages.find(predicate);
    if (existing) {
      resolve(existing);
      return;
    }

    const timer = setTimeout(() => {
      cleanup();
      const preview = JSON.stringify(messages.slice(-5));
      reject(new Error(`Timed out waiting for websocket message '${label}'. preview='${preview}'`));
    }, 5_000);

    const cleanup = () => {
      clearTimeout(timer);
      socket.off("message", onMessage);
      socket.off("error", onError);
    };

    const onMessage = (raw: WebSocket.RawData) => {
      const parsed = JSON.parse(String(raw)) as ApplicationBackendNotificationStreamMessage;
      if (predicate(parsed)) {
        cleanup();
        resolve(parsed);
      }
    };

    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    socket.on("message", onMessage);
    socket.once("error", onError);
  });

const readJson = async <T>(response: Response): Promise<T> => {
  const body = await response.text();
  return body ? (JSON.parse(body) as T) : (null as T);
};

const expectOkJson = async <T>(response: Response, label: string): Promise<T> => {
  if (!response.ok) {
    throw new Error(`${label} failed with status ${response.status}: ${await response.text()}`);
  }
  return readJson<T>(response);
};

const postGraphql = async (
  applicationId: string,
  baseUrl: string,
  requestContext: { applicationId: string },
  request: {
    query: string;
    operationName?: string | null;
    variables?: Record<string, unknown> | null;
  },
): Promise<Response> =>
  fetch(`${baseUrl}/rest${pagePathOf(applicationId)}/backend/graphql`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      requestContext,
      request,
    }),
  });

const expectGraphqlField = async <T>(
  response: Response,
  label: string,
  fieldName: string,
): Promise<T> => {
  const payload = await expectOkJson<{
    result: {
      data: Record<string, unknown> | null;
      errors?: Array<{ message?: string }>;
    };
  }>(response, label);

  if (Array.isArray(payload.result.errors) && payload.result.errors.length > 0) {
    throw new Error(
      `${label} returned GraphQL errors: ${payload.result.errors.map((error) => error.message || "unknown").join("; ")}`,
    );
  }

  if (!payload.result.data || !(fieldName in payload.result.data)) {
    throw new Error(`${label} did not return field '${fieldName}'.`);
  }

  return payload.result.data[fieldName] as T;
};

const cloneBinding = (binding: ApplicationAgentBinding | ApplicationAgentTeamBinding): ApplicationAgentBinding | ApplicationAgentTeamBinding => structuredClone(binding);

const persistPublishedArtifactForRun = async (input: {
  runId: string;
  binding: ApplicationAgentBinding | ApplicationAgentTeamBinding;
  producer: NonNullable<ApplicationPublishedArtifactEvent["producer"]>;
  path: string;
  body: string;
  description?: string | null;
  fileKind?: ApplicationPublishedArtifactEvent["fileKind"];
  revisionId: string;
  publishedAt: string;
  fixtureRoot: string;
}): Promise<ApplicationPublishedArtifactEvent> => {
  const memoryRoot = appConfigProvider.config.getMemoryDir();
  // The run's own folder: its record is written there, and the node reads its memory where the record is.
  const memoryDir = path.join(memoryRoot, "agents", input.runId);
  const metadataStore = new AgentRunMetadataStore(memoryRoot);
  const projectionStore = new PublishedArtifactProjectionStore();
  const snapshotStore = new PublishedArtifactSnapshotStore();

  const sourceAbsolutePath = path.join(
    input.fixtureRoot,
    "published-artifact-fixtures",
    input.revisionId,
    path.basename(input.path),
  );
  await fs.mkdir(path.dirname(sourceAbsolutePath), { recursive: true });
  await fs.writeFile(sourceAbsolutePath, input.body, "utf8");

  const snapshot = await snapshotStore.snapshotArtifact({
    memoryDir,
    revisionId: input.revisionId,
    sourceAbsolutePath,
  });

  const artifactId = buildPublishedArtifactId(input.runId, input.path);
  const projection = await projectionStore.readProjection(memoryDir);
  const existingSummary = projection.summaries.find((summary) => summary.id === artifactId) ?? null;
  const nextSummary = {
    id: artifactId,
    runId: input.runId,
    path: input.path,
    type: input.fileKind ?? "file",
    status: "available" as const,
    description: input.description ?? null,
    revisionId: input.revisionId,
    createdAt: existingSummary?.createdAt ?? input.publishedAt,
    updatedAt: input.publishedAt,
  };
  projection.summaries = [
    ...projection.summaries.filter((summary) => summary.id !== artifactId),
    nextSummary,
  ];
  projection.revisions.push({
    revisionId: input.revisionId,
    artifactId,
    runId: input.runId,
    path: input.path,
    type: input.fileKind ?? "file",
    description: input.description ?? null,
    createdAt: input.publishedAt,
    snapshotRelativePath: snapshot.snapshotRelativePath,
    sourceFileName: snapshot.sourceFileName,
  });
  await projectionStore.writeProjection(memoryDir, projection);

  await metadataStore.writeMetadata(input.runId, {
    runId: input.runId,
    agentDefinitionId: `test-${input.producer.agentRunId}`,
    workspaceRootPath: path.join(input.fixtureRoot, "workspace"),
    memoryDir,
    llmModelIdentifier: "grok-4.7",
    llmConfig: null,
    autoExecuteTools: true,
    runtimeKind: RuntimeKind.AUTOBYTEUS,
    platformAgentRunId: null,
    lastKnownStatus: "IDLE",
    applicationExecutionContext: {
      applicationId: input.binding.applicationId,
      bindingId: input.binding.bindingId,
      producer: input.producer,
    },
  });

  return {
    runId: input.runId,
    artifactId,
    revisionId: input.revisionId,
    path: input.path,
    description: input.description ?? null,
    fileKind: input.fileKind ?? "file",
    publishedAt: input.publishedAt,
    binding: cloneBinding(input.binding),
    producer: structuredClone(input.producer),
  };
};

const buildDirectArtifactEvent = (input: {
  binding: ApplicationAgentBinding | ApplicationAgentTeamBinding;
  runId: string;
  displayName: string;
  path: string;
  revisionId: string;
  publishedAt: string;
  description?: string | null;
}): ApplicationPublishedArtifactEvent => ({
  runId: input.runId,
  artifactId: buildPublishedArtifactId(input.runId, input.path),
  revisionId: input.revisionId,
  path: input.path,
  description: input.description ?? null,
  fileKind: "file",
  publishedAt: input.publishedAt,
  binding: cloneBinding(input.binding),
  producer: {
    agentRunId: input.runId,
    displayName: input.displayName,
  },
});

describe("Brief Studio imported package integration", () => {
  let tempRoot: string;
  let builtInAppRoot: string;
  let appDataRoot: string;
  let app: FastifyInstance;
  let baseUrl: string;
  let bundleService: ApplicationBundleService;
  let engineRuntime: ReturnType<typeof createApplicationEngineTestRuntime>;
  let storageLifecycleService: ApplicationStorageLifecycleService;
  let storage: TestApplicationStorage;
  let applicationId: string;
  let startupGate: ApplicationOrchestrationStartupGate;
  let notificationSocket: WebSocket | null;
  let notificationMessages: ApplicationBackendNotificationStreamMessage[];
  let ingressService: ApplicationExecutionEventIngressService;
  let dispatchService: ApplicationExecutionEventDispatchService;
  let bindingStore: ApplicationRunBindingStore;
  let lookupStore: ApplicationRunLookupStore;
  let latestBinding: ApplicationAgentBinding | ApplicationAgentTeamBinding | null;
  let latestTeamRunId: string | null;
  let executionContextByRouteKey: Map<string, ApplicationExecutionContext>;
  let memberRunIdByRouteKey: Map<string, string>;
  let teamRunById: Map<string, { postMessage: (message: unknown, target: string | null) => Promise<{ accepted: boolean; message?: string | null }> }>;
  let lifecycleListenersByRunId: Map<string, (event: ObservedRunLifecycleEvent) => void>;
  let onObserveBoundRun: ((descriptor: { runtimeSubject: "TEAM_RUN"; runId: string }) => Promise<void>) | null;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-brief-studio-"));
    builtInAppRoot = path.join(tempRoot, "built-in-root");
    appDataRoot = path.join(tempRoot, "app-data");
    await fs.mkdir(builtInAppRoot, { recursive: true });
    await fs.mkdir(appDataRoot, { recursive: true });

        appConfigProvider.resetForTests();
    appConfigProvider.initialize({ appDataDir: appDataRoot });

    const provider = new FileApplicationBundleProvider(
      {
        getAppRootDir: () => builtInAppRoot,
      } as never,
      {
        getBuiltInRootPath: () => builtInAppRoot,
        listAdditionalRootPaths: () => [IMPORTABLE_PACKAGE_ROOT],
      } as never,
      {
        listPackageRecords: async () => [],
      } as never,
    );

    bundleService = new ApplicationBundleService({
      provider,
      packageRegistryService: {
        getRegistrySnapshot: async () => ({
          packages: [
            {
              packageId: BUILT_IN_APPLICATION_PACKAGE_ID,
              displayName: "Platform Applications",
              packageRootPath: builtInAppRoot,
              sourceKind: "BUILT_IN",
              source: builtInAppRoot,
              applicationCount: 0,
              isPlatformOwned: true,
              isRemovable: false,
              managedInstallPath: builtInAppRoot,
              bundledSourceRootPath: builtInAppRoot,
            },
            {
              packageId: `application-local:${encodeURIComponent(IMPORTABLE_PACKAGE_ROOT)}`,
              displayName: "brief-studio",
              packageRootPath: IMPORTABLE_PACKAGE_ROOT,
              sourceKind: "LOCAL_PATH",
              source: IMPORTABLE_PACKAGE_ROOT,
              applicationCount: 0,
              isPlatformOwned: false,
              isRemovable: true,
              managedInstallPath: null,
              bundledSourceRootPath: null,
            },
          ],
          diagnostics: [],
          refreshedAt: new Date().toISOString(),
        }),
        findPackageRecord: async () => null,
      },
    });
    const [bundle] = await bundleService.listApplications();
    if (!bundle) {
      throw new Error("Expected Brief Studio bundle to be discoverable from the importable package root.");
    }
    applicationId = bundle.id;

    storage = createTestApplicationStorage({
      appConfig: {
        getAppDataDir: () => appDataRoot,
      } as never,
      applicationBundleService: bundleService as never,
    });
    storageLifecycleService = storage.storageLifecycleService;

    const platformStateStore = storage.platformStateStore;
    bindingStore = new ApplicationRunBindingStore({ platformStateStore });
    const journalStore = new ApplicationExecutionEventJournalStore({ platformStateStore });
    lookupStore = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
    const eventDispatchQueue = new ApplicationExecutionEventDispatchQueue();
    ingressService = new ApplicationExecutionEventIngressService({
      journalStore,
      dispatchQueue: eventDispatchQueue,
    });
    const availabilityRegistry = new ApplicationAvailabilityStateRegistry();
    const availabilityService = new ApplicationAvailabilityService({
      applicationBundleService: bundleService,
      stateRegistry: availabilityRegistry,
    });

    startupGate = new ApplicationOrchestrationStartupGate();
    latestBinding = null;
    latestTeamRunId = null;
    executionContextByRouteKey = new Map();
    memberRunIdByRouteKey = new Map();
    teamRunById = new Map();
    lifecycleListenersByRunId = new Map();
    onObserveBoundRun = null;

    const fakeTeamDefinitionService = {
      getAllDefinitions: vi.fn(async () => []),
      getDefinitionById: vi.fn(async (definitionId: string) => ({
        id: definitionId,
        name: "Brief Studio Team",
        coordinatorMemberName: "writer",
        nodes: [
          {
            memberName: "researcher",
            ref: "researcher",
            refType: "agent",
            refScope: "team_local",
          },
          {
            memberName: "writer",
            ref: "writer",
            refType: "agent",
            refScope: "team_local",
          },
        ],
      })),
    };

    const fakeAgentDefinitionService = {
      getVisibleAgentDefinitions: vi.fn(async () => []),
      getAgentDefinitionById: vi.fn(async (definitionId: string) => ({
        id: definitionId,
        name: definitionId,
      })),
    };

    const fakeLifecycleGateway = {
      observeBoundRun: vi.fn(async (
        descriptor:
          | { runtimeSubject: "TEAM_RUN"; teamRunId: string }
          | { runtimeSubject: "AGENT_RUN"; agentRunId: string },
        listener: (event: ObservedRunLifecycleEvent) => void,
      ) => {
        const runId = descriptor.runtimeSubject === "TEAM_RUN"
          ? descriptor.teamRunId
          : descriptor.agentRunId;
        lifecycleListenersByRunId.set(runId, listener);
        listener({
          runtimeSubject: descriptor.runtimeSubject,
          runId,
          phase: "ATTACHED",
          occurredAt: new Date().toISOString(),
        });
        if (onObserveBoundRun) {
          await onObserveBoundRun({ runtimeSubject: descriptor.runtimeSubject, runId });
        }
        return () => {
          lifecycleListenersByRunId.delete(runId);
        };
      }),
    };

    const fakeTeamRunService = {
      createTeamRun: vi.fn(async ({
        memberConfigs,
        applicationBinding,
      }: {
        teamConfigs: Array<Record<string, unknown>>;
        memberConfigs: Array<Record<string, unknown>>;
        applicationBinding: { applicationId: string; bindingId: string };
      }) => {
        const runIndex = (latestTeamRunId ? Number(latestTeamRunId.split("-").pop()) : 0) + 1;
        latestTeamRunId = `team-run-${runIndex}`;
        const runtimeMemberConfigs = memberConfigs.map((memberConfig) => {
          const memberAddress = String(memberConfig.memberAddress);
          const memberRouteKey = memberAddress.slice(1);
          const memberRunId = `${latestTeamRunId}::${memberRouteKey}`;
          executionContextByRouteKey.set(
            memberRouteKey,
            {
              applicationId: applicationBinding.applicationId,
              bindingId: applicationBinding.bindingId,
              producer: {
                agentRunId: memberRunId,
                displayName: memberRouteKey,
              },
            },
          );
          memberRunIdByRouteKey.set(memberRouteKey, memberRunId);
          return {
            kind: "configured_agent",
            address: memberAddress,
            agentRunId: memberRunId,
          };
        });
        teamRunById.set(latestTeamRunId, {
          postMessage: async () => ({ accepted: true }),
        });
        return {
          teamRunId: latestTeamRunId,
          getExecutionTreeSnapshot: () => ({
            rootTeam: { members: runtimeMemberConfigs },
          }),
          postMessage: async () => ({ accepted: true }),
        };
      }),
      terminateTeamRun: vi.fn(async () => undefined),
      resolveActiveTeamRun: vi.fn(async (runId: string) => (
        teamRunById.get(runId)
        ?? null
      )),
    };
    const teamExecution = {
      createTeamRun: vi.fn(async (input: Parameters<typeof fakeTeamRunService.createTeamRun>[0]) => {
        const run = await fakeTeamRunService.createTeamRun(input);
        return {
          teamRunId: run.teamRunId,
          members: run.getExecutionTreeSnapshot().rootTeam.members.map((member) => ({
            memberAddress: member.address,
            agentRunId: member.agentRunId,
          })),
        };
      }),
      createTeamRunFromRootConfig: vi.fn(),
      postTeamInput: vi.fn(async (runId: string, message: unknown, targetAgentRunId: string | null) => {
        const run = await fakeTeamRunService.resolveActiveTeamRun(runId);
        if (!run) return { kind: "NOT_AVAILABLE" as const };
        const result = await run.postMessage(message, targetAgentRunId);
        return result.accepted
          ? { kind: "ACCEPTED" as const }
          : { kind: "REJECTED" as const, message: result.message ?? null };
      }),
      terminateTeamRun: fakeTeamRunService.terminateTeamRun,
    };
    const agentExecution = {
      createAgentRun: vi.fn(),
      postAgentInput: vi.fn(async () => ({ kind: "NOT_AVAILABLE" as const })),
      terminateAgentRun: vi.fn(async () => undefined),
    };

    const executionResourceResolver = new ApplicationExecutionResourceResolver({
      applicationBundleService: bundleService,
      agentDefinitionService: fakeAgentDefinitionService as never,
      agentTeamDefinitionService: fakeTeamDefinitionService as never,
    });
    const resolvedDefaultTeam = await executionResourceResolver.resolveExecutionResource(
      applicationId,
      {
        source: "bundle",
        kind: "AGENT_TEAM",
        localId: "brief-studio-team",
      },
    );
    const researcherDefinitionId = buildTeamLocalAgentDefinitionId(
      resolvedDefaultTeam.definitionId,
      "researcher",
    );
    const writerDefinitionId = buildTeamLocalAgentDefinitionId(
      resolvedDefaultTeam.definitionId,
      "writer",
    );

    const runBindingLaunchService = new ApplicationRunBindingLaunchService({
      executionResourceResolver,
      bindingStore,
      lookupStore,
      agentExecution: agentExecution as never,
      teamExecution: teamExecution as never,
      agentDefinitionService: fakeAgentDefinitionService as never,
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
    });

    const launchConfigurationService = {
      requireRunnableConfiguration: vi.fn(async () => ({
        slotKey: "draftingTeam",
        executionResourceRef: {
          source: "bundle",
          kind: "AGENT_TEAM",
          localId: "brief-studio-team",
        },
        resourceDefinitionId: resolvedDefaultTeam.definitionId,
        resourceKind: "AGENT_TEAM",
        teamScopes: [{
          teamAddress: "/",
          displayName: "Brief Studio Team",
          teamDefinitionId: resolvedDefaultTeam.definitionId,
          llmModelIdentifier: "gpt-test",
          runtimeKind: RuntimeKind.AUTOBYTEUS,
          llmConfig: null,
          workspaceRootPath: path.join(tempRoot, "workspace"),
          provenance: {
            runtimeKind: {
              kind: "PACKAGE_TEAM_DEFAULT",
              teamDefinitionId: resolvedDefaultTeam.definitionId,
            },
            llmModelIdentifier: {
              kind: "PACKAGE_TEAM_DEFAULT",
              teamDefinitionId: resolvedDefaultTeam.definitionId,
            },
            llmConfig: null,
            workspaceRootPath: "APPLICATION_RUNTIME",
          },
        }],
        leaves: [
          {
            memberAddress: "/researcher",
            displayName: "researcher",
            agentDefinitionId: researcherDefinitionId,
            llmModelIdentifier: "gpt-test",
            runtimeKind: RuntimeKind.AUTOBYTEUS,
            llmConfig: null,
            workspaceRootPath: path.join(tempRoot, "workspace"),
            provenance: {
              runtimeKind: {
                kind: "PACKAGE_AGENT_DEFAULT",
                agentDefinitionId: researcherDefinitionId,
              },
              llmModelIdentifier: {
                kind: "PACKAGE_AGENT_DEFAULT",
                agentDefinitionId: researcherDefinitionId,
              },
              llmConfig: null,
              workspaceRootPath: "APPLICATION_RUNTIME",
            },
          },
          {
            memberAddress: "/writer",
            displayName: "writer",
            agentDefinitionId: writerDefinitionId,
            llmModelIdentifier: "gpt-test",
            runtimeKind: RuntimeKind.AUTOBYTEUS,
            llmConfig: null,
            workspaceRootPath: path.join(tempRoot, "workspace"),
            provenance: {
              runtimeKind: {
                kind: "PACKAGE_AGENT_DEFAULT",
                agentDefinitionId: writerDefinitionId,
              },
              llmModelIdentifier: {
                kind: "PACKAGE_AGENT_DEFAULT",
                agentDefinitionId: writerDefinitionId,
              },
              llmConfig: null,
              workspaceRootPath: "APPLICATION_RUNTIME",
            },
          },
        ],
      })),
    };

    const lifecycleHub = new ApplicationRunBindingLifecycleHub();
    const terminalTransitionService = new ApplicationRunBindingTerminalTransitionService({
      bindingStore,
      ingressService,
      lifecycleHub,
    });
    const runObserverService = new ApplicationRunObserverService({
      lifecycleGateway: fakeLifecycleGateway as never,
      bindingStore,
      lookupStore,
      ingressService,
      terminalTransitionService,
    });
    const agentTargetAuthorizationService = new ApplicationAgentTargetAuthorizationService({
      startupGate,
      availabilityService,
      bindingStore,
      lifecycleHub,
    });
    const publishedArtifactProjectionService = new PublishedArtifactProjectionService({
      activeRunReader: { getActiveRun: () => null },
      metadataService: new AgentRunMetadataService(appConfigProvider.config.getMemoryDir()),
      projectionStore: new PublishedArtifactProjectionStore(),
      snapshotStore: new PublishedArtifactSnapshotStore(),
    });

    const orchestrationHostService = new ApplicationOrchestrationHostService({
      startupGate,
      availabilityService,
      executionResourceResolver,
      launchConfigurationService: launchConfigurationService as never,
      runBindingLaunchService,
      bindingStore,
      lookupStore,
      runObserverService,
      agentExecution: agentExecution as never,
      teamExecution: teamExecution as never,
      artifacts: publishedArtifactProjectionService,
      memory: {
        resolveTeamMemberLocation: vi.fn(async () => null),
      } as never,
      agentTargetAuthorizationService,
      terminalTransitionService,
      runRemoval: NO_APPLICATION_RUN_REMOVAL,
      agentActivity: { agentActivityChanged: () => undefined },
      computers: { removeBindingComputers: async () => [] },
      queue: new ApplicationBindingOperationQueue(),
      continuation: {} as never,
      launchSaveService: {} as never,
      conversationRuns: {} as never,
      switchOptions: {} as never,
    });

    const engineController = new ApplicationEngineController();
    engineRuntime = createApplicationEngineTestRuntime({
      applicationBundleService: bundleService as never,
      storageLifecycleService,
      orchestrationHostService,
      engineController,
    });
    dispatchService = new ApplicationExecutionEventDispatchService({
      applicationBundleService: bundleService,
      availabilityReader: availabilityRegistry.reader,
      platformStateStore,
      journalStore,
      eventQueue: eventDispatchQueue,
      engineLauncher: engineRuntime.engineLauncher,
      engineController,
      stopMarks: { isStopped: () => false },
    });

    applicationBackendState.notificationHub = engineRuntime.notificationHub;
    applicationBackendState.apiGatewayService = engineRuntime.backendGateway;

    availabilityService.synchronizeWithCatalogSnapshot(await bundleService.getCatalogSnapshot());
    await startupGate.runStartupRecovery(async () => {
      await dispatchService.resumePendingEvents();
    });

    app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
    await app.register(websocket);
    await app.register(async (restApp) => {
      const lifecycle = { awaitReady: async () => undefined } as never;
      await registerApplicationAvailabilityRoutes(restApp, {
        gateway: applicationBackendState.apiGatewayService!,
        availabilityService,
        lifecycle,
        linkSettings: {} as never,
      });
      await registerApplicationPageRestRoutes(restApp, {
        pageTokens,
        assets: {} as never,
        gateway: applicationBackendState.apiGatewayService!,
        lifecycle,
        computers: {} as never,
        requiredExtensions: {} as never,
        agentConversations: {} as never,
      });
    }, { prefix: "/rest" });
    await registerApplicationPageWebsocketRoutes(app, {
      pageTokens,
      application: {
        notifications: applicationBackendState.notificationHub!,
        backend: applicationBackendState.apiGatewayService!,
        agentCommunication: {} as never,
        runningApplications: { subscribe: () => () => undefined },
        computers: {} as never,
      },
      lifecycle: { awaitReady: async () => undefined } as never,
      viewers: new DesktopViewers(),
    });
    await app.listen({ host: "127.0.0.1", port: 0 });
    baseUrl = buildBaseUrl(app.server.address() as { port: number; address: string });
    notificationSocket = null;
    notificationMessages = [];
  });

  afterEach(async () => {
    if (notificationSocket && notificationSocket.readyState === WebSocket.OPEN) {
      notificationSocket.close();
    }
    if (applicationId) {
      await engineRuntime.engineLauncher.stop(applicationId);
    }
    dispatchService.stop();
    engineRuntime.backendGateway.dispose();
    if (app) {
      await app.close();
    }
    await fs.rm(tempRoot, { recursive: true, force: true });
    applicationBackendState.apiGatewayService = null;
    applicationBackendState.notificationHub = null;
    appConfigProvider.resetForTests();
  });

  it("discovers Brief Studio as an imported package, drives the app-owned GraphQL API, and projects live execution events through REST/WS", async () => {
    const applications = await bundleService.listApplications();
    expect(applications).toHaveLength(1);
    expect(applications[0]).toMatchObject({
      localApplicationId: "brief-studio",
      name: "Brief Studio",
    });
    expect(applications[0]!.packageId.startsWith("application-local:")).toBe(true);
    expect(applications[0]!.packageId).not.toBe(BUILT_IN_APPLICATION_PACKAGE_ID);
    expect(await bundleService.getApplicationById(applicationId)).not.toBeNull();

    const requestContext = {
      applicationId,
    };

    const stoppedStatus = await expectOkJson<{
      applicationId: string;
      state: string;
      ready: boolean;
      startedAt: string | null;
      lastFailure: string | null;
      exposures: unknown;
    }>(
      await fetch(`${baseUrl}/rest/applications/${encodeURIComponent(applicationId)}/backend/status`),
      "Brief Studio status route",
    );
    expect(stoppedStatus).toEqual({
      applicationId,
      state: "stopped",
      ready: false,
      startedAt: null,
      lastFailure: null,
      exposures: null,
    });

    const emptyList = await expectGraphqlField<unknown[]>(
      await postGraphql(applicationId, baseUrl, requestContext, {
        query: "query BriefsQuery { briefs { briefId } }",
      }),
      "Brief Studio empty list query",
      "briefs",
    );
    expect(emptyList).toEqual([]);

    notificationSocket = new WebSocket(
      `${baseUrl.replace("http://", "ws://")}/ws${pagePathOf(applicationId)}/backend/notifications`,
    );
    notificationSocket.on("message", (raw) => {
      notificationMessages.push(JSON.parse(String(raw)) as ApplicationBackendNotificationStreamMessage);
    });
    await waitForSocketOpen(notificationSocket);
    await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) => message.type === "connected" && message.applicationId === applicationId,
      "connected",
    );

    const createdBrief = await expectGraphqlField<{
      briefId: string;
      title: string;
      status: string;
      latestBindingId: string | null;
      latestRunId: string | null;
      latestBindingStatus: string | null;
    }>(
      await postGraphql(applicationId, baseUrl, requestContext, {
        query: `mutation CreateBriefMutation($input: CreateBriefInput!) {
          createBrief(input: $input) {
            briefId
            title
            status
            latestBindingId
            latestRunId
            latestBindingStatus
          }
        }`,
        operationName: "CreateBriefMutation",
        variables: {
          input: {
            title: "Market Entry Brief",
          },
        },
      }),
      "Brief Studio createBrief mutation",
      "createBrief",
    );

    expect(createdBrief.briefId).toMatch(/^brief-/);
    expect(createdBrief.latestBindingId).toBeNull();
    expect(createdBrief.latestRunId).toBeNull();

    const createdNotification = await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "brief.created"
        && (message.notification.payload as { briefId?: string }).briefId === createdBrief.briefId,
      "brief.created",
    );
    expect(createdNotification).toMatchObject({
      type: "notification",
      notification: {
        applicationId,
        topic: "brief.created",
        payload: {
          briefId: createdBrief.briefId,
        },
      } as { applicationId: string; topic: string; payload: ApplicationNotificationMessage["payload"] },
    });

    await vi.waitFor(async () => {
      const detail = await expectGraphqlField<{
        briefId: string;
        status: string;
        latestBindingId: string | null;
        latestRunId: string | null;
        latestBindingStatus: string | null;
        artifacts: unknown[];
      } | null>(
        await postGraphql(applicationId, baseUrl, requestContext, {
          query: `query BriefQuery($briefId: ID!) {
            brief(briefId: $briefId) {
              briefId
              status
              latestBindingId
              latestRunId
              latestBindingStatus
              artifacts { revisionId }
            }
          }`,
          operationName: "BriefQuery",
          variables: {
            briefId: createdBrief.briefId,
          },
        }),
        "Brief Studio detail after createBrief",
        "brief",
      );
      expect(detail).toMatchObject({
        briefId: createdBrief.briefId,
        status: "not_started",
        latestBindingId: null,
        latestRunId: null,
        latestBindingStatus: null,
        artifacts: [],
      });
    });

    const launchedRun = await expectGraphqlField<{
      briefId: string;
      bindingId: string;
      runId: string;
      status: string;
    }>(
      await postGraphql(applicationId, baseUrl, requestContext, {
        query: `mutation LaunchDraftRunMutation($input: LaunchDraftRunInput!) {
          launchDraftRun(input: $input) {
            briefId
            bindingId
            runId
            status
          }
        }`,
        operationName: "LaunchDraftRunMutation",
        variables: {
          input: {
            briefId: createdBrief.briefId,
            llmModelIdentifier: "grok-4.7",
          },
        },
      }),
      "Brief Studio launchDraftRun mutation",
      "launchDraftRun",
    );

    expect(launchedRun.briefId).toBe(createdBrief.briefId);
    expect(launchedRun.bindingId).toEqual(expect.any(String));
    expect(launchedRun.runId).toBe(latestTeamRunId);

    await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "brief.draft_run_started"
        && (message.notification.payload as { bindingId?: string }).bindingId === launchedRun.bindingId,
      "brief.draft_run_started",
    );

    await vi.waitFor(async () => {
      const detail = await expectGraphqlField<{
        briefId: string;
        status: string;
        latestBindingId: string | null;
        latestRunId: string | null;
        latestBindingStatus: string | null;
      } | null>(
        await postGraphql(applicationId, baseUrl, requestContext, {
          query: `query BriefQuery($briefId: ID!) {
            brief(briefId: $briefId) {
              briefId
              status
              latestBindingId
              latestRunId
              latestBindingStatus
            }
          }`,
          operationName: "BriefQuery",
          variables: {
            briefId: createdBrief.briefId,
          },
        }),
        "Brief Studio detail after launchDraftRun",
        "brief",
      );

      expect(detail).toMatchObject({
        briefId: createdBrief.briefId,
        status: "researching",
        latestBindingId: launchedRun.bindingId,
        latestRunId: launchedRun.runId,
        latestBindingStatus: "ATTACHED",
      });
    });

    const launchedBinding = await bindingStore.getBinding(applicationId, launchedRun.bindingId);
    expect(launchedBinding).not.toBeNull();

    const researcherProducer = executionContextByRouteKey.get("researcher")?.producer ?? null;
    const writerProducer = executionContextByRouteKey.get("writer")?.producer ?? null;
    expect(researcherProducer).not.toBeNull();
    expect(writerProducer).not.toBeNull();
    const researcherPublishedPath = path.join(
      tempRoot,
      "absolute-source",
      "brief-studio",
      "research.md",
    ).replace(/\\/g, "/");
    const writerPublishedPath = path.join(
      tempRoot,
      "absolute-source",
      "final-brief.md",
    ).replace(/\\/g, "/");

    const researcherArtifactEvent = await persistPublishedArtifactForRun({
      runId: memberRunIdByRouteKey.get("researcher")!,
      binding: launchedBinding!,
      producer: researcherProducer!,
      path: researcherPublishedPath,
      body: "Research summary",
      description: "Audience and sources collected.",
      revisionId: "research-note-1",
      publishedAt: "2026-04-19T10:41:00.000Z",
      fixtureRoot: tempRoot,
    });
    await engineRuntime.engineLauncher.ensureReady(applicationId);
    await engineRuntime.engineController.invokeApplicationArtifactHandler(applicationId, {
      event: researcherArtifactEvent,
    });

    const writerArtifactEvent = await persistPublishedArtifactForRun({
      runId: memberRunIdByRouteKey.get("writer")!,
      binding: launchedBinding!,
      producer: writerProducer!,
      path: writerPublishedPath,
      body: "Final review-ready brief body.",
      description: "Draft ready for review.",
      revisionId: "brief-draft-1",
      publishedAt: "2026-04-19T10:42:00.000Z",
      fixtureRoot: tempRoot,
    });
    await engineRuntime.engineLauncher.ensureReady(applicationId);
    await engineRuntime.engineController.invokeApplicationArtifactHandler(applicationId, {
      event: writerArtifactEvent,
    });

    const readyForReviewNotification = await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "brief.ready_for_review"
        && (message.notification.payload as { bindingId?: string }).bindingId === launchedRun.bindingId,
      "brief.ready_for_review",
    );
    expect(readyForReviewNotification).toMatchObject({
      type: "notification",
      notification: {
        applicationId,
        topic: "brief.ready_for_review",
      },
    });

    lifecycleListenersByRunId.get(launchedRun.runId)?.({
      runtimeSubject: "TEAM_RUN",
      runId: launchedRun.runId,
      phase: "TERMINATED",
      occurredAt: "2026-04-19T10:45:00.000Z",
    });

    await vi.waitFor(async () => {
      const briefs = await expectGraphqlField<
        Array<{
          briefId: string;
          title: string;
          status: string;
          latestBindingId: string | null;
          latestRunId: string | null;
          latestBindingStatus: string | null;
          lastErrorMessage: string | null;
          updatedAt: string;
        }>
      >(
        await postGraphql(applicationId, baseUrl, requestContext, {
          query: `query BriefsQuery {
            briefs {
              briefId
              title
              status
              latestBindingId
              latestRunId
              latestBindingStatus
              lastErrorMessage
              updatedAt
            }
          }`,
          operationName: "BriefsQuery",
        }),
        "Brief Studio list after artifact ingress",
        "briefs",
      );

      expect(briefs).toEqual([
        expect.objectContaining({
          briefId: createdBrief.briefId,
          title: "Market Entry Brief",
          status: "in_review",
          latestBindingId: launchedRun.bindingId,
          latestRunId: launchedRun.runId,
          latestBindingStatus: "TERMINATED",
          lastErrorMessage: null,
        }),
      ]);
    }, { timeout: 5_000 });

    const detail = await expectGraphqlField<{
      briefId: string;
      title: string;
      status: string;
      latestBindingId: string | null;
      latestRunId: string | null;
      latestBindingStatus: string | null;
      lastErrorMessage: string | null;
      artifacts: Array<{
        artifactKind: string;
        publicationKind: string;
        revisionId: string;
        path: string;
        description: string | null;
        body: string;
        producerMemberAddress: string;
        updatedAt: string;
      }>;
      reviewNotes: unknown[];
    } | null>(
      await postGraphql(applicationId, baseUrl, requestContext, {
        query: `query BriefQuery($briefId: ID!) {
          brief(briefId: $briefId) {
            briefId
            title
            status
            latestBindingId
            latestRunId
            latestBindingStatus
            lastErrorMessage
            artifacts {
              artifactKind
              publicationKind
              revisionId
              path
              description
              body
              producerMemberAddress
              updatedAt
            }
            reviewNotes { noteId }
          }
        }`,
        operationName: "BriefQuery",
        variables: {
          briefId: createdBrief.briefId,
        },
      }),
      "Brief Studio detail after artifact ingress",
      "brief",
    );

    expect(detail).toMatchObject({
      briefId: createdBrief.briefId,
      title: "Market Entry Brief",
      status: "in_review",
      latestBindingId: launchedRun.bindingId,
      latestRunId: launchedRun.runId,
      latestBindingStatus: "TERMINATED",
      lastErrorMessage: null,
      reviewNotes: [],
      artifacts: [
        expect.objectContaining({
          artifactKind: "researcher",
          publicationKind: "research",
          revisionId: "research-note-1",
          path: researcherPublishedPath,
          description: "Audience and sources collected.",
          body: "Research summary",
          producerMemberAddress: "/researcher",
          updatedAt: "2026-04-19T10:41:00.000Z",
        }),
        expect.objectContaining({
          artifactKind: "writer",
          publicationKind: "final",
          revisionId: "brief-draft-1",
          path: writerPublishedPath,
          description: "Draft ready for review.",
          body: "Final review-ready brief body.",
          producerMemberAddress: "/writer",
          updatedAt: "2026-04-19T10:42:00.000Z",
        }),
      ],
    });

    const executions = await expectGraphqlField<
      Array<{
        bindingId: string;
        status: string;
        runId: string;
      }>
    >(
      await postGraphql(applicationId, baseUrl, requestContext, {
        query: `query BriefExecutionsQuery($briefId: ID!) {
          briefExecutions(briefId: $briefId) {
            bindingId
            status
            runId
          }
        }`,
        operationName: "BriefExecutionsQuery",
        variables: {
          briefId: createdBrief.briefId,
        },
      }),
      "Brief Studio briefExecutions query",
      "briefExecutions",
    );
    expect(executions).toEqual([
      expect.objectContaining({
        bindingId: launchedRun.bindingId,
        status: "TERMINATED",
        runId: launchedRun.runId,
      }),
    ]);

    const addReviewNote = await expectGraphqlField<{
      briefId: string;
      noteId: string;
    }>(
      await postGraphql(applicationId, baseUrl, requestContext, {
        query: `mutation AddReviewNoteMutation($input: AddReviewNoteInput!) {
          addReviewNote(input: $input) {
            briefId
            noteId
          }
        }`,
        operationName: "AddReviewNoteMutation",
        variables: {
          input: {
            briefId: createdBrief.briefId,
            body: "Please tighten the recommendation section.",
          },
        },
      }),
      "Brief Studio addReviewNote mutation",
      "addReviewNote",
    );
    expect(addReviewNote.briefId).toBe(createdBrief.briefId);
    expect(addReviewNote.noteId).toEqual(expect.any(String));

    await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "brief.note_added"
        && (message.notification.payload as { noteId?: string }).noteId === addReviewNote.noteId,
      "brief.note_added",
    );

    const approveBrief = await expectGraphqlField<{
      briefId: string;
      status: string;
    }>(
      await postGraphql(applicationId, baseUrl, requestContext, {
        query: `mutation ApproveBriefMutation($input: ApproveBriefInput!) {
          approveBrief(input: $input) {
            briefId
            status
          }
        }`,
        operationName: "ApproveBriefMutation",
        variables: {
          input: {
            briefId: createdBrief.briefId,
          },
        },
      }),
      "Brief Studio approveBrief mutation",
      "approveBrief",
    );
    expect(approveBrief).toEqual({
      briefId: createdBrief.briefId,
      status: "approved",
    });

    await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "brief.review_updated"
        && (message.notification.payload as { status?: string }).status === "approved",
      "brief.review_updated",
    );

    const approvedDetail = await expectGraphqlField<{
      status: string;
      approvedAt: string | null;
      reviewNotes: Array<{
        noteId: string;
        briefId: string;
        body: string;
      }>;
    } | null>(
      await postGraphql(applicationId, baseUrl, requestContext, {
        query: `query BriefQuery($briefId: ID!) {
          brief(briefId: $briefId) {
            status
            approvedAt
            reviewNotes {
              noteId
              briefId
              body
            }
          }
        }`,
        operationName: "BriefQuery",
        variables: {
          briefId: createdBrief.briefId,
        },
      }),
      "Brief Studio detail after approval",
      "brief",
    );
    expect(approvedDetail).toMatchObject({
      status: "approved",
      approvedAt: expect.any(String),
      reviewNotes: [
        expect.objectContaining({
          noteId: addReviewNote.noteId,
          briefId: createdBrief.briefId,
          body: "Please tighten the recommendation section.",
        }),
      ],
    });

    const layout = storage.layoutOf(applicationId);
    const appDb = new DatabaseSync(layout.appDatabasePath);
    try {
    const counts = {
        processedEvents: Number(
          (appDb.prepare("SELECT COUNT(*) AS count FROM processed_events").get() as { count: number }).count,
        ),
        briefs: Number((appDb.prepare("SELECT COUNT(*) AS count FROM briefs").get() as { count: number }).count),
        briefBindings: Number(
          (appDb.prepare("SELECT COUNT(*) AS count FROM brief_bindings").get() as { count: number }).count,
        ),
        pendingLaunchRequestsCommitted: Number(
          (
            appDb.prepare(
              "SELECT COUNT(*) AS count FROM pending_launch_requests WHERE status = 'COMMITTED'",
            ).get() as { count: number }
          ).count,
        ),
        artifacts: Number(
          (appDb.prepare("SELECT COUNT(*) AS count FROM brief_artifacts").get() as { count: number }).count,
        ),
        reviewNotes: Number(
          (appDb.prepare("SELECT COUNT(*) AS count FROM review_notes").get() as { count: number }).count,
        ),
      };
      expect(counts).toEqual({
        processedEvents: 2,
        briefs: 1,
        briefBindings: 1,
        pendingLaunchRequestsCommitted: 1,
        artifacts: 2,
        reviewNotes: 1,
      });
    } finally {
      appDb.close();
    }
  }, 20_000);

  it("preserves same-binding early final projection when the packaged Brief Studio GraphQL client launches through the hosted backend mount", async () => {
    expect(await bundleService.getApplicationById(applicationId)).not.toBeNull();

    const requestContext = {
      applicationId,
    };
    const client = await createHostedBriefStudioClient(applicationId, baseUrl, requestContext);

    notificationSocket = new WebSocket(buildHostedBackendNotificationsUrl(applicationId, baseUrl));
    notificationSocket.on("message", (raw) => {
      notificationMessages.push(JSON.parse(String(raw)) as ApplicationBackendNotificationStreamMessage);
    });
    await waitForSocketOpen(notificationSocket);
    await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) => message.type === "connected" && message.applicationId === applicationId,
      "connected",
    );

    expect(await client.briefs()).toEqual([]);

    const createdBrief = await client.createBrief({
      title: "Launch Race Brief",
    });
    expect(createdBrief).toMatchObject({
      title: "Launch Race Brief",
      status: "not_started",
      latestBindingId: null,
      latestRunId: null,
      latestBindingStatus: null,
    });
    const earlyFinalPublishedPath = path.join(
      tempRoot,
      "launch-race-source",
      "brief-studio",
      "final-brief.md",
    ).replace(/\\/g, "/");

    onObserveBoundRun = async ({ runId }) => {
      const writerRunId = `${runId}::writer`;
      await vi.waitFor(() => {
        expect(lookupStore.getLookupByRunId(writerRunId)).toMatchObject({
          applicationId,
        });
      });

      const bindingLookup = lookupStore.getLookupByRunId(writerRunId);
      expect(bindingLookup).not.toBeNull();
      const boundBinding = await bindingStore.getBinding(applicationId, bindingLookup!.bindingId);
      expect(boundBinding).not.toBeNull();
      const writerProducer = executionContextByRouteKey.get("writer")?.producer ?? null;
      expect(writerProducer).not.toBeNull();

      const writerArtifactEvent = await persistPublishedArtifactForRun({
        runId: writerRunId,
        binding: boundBinding!,
        producer: writerProducer!,
        path: earlyFinalPublishedPath,
        body: "Projected before launch completion.",
        description: "Projected before launch completion.",
        revisionId: "launch-race-final-1",
        publishedAt: "2026-04-19T10:51:00.000Z",
        fixtureRoot: tempRoot,
      });
      await engineRuntime.engineLauncher.ensureReady(applicationId);
      await engineRuntime.engineController.invokeApplicationArtifactHandler(applicationId, {
        event: writerArtifactEvent,
      });

      const layout = storage.layoutOf(applicationId);
      await vi.waitFor(() => {
        const appDb = new DatabaseSync(layout.appDatabasePath);
        try {
          const briefRow = appDb.prepare(
            `SELECT status, latest_binding_status
               FROM briefs
              WHERE brief_id = ?`,
          ).get(createdBrief.briefId) as {
            status: string;
            latest_binding_status: string | null;
          };
          expect(briefRow).toEqual({
            status: "in_review",
            latest_binding_status: "ATTACHED",
          });
        } finally {
          appDb.close();
        }
      });
    };

    const launchedRun = await client.launchDraftRun({
      briefId: createdBrief.briefId,
    });
    expect(launchedRun).toMatchObject({
      briefId: createdBrief.briefId,
      bindingId: expect.any(String),
      runId: latestTeamRunId,
      status: "ATTACHED",
    });

    await waitForMessage(
      notificationMessages,
      notificationSocket,
      (message) =>
        message.type === "notification"
        && message.notification.topic === "brief.ready_for_review"
        && (message.notification.payload as { bindingId?: string }).bindingId === launchedRun.bindingId,
      "brief.ready_for_review",
    );

    const detail = await client.brief(createdBrief.briefId);
    expect(detail).toMatchObject({
      briefId: createdBrief.briefId,
      title: "Launch Race Brief",
      status: "in_review",
      latestBindingId: launchedRun.bindingId,
      latestRunId: launchedRun.runId,
      latestBindingStatus: "ATTACHED",
      lastErrorMessage: null,
      artifacts: [
        expect.objectContaining({
          artifactKind: "writer",
          publicationKind: "final",
          revisionId: "launch-race-final-1",
          path: earlyFinalPublishedPath,
          description: "Projected before launch completion.",
          body: "Projected before launch completion.",
          producerMemberAddress: "/writer",
          updatedAt: "2026-04-19T10:51:00.000Z",
        }),
      ],
    });

    expect(await client.briefs()).toEqual([
      expect.objectContaining({
        briefId: createdBrief.briefId,
        title: "Launch Race Brief",
        status: "in_review",
        latestBindingId: launchedRun.bindingId,
        latestRunId: launchedRun.runId,
        latestBindingStatus: "ATTACHED",
        lastErrorMessage: null,
      }),
    ]);

    const layout = storage.layoutOf(applicationId);
    const appDb = new DatabaseSync(layout.appDatabasePath);
    try {
      const counts = {
        briefBindings: Number(
          (appDb.prepare("SELECT COUNT(*) AS count FROM brief_bindings").get() as { count: number }).count,
        ),
        pendingLaunchRequestsCommitted: Number(
          (
            appDb.prepare(
              "SELECT COUNT(*) AS count FROM pending_launch_requests WHERE status = 'COMMITTED'",
            ).get() as { count: number }
          ).count,
        ),
        artifacts: Number(
          (appDb.prepare("SELECT COUNT(*) AS count FROM brief_artifacts").get() as { count: number }).count,
        ),
      };
      expect(counts).toEqual({
        briefBindings: 1,
        pendingLaunchRequestsCommitted: 1,
        artifacts: 1,
      });
    } finally {
      appDb.close();
    }
  }, 20_000);

  it.each(["delivered live", "missed live and found by the catch-up"] as const)(
    "shows the draft of a writer that was replaced while it drafted: %s (autobyteus-87 AC-004)",
    async (delivery) => {
      const client = await createHostedBriefStudioClient(applicationId, baseUrl, { applicationId });
      const createdBrief = await client.createBrief({ title: "Replaced Writer Brief" });
      const launchedRun = await client.launchDraftRun({ briefId: createdBrief.briefId });
      const teamRunId = launchedRun.runId!;
      const writerRunId = memberRunIdByRouteKey.get("writer")!;
      const writerContext = executionContextByRouteKey.get("writer")!;

      // The team editor replaces /writer while it drafts: the run reports its members, and the binding follows.
      lifecycleListenersByRunId.get(teamRunId)!({
        runtimeSubject: "TEAM_RUN", runId: teamRunId, phase: "MEMBERS", occurredAt: new Date().toISOString(),
        members: [
          { memberAddress: "/researcher", agentRunId: memberRunIdByRouteKey.get("researcher")! },
          { memberAddress: "/writer", agentRunId: `${teamRunId}::writer-2` },
        ],
        formerMembers: [{ memberAddress: "/writer", agentRunId: writerRunId }],
      });
      await vi.waitFor(async () => expect((await bindingStore.getBinding(applicationId, launchedRun.bindingId))!.runtime)
        .toMatchObject({ formerMembers: [{ memberAddress: "/writer", agentRunId: writerRunId }] }));

      // Its turn ends: the writer that left publishes its draft.
      const published = await persistPublishedArtifactForRun({
        runId: writerRunId,
        binding: toPublicApplicationAgentBinding((await bindingStore.getBinding(applicationId, launchedRun.bindingId))!),
        producer: writerContext.producer,
        path: path.join(tempRoot, "replaced-writer-source", "brief-studio", "brief-draft.md").replace(/\\/g, "/"),
        body: "Draft of the writer that was replaced.",
        revisionId: "replaced-writer-draft-1",
        publishedAt: "2026-04-19T10:55:00.000Z",
        fixtureRoot: tempRoot,
      });
      if (delivery === "delivered live") {
        const relay = new ApplicationPublishedArtifactRelayService({
          bindingReader: bindingStore,
          artifactDeliverySink: {
            accept: async ({ event }) => {
              await engineRuntime.engineController.invokeApplicationArtifactHandler(applicationId, { event });
            },
          },
        });
        await relay.relayArtifactForExecutionContext({
          runId: writerRunId,
          applicationExecutionContext: writerContext,
          artifact: {
            id: published.artifactId, runId: writerRunId, path: published.path, type: "file", status: "available",
            description: null, revisionId: published.revisionId,
            createdAt: published.publishedAt, updatedAt: published.publishedAt,
          },
        });
      } else {
        // Never delivered: the application reads what its runs published when it starts again.
        await engineRuntime.engineLauncher.stop(applicationId);
        await engineRuntime.engineLauncher.ensureReady(applicationId);
      }

      await expect(client.brief(createdBrief.briefId)).resolves.toMatchObject({
        status: "draft_ready",
        artifacts: [expect.objectContaining({
          artifactKind: "writer", publicationKind: "draft", body: "Draft of the writer that was replaced.",
          producerMemberAddress: "/writer",
        })],
      });
    },
    20_000,
  );

  it("rejects unexpected Brief Studio producers without committing projection state", async () => {
    expect(await bundleService.getApplicationById(applicationId)).not.toBeNull();
    await storageLifecycleService.ensureStoragePrepared(applicationId);
    const layout = storage.layoutOf(applicationId);
    const seededDb = new DatabaseSync(layout.appDatabasePath);
    try {
      seededDb.prepare(
        `INSERT INTO briefs (
           brief_id,
           title,
           status,
           latest_binding_id,
           latest_run_id,
           latest_binding_status,
           last_error_message,
           created_at,
           updated_at,
           approved_at,
           rejected_at
         ) VALUES (?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, NULL, NULL)`,
      ).run(
        "brief-unexpected-1",
        "Unexpected Brief",
        "not_started",
        "2026-04-19T10:49:00.000Z",
        "2026-04-19T10:49:00.000Z",
      );
      seededDb.prepare(
        `INSERT INTO pending_launch_requests (
           launch_request_id,
           brief_id,
           status,
           binding_id,
           created_at,
           updated_at,
           committed_at
         ) VALUES (?, ?, 'PENDING_START', NULL, ?, ?, NULL)`,
      ).run(
        "launch-request-unexpected-1",
        "brief-unexpected-1",
        "2026-04-19T10:49:30.000Z",
        "2026-04-19T10:49:30.000Z",
      );
    } finally {
      seededDb.close();
    }

    const binding: ApplicationAgentBinding | ApplicationAgentTeamBinding = {
      bindingId: "binding-unexpected-1",
      applicationId,
      launchRequestId: "launch-request-unexpected-1",
      status: "ATTACHED",
      executionResourceRef: {
        source: "bundle",
        kind: "AGENT_TEAM",
        localId: "brief-studio-team",
      },
      runtime: {
        subject: "TEAM_RUN",
        teamRunId: "team-run-unexpected-1",
        definitionId: "bundle-team__pkg__brief-studio__brief-studio-team",
        members: [
          {
            memberAddress: "/unexpected-member",
            displayName: "Unexpected Member",
            agentRunId: "team-run-unexpected-1::unexpected-member",
          },
        ],
      },
      createdAt: "2026-04-19T10:50:00.000Z",
      updatedAt: "2026-04-19T10:50:00.000Z",
      terminatedAt: null,
      lastErrorMessage: null,
    };

    await engineRuntime.engineLauncher.ensureReady(applicationId);
    await expect(
      engineRuntime.engineController.invokeApplicationArtifactHandler(
        applicationId,
        {
          event: buildDirectArtifactEvent({
            binding,
            runId: "team-run-unexpected-1::unexpected-member",
            displayName: "Unexpected Member",
            path: "brief-studio/research.md",
            revisionId: "unexpected-producer-event",
            publishedAt: "2026-04-19T10:51:00.000Z",
            description: "Should reject",
          }),
        },
      ),
    ).rejects.toThrow("Unexpected Brief Studio artifact producer '/unexpected-member'");

    const db = new DatabaseSync(layout.appDatabasePath);
    try {
      const counts = {
        processedEvents: Number(
          (db.prepare("SELECT COUNT(*) AS count FROM processed_events").get() as { count: number }).count,
        ),
        briefs: Number((db.prepare("SELECT COUNT(*) AS count FROM briefs").get() as { count: number }).count),
        briefBindings: Number(
          (db.prepare("SELECT COUNT(*) AS count FROM brief_bindings").get() as { count: number }).count,
        ),
        artifacts: Number(
          (db.prepare("SELECT COUNT(*) AS count FROM brief_artifacts").get() as { count: number }).count,
        ),
      };
      expect(counts).toEqual({
        processedEvents: 0,
        briefs: 1,
        briefBindings: 1,
        artifacts: 0,
      });
    } finally {
      db.close();
    }
  });
});
