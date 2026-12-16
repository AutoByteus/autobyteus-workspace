import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LLMRequestAssembler } from '../../../src/agent/llm-request-assembler.js';
import { LLMUserMessage } from '../../../src/llm/user-message.js';
import { MemoryManager } from '../../../src/memory/memory-manager.js';
import { FileMemoryStore } from '../../../src/memory/store/file-store.js';
import { createLmstudioLLM, hasLmstudioConfig } from '../helpers/lmstudio-llm-helper.js';
import { assembleTestRequest } from '../../helpers/assemble-test-request.js';

const runIntegration = hasLmstudioConfig() ? describe : describe.skip;

runIntegration('Memory assembler with LM Studio', () => {
  it('ingests memory around LLM responses', async () => {
    const llm = await createLmstudioLLM();
    if (!llm) {
      return;
    }

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mem-llm-flow-'));
    try {
      const store = new FileMemoryStore(tempDir, 'agent_mem_1');
      const memoryManager = new MemoryManager({ store });

      const turnId = memoryManager.startTurn();
      const userMessage = new LLMUserMessage({ content: "Please respond with the word 'pong'." });
      memoryManager.ingestUserMessage(userMessage, turnId, 'LLMUserMessageReadyEvent', []);

      const assembler = new LLMRequestAssembler(memoryManager, llm.model);
      const request = await assembleTestRequest(assembler, 
        userMessage,
        { turnId, requestId: `${turnId}:llm:1` } as any,
        llm.config.systemMessage,
        [],
      );

      let response;
      try {
        response = await llm.sendMessages(request.outboundMessages);
      } catch (error) {
        console.warn(`LM Studio request failed: ${String(error)}`);
        return;
      } finally {
        await llm.cleanup();
      }

      expect(response.content).toBeTruthy();
      expect(response.content?.toLowerCase()).toContain('pong');

      memoryManager.ingestAssistantResponse(response, turnId, 'LLMCompleteResponseReceivedEvent');

      // One user and one assistant record; a model that reasons also records its reasoning.
      const traceTypes = store.listTurnRawTracesOrdered().map((item) => item.traceType);
      expect(traceTypes.filter((type) => type === 'user')).toHaveLength(1);
      expect(traceTypes.filter((type) => type === 'assistant')).toHaveLength(1);
      expect(traceTypes.every((type) => ['user', 'assistant', 'reasoning'].includes(type))).toBe(true);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
