import { keyProblemText, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { prepareRunProviderRelay } from "../../../src/agent-execution/backends/shared/run-provider-relay.js";
import { DefaultProviderRelayAccess, ProviderCallObservers } from "../../../src/credential-proxy/provider-relays/provider-relay-access.js";
import { ProviderRelays } from "../../../src/credential-proxy/provider-relays/provider-relays.js";
import { RunPassRegistry } from "../../../src/credential-proxy/run-pass-registry.js";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { describe, expect, it, vi } from "vitest";
import type {
  ApplicationExecutionResourceRef,
  ApplicationExecutionResourceSummary,
  ApplicationStartAgentInput,
  ApplicationStartAgentTeamInput,
} from "@autobyteus/application-sdk-contracts";
import { CurrentModelSelectionRequiredError } from "autobyteus-ts/llm/index.js";
import { buildOpenAICompatibleEndpointModelIdentifier } from "autobyteus-ts/llm/openai-compatible-endpoint-model.js";
import { ApplicationRunBindingLaunchService } from "../../../src/application-orchestration/services/application-run-binding-launch-service.js";
import { ApplicationCurrentModelSelectionPolicy } from "../../../src/application-platform/launch-configuration/application-current-model-selection-policy.js";

const applicationId = "app-1";

const agentResourceRef = {
  source: "bundle",
  kind: "AGENT",
  localId: "sample-agent",
} as const satisfies ApplicationExecutionResourceRef;

const teamResourceRef = {
  source: "bundle",
  kind: "AGENT_TEAM",
  localId: "sample-team",
} as const satisfies ApplicationExecutionResourceRef;

const buildResolvedResource = (
  executionResourceRef: ApplicationExecutionResourceRef,
): ApplicationExecutionResourceSummary => ({
  source: executionResourceRef.source,
  kind: executionResourceRef.kind,
  localId: executionResourceRef.source === "bundle" ? executionResourceRef.localId : null,
  definitionId: executionResourceRef.kind === "AGENT" ? "agent-def-1" : "team-def-1",
  name: executionResourceRef.kind === "AGENT" ? "Sample Agent" : "Sample Team",
  applicationId,
});

const buildAgentInput = (): ApplicationStartAgentInput => ({
  launchRequestId: "agent-launch-request-1",
  executionResourceRef: agentResourceRef,
  launch: {
    kind: "AGENT",
    workspaceRootPath: "/tmp/agent-workspace",
    llmModelIdentifier: "grok-4.7",
  },
});

const buildTeamInput = (): ApplicationStartAgentTeamInput => ({
  launchRequestId: "team-launch-request-1",
  executionResourceRef: teamResourceRef,
  launch: {
    kind: "AGENT_TEAM",
    mode: "memberConfigs",
    teamConfigs: [{
      teamAddress: "/",
      workspaceRootPath: "/tmp/team-workspace",
      llmModelIdentifier: "grok-4.7",
      autoExecuteTools: false,
      runtimeKind: "autobyteus",
    }],
    memberConfigs: [{
      memberAddress: "/researcher",
      displayName: "Researcher",
      agentDefinitionId: "agent-def-1",
      workspaceRootPath: "/tmp/team-workspace",
      llmModelIdentifier: "grok-4.7",
      autoExecuteTools: false,
      runtimeKind: "autobyteus",
    }],
  },
});

const buildService = (input: {
  ensureAutoByteusModelAvailable?: (modelIdentifier: string) => Promise<void>;
} = {}) => {
  const executionResourceResolver = {
    resolveExecutionResource: vi.fn(async (
      _applicationId: string,
      executionResourceRef: ApplicationExecutionResourceRef,
    ) => buildResolvedResource(executionResourceRef)),
  };
  const bindingStore = {
    persistBinding: vi.fn(async (binding: ApplicationAgentBindingRecord) => binding),
  };
  const lookupStore = {
    replaceBindingLookups: vi.fn(),
  };
  const agentRunService = {
    createAgentRun: vi.fn(async () => ({ runId: "agent-run-1" })),
  };
  const teamRunService = {
    createTeamRun: vi.fn(async (input: { memberConfigs: Array<{ memberAddress: string }> }) => ({
      teamRunId: "team-run-1",
      members: input.memberConfigs.map((member) => ({
        memberAddress: member.memberAddress,
        agentRunId: `team-run-1::${member.memberAddress.slice(1)}`,
      })),
    })),
    createTeamRunFromRootConfig: vi.fn(async () => ({
      teamRunId: "team-run-1",
      members: [],
    })),
  };
  const agentDefinitionService = {
    getAgentDefinitionById: vi.fn(async () => ({ name: "Sample Agent" })),
  };
  const requireCurrentAutoByteusModelIdentifier = vi.fn(async (modelIdentifier: string) => {
    if (modelIdentifier === "grok-4.5") {
      throw new CurrentModelSelectionRequiredError(modelIdentifier);
    }
  });
  const ensureAutoByteusModelAvailable = vi.fn(
    input.ensureAutoByteusModelAvailable ?? (async () => undefined),
  );
  const currentModelSelectionPolicy = new ApplicationCurrentModelSelectionPolicy({
    ensureAutoByteusModelAvailable,
    requireCurrentAutoByteusModelIdentifier,
  });

  return {
    service: new ApplicationRunBindingLaunchService({
      executionResourceResolver: executionResourceResolver as never,
      bindingStore: bindingStore as never,
      lookupStore: lookupStore as never,
      agentExecution: agentRunService as never,
      teamExecution: teamRunService as never,
      agentDefinitionService: agentDefinitionService as never,
      currentModelSelectionPolicy,
    }),
    executionResourceResolver,
    bindingStore,
    lookupStore,
    agentRunService,
    teamRunService,
    ensureAutoByteusModelAvailable,
    requireCurrentAutoByteusModelIdentifier,
  };
};

describe("ApplicationRunBindingLaunchService explicit start kinds", () => {
  it("routes a valid startAgent request only through agent creation", async () => {
    const { service, bindingStore, lookupStore, agentRunService, teamRunService } = buildService();

    const binding = await service.startAgentRunBinding(applicationId, buildAgentInput());

    expect(binding).toMatchObject({
      applicationId,
      launchRequestId: "agent-launch-request-1",
      runtime: {
        subject: "AGENT_RUN",
        agentRunId: "agent-run-1",
        definitionId: "agent-def-1",
      },
    });
    expect(agentRunService.createAgentRun).toHaveBeenCalledOnce();
    expect(teamRunService.createTeamRun).not.toHaveBeenCalled();
    expect(bindingStore.persistBinding).toHaveBeenCalledOnce();
    expect(lookupStore.replaceBindingLookups).toHaveBeenCalledOnce();
  });

  it("rejects a stale AutoByteus model before agent creation", async () => {
    const { service, agentRunService, teamRunService } = buildService();

    await expect(service.startAgentRunBinding(applicationId, {
      ...buildAgentInput(),
      launch: { ...buildAgentInput().launch, llmModelIdentifier: "grok-4.5" },
    })).rejects.toMatchObject({
      code: "CURRENT_MODEL_SELECTION_REQUIRED",
      message: "The selected model is no longer supported. Select a current supported model.",
    });
    expect(agentRunService.createAgentRun).not.toHaveBeenCalled();
    expect(teamRunService.createTeamRun).not.toHaveBeenCalled();
  });

  it("leaves external runtime model ownership outside the AutoByteus catalog guard", async () => {
    const { service, agentRunService, requireCurrentAutoByteusModelIdentifier } = buildService();

    await service.startAgentRunBinding(applicationId, {
      ...buildAgentInput(),
      launch: {
        ...buildAgentInput().launch,
        runtimeKind: "claude_agent_sdk",
        llmModelIdentifier: "provider-owned-claude-model",
      },
    });

    expect(agentRunService.createAgentRun).toHaveBeenCalledOnce();
    expect(requireCurrentAutoByteusModelIdentifier).not.toHaveBeenCalled();
  });

  it("ignores a skillAccessMode still sent by an application bundle built against the older SDK", async () => {
    const { service, agentRunService, teamRunService } = buildService();
    const agentInput = buildAgentInput();
    const teamInput = buildTeamInput();
    if (teamInput.launch.mode !== "memberConfigs") throw new Error("Expected memberConfigs launch.");

    await service.startAgentRunBinding(applicationId, {
      ...agentInput,
      launch: { ...agentInput.launch, skillAccessMode: "NONE" } as never,
    });
    await service.startAgentTeamRunBinding(applicationId, {
      ...teamInput,
      launch: {
        ...teamInput.launch,
        teamConfigs: teamInput.launch.teamConfigs.map((config) => ({ ...config, skillAccessMode: "PRELOADED_ONLY" })),
        memberConfigs: teamInput.launch.memberConfigs.map((config) => ({ ...config, skillAccessMode: "NONE" })),
      } as never,
    });

    expect(agentRunService.createAgentRun).toHaveBeenCalledOnce();
    expect(teamRunService.createTeamRun).toHaveBeenCalledOnce();
    expect(JSON.stringify(agentRunService.createAgentRun.mock.calls)).not.toContain("skillAccessMode");
    expect(JSON.stringify(teamRunService.createTeamRun.mock.calls)).not.toContain("skillAccessMode");
  });

  it("routes a valid startAgentTeam request only through team creation", async () => {
    const { service, bindingStore, lookupStore, agentRunService, teamRunService } = buildService();

    const binding = await service.startAgentTeamRunBinding(applicationId, buildTeamInput());

    expect(binding).toMatchObject({
      applicationId,
      launchRequestId: "team-launch-request-1",
      runtime: {
        subject: "TEAM_RUN",
        teamRunId: "team-run-1",
        definitionId: "team-def-1",
      },
    });
    expect(teamRunService.createTeamRun).toHaveBeenCalledOnce();
    expect(agentRunService.createAgentRun).not.toHaveBeenCalled();
    expect(bindingStore.persistBinding).toHaveBeenCalledOnce();
    expect(lookupStore.replaceBindingLookups).toHaveBeenCalledOnce();
  });

  it("validates every Team scope and AutoByteus member before team creation", async () => {
    const { service, teamRunService } = buildService();

    await expect(service.startAgentTeamRunBinding(applicationId, {
      ...buildTeamInput(),
      launch: {
        kind: "AGENT_TEAM",
        mode: "memberConfigs",
        teamConfigs: buildTeamInput().launch.mode === "memberConfigs"
          ? buildTeamInput().launch.teamConfigs
          : [],
        memberConfigs: [
          {
            memberAddress: "/researcher",
            agentDefinitionId: "agent-def-1",
            displayName: "Researcher",
            workspaceRootPath: "/tmp/team-workspace",
            llmModelIdentifier: "grok-4.7",
            autoExecuteTools: false,
          },
          {
            memberAddress: "/writer",
            agentDefinitionId: "agent-def-1",
            displayName: "Writer",
            workspaceRootPath: "/tmp/team-workspace",
            llmModelIdentifier: "grok-4.5",
            autoExecuteTools: false,
          },
        ],
      },
    })).rejects.toMatchObject({ code: "CURRENT_MODEL_SELECTION_REQUIRED" });
    expect(teamRunService.createTeamRun).not.toHaveBeenCalled();
  });

  it("rejects a second dynamic team leaf before allocation or creation", async () => {
    const identifierA = buildOpenAICompatibleEndpointModelIdentifier("provider-a", "model-a");
    const identifierB = buildOpenAICompatibleEndpointModelIdentifier("provider-b", "model-b");
    const { service, ensureAutoByteusModelAvailable, teamRunService } = buildService({
      ensureAutoByteusModelAvailable: async (modelIdentifier) => {
        if (modelIdentifier === identifierB) throw new Error("provider B unavailable");
      },
    });

    await expect(service.startAgentTeamRunBinding(applicationId, {
      ...buildTeamInput(),
      launch: {
        kind: "AGENT_TEAM",
        mode: "memberConfigs",
        teamConfigs: buildTeamInput().launch.mode === "memberConfigs"
          ? buildTeamInput().launch.teamConfigs
          : [],
        memberConfigs: [identifierA, identifierB].map((llmModelIdentifier, index) => ({
          memberAddress: index === 0 ? "/researcher" : "/writer",
          displayName: index === 0 ? "Researcher" : "Writer",
          agentDefinitionId: "agent-def-1",
          workspaceRootPath: "/tmp/team-workspace",
          llmModelIdentifier,
          autoExecuteTools: false,
        })),
      },
    })).rejects.toMatchObject({
      name: "ApplicationModelAvailabilityError",
      modelIdentifier: identifierB,
    });
    expect(ensureAutoByteusModelAvailable).toHaveBeenNthCalledWith(1, identifierA);
    expect(ensureAutoByteusModelAvailable).toHaveBeenNthCalledWith(2, identifierB);
    expect(teamRunService.createTeamRun).not.toHaveBeenCalled();
  });

  it("uses the separate preset expansion path with the exact application binding", async () => {
    const { service, teamRunService } = buildService();

    await service.startAgentTeamRunBinding(applicationId, {
      ...buildTeamInput(),
      launch: {
        kind: "AGENT_TEAM",
        mode: "preset",
        launchPreset: {
          workspaceRootPath: "/tmp/team-workspace",
          llmModelIdentifier: "grok-4.7",
          runtimeKind: "autobyteus",
        },
      },
    });

    expect(teamRunService.createTeamRunFromRootConfig).toHaveBeenCalledWith({
      teamDefinitionId: "team-def-1",
      rootConfig: expect.objectContaining({
        workspaceRootPath: "/tmp/team-workspace",
        llmModelIdentifier: "grok-4.7",
      }),
      applicationBinding: {
        applicationId,
        bindingId: expect.any(String),
      },
    });
    expect(teamRunService.createTeamRun).not.toHaveBeenCalled();
  });

  it("rejects an AGENT_TEAM launch passed to startAgent before resolution or side effects", async () => {
    const {
      service,
      executionResourceResolver,
      bindingStore,
      lookupStore,
      agentRunService,
      teamRunService,
    } = buildService();

    await expect(
      service.startAgentRunBinding(applicationId, buildTeamInput() as never),
    ).rejects.toThrow("startAgent requires launch.kind 'AGENT'.");
    expect(executionResourceResolver.resolveExecutionResource).not.toHaveBeenCalled();
    expect(agentRunService.createAgentRun).not.toHaveBeenCalled();
    expect(teamRunService.createTeamRun).not.toHaveBeenCalled();
    expect(bindingStore.persistBinding).not.toHaveBeenCalled();
    expect(lookupStore.replaceBindingLookups).not.toHaveBeenCalled();
  });

  it("rejects an AGENT launch passed to startAgentTeam before resolution or side effects", async () => {
    const {
      service,
      executionResourceResolver,
      bindingStore,
      lookupStore,
      agentRunService,
      teamRunService,
    } = buildService();

    await expect(
      service.startAgentTeamRunBinding(applicationId, buildAgentInput() as never),
    ).rejects.toThrow("startAgentTeam requires launch.kind 'AGENT_TEAM'.");
    expect(executionResourceResolver.resolveExecutionResource).not.toHaveBeenCalled();
    expect(agentRunService.createAgentRun).not.toHaveBeenCalled();
    expect(teamRunService.createTeamRun).not.toHaveBeenCalled();
    expect(bindingStore.persistBinding).not.toHaveBeenCalled();
    expect(lookupStore.replaceBindingLookups).not.toHaveBeenCalled();
  });

  it("rejects an AGENT_TEAM resource resolved for startAgent before run creation", async () => {
    const { service, bindingStore, lookupStore, agentRunService, teamRunService } = buildService();

    await expect(
      service.startAgentRunBinding(applicationId, {
        ...buildAgentInput(),
        executionResourceRef: teamResourceRef,
      }),
    ).rejects.toThrow("startAgent requires an 'AGENT' execution resource.");
    expect(agentRunService.createAgentRun).not.toHaveBeenCalled();
    expect(teamRunService.createTeamRun).not.toHaveBeenCalled();
    expect(bindingStore.persistBinding).not.toHaveBeenCalled();
    expect(lookupStore.replaceBindingLookups).not.toHaveBeenCalled();
  });

  it("rejects an AGENT resource resolved for startAgentTeam before run creation", async () => {
    const { service, bindingStore, lookupStore, agentRunService, teamRunService } = buildService();

    await expect(
      service.startAgentTeamRunBinding(applicationId, {
        ...buildTeamInput(),
        executionResourceRef: agentResourceRef,
      }),
    ).rejects.toThrow("startAgentTeam requires an 'AGENT_TEAM' execution resource.");
    expect(agentRunService.createAgentRun).not.toHaveBeenCalled();
    expect(teamRunService.createTeamRun).not.toHaveBeenCalled();
    expect(bindingStore.persistBinding).not.toHaveBeenCalled();
    expect(lookupStore.replaceBindingLookups).not.toHaveBeenCalled();
  });
});

describe("C11: a start refused by the run's relay", () => {
  it.each(["NO_KEY_IN_USE", "KEY_REJECTED_BY_PROVIDER"] as const)("%s: the application gets neither owner text nor cause", async (problem) => {
    const keyProblem: KeyProblem = {
      keyring: "provider.openai.api-key", problem, label: problem === "NO_KEY_IN_USE" ? null : "Private label",
      vault: { name: "Other node", address: "https://other.example" },
    };
    const access = new DefaultProviderRelayAccess({
      relayed: null, relays: new ProviderRelays(), passes: new RunPassRegistry(), observers: new ProviderCallObservers(),
      management: () => { throw new Error("not used"); }, proxyBaseUrl: () => "http://127.0.0.1:5000",
      runKeys: { keyFor: async () => { throw new SecretVaultError("KEY_UNAVAILABLE", false, problem, { keyProblem }); } },
      authChoice: () => "api-key",
    });
    const refused = await prepareRunProviderRelay(access, "codex_app_server", { runId: "run", agentDefinitionId: "def" })
      .catch((error: unknown) => error);
    expect(refused).toMatchObject({ name: "AgentCreationError", keyProblem, message: keyProblemText(keyProblem) });
    const { service, agentRunService, teamRunService, bindingStore } = buildService();
    agentRunService.createAgentRun.mockRejectedValueOnce(refused);
    teamRunService.createTeamRun.mockRejectedValueOnce(new AggregateError([refused], "Member start failed"));
    for (const start of [
      () => service.startAgentRunBinding(applicationId, buildAgentInput()),
      () => service.startAgentTeamRunBinding(applicationId, buildTeamInput()),
    ]) {
      const error = await start().catch((reason: unknown) => reason);
      expect(error).toBeInstanceOf(Error);
      expect(error).toMatchObject({ message: "The OpenAI key can't be used. The owner of this AutoByteus can fix it in Settings → Key Vault." });
      expect(error).not.toHaveProperty("cause");
      expect(error).not.toHaveProperty("keyProblem");
    }
    expect(bindingStore.persistBinding).not.toHaveBeenCalled();
  });
});
