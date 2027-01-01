<script setup lang="ts">
import { computed, onScopeDispose, ref, watch } from 'vue';
import type { ApplicationClient } from '@autobyteus/application-frontend-sdk';
import { mountAgentChat } from '@autobyteus/application-frontend-sdk/agent-chat';
import type backend from '../backend/index.js';
import type { Brief } from '../backend/brief-store.js';

const { client, name } = defineProps<{ client: ApplicationClient<typeof backend>; name: string }>();
const briefs = ref<Brief[] | null>(null);
const selected = ref(0);
const brief = computed(() => briefs.value?.find((item) => item.id === selected.value));
const topic = ref('');
const busy = ref(false);
const problem = ref('');
const confirmDelete = ref(false);

const refresh = async () => {
  try {
    const items = await client.backend.query('briefs');
    if (!briefs.value) selected.value = items[0]?.id ?? 0;
    briefs.value = items;
  } catch (error) {
    problem.value = error instanceof Error ? error.message : String(error);
  }
};

void refresh();
const subscription = client.notifications.subscribe((message) => {
  if (message.topic === 'briefs.changed') void refresh();
});
onScopeDispose(() => subscription.close());

watch(() => brief.value?.conversationId, (bindingId, _before, onCleanup) => {
  confirmDelete.value = false;
  if (!bindingId) return;
  const chat = mountAgentChat({
    client, agentName: 'Brief Writer', roomFor: document.body,
    conversation: { address: { bindingId, memberAddress: null } },
  });
  chat.open();
  onCleanup(() => chat.dispose());
});

const run = async (command: () => Promise<unknown>) => {
  busy.value = true;
  problem.value = '';
  try {
    await command();
    await refresh();
  } catch (error) {
    problem.value = error instanceof Error ? error.message : String(error);
  } finally {
    busy.value = false;
  }
};

const start = () => run(async () => {
  selected.value = await client.backend.command('startBrief', { topic: topic.value });
  topic.value = '';
});
const approve = (id: number) => run(() => client.backend.command('approveBrief', { id }));
const remove = (id: number) => run(async () => {
  await client.backend.command('deleteBrief', { id });
  selected.value = briefs.value?.find((item) => item.id !== id)?.id ?? 0;
});
</script>

<template>
  <main class="page" :class="{ chatting: brief }">
    <header>
      <h1>{{ name }}</h1>
      <select v-if="briefs?.length" v-model="selected" aria-label="Your briefs" :disabled="busy" @change="problem = ''">
        <option :value="0">+ New brief</option>
        <option v-for="item in briefs" :key="item.id" :value="item.id">{{ item.title || item.topic }}</option>
      </select>
    </header>
    <article v-if="brief">
      <div class="actions">
        <span class="status">{{ brief.status }}</span>
        <button v-if="brief.status === 'draft' && !confirmDelete" :disabled="busy" @click="approve(brief.id)">Approve</button>
        <template v-if="confirmDelete">
          <button class="plain" :disabled="busy" @click="confirmDelete = false">Cancel</button>
          <button class="danger" :disabled="busy" @click="remove(brief.id)">Delete brief and chat</button>
        </template>
        <button v-else class="plain" :disabled="busy" @click="confirmDelete = true">Delete</button>
      </div>
      <h2>{{ brief.title || brief.topic }}</h2>
      <p>{{ brief.body || 'The writer is preparing your brief…' }}</p>
    </article>
    <form v-else-if="briefs" @submit.prevent="start">
      <label for="topic">What should the brief cover?</label>
      <textarea id="topic" v-model="topic" :disabled="busy" placeholder="How can a city garden stay cool in summer?" />
      <button type="submit" :disabled="busy || !topic.trim()">{{ busy ? 'Starting…' : 'Write a brief' }}</button>
    </form>
    <p v-if="problem" role="alert">{{ problem }}</p>
  </main>
</template>
