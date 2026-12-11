import type { ApplicationEffectiveLaunchConfiguration } from "@autobyteus/application-sdk-contracts";
import { CurrentModelSelectionRequiredError } from "autobyteus-ts/llm/index.js";
import { LLMFactory } from "autobyteus-ts";
import { buildOpenAICompatibleEndpointModelIdentifier } from "autobyteus-ts/llm/openai-compatible-endpoint-model.js";
import { LLMRuntime } from "autobyteus-ts/llm/runtimes.js";
import { describe, expect, it, vi } from "vitest";
import {
  ApplicationCurrentModelSelectionPolicy,
} from "../../../src/application-platform/launch-configuration/application-current-model-selection-policy.js";
import { ApplicationLaunchHostCapabilityValidator } from "../../../src/application-platform/launch-configuration/application-launch-host-capability-validator.js";
import type {
  ApplicationCredentialAuthority,
  ApplicationProviderCredentialReadiness,
  ApplicationProviderCredentialReadinessPort,
} from "../../../src/application-platform/launch-configuration/application-provider-credential-readiness-adapter.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { ModelListUnavailableError } from "../../../src/llm-management/services/model-catalog-service.js";

const configuration = (
  leaves: Array<Readonly<{ runtimeKind: string; llmModelIdentifier: string; memberAddress?: string | null }>>,
): ApplicationEffectiveLaunchConfiguration => ({
  slotKey: "draftingTeam",
  executionResourceRef: { source: "bundle", kind: "AGENT", localId: "researcher" },
  resourceDefinitionId: "agent-definition-1",
  resourceKind: leaves.length === 1 ? "AGENT" : "AGENT_TEAM",
  ...(leaves.length === 1 ? {} : { teamScopes: [] }),
  leaves: leaves.map((leaf, index) => ({
    memberAddress: leaf.memberAddress ?? null,
    displayName: `Leaf ${index + 1}`,
    agentDefinitionId: `agent-definition-${index + 1}`,
    runtimeKind: leaf.runtimeKind,
    llmModelIdentifier: leaf.llmModelIdentifier,
    llmConfig: null,
    workspaceRootPath: "/runtime/app",
    provenance: {
      runtimeKind: { kind: "PACKAGE_AGENT_DEFAULT", agentDefinitionId: `agent-definition-${index + 1}` },
      llmModelIdentifier: { kind: "PACKAGE_AGENT_DEFAULT", agentDefinitionId: `agent-definition-${index + 1}` },
      llmConfig: { kind: "PACKAGE_AGENT_DEFAULT", agentDefinitionId: `agent-definition-${index + 1}` },
      workspaceRootPath: "APPLICATION_RUNTIME",
    },
  })),
});

const credentialPort = (input?: {
  resolveAuthority?: ApplicationProviderCredentialReadinessPort["resolveAuthority"];
  getAuthorityCacheKey?: ApplicationProviderCredentialReadinessPort["getAuthorityCacheKey"];
}) => {
  const resolveAuthority = vi.fn(input?.resolveAuthority ?? (({ model }) => ({
    kind: "provider",
    providerId: model.provider_id,
  } as const)));
  const getAuthorityCacheKey = vi.fn(input?.getAuthorityCacheKey ?? ((authority) =>
    authority.kind === "provider" ? JSON.stringify([authority.kind, authority.providerId]) : null));
  const getReadiness = vi.fn(async (): Promise<ApplicationProviderCredentialReadiness> => ({ configured: true, reason: null, missing: null }));
  return { resolveAuthority, getAuthorityCacheKey, getReadiness };
};

const enabledRuntimeAvailability = {
  getRuntimeAvailability: async (runtimeKind: RuntimeKind) => ({
    runtimeKind,
    enabled: true,
    reason: null,
  }),
};

const model = (modelIdentifier: string, providerId: string, runtime: LLMRuntime) => ({
  model_identifier: modelIdentifier,
  provider_id: providerId,
  runtime,
}) as never;

describe("ApplicationLaunchHostCapabilityValidator current model readiness", () => {
  it("awaits an AGY availability probe before any application model lookup", async () => {
    const listLlmModels = vi.fn(async () => []);
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      runtimeAvailabilityService: { getRuntimeAvailability: async () => ({
        runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, enabled: false,
        reason: "Antigravity model discovery timed out; check the CLI and retry.",
      }) },
      modelCatalogService: { resolveExactCurrentLlmModel: async (runtime: string, id: string) =>
        (await listLlmModels(runtime)).find((row) => row.model_identifier === id) ?? null },
      providerCredentialReadiness: credentialPort(),
    });
    const issues = await validator.validate(configuration([{
      runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, llmModelIdentifier: "gemini-test",
    }]));
    expect(issues).toEqual([expect.objectContaining({ code: "RUNTIME_UNAVAILABLE",
      message: "Antigravity model discovery timed out; check the CLI and retry." })]);
    expect(listLlmModels).not.toHaveBeenCalled();
  });

  it("does not expose an unexpected AGY catalog error through application launch issues", async () => {
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async () => { throw new Error("secret /private/credential-path"); } },
      providerCredentialReadiness: credentialPort(),
    });
    const issues = await validator.validate(configuration([{
      runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, llmModelIdentifier: "gemini-test",
    }]));
    expect(issues).toEqual([expect.objectContaining({ code: "RUNTIME_AUTHENTICATION_UNAVAILABLE",
      message: "The model list of Antigravity CLI could not be read: Antigravity model discovery failed; check authentication or network and retry. Try again.",
    })]);
  });

  it("reports a model the runtime does not offer with the one 'not offered' wording (REQ-013)", async () => {
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async () => null },
      providerCredentialReadiness: credentialPort(),
    });
    const issues = await validator.validate(configuration([{
      runtimeKind: RuntimeKind.GROK_BUILD, llmModelIdentifier: "grok-9",
    }]));
    expect(issues).toEqual([expect.objectContaining({ code: "MODEL_UNAVAILABLE",
      message: expect.stringMatching(/^'grok-9' is not offered by Grok Build now \(for '.+'\)\. Refresh the model list and choose again\.$/),
    })]);
  });

  it("words an empty Claude model list with the runtime's display name (AC-013)", async () => {
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async () => { throw new ModelListUnavailableError(RuntimeKind.CLAUDE_AGENT_SDK); } },
      providerCredentialReadiness: credentialPort(),
    });
    const issues = await validator.validate(configuration([{
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus",
    }]));
    expect(issues).toEqual([expect.objectContaining({ code: "RUNTIME_AUTHENTICATION_UNAVAILABLE",
      message: "The model list of Claude Agent SDK could not be read: Claude Agent SDK returned no models. Try again.",
    })]);
    expect(issues[0]!.message).not.toContain("claude_agent_sdk");
  });

  it("reports a safe Grok Build catalog diagnostic through application launch issues (AC-015)", async () => {
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async () => { throw new Error("secret /private/credential-path"); } },
      providerCredentialReadiness: credentialPort(),
    });
    const issues = await validator.validate(configuration([{
      runtimeKind: RuntimeKind.GROK_BUILD, llmModelIdentifier: "grok-4.7",
    }]));
    expect(issues).toEqual([expect.objectContaining({ code: "RUNTIME_AUTHENTICATION_UNAVAILABLE",
      message: "The model list of Grok Build could not be read: Grok Build model discovery failed; check Grok authentication or network and retry. Try again.",
    })]);
  });

  it("rejects exact stale Gemini 3.7 through the production current-model registry", async () => {
    const listLlmModels = vi.fn(async () => []);
    const credentials = credentialPort();
    LLMFactory.resetForTests();
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: (modelIdentifier) =>
          LLMFactory.requireCurrentModelIdentifier(modelIdentifier),
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async (runtime: string, id: string) =>
        (await listLlmModels(runtime)).find((row) => row.model_identifier === id) ?? null },
      providerCredentialReadiness: credentials,
    });

    try {
      await expect(validator.validate(configuration([{
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        llmModelIdentifier: "gemini-3.7-flash",
      }]))).resolves.toEqual([expect.objectContaining({
        code: "CURRENT_MODEL_SELECTION_REQUIRED",
        message: "The selected model is no longer supported. Select a current supported model.",
      })]);
      expect(listLlmModels).not.toHaveBeenCalled();
      expect(credentials.getReadiness).not.toHaveBeenCalled();
    } finally {
      LLMFactory.resetForTests();
    }
  });

  it("retains a stale static AutoByteus leaf and blocks before catalog or credential checks", async () => {
    const listLlmModels = vi.fn(async () => []);
    const credentials = credentialPort();
    const policy = new ApplicationCurrentModelSelectionPolicy({
      ensureAutoByteusModelAvailable: async () => undefined,
      requireCurrentAutoByteusModelIdentifier: async (modelIdentifier) => {
        throw new CurrentModelSelectionRequiredError(modelIdentifier);
      },
    });
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: policy,
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async (runtime: string, id: string) =>
        (await listLlmModels(runtime)).find((row) => row.model_identifier === id) ?? null },
      providerCredentialReadiness: credentials,
    });

    await expect(validator.validate(configuration([{
      runtimeKind: "autobyteus",
      llmModelIdentifier: "removed-model",
    }]))).resolves.toEqual([expect.objectContaining({
      code: "CURRENT_MODEL_SELECTION_REQUIRED",
      message: "The selected model is no longer supported. Select a current supported model.",
    })]);
    expect(listLlmModels).not.toHaveBeenCalled();
    expect(credentials.getReadiness).not.toHaveBeenCalled();
  });

  it("maps dynamic selected-provider failure to MODEL_UNAVAILABLE before catalog or credentials", async () => {
    const modelIdentifier = buildOpenAICompatibleEndpointModelIdentifier("provider-a", "missing");
    const listLlmModels = vi.fn(async () => []);
    const credentials = credentialPort();
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => { throw new Error("private endpoint failure"); },
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async (runtime: string, id: string) =>
        (await listLlmModels(runtime)).find((row) => row.model_identifier === id) ?? null },
      providerCredentialReadiness: credentials,
    });

    await expect(validator.validate(configuration([{
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      llmModelIdentifier: modelIdentifier,
    }]))).resolves.toEqual([expect.objectContaining({
      code: "MODEL_UNAVAILABLE",
      message: `Model '${modelIdentifier}' is unavailable for the AutoByteus runtime.`,
    })]);
    expect(listLlmModels).not.toHaveBeenCalled();
    expect(credentials.getReadiness).not.toHaveBeenCalled();
  });

  it.each([RuntimeKind.CODEX_APP_SERVER, RuntimeKind.CLAUDE_AGENT_SDK])(
    "keeps %s model ownership in its runtime catalog and credential checks",
    async (runtimeKind) => {
      const ensureAutoByteusModelAvailable = vi.fn(async () => undefined);
      const requireCurrentAutoByteusModelIdentifier = vi.fn(async () => undefined);
      const listLlmModels = vi.fn(async () => [
        model("provider-owned-model", "provider-1", LLMRuntime.API),
      ]);
      const credentials = credentialPort();
      const validator = new ApplicationLaunchHostCapabilityValidator({
        currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
          ensureAutoByteusModelAvailable,
          requireCurrentAutoByteusModelIdentifier,
        }),
        runtimeAvailabilityService: enabledRuntimeAvailability,
        modelCatalogService: { resolveExactCurrentLlmModel: async (runtime: string, id: string) =>
        (await listLlmModels(runtime)).find((row) => row.model_identifier === id) ?? null },
        providerCredentialReadiness: credentials,
      });

      await expect(validator.validate(configuration([{
        runtimeKind,
        llmModelIdentifier: "provider-owned-model",
      }]))).resolves.toEqual([]);
      expect(ensureAutoByteusModelAvailable).not.toHaveBeenCalled();
      expect(requireCurrentAutoByteusModelIdentifier).not.toHaveBeenCalled();
      expect(listLlmModels).toHaveBeenCalledExactlyOnceWith(runtimeKind);
      expect(credentials.resolveAuthority).toHaveBeenCalledOnce();
      expect(credentials.getReadiness).toHaveBeenCalledOnce();
    },
  );

  it('accepts exact saved Claude default for credential readiness without requiring an offered row', async () => {
    const exact = model('default', 'ANTHROPIC', LLMRuntime.API);
    const resolveExactCurrentLlmModel = vi.fn(async (_runtime: string, identifier: string) =>
      identifier === 'default' ? exact : null);
    const credentials = credentialPort();
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel },
      providerCredentialReadiness: credentials,
    });
    await expect(validator.validate(configuration([{
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: 'default',
    }]))).resolves.toEqual([]);
    expect(resolveExactCurrentLlmModel).toHaveBeenCalledExactlyOnceWith(RuntimeKind.CLAUDE_AGENT_SDK, 'default');
    expect(credentials.resolveAuthority).toHaveBeenCalledWith(expect.objectContaining({ model: exact }));
  });

  it("ensures and resolves each dynamic leaf against a fresh exact model before advancing", async () => {
    const identifierA = buildOpenAICompatibleEndpointModelIdentifier("provider-a", "model-a");
    const identifierB = buildOpenAICompatibleEndpointModelIdentifier("provider-b", "model-b");
    const order: string[] = [];
    const ensureAutoByteusModelAvailable = vi.fn(async (identifier: string) => {
      order.push(`ensure:${identifier}`);
    });
    let listCall = 0;
    const listLlmModels = vi.fn(async () => {
      listCall += 1;
      const identifier = listCall === 1 ? identifierA : identifierB;
      const providerId = listCall === 1 ? "provider-a" : "provider-b";
      order.push(`list:${providerId}`);
      return [model(identifier, providerId, LLMRuntime.OPENAI_COMPATIBLE)];
    });
    const credentials = credentialPort({
      resolveAuthority: ({ model: resolvedModel }) => {
        order.push(`authority:${resolvedModel.provider_id}`);
        return { kind: "provider", providerId: resolvedModel.provider_id };
      },
    });
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable,
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async (runtime: string, id: string) =>
        (await listLlmModels(runtime)).find((row) => row.model_identifier === id) ?? null },
      providerCredentialReadiness: credentials,
    });

    await expect(validator.validate(configuration([
      { runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: identifierA, memberAddress: "/a" },
      { runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: identifierB, memberAddress: "/b" },
    ]))).resolves.toEqual([]);
    expect(order).toEqual([
      `ensure:${identifierA}`,
      "list:provider-a",
      "authority:provider-a",
      `ensure:${identifierB}`,
      "list:provider-b",
      "authority:provider-b",
    ]);
    expect(listLlmModels).toHaveBeenCalledTimes(2);
    expect(credentials.getReadiness).toHaveBeenCalledTimes(2);
  });

  it("caches only identical non-null credential authority keys", async () => {
    const identifiers = ["static-a", "static-b", "static-c"];
    const listLlmModels = vi.fn(async () => [
      model("static-a", "shared", LLMRuntime.API),
      model("static-b", "shared", LLMRuntime.API),
      model("static-c", "unsupported", "future-runtime" as LLMRuntime),
    ]);
    const credentials = credentialPort({
      resolveAuthority: ({ model: resolvedModel }): ApplicationCredentialAuthority =>
        resolvedModel.provider_id === "unsupported"
          ? { kind: "unsupported", runtime: resolvedModel.runtime }
          : { kind: "provider", providerId: resolvedModel.provider_id },
      getAuthorityCacheKey: (authority) => authority.kind === "provider"
        ? JSON.stringify([authority.kind, authority.providerId])
        : null,
    });
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: async () => undefined,
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async (runtime: string, id: string) =>
        (await listLlmModels(runtime)).find((row) => row.model_identifier === id) ?? null },
      providerCredentialReadiness: credentials,
    });

    await expect(validator.validate(configuration(identifiers.map((llmModelIdentifier) => ({
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      llmModelIdentifier,
    }))))).resolves.toEqual([]);
    expect(credentials.getReadiness).toHaveBeenCalledTimes(2);
  });

  it("evaluates a Team scope as a mandatory readiness subject", async () => {
    const listLlmModels = vi.fn(async () => []);
    const credentials = credentialPort();
    const validator = new ApplicationLaunchHostCapabilityValidator({
      currentModelSelectionPolicy: new ApplicationCurrentModelSelectionPolicy({
        ensureAutoByteusModelAvailable: async () => undefined,
        requireCurrentAutoByteusModelIdentifier: async (identifier) => {
          if (identifier === "removed-team-default") {
            throw new CurrentModelSelectionRequiredError(identifier);
          }
        },
      }),
      runtimeAvailabilityService: enabledRuntimeAvailability,
      modelCatalogService: { resolveExactCurrentLlmModel: async (runtime: string, id: string) =>
        (await listLlmModels(runtime)).find((row) => row.model_identifier === id) ?? null },
      providerCredentialReadiness: credentials,
    });
    const base = configuration([{
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      llmModelIdentifier: "leaf-model",
      memberAddress: "/researcher",
    }]);
    const teamConfiguration = {
      ...base,
      executionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "team" } as const,
      resourceKind: "AGENT_TEAM" as const,
      teamScopes: [{
        teamAddress: "/",
        displayName: "Root Team",
        teamDefinitionId: "team-def-1",
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        llmModelIdentifier: "removed-team-default",
        llmConfig: null,
        workspaceRootPath: "/runtime/app",
        provenance: {
          runtimeKind: { kind: "PACKAGE_TEAM_DEFAULT" as const, teamDefinitionId: "team-def-1" },
          llmModelIdentifier: { kind: "PACKAGE_TEAM_DEFAULT" as const, teamDefinitionId: "team-def-1" },
          llmConfig: null,
          workspaceRootPath: "APPLICATION_RUNTIME" as const,
        },
      }],
    };

    const issues = await validator.validate(teamConfiguration);

    expect(issues).toContainEqual(expect.objectContaining({
      code: "CURRENT_MODEL_SELECTION_REQUIRED",
      memberAddress: "/",
    }));
  });
});

describe("ApplicationLaunchHostCapabilityValidator issue cause (autobyteus-55)", () => {
  const policyOk = () => new ApplicationCurrentModelSelectionPolicy({
    ensureAutoByteusModelAvailable: async () => undefined,
    requireCurrentAutoByteusModelIdentifier: async () => undefined,
  });
  const offered = (runtimeKind: string, id: string) => model(id, "provider-1", LLMRuntime.API);
  const validatorFor = (input: {
    credential?: ApplicationProviderCredentialReadiness;
    availability?: { enabled: boolean; reason: string | null; signedOut?: true };
    catalog?: (runtime: string, id: string) => Promise<unknown>;
    policy?: ApplicationCurrentModelSelectionPolicy;
  }) => new ApplicationLaunchHostCapabilityValidator({
    currentModelSelectionPolicy: input.policy ?? policyOk(),
    runtimeAvailabilityService: { getRuntimeAvailability: async (runtimeKind: RuntimeKind) => ({
      runtimeKind, enabled: input.availability?.enabled ?? true, reason: input.availability?.reason ?? null,
      ...(input.availability?.signedOut ? { signedOut: true as const } : {}) }) },
    modelCatalogService: { resolveExactCurrentLlmModel: (input.catalog ?? (async (runtime: string, id: string) => offered(runtime, id))) as never },
    providerCredentialReadiness: {
      ...credentialPort(),
      getReadiness: vi.fn(async () => input.credential ?? { configured: true, reason: null, missing: null }),
    },
  });

  it("names the runtime in a RUNTIME_NOT_AVAILABLE cause when the configured runtime is not registered", async () => {
    const issues = await validatorFor({}).validate(configuration([{ runtimeKind: "future_runtime", llmModelIdentifier: "m" }]));
    expect(issues).toEqual([expect.objectContaining({
      scope: "HOST_CAPABILITY", code: "RUNTIME_UNAVAILABLE",
      cause: { kind: "RUNTIME_NOT_AVAILABLE", runtimeKind: "future_runtime" },
    })]);
  });

  it("names the runtime in a RUNTIME_NOT_AVAILABLE cause when the runtime is disabled", async () => {
    const issues = await validatorFor({ availability: { enabled: false, reason: "Claude Agent SDK is not installed." } })
      .validate(configuration([{ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus" }]));
    expect(issues).toEqual([expect.objectContaining({
      code: "RUNTIME_UNAVAILABLE", message: "Claude Agent SDK is not installed.",
      cause: { kind: "RUNTIME_NOT_AVAILABLE", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK },
    })]);
  });

  it("reports a signed-out runtime as needing its sign-in, not as unavailable, and stops there (autobyteus-774 SR-009)", async () => {
    const catalog = vi.fn();
    const validator = validatorFor({
      availability: { enabled: false, reason: "Not signed in on this node. Run `agy` to sign in.", signedOut: true },
      catalog,
    });
    const issues = await validator.validate(configuration([{ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, llmModelIdentifier: "gemini-3.8-flash-low" }]));
    expect(issues).toEqual([{
      severity: "blocking", scope: "HOST_CAPABILITY", code: "RUNTIME_AUTHENTICATION_UNAVAILABLE",
      slotKey: "draftingTeam", memberAddress: null, message: "Not signed in on this node. Run `agy` to sign in.",
      cause: { kind: "SIGN_IN_REQUIRED", runtimeKind: RuntimeKind.ANTIGRAVITY_CLI },
    }]);
    expect(catalog).not.toHaveBeenCalled();
  });

  it("keeps any other disabled Antigravity as not available (autobyteus-774 SR-009)", async () => {
    const issues = await validatorFor({ availability: { enabled: false, reason: "agy is not installed." } })
      .validate(configuration([{ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, llmModelIdentifier: "gemini-3.8-flash-low" }]));
    expect(issues).toEqual([expect.objectContaining({
      code: "RUNTIME_UNAVAILABLE", message: "agy is not installed.",
      cause: { kind: "RUNTIME_NOT_AVAILABLE", runtimeKind: RuntimeKind.ANTIGRAVITY_CLI },
    })]);
  });

  it("gives a MODEL_NOT_OFFERED cause when the current-model selection is required and when the model is not offered", async () => {
    const required = await validatorFor({ policy: new ApplicationCurrentModelSelectionPolicy({
      ensureAutoByteusModelAvailable: async () => undefined,
      requireCurrentAutoByteusModelIdentifier: async (identifier) => { throw new CurrentModelSelectionRequiredError(identifier); },
    }) }).validate(configuration([{ runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "removed-model" }]));
    expect(required).toEqual([expect.objectContaining({
      code: "CURRENT_MODEL_SELECTION_REQUIRED", cause: { kind: "MODEL_NOT_OFFERED", runtimeKind: RuntimeKind.AUTOBYTEUS },
    })]);

    const notOffered = await validatorFor({ catalog: async () => null })
      .validate(configuration([{ runtimeKind: RuntimeKind.GROK_BUILD, llmModelIdentifier: "grok-9" }]));
    expect(notOffered).toEqual([expect.objectContaining({
      code: "MODEL_UNAVAILABLE", cause: { kind: "MODEL_NOT_OFFERED", runtimeKind: RuntimeKind.GROK_BUILD },
    })]);
  });

  it("gives no cause when the model list cannot be read or the workspace is missing (the reason may be anything)", async () => {
    const unreadable = await validatorFor({ catalog: async () => { throw new ModelListUnavailableError(RuntimeKind.CLAUDE_AGENT_SDK); } })
      .validate(configuration([{ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus" }]));
    expect(unreadable).toHaveLength(1);
    expect(unreadable[0]).not.toHaveProperty("cause");

    const noWorkspace = configuration([{ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus" }]);
    (noWorkspace.leaves[0] as { workspaceRootPath: string | null }).workspaceRootPath = "  ";
    const issues = await validatorFor({}).validate(noWorkspace);
    expect(issues).toEqual([expect.objectContaining({ code: "RUNTIME_UNAVAILABLE" })]);
    expect(issues[0]).not.toHaveProperty("cause");
  });

  it.each([
    ["a sign-in", { configured: false, reason: "Codex App Server authentication is unavailable: no logged-in account.", missing: { kind: "SIGN_IN" } } as const,
      { kind: "SIGN_IN_REQUIRED", runtimeKind: RuntimeKind.CODEX_APP_SERVER }],
    ["a provider's key", { configured: false, reason: "Provider 'OpenAI' has no configured credential.", missing: { kind: "API_KEY", providerName: "OpenAI" } } as const,
      { kind: "API_KEY_REQUIRED", runtimeKind: RuntimeKind.CODEX_APP_SERVER, providerName: "OpenAI" }],
    ["the runtime's own key", { configured: false, reason: "DeepSeek Harness authentication is unavailable: no key.", missing: { kind: "API_KEY", providerName: null } } as const,
      { kind: "API_KEY_REQUIRED", runtimeKind: RuntimeKind.CODEX_APP_SERVER, providerName: null }],
  ])("derives the cause of a missing credential from what the adapter says is missing: %s", async (_label, credential, cause) => {
    const issues = await validatorFor({ credential })
      .validate(configuration([{ runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt" }]));
    expect(issues).toEqual([{
      severity: "blocking", scope: "HOST_CAPABILITY", code: "RUNTIME_AUTHENTICATION_UNAVAILABLE",
      slotKey: "draftingTeam", memberAddress: null, message: credential.reason, cause,
    }]);
  });

  it.each([
    ["an unknown reading", RuntimeKind.GROK_BUILD, "grok-4.7", "Grok Build authentication is unavailable: exited with code 1."],
    ["a runtime with no credential owner", RuntimeKind.AUTOBYTEUS, "future-model", "Credential readiness is unsupported for model runtime 'x'."],
  ])("gives no cause when the adapter cannot say what is missing: %s", async (_label, runtimeKind, llmModelIdentifier, reason) => {
    const issues = await validatorFor({ credential: { configured: false, reason, missing: null } })
      .validate(configuration([{ runtimeKind, llmModelIdentifier }]));
    expect(issues).toEqual([expect.objectContaining({ code: "RUNTIME_AUTHENTICATION_UNAVAILABLE", message: reason })]);
    expect(issues[0]).not.toHaveProperty("cause");
  });
});
