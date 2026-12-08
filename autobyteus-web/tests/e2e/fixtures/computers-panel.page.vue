<template>
  <!-- autobyteus-739: the Computers panel at the right panel's width beside two create_computer cards, with invented
       runs. Copied into pages/ by computers-panel-probe.mjs and removed after it. The node's answers (the run's
       computers, the node desktop, the screens) come from the probe's routes. -->
  <main class="min-h-screen bg-slate-100 p-4 text-slate-900 flex gap-4 items-start" data-test="computers-probe">
    <section class="w-[560px] space-y-3" data-test="conversation">
      <div class="flex gap-2 text-sm">
        <button v-for="run in RUNS" :key="run" type="button" :data-test="`select-${run}`" @click="select(run)">{{ run }}</button>
      </div>
      <ToolCallIndicator :presentation="readyCard" />
      <ToolCallIndicator :presentation="runningCard" />
    </section>
    <section data-test="right-panel" class="h-[720px] w-[420px] overflow-hidden rounded border border-gray-200 bg-white">
      <ComputersPanel v-if="ready" />
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import ToolCallIndicator from '~/components/conversation/ToolCallIndicator.vue';
import ComputersPanel from '~/components/workspace/tools/ComputersPanel.vue';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { AgentRunConfig } from '~/types/agent/AgentRunConfig';
import type { Conversation } from '~/types/conversation';
import { buildToolCardPresentation } from '~/utils/toolCardPresentation';

const RUNS = ['probe-run-a', 'probe-run-b', 'probe-run-c', 'probe-run-d'] as const;
const params = new URLSearchParams(window.location.search);
/** The computer the card opens (the probe's real computer). */
const cardComputerId = params.get('card') ?? 'cmp_probe00000';

const makeContext = (runId: string): AgentContext => {
  const config = {
    agentDefinitionId: runId, agentDefinitionName: runId, llmModelIdentifier: 'probe-model', runtimeKind: 'autobyteus',
    workspaceId: null, workspaceMetadata: null, autoExecuteTools: true, llmConfig: null, isLocked: true,
  } as AgentRunConfig;
  const conversation: Conversation = {
    id: runId, messages: [], createdAt: '2026-12-07T10:00:00.000Z', updatedAt: '2026-12-07T10:00:00.000Z', agentDefinitionId: runId,
  };
  const context = new AgentContext(config, new AgentRunState(runId, conversation));
  context.state.currentStatus = AgentStatus.Idle;
  return context;
};

const toolSegment = (status: 'success' | 'executing', result: unknown) => ({
  type: 'tool_call' as const, invocationId: `probe-${status}`, toolName: 'create_computer', arguments: {},
  status, approvalTarget: null, logs: [], result, error: null, rawContent: '',
});
const readyCard = computed(() => buildToolCardPresentation(toolSegment('success', {
  structuredContent: { computerId: cardComputerId, workspaceFolder: '/probe/workspace', sharedFolders: [], node: null },
  content: [{ type: 'text', text: '{}' }],
}) as never));
const runningCard = computed(() => buildToolCardPresentation(toolSegment('executing', null) as never));

const agentContextsStore = useAgentContextsStore();
const selectionStore = useAgentSelectionStore();
const ready = ref(false);
const select = (runId: string) => selectionStore.selectRunWithoutShellNavigation(runId, 'agent');

onMounted(() => {
  for (const runId of RUNS) agentContextsStore.runs.set(runId, makeContext(runId));
  select(params.get('run') ?? RUNS[0]);
  ready.value = true;
  (window as typeof window & { __computersProbe?: Record<string, unknown> }).__computersProbe = { ready: true, select };
});
</script>
