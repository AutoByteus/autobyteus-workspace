import { describeLiveE2eError } from './live-e2e-safe-error.js';
import fs from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AgentInputUserMessage,
  FileMemoryStore,
  LLMFactory,
  LLMRuntime,
  NativeCommandProcessScope,
} from '../../autobyteus-ts/src/index.js';
import { COMPACTION_SUMMARY_INSTRUCTION, COMPACTION_SUMMARY_PROMPT } from '../../autobyteus-ts/src/memory/compaction/compaction-summary-prompt.js';
import { parseCompactionSummary } from '../../autobyteus-ts/src/memory/compaction/compaction-summary-parser.js';
import { isCompactionSummaryRequest } from '../../autobyteus-ts/tests/helpers/compaction-summary-request.js';
import { WorkingContextSnapshotStore } from '../../autobyteus-ts/src/memory/store/working-context-snapshot-store.js';
import { WorkingContextSnapshotSerializer } from '../../autobyteus-ts/src/memory/working-context-snapshot-serializer.js';
import type { BaseLLM } from '../../autobyteus-ts/src/index.js';
import { LLMExtension } from '../../autobyteus-ts/src/llm/extensions/base-extension.js';
import { LLMProvider } from '../../autobyteus-ts/src/llm/providers.js';
import { MessageRole, type Message } from '../../autobyteus-ts/src/llm/utils/messages.js';
import type { CompleteResponse } from '../../autobyteus-ts/src/llm/utils/response-types.js';
import {
  resolveCompactionTokenBudget,
  resolveLlmRequestCapacity,
} from '../../autobyteus-ts/src/agent/token-budget.js';
import { CompactionPolicy } from '../../autobyteus-ts/src/memory/policies/compaction-policy.js';
import { providerSafeCompactionText } from '../../autobyteus-ts/src/memory/presentation/unicode-safe-text.js';
import {
  getWorkingContextMessageProvenance,
  type WorkingContextMessageProvenance,
} from '../../autobyteus-ts/src/memory/working-context-provenance.js';
import { AudioClientFactory } from '../../autobyteus-ts/src/multimedia/audio/audio-client-factory.js';
import { ImageClientFactory } from '../../autobyteus-ts/src/multimedia/image/image-client-factory.js';
import { SearchClientFactory } from '../../autobyteus-ts/src/tools/search/factory.js';
import { registerTools } from '../../autobyteus-ts/src/tools/register-tools.js';
import { SearchProvider } from '../../autobyteus-ts/src/tools/search/providers.js';
import { appConfigProvider } from '../../autobyteus-server-ts/src/config/app-config-provider.js';
import { SecretManagementProviderApiKeyResolver } from '../../autobyteus-server-ts/src/secret-management/resolution/secret-management-provider-api-key-resolver.js';
import {
  getSecretVaultRuntime,
  resetSecretVaultRuntimeForTests,
} from '../../autobyteus-server-ts/src/secret-management/secret-vault-runtime.js';
import type { SecretManagementService } from '../../autobyteus-server-ts/src/secret-management/services/secret-management-service.js';
import { useMigratedTestDatabase } from '../../autobyteus-server-ts/tests/helpers/migrated-test-database.js';
import { initializeLiveServerVault } from '../test-vault/live-server-vault.js';
import { createGeminiRuntimeResolver } from '../../autobyteus-server-ts/src/llm-management/services/gemini-runtime-resolver-adapter.js';
import { getGeminiConfigurationService } from '../../autobyteus-server-ts/src/llm-management/services/gemini-configuration-service.js';
import { attachOwnerCredential } from '../node-access/owner-credential-attachment.mjs';
import { startLiveClaudeProvider } from '../test-vault/live-claude-provider.mjs';
import { ClaudeSdkClient } from '../../autobyteus-server-ts/src/runtime-management/claude/client/claude-sdk-client.js';
import { AgentDefinition } from '../../autobyteus-server-ts/src/agent-definition/domain/models.js';
import { AgentDefinitionService } from '../../autobyteus-server-ts/src/agent-definition/services/agent-definition-service.js';
import { AutoByteusAgentRunBackendFactory } from '../../autobyteus-server-ts/src/agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.js';
import type { AgentRunBackend } from '../../autobyteus-server-ts/src/agent-execution/backends/agent-run-backend.js';
import { AgentRun } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run.js';
import { AgentRunProviderInputNormalizer } from '../../autobyteus-server-ts/src/agent-execution/input/agent-run-provider-input-normalizer.js';
import { ContextFileLayout } from '../../autobyteus-server-ts/src/context-files/store/context-file-layout.js';
import { ContextFileOwnerResolver } from '../../autobyteus-server-ts/src/context-files/services/context-file-owner-resolver.js';
import { ContextFileLocalPathResolver } from '../../autobyteus-server-ts/src/context-files/services/context-file-local-path-resolver.js';
import { createStoredTeamRunExecutionTreeLocationService } from '../../autobyteus-server-ts/src/run-history/services/team-run-execution-tree-location-service.js';
import { AgentOrgExecutionTreeLocationService } from '../../autobyteus-server-ts/src/agent-org-execution/services/agent-org-execution-tree-location-service.js';
import { CollaborationExecutionLocationService } from '../../autobyteus-server-ts/src/agent-collaboration/execution/services/collaboration-execution-location-service.js';
import { AgentRunConfig } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-config.js';
import {
  AgentRunEventType,
  isAgentRunEvent,
} from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-event.js';
import { RuntimeKind } from '../../autobyteus-server-ts/src/runtime-management/runtime-kind-enum.js';
import { FileSystemWorkspace } from '../../autobyteus-server-ts/src/workspaces/filesystem-workspace.js';
import type { WorkspaceManager } from '../../autobyteus-server-ts/src/workspaces/workspace-manager.js';
import {
  liveE2eScenarios,
  type LiveE2eScenario,
} from './live-e2e-scenarios.mjs';
import {
  executeGraphql,
  persistentTestRuntimeRoot,
  testRuntimeDatabase,
  testRuntimeRoot,
} from './test-runtime-bootstrap.mjs';

export type LiveE2ePreflight = {
  scenarioId: string;
  health: 'READY' | 'LOCKED' | 'UNAVAILABLE' | 'CORRUPT' | 'INCOMPATIBLE';
  configured: string[];
  missing: string[];
  instructionCode: string | null;
};

export type LiveE2eAgentBackend = Pick<
  AgentRun,
  'subscribeToEvents' | 'postUserMessage' | 'terminate'
>;

type LiveE2eAgentBackendFactory = {
  createBackend(config: AgentRunConfig, agentRunId: string): Promise<LiveE2eAgentBackend>;
};

/** Prepares a new product backend through the factory's public preparation contract (as run creation does). */
const prepareNewProductBackend = async (
  factory: AutoByteusAgentRunBackendFactory,
  config: AgentRunConfig,
  runId: string,
): Promise<AgentRunBackend> => {
  const preparation = factory.beginPreparation({ kind: 'new', config, runId });
  try {
    return await preparation.prepare();
  } catch (error) {
    await preparation.release().catch(() => undefined);
    throw error;
  }
};

export const wrapProductAgentBackendForLiveE2e = (
  backend: AgentRunBackend,
  environment: { appDataDir: string; memoryDir: string; baseUrl: string },
): LiveE2eAgentBackend => {
  // Match production composition, but resolve only within the scenario's owned storage.
  const locations = new CollaborationExecutionLocationService({
    teams: createStoredTeamRunExecutionTreeLocationService(environment.memoryDir),
    orgs: new AgentOrgExecutionTreeLocationService({ memoryDir: environment.memoryDir }),
  });
  const providerInputNormalizer = new AgentRunProviderInputNormalizer(
    new ContextFileLocalPathResolver({
      layout: new ContextFileLayout(environment),
      ownerResolver: new ContextFileOwnerResolver({ locations, memoryDir: environment.memoryDir }),
      baseUrl: environment.baseUrl,
    }),
  );
  return new AgentRun({ context: backend.getContext(), backend, providerInputNormalizer, executionProfileKind: "general" });
};

export type LiveE2eAgentFlowResult = {
  scenarioId: string;
  capability: 'agent-turn';
  status: 'PASSED';
  observedEventCount: number;
};

export type LiveE2eCompactionAgentFlowResult = {
  scenarioId: string;
  capability: 'agent-compaction-turns';
  status: 'PASSED';
  modelIdentifier: string;
  effectiveContextWindowTokens: number;
  compactionRatio: 0.05;
  triggerThresholdTokens: number;
  observedBelowThreshold: true;
  observedAtOrAboveThreshold: true;
  completedCompactionCount: 1;
  successfulToolCount: number;
  recoverableToolFailureCount: number;
  orderedToolTracePairsVerified: true;
  continuationTraceAbsent: true;
  exactRetainedArtifactVerified: true;
  summaryAndCurrentUserVerified: true;
  summaryRequestCount: number;
  summaryModes: Array<'cached' | 'transcript'>;
  summaryInvocationIds: string[];
  summaryModelIdentifiers: string[];
  completionStatuses: string[];
  summaryOnAgentModelVerified: true;
  summaryRequestFramingVerified: true;
  summarySourceToolTailVerified: true;
  summaryProviderSafeUnicodeVerified: true;
  noCategoryArtifactsVerified: true;
  unicodeShieldSourceImmutableVerified: true;
  summaryPromptSha256: string;
  qualityEvidence: {
    snapshotSummary: string;
    nextRequestSummary: string;
    nextCurrentUserRegion: string;
  };
  managedSecretResolverUsed: boolean;
};

const REAL_COMPACTION_RATIO = 0.05 as const;
const REAL_COMPACTION_TIMEOUT_MS = 300_000;
const COMPACTION_TASK_INTRO =
  'Here is the conversation history of the target agent whose conversation history needs to be compacted. '
  + 'This conversation history is contained between the START and END separators below.';
const COMPACTION_TASK_END_SEPARATOR =
  '----------------- END OF TARGET AGENT CONVERSATION HISTORY -----------------';
const TARGET_HISTORY_OPEN_TAG = '<target_agent_conversation_history>';
const TARGET_HISTORY_CLOSE_TAG = '</target_agent_conversation_history>';
const UNICODE_SHIELD_TOOL_TRACE_FIXTURE_PATH = fileURLToPath(new URL(
  '../../autobyteus-ts/tests/fixtures/memory/compaction-unicode-shield-tool-trace.json',
  import.meta.url,
));

const buildCompactionEvidence = (
  group: 'A' | 'B',
  anchors: Record<string, string>,
  recordCount: number,
): string => {
  const anchorRecord = JSON.stringify({
    record_type: 'task_anchor',
    evidence_group: group,
    ...anchors,
  });
  const records = Array.from({ length: recordCount }, (_, index) => {
    const sequence = String(index + 1).padStart(4, '0');
    return JSON.stringify({
      record_type: 'operational_observation',
      evidence_group: group,
      sequence,
      service: index % 2 === 0 ? 'payments-api' : 'ledger-writer',
      shard: `checkout-${String((index % 11) + 1).padStart(2, '0')}`,
      observation:
        `Observation ${group}-${sequence} confirms the sampled batch checksum, retry state, queue depth, ` +
        'and service health. It supplies realistic operational context but never supersedes the task anchor.',
    });
  });
  return [anchorRecord, ...records, anchorRecord].join('\n');
};

const asFiniteNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

const asString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value : null;

const countOccurrences = (value: string, needle: string): number =>
  value.split(needle).length - 1;

const hasTranscriptSourceToolTail = (initialTask: string): boolean => {
  const openTagStart = initialTask.indexOf(TARGET_HISTORY_OPEN_TAG);
  if (openTagStart < 0) return false;
  const historyStart = openTagStart + TARGET_HISTORY_OPEN_TAG.length;
  const historyEnd = initialTask.indexOf(TARGET_HISTORY_CLOSE_TAG, historyStart);
  if (historyEnd < 0) return false;

  const wrappedHistory = initialTask.slice(historyStart, historyEnd);
  if (!wrappedHistory.startsWith('\n') || !wrappedHistory.endsWith('\n')) return false;
  const renderedHistory = wrappedHistory.slice(1, -1);
  const roleEntries = Array.from(
    renderedHistory.matchAll(/(?:^|\n\n)(User|Assistant|Tool \([^\n]+\)):\n/gu),
  );
  const finalRoleEntry = roleEntries[roleEntries.length - 1];
  if (!finalRoleEntry || !finalRoleEntry[1]!.startsWith('Tool (') || finalRoleEntry.index === undefined) {
    return false;
  }

  const finalEntryStart = finalRoleEntry.index
    + (finalRoleEntry[0].startsWith('\n\n') ? 2 : 0);
  const finalEntry = renderedHistory.slice(finalEntryStart);
  return /^Tool \([^\n]+; argument\/result values may be excerpted\):\nname: read_file\nstatus: success\narguments:\n  [\s\S]+\nresult:\n  [\s\S]+$/u
    .test(finalEntry);
};

/**
 * Validates one compaction summary request on the agent's model. `cached`: the agent's conversation
 * request plus the appended summary instruction. `transcript` (fallback): summary prompt + rendered history.
 */
export const inspectSummaryRequest = (invocation: Pick<InvocationSnapshot, 'messages'>): {
  mode: 'cached' | 'transcript';
  sourceToolTailVerified: boolean;
} => {
  const last = invocation.messages.at(-1);
  if (last?.role === MessageRole.USER && last.content === COMPACTION_SUMMARY_INSTRUCTION) {
    if (invocation.messages.slice(0, -1).some(({ content }) => content === COMPACTION_SUMMARY_INSTRUCTION)
        || invocation.messages[0]?.content === COMPACTION_SUMMARY_PROMPT) {
      throw new Error('LIVE_E2E_SUMMARY_REQUEST_INVALID');
    }
    if (!providerSafeCompactionText.isProviderSafeText(last.content)) {
      throw new Error('LIVE_E2E_SUMMARY_UNICODE_UNSAFE');
    }
    return {
      mode: 'cached',
      sourceToolTailVerified: invocation.messages.some(({ role, toolPayload }) =>
        role === MessageRole.TOOL && (toolPayload as { toolName?: unknown } | null)?.toolName === 'read_file'),
    };
  }
  const [system, user] = invocation.messages;
  const task = user?.content ?? '';
  if (invocation.messages.length !== 2 || system?.role !== MessageRole.SYSTEM
      || system.content !== COMPACTION_SUMMARY_PROMPT || user?.role !== MessageRole.USER
      || invocation.messages.some(({ toolPayload }) => toolPayload != null)
      || !task.startsWith(COMPACTION_TASK_INTRO + '\n\n')
      || countOccurrences(task, COMPACTION_TASK_INTRO) !== 1
      || countOccurrences(task, TARGET_HISTORY_OPEN_TAG) !== 1
      || countOccurrences(task, TARGET_HISTORY_CLOSE_TAG) !== 1
      || !task.endsWith(COMPACTION_TASK_END_SEPARATOR)) {
    throw new Error('LIVE_E2E_SUMMARY_REQUEST_INVALID');
  }
  if (!providerSafeCompactionText.isProviderSafeText(task)) {
    throw new Error('LIVE_E2E_SUMMARY_UNICODE_UNSAFE');
  }
  return {
    mode: 'transcript',
    sourceToolTailVerified: hasTranscriptSourceToolTail(task),
  };
};

type InvocationMessageSnapshot = {
  role: MessageRole;
  content: string | null;
  toolPayload: unknown;
  provenance: WorkingContextMessageProvenance | null;
};

type InvocationSnapshot = {
  /** A compaction summary request (recognised by the summary prompt it carries), not an agent request. */
  summary: boolean;
  messages: InvocationMessageSnapshot[];
};

/** Captures every call of the agent's LLM; compaction summary calls run on the same LLM. */
class InvocationCaptureExtension extends LLMExtension {
  readonly invocations: InvocationSnapshot[] = [];
  readonly responses: CompleteResponse[] = [];
  private readonly responseIsSummary: boolean[] = [];

  agentInvocations(): InvocationSnapshot[] { return this.invocations.filter(({ summary }) => !summary); }
  summaryInvocations(): InvocationSnapshot[] { return this.invocations.filter(({ summary }) => summary); }
  agentResponses(): CompleteResponse[] { return this.responses.filter((_, index) => !this.responseIsSummary[index]); }
  summaryResponses(): CompleteResponse[] { return this.responses.filter((_, index) => this.responseIsSummary[index]); }
  /** The attempts of the last compaction operation: the summary requests directly before and including the last one. */
  lastSummaryAttemptCount(): number {
    // A backwards loop rather than findLastIndex: the server's build type policy targets ES2022.
    let last = this.invocations.length - 1;
    while (last >= 0 && !this.invocations[last]!.summary) last -= 1;
    let first = last;
    while (first > 0 && this.invocations[first - 1]!.summary) first -= 1;
    return last < 0 ? 0 : last - first + 1;
  }

  async beforeInvoke(messages: Message[]): Promise<void> {
    this.invocations.push({
      summary: isCompactionSummaryRequest(messages),
      messages: messages.map((message) => ({
        role: message.role,
        content: message.content,
        toolPayload: message.tool_payload,
        provenance: getWorkingContextMessageProvenance(message),
      })),
    });
  }

  async afterInvoke(messages: Message[], response: CompleteResponse | null): Promise<void> {
    if (!response) return;
    this.responses.push(response);
    this.responseIsSummary.push(isCompactionSummaryRequest(messages));
  }
}

const extractConstituent = (
  invocation: InvocationSnapshot,
  kind: 'compacted_memory' | 'current_user',
  expectedValue?: string,
): string | null => {
  let first: string | null = null;
  for (const message of invocation.messages) {
    if (message.role !== MessageRole.USER || !message.content) continue;
    if (message.provenance?.kind !== 'composed_user') continue;
    for (const constituent of message.provenance.constituents) {
      if (constituent.kind !== kind || !constituent.textRange) continue;
      const value = message.content.slice(constituent.textRange.start, constituent.textRange.end);
      if (expectedValue === undefined) first ??= value;
      if (value === expectedValue) return value;
    }
  }
  return expectedValue === undefined ? first : null;
};

const waitForLiveCondition = async (
  predicate: () => boolean,
  timeoutMs = REAL_COMPACTION_TIMEOUT_MS,
): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('LIVE_E2E_COMPACTION_FLOW_TIMEOUT');
};

export const runLiveE2eAgentFlow = async (input: {
  scenarioId: string;
  scenario: LiveE2eScenario;
  backendFactory: LiveE2eAgentBackendFactory;
  memoryDirectory: string;
  evidenceObserver?: (value: unknown) => void;
  timeoutMs?: number;
}): Promise<LiveE2eAgentFlowResult> => {
  if (input.scenario.operation !== 'agent-flow' || !input.scenario.model) {
    throw new Error('LIVE_E2E_AGENT_FLOW_SCENARIO_INVALID');
  }
  const runId = `live_e2e_agent_${randomUUID().replace(/-/g, '')}`;
  const backend = await input.backendFactory.createBackend(new AgentRunConfig({
    agentDefinitionId: 'live-e2e-agent-flow',
    llmModelIdentifier: input.scenario.model,
    autoExecuteTools: false,
    memoryDir: input.memoryDirectory,
    runtimeKind: RuntimeKind.AUTOBYTEUS,
  }), runId);
  let observedEventCount = 0;
  let unsubscribe = (): void => {};
  let timeout: NodeJS.Timeout | null = null;
  let operationError: unknown = null;

  try {
    const completion = new Promise<void>((resolve, reject) => {
      timeout = setTimeout(
        () => reject(new Error('LIVE_E2E_GATEWAY_AGENT_FLOW_TIMEOUT')),
        input.timeoutMs ?? 120_000,
      );
      unsubscribe = backend.subscribeToEvents((value) => {
        try {
          input.evidenceObserver?.(value);
        } catch (error) {
          reject(error);
          return;
        }
        if (!isAgentRunEvent(value)) return;
        observedEventCount += 1;
        if (value.eventType === AgentRunEventType.ERROR) {
          reject(new Error('LIVE_E2E_GATEWAY_AGENT_FLOW_RUNTIME_ERROR'));
        } else if (value.eventType === AgentRunEventType.ASSISTANT_COMPLETE) {
          resolve();
        }
      });
    });
    const sendResult = await backend.postUserMessage(
      new AgentInputUserMessage('Reply with the single word pong.'),
    );
    if (!sendResult.accepted) throw new Error('LIVE_E2E_GATEWAY_AGENT_FLOW_SEND_REJECTED');
    await completion;
    return {
      scenarioId: input.scenarioId,
      capability: 'agent-turn',
      status: 'PASSED',
      observedEventCount,
    };
  } catch (error) {
    operationError = error;
    throw error;
  } finally {
    if (timeout) clearTimeout(timeout);
    unsubscribe();
    const terminateResult = await backend.terminate();
    if (!terminateResult.accepted && !operationError) {
      throw new Error('LIVE_E2E_GATEWAY_AGENT_FLOW_TERMINATION_FAILED');
    }
  }
};

const runtimeRootFromEnvironment = (): string => {
  const value = process.env.AUTOBYTEUS_TEST_RUNTIME_ROOT?.trim();
  const resolved = path.resolve(value || persistentTestRuntimeRoot);
  const relative = path.relative(testRuntimeRoot, resolved);
  if (
    relative === ''
    || relative === '..'
    || relative.startsWith(`..${path.sep}`)
    || path.isAbsolute(relative)
  ) {
    throw new Error('TEST_RUNTIME_PATH_UNSAFE');
  }
  return resolved;
};

const serverUrlFromEnvironment = (): string => {
  const value = process.env.AUTOBYTEUS_TEST_SERVER_URL?.trim();
  if (!value) throw new Error('TEST_SERVER_URL_REQUIRED');
  const parsed = new URL(value);
  if (parsed.protocol !== 'http:' || !['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
    throw new Error('TEST_SERVER_URL_INVALID');
  }
  return parsed.origin;
};

const databaseTargetFromEnvironment = (): Readonly<{
  databasePath: string;
}> => {
  // The run server's database is its runtime root's own (autobyteus-623).
  return testRuntimeDatabase(runtimeRootFromEnvironment());
};

export const withoutAmbientTestDatabaseUrls = async <T>(
  operation: () => Promise<T>,
): Promise<T> => {
  const inheritedDatabaseUrl = process.env.DATABASE_URL;
  const inheritedTestDatabaseUrl = process.env.DATABASE_URL_TEST;
  delete process.env.DATABASE_URL;
  delete process.env.DATABASE_URL_TEST;
  try {
    return await operation();
  } finally {
    if (inheritedDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = inheritedDatabaseUrl;
    if (inheritedTestDatabaseUrl === undefined) delete process.env.DATABASE_URL_TEST;
    else process.env.DATABASE_URL_TEST = inheritedTestDatabaseUrl;
  }
};

export const databaseTargetsMatch = (
  left: Readonly<{ databasePath: string }>,
  right: Readonly<{ databasePath: string }>,
): boolean => path.resolve(left.databasePath) === path.resolve(right.databasePath);

const preflightFromStatus = (
  scenarioId: string,
  requiredSecretId: string,
  status: { vaultHealth: LiveE2ePreflight['health']; storageState: string | null; instructionCode: string | null },
): LiveE2ePreflight => ({
  scenarioId,
  health: status.vaultHealth,
  configured: status.storageState === 'CONFIGURED' ? [requiredSecretId] : [],
  missing: status.storageState === 'MISSING' ? [requiredSecretId] : [],
  instructionCode: status.instructionCode,
});

export class LiveE2eScenarioExecution {
  private readonly llmResolver: SecretManagementProviderApiKeyResolver;
  private readonly audioResolver: SecretManagementProviderApiKeyResolver;
  private readonly imageResolver: SecretManagementProviderApiKeyResolver;

  constructor(
    readonly scenarioId: string,
    readonly scenario: LiveE2eScenario,
    private readonly management: SecretManagementService,
    private readonly serverUrl: string,
  ) {
    this.llmResolver = new SecretManagementProviderApiKeyResolver(
      { kind: 'llm' },
      () => this.management,
    );
    this.audioResolver = new SecretManagementProviderApiKeyResolver(
      { kind: 'media', mediaKind: 'audio' },
      () => this.management,
    );
    this.imageResolver = new SecretManagementProviderApiKeyResolver(
      { kind: 'media', mediaKind: 'image' },
      () => this.management,
    );
  }

  async activateGeminiMode(): Promise<void> {
    const option = this.scenario.geminiMode;
    if (!option) return;
    await executeGraphql(this.serverUrl, `
      mutation UseGeminiMode($mode: GeminiSetupMode!) {
        useGeminiMode(mode: $mode) {
          setup {
            activeMode
            aiStudioConfigured
            vertexExpressConfigured
            vertexProject {
              project
              location
            }
          }
        }
      }
    `, { mode: option });
    await getGeminiConfigurationService().activateOption(option);
  }

  async executeAgentFlow(
    evidenceObserver?: (value: unknown) => void,
  ): Promise<LiveE2eAgentFlowResult> {
    if (this.scenario.operation !== 'agent-flow') {
      throw new Error('LIVE_E2E_SCENARIO_ACCESS_DENIED');
    }
    const ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'live-e2e-agent-flow-'));
    const workspaceDirectory = path.join(ownedRoot, 'workspace');
    const memoryDirectory = path.join(ownedRoot, 'memory');
    await fs.mkdir(workspaceDirectory, { recursive: true });
    const definition = new AgentDefinition({
      id: 'live-e2e-agent-flow',
      name: 'Managed-provider live E2E agent',
      role: 'Test agent',
      description: 'Exercises the normal AutoByteus product agent boundary.',
      instructions: 'Reply concisely to the user without invoking tools.',
      ownershipScope: 'shared',
    });
    const definitionService = {
      getAgentDefinitionById: async (id: string) => id === definition.id ? definition : null,
    } as unknown as AgentDefinitionService;
    const workspace = new FileSystemWorkspace({
      rootPath: workspaceDirectory,
      workspaceId: 'live-e2e-agent-workspace',
    });
    const workspaceManager = {
      getWorkspaceById: () => undefined,
      getOrCreateTempWorkspace: async () => workspace,
    } as unknown as WorkspaceManager;
    // The run's native command scope, closed after the backend ends (as the server's NativeCommandShutdown does).
    const nativeCommandProcessScope = new NativeCommandProcessScope();
    const productBackendFactory = new AutoByteusAgentRunBackendFactory({
      agentDefinitionService: definitionService,
      createLLM: (modelIdentifier, configInput) =>
        LLMFactory.createLLM(modelIdentifier, configInput, this.llmResolver),
      workspaceManager,
      nativeCommandProcessScope,
    });
    const backendFactory: LiveE2eAgentBackendFactory = {
      createBackend: async (config, runId) => wrapProductAgentBackendForLiveE2e(
        await prepareNewProductBackend(productBackendFactory, config, runId),
        { appDataDir: ownedRoot, memoryDir: memoryDirectory, baseUrl: this.serverUrl },
      ),
    };

    try {
      return await runLiveE2eAgentFlow({
        scenarioId: this.scenarioId,
        scenario: this.scenario,
        backendFactory,
        memoryDirectory,
        evidenceObserver,
      });
    } finally {
      await nativeCommandProcessScope.close();
      await workspace.close();
      await fs.rm(ownedRoot, { recursive: true, force: true });
    }
  }

  async executeCompactionAgentFlow(
    evidenceObserver?: (value: unknown) => void,
  ): Promise<LiveE2eCompactionAgentFlowResult> {
    if (this.scenario.operation !== 'compaction-agent-flow' || !this.scenario.model) {
      throw new Error('LIVE_E2E_COMPACTION_AGENT_FLOW_SCENARIO_INVALID');
    }

    // This flow runs in the test worker, separate from the bootstrapped server.
    registerTools();
    const ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'live-e2e-compaction-agent-flow-'));
    const workspaceDirectory = path.join(ownedRoot, 'workspace');
    const memoryDirectory = path.join(ownedRoot, 'memory');
    const evidenceAPath = path.join(workspaceDirectory, 'incident-evidence-a.jsonl');
    const unicodeBoundaryEvidencePath = path.join(
      workspaceDirectory,
      'unicode-boundary-evidence.json',
    );
    const evidenceBPath = path.join(workspaceDirectory, 'incident-evidence-b.jsonl');
    const finalArtifactPath = path.join(workspaceDirectory, 'retained-incident-plan.json');
    await fs.mkdir(workspaceDirectory, { recursive: true });
    await fs.mkdir(memoryDirectory, { recursive: true });

    const partA = {
      customer: 'Northwind Helios',
      rollback_action: 'restore the last stable payments build',
      safety_rule: 'the ledger delta must remain zero',
      verification: 'reconcile both ledgers before reopening retries',
    };
    const partB = {
      owner: 'Mira Chen',
      mitigation: 'freeze payment retries',
      rejection_condition: 'any duplicate ledger entry',
      communication_channel: 'payments incident bridge',
    };
    const newConstraint = 'preserve auditable rollback proof';
    const localModelScenario = this.scenario.providerId === 'LMSTUDIO';
    const unicodeShieldFixture = JSON.parse(
      await fs.readFile(UNICODE_SHIELD_TOOL_TRACE_FIXTURE_PATH, 'utf8'),
    ) as { tool_result?: unknown };
    const unicodeShieldSource = JSON.stringify(unicodeShieldFixture.tool_result, null, 2);
    if (
      !unicodeShieldSource.includes('🛡️')
      || !unicodeShieldSource.includes('<script setup>')
      || !unicodeShieldSource.includes('</template>')
    ) {
      throw new Error('LIVE_E2E_UNICODE_SHIELD_FIXTURE_INVALID');
    }
    await fs.writeFile(
      evidenceAPath,
      buildCompactionEvidence('A', partA, localModelScenario ? 20 : 180),
      'utf8',
    );
    await fs.writeFile(unicodeBoundaryEvidencePath, unicodeShieldSource, 'utf8');
    await fs.writeFile(
      evidenceBPath,
      buildCompactionEvidence('B', partB, localModelScenario ? 170 : 570),
      'utf8',
    );

    const definition = new AgentDefinition({
      id: 'live-e2e-compaction-agent-flow',
      name: 'Managed-provider live compaction E2E agent',
      role: 'Incident response analyst',
      description: 'Exercises managed-provider tools, real compaction, retained quality, and continuation.',
      instructions: [
        'You are a careful incident response analyst.',
        'Follow the requested file-tool sequence exactly and use provider-native tool calls.',
        'Never invent task values; preserve exact literal values from tool evidence.',
        'For write_file, use the exact absolute path supplied by the user.',
        'The write_file content argument must always be a string, including when that string contains serialized JSON.',
        'Do not finish a write request until write_file succeeds.',
      ].join(' '),
      toolNames: ['read_file', 'write_file'],
      ownershipScope: 'shared',
    });
    const definitionService = {
      getAgentDefinitionById: async (id: string) => id === definition.id ? definition : null,
    } as unknown as AgentDefinitionService;
    const workspace = new FileSystemWorkspace({
      rootPath: workspaceDirectory,
      workspaceId: 'live-e2e-compaction-agent-workspace',
    });
    const workspaceManager = {
      getWorkspaceById: () => undefined,
      getOrCreateTempWorkspace: async () => workspace,
    } as unknown as WorkspaceManager;

    const modelIdentifier = await this.resolveScenarioModelIdentifier();
    const providerExtraParams = this.scenario.providerId === 'DEEPSEEK'
      ? { thinking_type: 'disabled' }
      : {};
    let primaryLlm: BaseLLM | null = null;
    let invocationCapture: InvocationCaptureExtension | null = null;
    // The run's native command scope, closed after the backend ends (as the server's NativeCommandShutdown does).
    const nativeCommandProcessScope = new NativeCommandProcessScope();
    const productBackendFactory = new AutoByteusAgentRunBackendFactory({
      agentDefinitionService: definitionService,
      createLLM: async (modelIdentifier, configInput) => {
        const llm = await LLMFactory.createLLM(modelIdentifier, configInput, this.llmResolver);
        primaryLlm = llm;
        invocationCapture = new InvocationCaptureExtension(llm);
        llm.registerExtension(invocationCapture);
        return llm;
      },
      workspaceManager,
      nativeCommandProcessScope,
    });
    const backendFactory: LiveE2eAgentBackendFactory = {
      createBackend: async (config, id) => wrapProductAgentBackendForLiveE2e(
        await prepareNewProductBackend(productBackendFactory, config, id),
        { appDataDir: ownedRoot, memoryDir: memoryDirectory, baseUrl: this.serverUrl },
      ),
    };
    const runId = `live_e2e_compaction_agent_${randomUUID().replace(/-/g, '')}`;
    let backend: LiveE2eAgentBackend | null = null;
    let unsubscribe = (): void => {};
    const events: Array<{
      eventType: AgentRunEventType;
      payload: Record<string, unknown>;
      terminalError: boolean;
    }> = [];
    let completedTurns = 0;
    let observerError: unknown = null;
    let operationError: unknown = null;
    let observationStage = 'backend-construction';

    try {
      backend = await backendFactory.createBackend(new AgentRunConfig({
        agentDefinitionId: definition.id!,
        llmModelIdentifier: modelIdentifier,
        autoExecuteTools: true,
        memoryDir: memoryDirectory,
        llmConfig: {
          temperature: 0,
          max_tokens: 1_024,
          compaction_ratio: REAL_COMPACTION_RATIO,
          safety_margin_tokens: 256,
          extra_params: providerExtraParams,
        },
        runtimeKind: RuntimeKind.AUTOBYTEUS,
      }), runId);

      unsubscribe = backend.subscribeToEvents((value) => {
        try {
          evidenceObserver?.(value);
        } catch (error) {
          observerError = error;
          return;
        }
        if (!isAgentRunEvent(value)) return;
        events.push({
          eventType: value.eventType,
          payload: value.payload,
          terminalError:
            value.eventType === AgentRunEventType.ERROR
            && value.statusHint === 'ERROR',
        });
        if (value.eventType === AgentRunEventType.TURN_COMPLETED) completedTurns += 1;
      });

      const postAndWait = async (content: string, expectedTurnCount: number): Promise<void> => {
        observationStage = `post-turn-${expectedTurnCount}`;
        const result = await backend!.postUserMessage(new AgentInputUserMessage(content));
        if (!result.accepted) throw new Error('LIVE_E2E_COMPACTION_AGENT_FLOW_SEND_REJECTED');
        observationStage = `wait-turn-${expectedTurnCount}`;
        await waitForLiveCondition(() =>
          observerError !== null
          || events.some(({ terminalError }) => terminalError)
          || completedTurns >= expectedTurnCount,
        localModelScenario ? 600_000 : REAL_COMPACTION_TIMEOUT_MS);
        if (observerError) throw observerError;
        if (events.some(({ terminalError }) => terminalError)) {
          throw new Error('LIVE_E2E_COMPACTION_AGENT_FLOW_RUNTIME_ERROR');
        }
      };

      await postAndWait(
        `Call read_file exactly once for "${evidenceAPath}" with include_line_numbers=false. ` +
        'Do not call write_file. Learn the task anchor and then respond concisely with EVIDENCE_A_INGESTED ' +
        'plus the exact customer, rollback_action, safety_rule, and verification values.',
        1,
      );
      await postAndWait(
        `Call read_file exactly once for "${unicodeBoundaryEvidencePath}" with `
        + 'include_line_numbers=false. Do not call write_file. Preserve the result as ordinary evidence and '
        + 'then respond concisely with UNICODE_BOUNDARY_EVIDENCE_INGESTED.',
        2,
      );
      if (await fs.readFile(unicodeBoundaryEvidencePath, 'utf8') !== unicodeShieldSource) {
        throw new Error('LIVE_E2E_UNICODE_SHIELD_SOURCE_MUTATED');
      }
      await postAndWait(
        `Call read_file exactly once for "${evidenceBPath}" with include_line_numbers=false. ` +
        'Do not call write_file. Learn the task anchor and then respond concisely with EVIDENCE_B_INGESTED ' +
        'plus the exact owner, mitigation, rejection_condition, and communication_channel values.',
        3,
      );

      await fs.rm(evidenceAPath, { force: true });
      await fs.rm(unicodeBoundaryEvidencePath, { force: true });
      await fs.rm(evidenceBPath, { force: true });
      const finalInstruction =
        `The evidence files are deleted. Without rereading them, call write_file exactly once with the exact ` +
        `absolute path="${finalArtifactPath}". The content tool argument must be a string containing ` +
        `serialized JSON, not a nested object. Write one valid JSON object with exactly these keys: ` +
        'customer, rollback_action, safety_rule, verification, owner, mitigation, rejection_condition, ' +
        `communication_channel, new_constraint. Use the exact retained values and set new_constraint to ` +
        `"${newConstraint}". Do not write Markdown.`;
      await postAndWait(finalInstruction, 4);

      // Retain synthetic-only provider evidence before file assertions can fail.
      const capturedParent = invocationCapture as InvocationCaptureExtension | null;
      process.stdout.write(`${JSON.stringify({ event: 'managed_compaction_continuation_probe',
        parentResponses: capturedParent?.agentResponses().map(({ content, reasoning, usage, completionStatus, completionReason }) =>
          ({ content, reasoningCharacters: reasoning?.length ?? 0, usage, completionStatus, completionReason })),
        summaryResponses: capturedParent?.summaryResponses().map(({ content, completionStatus, completionReason }) =>
          ({ content, completionStatus, completionReason })),
        lastParentRequest: capturedParent?.agentInvocations().at(-1),
      })}\n`);
      observationStage = 'final-artifact-read';
      const finalContent = await fs.readFile(finalArtifactPath, 'utf8');
      const finalArtifact = JSON.parse(finalContent) as Record<string, unknown>;
      const expectedArtifact = {
        ...partA,
        ...partB,
        new_constraint: newConstraint,
      };
      if (
        Object.keys(finalArtifact).length !== Object.keys(expectedArtifact).length
        || Object.entries(expectedArtifact).some(([key, value]) => finalArtifact[key] !== value)
      ) {
        throw new Error('LIVE_E2E_COMPACTION_EXACT_ARTIFACT_MISMATCH');
      }

      observationStage = 'final-assertions';
      const compactionEvents = events
        .filter(({ eventType }) => eventType === AgentRunEventType.COMPACTION_STATUS)
        .map(({ payload }) => payload);
      const phases = compactionEvents.map(({ phase }) => asString(phase)).filter(Boolean);
      const completedCompactions = compactionEvents.filter(({ phase }) => phase === 'completed');
      const tokenEvents = events
        .filter(({ eventType }) => eventType === AgentRunEventType.TOKEN_USAGE_UPDATED)
        .map(({ payload }) => payload);
      const promptTokens = tokenEvents
        .map(({ latest_prompt_tokens }) => asFiniteNumber(latest_prompt_tokens))
        .filter((value): value is number => value !== null);
      const contextWindows = tokenEvents
        .map(({ effective_context_window_tokens }) => asFiniteNumber(effective_context_window_tokens))
        .filter((value): value is number => value !== null);
      const observedPrimaryLlm = primaryLlm as BaseLLM | null;
      if (!observedPrimaryLlm) {
        throw new Error('LIVE_E2E_COMPACTION_PRIMARY_LLM_MISSING');
      }
      const requestCapacity = resolveLlmRequestCapacity(
        observedPrimaryLlm.model,
        observedPrimaryLlm.config,
      );
      const budget = requestCapacity
        ? resolveCompactionTokenBudget(
            requestCapacity,
            observedPrimaryLlm.model,
            observedPrimaryLlm.config,
            new CompactionPolicy(),
          )
        : null;
      process.stdout.write(`${JSON.stringify({
        event: 'managed_compaction_budget_probe',
        compactionRatio: REAL_COMPACTION_RATIO,
        promptTokens,
        triggerThresholdTokens: budget?.triggerThresholdTokens ?? null,
        phases,
      })}\n`);
      if (
        completedCompactions.length !== 1
        || !phases.includes('requested')
        || !phases.includes('started')
        || phases.includes('failed')
      ) {
        throw new Error('LIVE_E2E_COMPACTION_LIFECYCLE_NOT_COMPLETED');
      }

      const triggerThresholdTokens = budget?.triggerThresholdTokens ?? 0;
      const effectiveContextWindowTokens = budget?.effectiveContextCapacity ?? 0;
      if (
        budget?.compactionRatio !== REAL_COMPACTION_RATIO
        || triggerThresholdTokens <= 0
        || effectiveContextWindowTokens <= 0
        || !contextWindows.includes(effectiveContextWindowTokens)
        || !promptTokens.some((tokens) => tokens < triggerThresholdTokens)
        || !promptTokens.some((tokens) => tokens >= triggerThresholdTokens)
      ) {
        throw new Error('LIVE_E2E_COMPACTION_BUDGET_EVIDENCE_INVALID');
      }

      const summaryInvocationIds = completedCompactions
        .map(({ compaction_invocation_id }) => asString(compaction_invocation_id));
      const summaryModelIdentifiers = completedCompactions
        .map(({ compaction_model_identifier }) => asString(compaction_model_identifier));
      const completionStatuses = completedCompactions
        .map(({ completion_status }) => asString(completion_status));
      // Summary attempts (cached first, transcript fallback) run on the agent's own LLM.
      const summaryCapture = invocationCapture as InvocationCaptureExtension | null;
      const summaryRequests = summaryCapture?.summaryInvocations() ?? [];
      const summaryResponses = summaryCapture?.summaryResponses() ?? [];
      if (summaryRequests.length < completedCompactions.length
          || summaryResponses.length !== summaryRequests.length
          || summaryInvocationIds.some((id) => !id)
          || new Set(summaryInvocationIds).size !== completedCompactions.length
          // The accepted summary is the last summary request: its operation sent as many requests as its attempt number.
          || summaryCapture?.lastSummaryAttemptCount() !== Number(/_(\d+)$/.exec(summaryInvocationIds.at(-1) ?? '')?.[1])
          || summaryModelIdentifiers.some((id) => id !== observedPrimaryLlm.model.modelIdentifier)
          || completionStatuses.some((status) => status !== 'complete' && status !== 'unknown')) {
        throw new Error('LIVE_E2E_SUMMARY_EXECUTION_METADATA_INVALID');
      }
      const requestInspections = summaryRequests.map(inspectSummaryRequest);
      process.stdout.write(`${JSON.stringify({ event: 'managed_compaction_summary_source_probe',
        requestInspections, summaryResponses: summaryResponses.map(({ content, completionStatus }) => ({ content, completionStatus })) })}\n`);
      if (!requestInspections.some(({ sourceToolTailVerified }) => sourceToolTailVerified)) {
        throw new Error('LIVE_E2E_SUMMARY_SOURCE_EVIDENCE_MISSING');
      }
      const acceptedSummary = parseCompactionSummary(summaryResponses.at(-1)!.content);
      const summaryPromptSha256 = createHash('sha256').update(COMPACTION_SUMMARY_PROMPT).digest('hex');

      const successfulTools = events.filter(
        ({ eventType }) => eventType === AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
      );
      const failedTools = events.filter(
        ({ eventType }) => eventType === AgentRunEventType.TOOL_EXECUTION_FAILED,
      );
      const successfulToolNames = successfulTools
        .map(({ payload }) => asString(payload.tool_name))
        .filter((value): value is string => value !== null);
      if (
        successfulToolNames.filter((name) => name === 'read_file').length !== 3
        || successfulToolNames.filter((name) => name === 'write_file').length !== 1
        || successfulTools.length !== 4
        || failedTools.length !== 0
      ) {
        throw new Error('LIVE_E2E_COMPACTION_TOOL_SEQUENCE_INVALID');
      }

      const memoryStore = new FileMemoryStore(memoryDirectory, runId, {
        agentRootSubdir: '',
      });
      const rawTraceCorpus = memoryStore.listTurnRawTraceCorpusOrdered();
      const toolTraceFacts = rawTraceCorpus.filter(({ traceType }) =>
        traceType === 'tool_call' || traceType === 'tool_result');
      const expectedToolTraceTypes = [
        'tool_call', 'tool_result',
        'tool_call', 'tool_result',
        'tool_call', 'tool_result',
        'tool_call', 'tool_result',
      ];
      const expectedToolTraceNames = [
        'read_file', 'read_file',
        'read_file', 'read_file',
        'read_file', 'read_file',
        'write_file', 'write_file',
      ];
      const unicodeShieldSourceResults = rawTraceCorpus.filter((fact) =>
        fact.traceType === 'tool_result'
        && fact.toolName === 'read_file'
        && fact.toolResult === unicodeShieldSource);
      if (
        JSON.stringify(toolTraceFacts.map(({ traceType }) => traceType))
          !== JSON.stringify(expectedToolTraceTypes)
        || JSON.stringify(toolTraceFacts.map(({ toolName }) => toolName))
          !== JSON.stringify(expectedToolTraceNames)
        || toolTraceFacts.some(({ toolCallId }) => !toolCallId)
        || toolTraceFacts.some((fact, index) =>
          index % 2 === 1 && fact.toolCallId !== toolTraceFacts[index - 1]?.toolCallId)
        || rawTraceCorpus.some(({ traceType }) => traceType === 'tool_continuation')
        || rawTraceCorpus.some(({ content }) => content.includes('Native API tool continuation'))
        || unicodeShieldSourceResults.length !== 1
        || typeof unicodeShieldSourceResults[0]?.toolResult !== 'string'
      ) {
        throw new Error('LIVE_E2E_NATIVE_TRACE_LIFECYCLE_INVALID');
      }
      const persistedFileNames = await fs.readdir(memoryStore.agentDir);
      if (memoryStore.readArchiveRawTraces().length < 1
          || ['episodic.jsonl', 'semantic.jsonl', 'compaction_lineage.jsonl'].some((name) => persistedFileNames.includes(name))) {
        throw new Error('LIVE_E2E_SUMMARY_PERSISTENCE_INVALID');
      }
      const snapshot = new WorkingContextSnapshotStore(memoryDirectory, runId, {
        agentRootSubdir: '',
      }).read(runId);
      if (!snapshot || !WorkingContextSnapshotSerializer.validate(snapshot)) {
        throw new Error('LIVE_E2E_SUMMARY_SNAPSHOT_INVALID');
      }
      const snapshotSummary = extractConstituent({ messages:
        WorkingContextSnapshotSerializer.deserialize(snapshot).workingContext.buildMessages()
          .map((message) => ({ role: message.role, content: message.content,
            toolPayload: message.tool_payload, provenance: getWorkingContextMessageProvenance(message) })),
      }, 'compacted_memory');
      if (snapshotSummary !== acceptedSummary) {
        throw new Error('LIVE_E2E_SUMMARY_SNAPSHOT_MISMATCH');
      }

      const capturedInvocations = (invocationCapture as InvocationCaptureExtension | null)?.agentInvocations() ?? [];
      const finalInvocation = [...capturedInvocations].reverse().find(({ messages }) =>
        messages.some(({ role, content }) =>
          role === MessageRole.USER && content?.includes(finalArtifactPath)));
      if (!finalInvocation) {
        throw new Error('LIVE_E2E_COMPACTION_FINAL_INVOCATION_NOT_CAPTURED');
      }
      const nextRequestSummary = extractConstituent(
        finalInvocation,
        'compacted_memory',
      );
      const nextCurrentUserRegion = extractConstituent(
        finalInvocation,
        'current_user',
        finalInstruction,
      );
      const projectedInvocation = JSON.stringify(finalInvocation);
      const compactedAnchorValues = Object.values(partA);
      const activeAnchorValues = Object.values(partB);
      const expectedAnchorValues = [...compactedAnchorValues, ...activeAnchorValues];
      process.stdout.write(`${JSON.stringify({
        event: 'product_compactor_quality_probe',
        requestedModelIdentifier: this.scenario.model,
        modelIdentifier,
        compactionRatio: REAL_COMPACTION_RATIO,
        completedCompactionCount: 1,
        summaryInvocationIds,
        summaryModelIdentifiers,
        completionStatuses,
        summaryPromptSha256,
        summaryRequestCount: summaryRequests.length,
        summaryModes: requestInspections.map(({ mode }) => mode),
        snapshotSummary,
        nextRequestSummary,
        nextCurrentUserRegion,
        anchorPresence: Object.fromEntries(expectedAnchorValues.map((anchor) => [
          anchor,
          nextRequestSummary?.includes(anchor) ?? false,
        ])),
        projectedInvocationAnchorPresence: Object.fromEntries(expectedAnchorValues.map((anchor) => [
          anchor,
          projectedInvocation.includes(anchor),
        ])),
        exactContinuationArtifact: finalArtifact,
      })}\n`);
      if (
        !nextRequestSummary
        || !providerSafeCompactionText.isProviderSafeText(nextRequestSummary)
        || !providerSafeCompactionText.isProviderSafeText(projectedInvocation)
        || nextRequestSummary !== acceptedSummary
        || /"record_type"\s*:/u.test(nextRequestSummary)
        || nextCurrentUserRegion !== finalInstruction
        || compactedAnchorValues.some((anchor) =>
          !nextRequestSummary.includes(anchor))
        || expectedAnchorValues.some((anchor) => !projectedInvocation.includes(anchor))
      ) {
        throw new Error('LIVE_E2E_COMPACTION_PROJECTED_CONTINUATION_QUALITY_INVALID');
      }

      observationStage = 'passed';
      return {
        scenarioId: this.scenarioId,
        capability: 'agent-compaction-turns',
        status: 'PASSED',
        modelIdentifier,
        effectiveContextWindowTokens,
        compactionRatio: REAL_COMPACTION_RATIO,
        triggerThresholdTokens,
        observedBelowThreshold: true,
        observedAtOrAboveThreshold: true,
        completedCompactionCount: 1,
        successfulToolCount: successfulTools.length,
        recoverableToolFailureCount: failedTools.length,
        orderedToolTracePairsVerified: true,
        continuationTraceAbsent: true,
        exactRetainedArtifactVerified: true,
        summaryAndCurrentUserVerified: true,
        summaryRequestCount: summaryRequests.length,
        summaryModes: requestInspections.map(({ mode }) => mode),
        summaryInvocationIds: summaryInvocationIds as string[],
        summaryModelIdentifiers: summaryModelIdentifiers as string[],
        completionStatuses: completionStatuses as string[],
        summaryOnAgentModelVerified: true,
        summaryRequestFramingVerified: true,
        summarySourceToolTailVerified: true,
        summaryProviderSafeUnicodeVerified: true,
        noCategoryArtifactsVerified: true,
        unicodeShieldSourceImmutableVerified: true,
        summaryPromptSha256,
        qualityEvidence: { snapshotSummary, nextRequestSummary, nextCurrentUserRegion },
        managedSecretResolverUsed: this.scenario.requiredSecretId !== null,
      };
    } catch (error) {
      operationError = error;
      throw error;
    } finally {
      // Runs on post/wait/assertion failure, before termination, deletion or outer safe wrapping.
      // Only this synthetic fixture is observed; arbitrary error text/reasoning is never emitted.
      const capture = invocationCapture as InvocationCaptureExtension | null;
      const safeResponses = (responses: CompleteResponse[]) => responses.map(({ content, usage, completionStatus, completionReason }) =>
        ({ content, usage, completionStatus, completionReason }));
      const observation = {
        event: 'managed_compaction_all_exit', stage: observationStage, completedTurns,
        error: operationError ? describeLiveE2eError(operationError) : null,
        parentRequests: capture?.agentInvocations() ?? [], parentResponses: safeResponses(capture?.agentResponses() ?? []),
        summaryRequests: capture?.summaryInvocations() ?? [],
        summaryResponses: safeResponses(capture?.summaryResponses() ?? []),
        events: events.map(({ eventType, terminalError, payload }) => ({ eventType, terminalError,
          toolName: ['read_file', 'write_file'].includes(String(payload.tool_name)) ? payload.tool_name : null,
          phase: ['requested', 'started', 'completed', 'failed'].includes(String(payload.phase)) ? payload.phase : null })),
      };
      try {
        evidenceObserver?.(observation);
        process.stdout.write(`${JSON.stringify(observation)}\n`);
      } finally {
      unsubscribe();
      if (backend) await backend.terminate().catch(() => undefined);
      await nativeCommandProcessScope.close();
      await workspace.close();
      await fs.rm(ownedRoot, { recursive: true, force: true });
      }
    }
  }

  private async resolveScenarioModelIdentifier(): Promise<string> {
    if (!this.scenario.model) {
      throw new Error('LIVE_E2E_SCENARIO_MODEL_REQUIRED');
    }
    if (this.scenario.providerId !== 'LMSTUDIO') {
      return this.scenario.model;
    }
    await LLMFactory.reloadModels(LLMProvider.LMSTUDIO);
    const matches = (await LLMFactory.listModelsByRuntime(LLMRuntime.LMSTUDIO))
      .filter((model) => model.value === this.scenario.model);
    if (matches.length !== 1) {
      throw new Error('LIVE_E2E_LOCAL_MODEL_UNAVAILABLE');
    }
    return matches[0]!.model_identifier;
  }

  async createLlm(
    modelIdentifier: string,
    configInput?: Record<string, unknown>,
  ) {
    const gemini = await LLMFactory.requiresGeminiRuntimeResolver(modelIdentifier);
    return LLMFactory.createLLM(
      modelIdentifier,
      configInput,
      this.llmResolver,
      gemini ? createGeminiRuntimeResolver() : undefined,
    );
  }

  createAudioClient(modelIdentifier: string) {
    const gemini = AudioClientFactory.requiresGeminiRuntimeResolver(modelIdentifier);
    return AudioClientFactory.createAudioClient(
      modelIdentifier,
      undefined,
      this.audioResolver,
      gemini ? createGeminiRuntimeResolver() : undefined,
    );
  }

  createImageClient(modelIdentifier: string) {
    const gemini = ImageClientFactory.requiresGeminiRuntimeResolver(modelIdentifier);
    return ImageClientFactory.createImageClient(
      modelIdentifier,
      undefined,
      this.imageResolver,
      gemini ? createGeminiRuntimeResolver() : undefined,
    );
  }

  async createApiKeyClaudeClient(home: string) {
    if (this.scenario.operation !== 'claude-api-key') throw new Error('LIVE_E2E_SCENARIO_ACCESS_DENIED');
    const configDir = path.join(home, 'claude-config');
    await fs.mkdir(configDir, { mode: 0o700 });
    const client = new ClaudeSdkClient();
    const provider = await startLiveClaudeProvider({
      home, configDir,
      getKey: () => this.management.resolveForUse({
        kind: 'providerRelay', relayId: 'anthropic', relayCredentialKind: 'apiKey',
      }),
    });
    return { client, env: provider.env, close: provider.stop };
  }

  async search(query: string, numResults: number): Promise<string> {
    if (this.scenarioId !== 'serper.search') throw new Error('LIVE_E2E_SCENARIO_ACCESS_DENIED');
    const apiKey = await this.management.resolveForUse({
      kind: 'search',
      providerId: 'serper',
      credentialSlot: 'apiKey',
    });
    return SearchClientFactory.getInstance().createSearchClient({
      provider: SearchProvider.SERPER,
      apiKey,
    }).search(query, numResults);
  }
}

export class LiveE2eHarness {
  private constructor(
    private readonly detachOwner: () => void,
    private readonly releaseDatabase: () => Promise<void>,
    private readonly serverUrl: string,
    private readonly management: SecretManagementService,
  ) {}

  static async open(): Promise<LiveE2eHarness> {
    const runtimeRoot = runtimeRootFromEnvironment();
    const serverUrl = serverUrlFromEnvironment();
    const owner = process.env.AUTOBYTEUS_TEST_SERVER_OWNER;
    delete process.env.AUTOBYTEUS_TEST_SERVER_OWNER;
    if (!owner) throw new Error('TEST_SERVER_OWNER_REQUIRED');
    const expectedDatabaseTarget = databaseTargetFromEnvironment();
    await resetSecretVaultRuntimeForTests();
    const { runtime, releaseDatabase } = await withoutAmbientTestDatabaseUrls(async () => {
      appConfigProvider.resetForTests();
      const config = appConfigProvider.initialize({ appDataDir: runtimeRoot });
      config.initialize();
      const databaseLocation = config.getOperationalDatabaseLocation();
      if (!databaseTargetsMatch(databaseLocation, expectedDatabaseTarget)) {
        throw new Error('LIVE_E2E_DATABASE_TARGET_MISMATCH');
      }
      const releaseDatabase = await useMigratedTestDatabase(databaseLocation);
      // The same vault source as the run's server: the test vault when selected.
      await initializeLiveServerVault({
        databaseLocation,
        appDataDir: runtimeRoot,
      });
      return { runtime: getSecretVaultRuntime(), releaseDatabase };
    });
    const management = runtime.requireService();
    return new LiveE2eHarness(attachOwnerCredential(serverUrl, owner), releaseDatabase, serverUrl, management);
  }

  async preflight(scenarioId: string): Promise<LiveE2ePreflight> {
    const scenario = liveE2eScenarios[scenarioId];
    if (!scenario) throw new Error(`LIVE_E2E_SCENARIO_UNKNOWN:${scenarioId}`);
    const vault = await executeGraphql<{
      getSecretVaultStatus: {
        health: LiveE2ePreflight['health'];
        instructionCode: string | null;
      };
    }>(this.serverUrl, `
      query VaultStatus {
        getSecretVaultStatus {
          health
          instructionCode
        }
      }
    `);
    if (vault.getSecretVaultStatus.health !== 'READY') {
      return {
        scenarioId,
        health: vault.getSecretVaultStatus.health,
        configured: [],
        missing: [],
        instructionCode: vault.getSecretVaultStatus.instructionCode,
      };
    }
    if (scenario.providerId === 'LMSTUDIO' && scenario.requiredSecretId === null) {
      await LLMFactory.reloadModels(LLMProvider.LMSTUDIO);
      const configured = (await LLMFactory.listModelsByRuntime(LLMRuntime.LMSTUDIO))
        .some((model) => model.value === scenario.model);
      return {
        scenarioId,
        health: configured ? 'READY' : 'UNAVAILABLE',
        configured: configured && scenario.model ? [`local-model.${scenario.model}`] : [],
        missing: [],
        instructionCode: configured ? null : 'LOCAL_MODEL_UNAVAILABLE',
      };
    }
    let configured: boolean;
    if (scenario.geminiMode === 'AI_STUDIO' || scenario.geminiMode === 'VERTEX_EXPRESS') {
      const data = await executeGraphql<{
        getGeminiSetupConfig: {
          aiStudioConfigured: boolean | null;
          vertexExpressConfigured: boolean | null;
        };
      }>(this.serverUrl, `
        query GeminiStatus {
          getGeminiSetupConfig {
            aiStudioConfigured
            vertexExpressConfigured
          }
        }
      `);
      configured = scenario.geminiMode === 'AI_STUDIO'
        ? data.getGeminiSetupConfig.aiStudioConfigured === true
        : data.getGeminiSetupConfig.vertexExpressConfigured === true;
    } else if (scenario.operation === 'search') {
      configured = await this.management.getStatusForConsumer({
        kind: 'search', providerId: 'serper', credentialSlot: 'apiKey',
      }) === 'CONFIGURED';
    } else {
      const data = await executeGraphql<{
        providerCredentialSettings: Array<{
          provider: { id: string };
          apiKeyConfigured: boolean;
        }>;
      }>(this.serverUrl, `
        query ProviderStatus {
          providerCredentialSettings(runtimeKind: "autobyteus") {
            provider { id }
            apiKeyConfigured
          }
        }
      `);
      const provider = data.providerCredentialSettings.find(
        ({ provider: candidate }) => candidate.id === scenario.providerId,
      );
      if (!provider) {
        return {
          scenarioId,
          health: 'UNAVAILABLE',
          configured: [],
          missing: [],
          instructionCode: 'SECRET_PROVIDER_STATUS_UNAVAILABLE',
        };
      }
      configured = provider.apiKeyConfigured;
    }
    if (!scenario.requiredSecretId) {
      throw new Error('LIVE_E2E_REQUIRED_SECRET_ID_MISSING');
    }
    return preflightFromStatus(scenarioId, scenario.requiredSecretId, {
      vaultHealth: 'READY',
      storageState: configured ? 'CONFIGURED' : 'MISSING',
      instructionCode: null,
    });
  }

  async requireScenario(scenarioId: string): Promise<LiveE2eScenarioExecution> {
    const preflight = await this.preflight(scenarioId);
    if (preflight.health !== 'READY') {
      throw new Error(`LIVE_E2E_VAULT_${preflight.health}`);
    }
    if (preflight.missing.length > 0) {
      throw new Error(`LIVE_E2E_DEFINITION_MISSING:${preflight.missing.join(',')}`);
    }
    return new LiveE2eScenarioExecution(
      scenarioId,
      liveE2eScenarios[scenarioId]!,
      this.management,
      this.serverUrl,
    );
  }

  async close(): Promise<void> {
    this.detachOwner();
    await resetSecretVaultRuntimeForTests();
    await this.releaseDatabase();
    appConfigProvider.resetForTests();
  }
}
