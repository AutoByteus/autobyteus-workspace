<template>
  <main data-test="display-size-probe" class="min-h-screen bg-slate-100 p-6 text-slate-900">
    <header class="mx-auto mb-4 max-w-5xl rounded-lg bg-white p-4 shadow-sm">
      <h1 class="text-base font-semibold">Display size: desktop small text (autobyteus-654 M)</h1>
      <p class="mt-1 text-sm text-slate-600" data-test="display-size-preset">{{ presetId }}</p>
    </header>

    <div class="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
      <section data-test="screen-conversation" class="rounded-lg bg-white p-4 shadow-sm">
        <h2 class="mb-3 text-sm font-semibold">Conversation</h2>
        <CompactionStatusRow :activity="compactionDone" />
        <div class="mt-2"><CompactionStatusRow :activity="compactionRunning" /></div>
      </section>

      <section data-test="screen-activity" class="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <h2 class="mb-3 text-sm font-semibold">Activity</h2>
        <ToolActivityItem :activity="toolDone" />
        <ToolActivityItem :activity="toolStopped" />
        <CompactionActivityItem :activity="compactionDone" />
        <SystemInstructionActivityItem :activity="systemInstruction" runtime-kind="autobyteus" />
      </section>

      <section data-test="screen-memory" class="rounded-lg bg-white p-4 shadow-sm">
        <h2 class="mb-3 text-sm font-semibold">Memory</h2>
        <MemoryBadges :memory="{ hasWorkJournal: false, hasRawTraces: true, hasRawArchive: true, latestMemoryAt: null }" />
      </section>

      <section data-test="screen-settings" class="rounded-lg bg-white p-4 shadow-sm">
        <h2 class="mb-3 text-sm font-semibold">Settings: skill sources</h2>
        <ul><SkillSourceRow :source="skillSource" :disabled="false" /></ul>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import CompactionStatusRow from '~/components/workspace/agent/CompactionStatusRow.vue';
import ToolActivityItem from '~/components/progress/ToolActivityItem.vue';
import CompactionActivityItem from '~/components/progress/CompactionActivityItem.vue';
import SystemInstructionActivityItem from '~/components/progress/SystemInstructionActivityItem.vue';
import MemoryBadges from '~/components/memory/MemoryBadges.vue';
import SkillSourceRow from '~/components/skills/SkillSourceRow.vue';
import { useAppFontSizeStore } from '~/stores/appFontSizeStore';
import type { CompactionActivity, SystemInstructionActivity, ToolActivity } from '~/types/activity/RunActivity';
import type { SkillSource } from '~/stores/skillSourcesStore';

// Invented data only.
const at = new Date('2026-11-30T09:00:00.000Z');
const toolDone: ToolActivity = {
  kind: 'tool', activityId: 'call-docs-build-01', invocationId: 'call-docs-build-01', toolName: 'run_bash', type: 'terminal_command',
  status: 'success', arguments: { command: 'pnpm docs:build' }, logs: ['building 42 pages', 'done in 3.1 s'], result: 'ok', error: null, timestamp: at,
};
const toolStopped: ToolActivity = {
  ...toolDone, activityId: 'call-watch-02', invocationId: 'call-watch-02', status: 'interrupted', arguments: { command: 'pnpm dev' },
  logs: [], result: null, error: 'Tool execution interrupted.',
};
const compactionDone: CompactionActivity = {
  kind: 'compaction', activityId: 'compaction-03', timestamp: at, updatedAt: at, phase: 'completed', message: 'Earlier turns were summarized.',
  turnId: 'turn-7', summarizerProvider: 'anthropic', summaryCharCount: 1840, summaryTokenCount: 410, rawTraceCount: 96,
};
const compactionRunning: CompactionActivity = { ...compactionDone, activityId: 'compaction-04', phase: 'started', message: 'Summarizing earlier turns…' };
const systemInstruction: SystemInstructionActivity = {
  kind: 'system_instruction', activityId: 'system-05', timestamp: at, content: 'You are the release helper of the Lighthouse docs site.',
};
const skillSource: SkillSource = {
  sourceId: 'source-06', sourceKind: 'GITHUB_REPOSITORY', path: '/skills/lighthouse', skillCount: 7, isDefault: false,
  github: { repositoryUrl: 'https://github.com/example/lighthouse-skills', defaultBranch: 'main', installedRevision: 'a1b2c3d',
    latestRevision: 'e4f5a6b', latestCheckedAt: '2026-11-30T08:00:00.000Z', status: 'UPDATE_AVAILABLE', lastError: null },
};

const fontSize = useAppFontSizeStore();
const presetId = ref('');
onMounted(() => {
  (window as unknown as { __displaySizeProbe: unknown }).__displaySizeProbe = {
    setPreset: (id: 'default' | 'large' | 'extra-large') => { fontSize.setPreset(id); presetId.value = id; },
  };
});
</script>
