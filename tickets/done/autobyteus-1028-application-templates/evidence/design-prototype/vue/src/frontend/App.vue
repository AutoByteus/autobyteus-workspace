<script setup lang="ts">
import { onScopeDispose, ref, watch } from 'vue';
import type { ApplicationClient } from '@autobyteus/application-frontend-sdk';
import { mountAgentChat } from '@autobyteus/application-frontend-sdk/agent-chat';
import type backend from '../backend/index.js';
import type { Board } from '../backend/index.js';

const props = defineProps<{ client: ApplicationClient<typeof backend>; name: string }>();

const board = ref<Board | null>(null);
const problem = ref<string | null>(null);
const goal = ref('');
const starting = ref(false);

/** Makes a call to the backend, then reads the board again. Shows the reason when it fails. */
const run = async (call?: () => Promise<unknown>) => {
  problem.value = null;
  try {
    await call?.();
    board.value = await props.client.backend.query('board');
  } catch (error) {
    problem.value = error instanceof Error ? error.message : String(error);
  }
};

const start = async () => {
  starting.value = true;
  await run(() => props.client.backend.command('start', { goal: goal.value }));
  starting.value = false;
};

// The backend publishes a notification when the agent or the user changed the tasks.
void run();
const subscription = props.client.notifications.subscribe((message) => {
  if (message.topic === 'tasks.changed') void run();
});
onScopeDispose(() => subscription.close());

watch(() => board.value?.conversationId, (bindingId, _before, onCleanup) => {
  if (!bindingId) return;
  const chat = mountAgentChat({
    client: props.client,
    agentName: 'Planner',
    roomFor: document.body,
    conversation: { address: { bindingId, memberAddress: null } },
  });
  chat.open();
  onCleanup(() => chat.dispose());
});
</script>

<template>
  <main class="page" :class="{ chatting: board?.conversationId }">
    <template v-if="board">
      <header>
        <h1>{{ name }}</h1>
        <button v-if="board.conversationId" type="button" class="plain" @click="run(() => client.backend.command('startOver'))">
          Start over
        </button>
      </header>
      <section v-if="board.conversationId">
        <p v-if="board.tasks.length === 0" class="quiet">Your tasks appear here.</p>
        <ul class="tasks">
          <li v-for="task in board.tasks" :key="task.id">
            <label :class="{ done: task.done }">
              <input
                type="checkbox"
                :checked="task.done"
                @change="run(() => client.backend.command('setDone', { id: task.id, done: !task.done }))"
              />
              {{ task.title }}
            </label>
          </li>
        </ul>
      </section>
      <form v-else class="goal" @submit.prevent="start">
        <label for="goal">What do you want to get done?</label>
        <textarea id="goal" v-model="goal" placeholder="Plan a picnic for eight people on Saturday" />
        <button type="submit" :disabled="starting || !goal.trim()">{{ starting ? 'Starting…' : 'Make a plan' }}</button>
      </form>
    </template>
    <p v-if="problem" class="problem">{{ problem }}</p>
  </main>
</template>
