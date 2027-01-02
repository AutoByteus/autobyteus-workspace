import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
// From autobyteus-ts source, the same module graph the live harness builds its LLMs from.
import { LLMUserMessage } from '../../../../../autobyteus-ts/src/llm/user-message.js';
import type { ClaudeSdkSessionOpening } from '../../../../src/runtime-management/claude/client/claude-sdk-session-opening.js';
import {
  LiveE2eHarness,
  type LiveE2ePreflight,
} from '../../../../../test-support/live-e2e/live-e2e-harness.js';
import {
  liveE2eScenarios,
  selectedLiveE2eScenarioIds,
} from '../../../../../test-support/live-e2e/live-e2e-scenarios.mjs';
import { LiveE2eEvidenceScanner } from '../../../../../test-support/live-e2e/live-e2e-evidence-scanner.js';
import { assertLiveAudioFileBytes } from '../../../../../test-support/live-e2e/live-e2e-audio-assertions.js';

const enabled = process.env.RUN_REAL_E2E === '1';
const preflightOnly = process.env.AUTOBYTEUS_LIVE_E2E_PREFLIGHT_ONLY === '1';
const run = enabled ? describe : describe.skip;
const selectedScenarioIds = enabled ? selectedLiveE2eScenarioIds() : [];
const scanner = new LiveE2eEvidenceScanner(['synthetic-live-e2e-scan-canary']);

const assertEvidenceClean = (value: unknown): void => {
  scanner.assertEvidenceClean(value);
};

const safeExternalOperation = async <T>(scenarioId: string, operation: () => Promise<T>): Promise<T> => {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof Error && /^LIVE_E2E_[A-Z0-9_]+$/.test(error.message)) {
      throw error;
    }
    throw new Error(`LIVE_E2E_PROVIDER_OPERATION_FAILED:${scenarioId}`);
  }
};

const reportPreflight = (preflight: LiveE2ePreflight): void => {
  const report = {
    scenarioId: preflight.scenarioId,
    health: preflight.health,
    configured: preflight.configured,
    missing: preflight.missing,
    instructionCode: preflight.instructionCode,
  };
  assertEvidenceClean(report);
  process.stdout.write(`${JSON.stringify(report)}\n`);
};

run('value-safe one-database-vault managed-provider capabilities', () => {
  let harness: LiveE2eHarness;

  beforeAll(async () => {
    harness = await LiveE2eHarness.open();
  });

  afterAll(async () => {
    await harness?.close();
  });

  for (const scenarioId of selectedScenarioIds) {
    it(`preflights ${scenarioId} without value output`, async () => {
      const preflight = await harness.preflight(scenarioId);
      reportPreflight(preflight);
      expect(['READY', 'LOCKED', 'UNAVAILABLE', 'CORRUPT', 'INCOMPATIBLE']).toContain(preflight.health);
      if (preflight.health !== 'READY') {
        expect(preflight.configured).toEqual([]);
        expect(preflight.missing).toEqual([]);
        expect(preflight.instructionCode).toMatch(/^(?:SECRET_BACKEND_|LOCAL_MODEL_)/);
      }
    });

    if (preflightOnly) continue;

    const selectedScenario = liveE2eScenarios[scenarioId];
    const scenarioTimeoutMs = selectedScenario?.providerId === 'LMSTUDIO'
      ? 900_000
      : selectedScenario?.operation === 'compaction-agent-flow'
        ? 600_000
        : 180_000;
    it(
      `executes ${scenarioId} through its reviewed product boundary`,
      { timeout: scenarioTimeoutMs },
      async ({ skip }) => {
      const preflight = await harness.preflight(scenarioId);
      if (preflight.health !== 'READY' || preflight.missing.length > 0) {
        const result = {
          scenarioId,
          status: 'SKIPPED_NOT_CONFIGURED',
          health: preflight.health,
          missing: preflight.missing,
          instructionCode: preflight.instructionCode,
        };
        assertEvidenceClean(result);
        process.stdout.write(`${JSON.stringify(result)}\n`);
        skip();
        return;
      }
      const execution = await harness.requireScenario(scenarioId);
      const scenario = execution.scenario;
      await execution.activateGeminiMode();

      if (scenario.operation === 'agent-flow') {
        const result = await safeExternalOperation(
          scenarioId,
          () => execution.executeAgentFlow(assertEvidenceClean),
        );
        assertEvidenceClean(result);
        expect(result).toMatchObject({
          scenarioId,
          capability: 'agent-turn',
          status: 'PASSED',
        });
        expect(result.observedEventCount).toBeGreaterThan(0);
        return;
      }

      if (scenario.operation === 'compaction-agent-flow') {
        const result = await safeExternalOperation(
          scenarioId,
          () => execution.executeCompactionAgentFlow(assertEvidenceClean),
        );
        assertEvidenceClean(result);
        expect(result).toMatchObject({
          scenarioId,
          capability: 'agent-compaction-turns',
          status: 'PASSED',
          compactionRatio: 0.05,
          observedBelowThreshold: true,
          observedAtOrAboveThreshold: true,
          successfulToolCount: 4,
          orderedToolTracePairsVerified: true,
          continuationTraceAbsent: true,
          exactRetainedArtifactVerified: true,
          summaryAndCurrentUserVerified: true,
          summaryOnAgentModelVerified: true,
          summaryRequestFramingVerified: true,
          summarySourceToolTailVerified: true,
          summaryProviderSafeUnicodeVerified: true,
          noCategoryArtifactsVerified: true,
          unicodeShieldSourceImmutableVerified: true,
        });
        expect(result.modelIdentifier).toContain(scenario.model!);
        expect(result.summaryPromptSha256).toMatch(/^[a-f0-9]{64}$/);
        expect(result.managedSecretResolverUsed).toBe(scenario.requiredSecretId !== null);
        expect(result.effectiveContextWindowTokens).toBeGreaterThan(0);
        expect(result.triggerThresholdTokens).toBeGreaterThan(0);
        expect(result.completedCompactionCount).toBe(1);
        expect(result.summaryRequestCount).toBeGreaterThanOrEqual(result.completedCompactionCount);
        expect(result.summaryModes).toHaveLength(result.summaryRequestCount);
        expect(result.summaryInvocationIds).toHaveLength(result.completedCompactionCount);
        expect(result.summaryModelIdentifiers).toHaveLength(result.completedCompactionCount);
        expect(result.completionStatuses).toHaveLength(result.completedCompactionCount);
        expect(result.completionStatuses.every((status) => status === 'complete' || status === 'unknown')).toBe(true);
        expect(result.qualityEvidence.snapshotSummary).toBe(result.qualityEvidence.nextRequestSummary);
        expect(result.recoverableToolFailureCount).toBe(0);
        process.stdout.write(`${JSON.stringify(result)}\n`);
        return;
      }

      if (scenario.operation === 'llm') {
        const llm = await safeExternalOperation(scenarioId, () => execution.createLlm(scenario.model!));
        try {
          const response = await safeExternalOperation(scenarioId, () => llm.sendUserMessage(
            new LLMUserMessage({ content: 'Reply with the single word pong.' }),
          ));
          assertEvidenceClean(response);
          expect(response.content.trim().length).toBeGreaterThan(0);
        } finally {
          await llm.cleanup();
        }
        return;
      }

      if (scenario.operation === 'search') {
        const result = await safeExternalOperation(scenarioId, () => execution.search('AutoByteus', 2));
        assertEvidenceClean(result);
        expect(result.length).toBeGreaterThan(0);
        return;
      }

      if (scenario.operation === 'audio') {
        const client = await safeExternalOperation(scenarioId, async () => execution.createAudioClient(scenario.model!));
        let generatedFile: string | undefined;
        try {
          const result = await safeExternalOperation(scenarioId, () => client.generateSpeech(
            'Hello from the value-safe managed-provider audio test.',
          ));
          assertEvidenceClean(result);
          expect(result.audio_urls.length).toBeGreaterThan(0);
          generatedFile = result.audio_urls[0];
          if (!generatedFile) throw new Error('LIVE_E2E_AUDIO_FILE_MISSING');
          const bytes = await fs.readFile(generatedFile);
          assertLiveAudioFileBytes(bytes, scenario.providerId);
        } finally {
          if (generatedFile && path.dirname(generatedFile) === path.join(os.tmpdir(), 'autobyteus_audio')) {
            await fs.rm(generatedFile, { force: true });
          }
          await client.cleanup();
        }
        return;
      }

      if (scenario.operation === 'image') {
        const client = await safeExternalOperation(scenarioId, async () => execution.createImageClient(scenario.model!));
        try {
          const result = await safeExternalOperation(scenarioId, () => client.generateImage(
            'A simple blue circle centered on a white background.',
          ));
          assertEvidenceClean(result);
          expect(result.image_urls.length).toBeGreaterThan(0);
        } finally {
          await client.cleanup();
        }
        return;
      }

      if (scenario.operation === 'claude-api-key') {
        const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'claude-api-key-real-e2e-'));
        let relay: Awaited<ReturnType<typeof execution.createApiKeyClaudeClient>> | undefined;
        let opening: ClaudeSdkSessionOpening | undefined;
        try {
          const opened = await safeExternalOperation(scenarioId, () => execution.createApiKeyClaudeClient(tempDirectory));
          relay = opened;
          for (const [name, value] of Object.entries(opened.env)) vi.stubEnv(name, value);
          opening = opened.client.beginStreamingSession({ resolveOptions: () => ({ account: null,
            systemPrompt: '',
            sessionBinding: { kind: 'create', sessionId: randomUUID() },
            model: scenario.model!,
            workingDirectory: tempDirectory,
            mcpServers: {},
            allowedTools: [],
          }) });
          const live = opening;
          const session = await safeExternalOperation(scenarioId, () => live.open());
          session.send({
            type: 'user',
            uuid: randomUUID(),
            parent_tool_use_id: null,
            message: { role: 'user', content: [{ type: 'text', text: 'Reply with the single word pong.' }] },
          });
          let observedEvents = 0;
          await safeExternalOperation(scenarioId, async () => {
            for await (const event of session.messages) {
              assertEvidenceClean(event);
              observedEvents += 1;
              if ((event as { type?: unknown }).type === 'result') break;
            }
          });
          expect(observedEvents).toBeGreaterThan(0);
        } finally {
          vi.unstubAllEnvs();
          await opening?.release();
          await relay?.close();
          await fs.rm(tempDirectory, { recursive: true, force: true });
        }
        return;
      }

      throw new Error(`LIVE_E2E_SCENARIO_EXECUTOR_MISSING:${scenarioId}`);
      },
    );
  }
});
