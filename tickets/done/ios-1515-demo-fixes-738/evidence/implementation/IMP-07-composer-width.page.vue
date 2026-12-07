<!-- autobyteus-738 IMP-07 fixture page (ticket evidence; installed by IMP-07-composer-width-probe.mjs while it runs, never
     committed under pages/): the real composer with a mention, as a desktop run view shows it (no `--composer-font-size`), and
     the same composer under a root that sets `--composer-font-size: 1rem`, as the /mobile root does. Invented data; no node. -->
<template>
  <div style="display: grid; gap: 32px; padding: 32px; max-width: 900px">
    <section data-probe="desktop">
      <h2>Desktop composer</h2>
      <div style="border: 1px solid #cbd5e1; border-radius: 12px">
        <AgentUserInputTextArea :target="desktop" />
      </div>
    </section>
    <section data-probe="mobile-root" style="--composer-font-size: 1rem">
      <h2>Under a root with --composer-font-size: 1rem</h2>
      <div style="border: 1px solid #cbd5e1; border-radius: 12px">
        <AgentUserInputTextArea :target="phone" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import AgentUserInputTextArea from '~/components/agentInput/AgentUserInputTextArea.vue';
import { AgentStatus } from '~/types/agent/AgentStatus';

const contextOf = (runId: string) => reactive({
  requirement: 'Ask @Code Reviewer to check src/export/filters.ts before the release on Thursday.',
  contextFilePaths: [], requestedSkillNames: [],
  requestedMentions: [{ kind: 'agent', definitionId: 'code-reviewer', name: 'Code Reviewer' }],
  submissionPending: false, interruptPending: false,
  config: { agentDefinitionName: 'Research Assistant' },
  state: { runId, currentStatus: AgentStatus.Idle, recoverableBlock: null },
});
const targetOf = (runId: string) => ({ key: runId, context: contextOf(runId) as never, draftOwner: null, access: 'live' as const,
  mentionScope: null, send: async () => undefined });
const desktop = targetOf('ticket-738-desktop');
const phone = targetOf('ticket-738-phone');
if (typeof window !== 'undefined') (window as unknown as { __ticket738Composer: boolean }).__ticket738Composer = true;
</script>
