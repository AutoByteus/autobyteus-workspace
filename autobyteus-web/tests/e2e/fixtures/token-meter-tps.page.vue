<template>
  <main class="min-h-screen bg-slate-100">
    <nav class="flex flex-wrap gap-2 p-3 text-sm">
      <button v-for="action in actions" :key="action" class="rounded border bg-white px-2 py-1" @click="perform(action)">{{ action }}</button>
    </nav>
    <div class="mx-auto h-[1100px] w-full max-w-[440px]" data-preview="panel"><TokenUsageMeterPanel /><pre data-test="probe-state" class="hidden">{{ JSON.stringify(meter.getRunTps(liveRunId || 'run-1')) }}</pre></div>
  </main>
</template>
<script setup lang="ts">
import { AgentStreamingService } from '~/services/agentStreaming/AgentStreamingService';
import TokenUsageMeterPanel from '~/components/workspace/usage/TokenUsageMeterPanel.vue';
import { useTokenUsageMeterStore } from '~/stores/tokenUsageMeterStore';
import { useAgentContextsStore } from '~/stores/agentContextsStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { usageEvent, usageRowAnswer } from '~/test-support/usageFigures';
definePageMeta({ layout: false });
const buildAgentContext = (runId: string, name: string) => {
  const conversation = {
    id: runId,
    messages: [],
    createdAt: '2026-06-25T00:00:00.000Z',
    updatedAt: '2026-06-25T00:00:00.000Z',
    agentDefinitionId: `${name}-definition`,
    agentName: name,
  };
  const state = new AgentRunState(runId, conversation as any);
  state.currentStatus = AgentStatus.Idle;
  return new AgentContext({
    agentDefinitionId: `${name}-definition`,
    agentDefinitionName: name,
    runtimeKind: 'autobyteus',
    llmModelIdentifier: 'gpt-test',
    workspaceId: null,
    workspaceMetadata: null,
    autoExecuteTools: false,
    llmConfig: null,
    isLocked: true,
  } as any, state);
};


const route = useRoute();
const liveRunId = String(route.query.runId || '');
const meter = useTokenUsageMeterStore();
const contexts = useAgentContextsStore();
const selection = useAgentSelectionStore();
const { setPreference } = useLocalization();
contexts.runs.set('run-1', buildAgentContext('run-1', 'Project Task Manager'));
contexts.runs.set('other-run', buildAgentContext('other-run', 'Historical Agent'));
contexts.runs.get('run-1')!.state.currentStatus = AgentStatus.Running;
selection.setRunSelection('run-1', 'agent');
let revision = 0;
const actions = liveRunId ? ['Connect', 'Send', 'Other', 'Live', 'Disconnect'] : ['Generation', 'Tiny', 'EndToEnd', 'Totals', 'Offline', 'Other', 'Host', 'Chinese', 'English'];
let stream: AgentStreamingService | null = null;
onUnmounted(() => stream?.disconnect());
if (liveRunId) {
  contexts.runs.set(liveRunId, buildAgentContext(liveRunId, 'Scripted TPS Agent'));
  contexts.runs.get(liveRunId)!.state.currentStatus = AgentStatus.Running;
  selection.setRunSelection(liveRunId, 'agent');
}
function perform(action: string) {
  if (action === 'Connect') {
    stream = new AgentStreamingService(String(route.query.backend).replace(/^http/, 'ws') + '/ws/agent');
    stream.connect(liveRunId, contexts.runs.get(liveRunId)!); return;
  }
  if (action === 'Send') {
    const id = crypto.randomUUID();
    stream!.sendMessage('TPS_READ:' + String(route.query.file), [], [], { messageId: id, dedupeKey: id }); return;
  }
  if (action === 'Live') { selection.setRunSelection(liveRunId, 'agent'); return; }
  if (action === 'Disconnect') { stream?.disconnect(); return; }

  if (action === 'Chinese' || action === 'English') { void setPreference(action === 'Chinese' ? 'zh-CN' : 'en'); return; }
  if (action === 'Other' || action === 'Host') { selection.setRunSelection(action === 'Other' ? 'other-run' : 'run-1', 'agent'); return; }
  if (action === 'Offline') { contexts.runs.get('run-1')!.state.currentStatus = AgentStatus.Offline; return; }
  // Usage of a call without a speed, on another model than the last speed: the card keeps the speed's model.
  if (action === 'Totals') {
    meter.applyTokenUsageUpdated(usageEvent({ revision: ++revision, runtimeModels: [usageRowAnswer({ modelDisplayName: 'other-model-of-the-run' })] as never }));
    return;
  }
  // AC-006 sequence: a qualifying call (120 tokens/s), a tiny tool call without TPS, then an
  // end-to-end call (90 tokens/s). The server decides each call's TPS; the page only delivers it.
  const model = 'exact-reported-model-with-a-long-identity-for-narrow-panel-checks';
  const outputThroughput = ({
    Generation: { method: 'generation', output_tokens: 2400, duration_ms: 20000, model },
    Tiny: null,
    EndToEnd: { method: 'end_to_end', output_tokens: 900, duration_ms: 10000, model },
  } as const)[action as 'Generation' | 'Tiny' | 'EndToEnd'];
  meter.applyTokenUsageUpdated(usageEvent({ revision: ++revision }, { output_throughput: outputThroughput }));
}
</script>
