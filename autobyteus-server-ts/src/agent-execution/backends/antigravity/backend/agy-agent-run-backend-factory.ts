import { REQUEST_USER_ACTION_TOOL_NAME } from "../../../../agent-tools/user-action/request-user-action-tool-contract.js";
import os from "node:os";
import { agyBrainRootOf } from "../stream/agy-brain-file.js";
import { accountForConversation, recordConversationAccount } from "../../shared/conversation-account.js";
import { accountForRead } from "../../../../runtime-management/agent-runtimes/runtime-read-account.js";
import { getRuntimeAccounts } from "../../../../runtime-management/runtime-accounts/runtime-accounts.js";
import type { ProcessAccount } from "../../../../runtime-management/runtime-accounts/runtime-account-types.js";
import type { ProviderRelayAccess } from "../../../../credential-proxy/provider-relays/provider-relay-access.js";
import { agyRelayLaunch } from "../../../../runtime-management/antigravity-relay-launch.js";
import { prepareRunProviderRelay } from "../../shared/run-provider-relay.js";
import type { IntegrationRunAccess } from "../../../../credential-proxy/integration-run-access.js";
import fs from "node:fs/promises";
import { workspaceCollisionPolicyForScope } from "../../shared/workspace-skill-collision-policy.js";
import { createBackendPreparation } from "../../agent-run-backend-preparation.js";
import type { AgentRunBackendPreparationRequest } from "../../agent-run-backend-factory.js";
import type { AgentRunBackendFactory } from "../../agent-run-backend-factory.js";
import { profileKindOf, type AgentRunConfig } from "../../../domain/agent-run-config.js";
import { AgentRunContext, type RuntimeAgentRunContext } from "../../../domain/agent-run-context.js";
import { AgyAgentRunContext } from "./agy-agent-run-context.js";
import { AgyAgentRunBackend, type AgyProgramOpener } from "./agy-agent-run-backend.js";
import { AgyStreamProcess } from "../stream/agy-stream-process.js";
import { AgyStartupRefusedError } from "../stream/agy-startup-refused-error.js";
import { createAgyRunCapsule, restoreAgyRunCapsule, type AgyRunCapsule } from "../capsule/agy-run-capsule.js";
import { agyNativeToolsMissingFromRegistry } from "../capsule/agy-native-tool-policy.js";
import {
  AGY_COMPACTION_DETECTION_MIN_VERSION,
  AgyDiscoveryError,
  isAgyCompactionDetectionSupported,
  isAgySignInRefusal,
  listAntigravityModels,
  readAntigravityCliVersion,
} from "../../../../runtime-management/antigravity-cli-capability.js";
import type { AgentDefinitionService } from "../../../../agent-definition/services/agent-definition-service.js";
import type { SkillService } from "../../../../skills/services/skill-service.js";
import type { ClaudeWorkspaceResolver } from "../../claude/claude-workspace-resolver.js";
import type {
  AgentToolMcpRunSessionActivator,
  AgentToolMcpRunSessionExposure,
} from "../../../../agent-tools/mcp/agent-tool-mcp-session-authority.js";
import type { AgentToolMcpDescriptor } from "../../../../agent-tools/mcp/agent-tool-mcp-session.js";
import { resolveRuntimeAgentToolExposure, type RuntimeAgentToolExposure } from "../../../shared/runtime-agent-tool-exposure.js";
import { composeSharedCarpenterPrompt } from "../../../prompt/carpenter-prompt-composer.js";
import { episodicCatalogOfRun } from "../../../../agent-episodic-catalog/services/run-episodic-catalog.js";
import { getAgentSemanticMemory, type AgentSemanticMemory } from "../../../../agent-memory/services/agent-semantic-memory.js";
import { buildAgentRunMessageSenderContext } from "../../../../agent-communication/domain/agent-run-message-sender.js";
import { getAgentTeamAddressBasename } from "../../../../agent-collaboration/domain/agent-team-address.js";
import { SavedRuntimeSessionMissingError } from "../../../errors.js";
import { RuntimeKind } from "../../../../runtime-management/runtime-kind-enum.js";
import { RuntimeNotSignedInStartError } from "../../../domain/runtime-not-signed-in-error.js";

/** How long a restore whose conversation came back different waits for AGY's not-found warning on stderr. */
const AGY_NOT_FOUND_WARNING_WAIT_MS = 1_000;

/**
 * agy 1.5.22 refuses a restore of a conversation it no longer has before `init` (a `result` ERROR naming it, then exit 1;
 * autobyteus-718): for exactly the restored conversation that is a lost runtime session; any other failure stays as it is.
 */
const lostSessionOr = (error: unknown, expectedId: string | null): unknown =>
  expectedId && error instanceof AgyStartupRefusedError && error.reason === `conversation "${expectedId}" not found`
    ? new SavedRuntimeSessionMissingError(RuntimeKind.ANTIGRAVITY_CLI, expectedId, { cause: error }) : error;

/**
 * What a refused start means, sign-in first: agy's own signed-out refusal (SD-B5) is a start the user can fix by signing
 * in; its text is the refusal's reason only, never the process's stderr. Otherwise a lost session or the refusal itself.
 */
const startRefusal = (error: unknown, expectedId: string | null): unknown =>
  error instanceof AgyStartupRefusedError && isAgySignInRefusal(error.reason)
    ? new RuntimeNotSignedInStartError(RuntimeKind.ANTIGRAVITY_CLI, error.reason) : lostSessionOr(error, expectedId);

export class AgyAgentRunBackendFactory implements AgentRunBackendFactory {
  constructor(
    private readonly definitions: AgentDefinitionService,
    private readonly skills: SkillService,
    private readonly workspaces: ClaudeWorkspaceResolver,
    private readonly mcpSessions: AgentToolMcpRunSessionActivator & AgentToolMcpRunSessionExposure,
    /** The run's integration variables for the AGY process (`null`: none on this host). */
    private readonly integrationRunAccess: IntegrationRunAccess | null = null,
    private readonly semanticMemory: AgentSemanticMemory = getAgentSemanticMemory(),
    private readonly providerRelayAccess: ProviderRelayAccess | null = null,
  ) {}

  beginPreparation(request: AgentRunBackendPreparationRequest) {
    let process: AgyStreamProcess | null = null;
    const ownProcess = (value: AgyStreamProcess) => { process = value; };
    return createBackendPreparation({
      prepare: (assertAccepting) => request.kind === "new"
        ? this.createBackend(request.config, request.runId, assertAccepting, ownProcess)
        : this.restoreBackend(request.context, assertAccepting, ownProcess),
      releaseResources: async () => { await process?.stop(); },
    });
  }

  private async createBackend(config: AgentRunConfig, runId: string, assertAccepting: () => void, ownProcess: (process: AgyStreamProcess) => void): Promise<AgyAgentRunBackend> {
    const signIn = await this.signInOf(config, runId, null);
    await this.assertAvailable(config);
    const memoryDir = this.requireMemoryDir(config);
    const workspacePath = await this.workspaces.resolveWorkingDirectory(config.workspaceId);
    const definition = await this.definitions.getAgentDefinitionById(config.agentDefinitionId);
    if (!definition) throw new Error(`AGY_AGENT_DEFINITION_MISSING: ${config.agentDefinitionId}`);
    const bindings = this.skills.resolveConfiguredSkillBindingsForAgent(definition, profileKindOf(config));
    const semanticMemory = await this.semanticMemory.prepareForRun(config);
    const identity = composeSharedCarpenterPrompt({
      agentDefinition: definition, memberExecutionContext: config.memberExecutionContext, project: config.project,
      episodicCatalog: await episodicCatalogOfRun(config), semanticMemory,
    });
    const exposure = await resolveRuntimeAgentToolExposure(definition, config);
    assertAccepting();
    const descriptor = this.activateMcp(runId, config, workspacePath, exposure);
    const capsule = await createAgyRunCapsule({ runId, memoryDir, workspacePath, identity,
      agentDefinitionId: config.agentDefinitionId, configuredSkillBindings: bindings,
      workspaceCollisionPolicy: workspaceCollisionPolicyForScope(this.skills.resolveSkillScope(definition)),
      mcpDescriptor: descriptor,
      eagerTools: exposure.requestUserActionEnabled ? [REQUEST_USER_ACTION_TOOL_NAME] : [] });
    assertAccepting();
    return this.launch(config, runId, capsule, null, signIn, assertAccepting, ownProcess);
  }

  private async restoreBackend(context: AgentRunContext<RuntimeAgentRunContext>, assertAccepting: () => void, ownProcess: (process: AgyStreamProcess) => void): Promise<AgyAgentRunBackend> {
    const config = context.config;
    const conversationId = context.runtimeContext instanceof AgyAgentRunContext
      ? context.runtimeContext.conversationId : null;
    if (!conversationId || conversationId === context.runId)
      throw new Error("PLATFORM_AGENT_RUN_BINDING_INVALID: AGY restore requires exact conversation ID.");
    const signIn = await this.signInOf(config, context.runId, conversationId);
    await this.assertAvailable(config);
    const memoryDir = this.requireMemoryDir(config);
    const manifestPath = `${memoryDir}/agy-project/manifest.json`;
    const saved = JSON.parse(await fs.readFile(manifestPath, "utf8")) as { workspacePath?: string };
    if (!saved.workspacePath) throw new Error("AGY_CAPSULE_INVALID: missing selected workspace.");
    const currentWorkspace = await this.workspaces.resolveWorkingDirectory(config.workspaceId);
    const definition = await this.definitions.getAgentDefinitionById(config.agentDefinitionId);
    if (!definition) throw new Error(`AGY_AGENT_DEFINITION_MISSING: ${config.agentDefinitionId}`);
    // Restore retains the immutable main-agent text, even when the definition has been edited.
    const exposure = await resolveRuntimeAgentToolExposure(definition, config);
    assertAccepting();
    const descriptor = this.activateMcp(context.runId, config, saved.workspacePath, exposure);
    const capsule = await restoreAgyRunCapsule({ runId: context.runId, memoryDir,
      selectedWorkspacePath: currentWorkspace, mcpDescriptor: descriptor,
      eagerTools: exposure.requestUserActionEnabled ? [REQUEST_USER_ACTION_TOOL_NAME] : [] });
    assertAccepting();
    return this.launch(config, context.runId, capsule, conversationId, signIn, assertAccepting, ownProcess);
  }

  /**
   * What a program works on: a relayed node's key, else an account. A start or restore takes the one in use; a program
   * opened inside the living run stays on `runsAccount`. Asked before any `agy` program starts.
   */
  private async signInOf(config: AgentRunConfig, runId: string, conversationId: string | null, runsAccount: ProcessAccount | null = null) {
    const relay = await prepareRunProviderRelay(this.providerRelayAccess, "antigravity_cli", { runId, agentDefinitionId: config.agentDefinitionId });
    if (relay) return { relay, account: null };
    return { relay, account: runsAccount ? getRuntimeAccounts().launchFor(config.runtimeKind, runsAccount.accountId)
      : accountForConversation(config.runtimeKind, config.memoryDir, conversationId) };
  }

  private async launch(config: AgentRunConfig, runId: string, capsule: AgyRunCapsule, expectedId: string | null,
    signIn: Awaited<ReturnType<AgyAgentRunBackendFactory["signInOf"]>>,
    assertAccepting: () => void, ownProcess: (process: AgyStreamProcess) => void): Promise<AgyAgentRunBackend> {
    const compactionDetection = await this.resolveCompactionDetection(runId);
    let started!: AgyStreamProcess;
    const conversationId = await this.openProgram(config, runId, capsule, expectedId, signIn, assertAccepting,
      (process) => { started = process; ownProcess(process); });
    recordConversationAccount(config.runtimeKind, config.memoryDir, conversationId, signIn.account);
    // A Stop ends the program, not the run: its next turn opens the same conversation again, with this capsule.
    const reopen: AgyProgramOpener = async (stillAccepting, own) => {
      const again = await this.signInOf(config, runId, conversationId, signIn.account);
      await this.openProgram(config, runId, capsule, conversationId, again, stillAccepting,
        (process) => own(process, again.account));
    };
    return new AgyAgentRunBackend(new AgentRunContext({ runId, config,
      runtimeContext: new AgyAgentRunContext(conversationId) }), started, reopen, { compactionDetection },
      { runSessions: this.mcpSessions }, { capsule, skillService: this.skills }, signIn.account,
      agyBrainRootOf(signIn.account?.build(globalThis.process.env).HOME ?? os.homedir()));
  }

  /**
   * Starts a program on the run's capsule, handed to `ownProcess` before it starts, and proves it is the run's own
   * (conversation, agent, model, project, permission mode). Answers its conversation's ID.
   */
  private async openProgram(config: AgentRunConfig, runId: string, capsule: AgyRunCapsule, expectedId: string | null,
    { relay, account }: Awaited<ReturnType<AgyAgentRunBackendFactory["signInOf"]>>,
    assertAccepting: () => void, ownProcess: (process: AgyStreamProcess) => void): Promise<string> {
    const run = { runId, agentDefinitionId: config.agentDefinitionId };
    const process = new AgyStreamProcess();
    ownProcess(process);
    const integrationVariables = (await this.integrationRunAccess?.environmentForRun(run, globalThis.process.env)) ?? {};
    const relayLaunch = relay ? agyRelayLaunch(globalThis.process.env, relay) : null;
    assertAccepting();
    const init = await process.start({ capsulePath: capsule.path, agentName: capsule.manifest.agentName,
      workspacePath: capsule.manifest.workspacePath, model: config.llmModelIdentifier,
      conversationId: expectedId,
      ...(relayLaunch ? { launchArgs: relayLaunch.args } : {}),
      env: { ...(relayLaunch?.env ?? account!.build(globalThis.process.env)), ...integrationVariables } })
      .catch((error: unknown) => { throw startRefusal(error, expectedId); });
    if (expectedId && init.conversation_id !== expectedId) {
      // A lost runtime session (autobyteus-599, PRB-004; agy 1.5.14, kept: no minimum agy version): AGY warns that this exact conversation is not found and opens a new
      // one. Whoever asked for it stops that process (the preparation, or the backend that reopens). Any other mismatch is still a conflict.
      if (await process.stderrShows(`conversation "${expectedId}" not found`, AGY_NOT_FOUND_WARNING_WAIT_MS))
        throw new SavedRuntimeSessionMissingError(RuntimeKind.ANTIGRAVITY_CLI, expectedId);
      throw new Error("AGY_CONVERSATION_ID_CONFLICT: exact restore returned a different conversation.");
    }
    if (init.init.agent !== capsule.manifest.agentName) throw new Error("AGY_AGENT_NOT_LOADED: CLI did not select the generated main agent.");
    if (init.init.model !== config.llmModelIdentifier) throw new Error("AGY_MODEL_MISMATCH: CLI selected another model.");
    const cwd = await fs.realpath(String(init.init.cwd));
    if (cwd !== await fs.realpath(capsule.path)) throw new Error("AGY_PROJECT_MISMATCH: CLI did not use the run capsule.");
    // AGY always runs with auto-approve (skip-permissions), whatever the stored or submitted setting.
    if (init.init.permission_mode !== "always-proceed") throw new Error("AGY_PERMISSION_MODE_MISMATCH");
    // A newer CLI that renamed a tool of the allowlist would drop it silently: say so once, never fail the start.
    const unregistered = agyNativeToolsMissingFromRegistry(init.init.tools);
    if (unregistered.length > 0) console.warn(`AGY_CAPSULE_TOOL_NOT_IN_REGISTRY run=${runId} names=${unregistered.join(",")}`);
    assertAccepting();
    return init.conversation_id;
  }

  /** Compaction checkpoints are mapped only on the AGY version proven to stream them. */
  private async resolveCompactionDetection(runId: string): Promise<boolean> {
    const version = await readAntigravityCliVersion();
    const supported = isAgyCompactionDetectionSupported(version);
    if (!supported) console.info(`AGY compaction detection off for run ${runId}: CLI version ` +
      `${version ?? "unknown"} is below ${AGY_COMPACTION_DETECTION_MIN_VERSION} or unreadable.`);
    return supported;
  }

  private activateMcp(runId: string, config: AgentRunConfig, workspacePath: string, exposure: RuntimeAgentToolExposure): AgentToolMcpDescriptor {
    const member = config.memberExecutionContext;
    const result = this.mcpSessions.activateForRun({
      owner: member ? { runId, collaborationIdentity: member.identity,
        displayName: getAgentTeamAddressBasename(member.identity.memberAddress) } : { runId },
      sender: buildAgentRunMessageSenderContext({ senderRunId: runId,
        senderName: member ? getAgentTeamAddressBasename(member.identity.memberAddress) : config.agentDefinitionId,
        runtimeKind: config.runtimeKind, memberExecutionContext: member }),
      runtimeExposure: exposure,
      executionContext: { workingDirectory: workspacePath, memoryDir: config.memoryDir,
        applicationExecutionContext: config.applicationExecutionContext },
      runtimeKind: config.runtimeKind,
    });
    return result.descriptor;
  }

  /** A signed-out CLI fails here first (`agy models`, E-B12): the shared not-signed-in start error, with no agy text (DEC-009). */
  private async assertAvailable(config: AgentRunConfig): Promise<void> {
    const account = accountForRead(config.runtimeKind);
    const models = await listAntigravityModels({ account }).catch((error: unknown) => {
      throw error instanceof AgyDiscoveryError && error.diagnostic.code === "AGY_SIGN_IN_REQUIRED"
        ? new RuntimeNotSignedInStartError(RuntimeKind.ANTIGRAVITY_CLI, null) : error;
    });
    if (!models.some((model) => model.id === config.llmModelIdentifier))
      throw new Error(`AGY_MODEL_UNAVAILABLE: ${config.llmModelIdentifier}`);
  }

  private requireMemoryDir(config: AgentRunConfig): string {
    if (!config.memoryDir) throw new Error("AGY_MEMORY_DIR_REQUIRED");
    return config.memoryDir;
  }
}
