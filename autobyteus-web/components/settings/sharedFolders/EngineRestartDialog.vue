<template>
  <!-- autobyteus-808 (flow 3.3, DEC-036, DEC-037): Restart the Computer Engine. It names each temporary computer that
       closes (an agent's or an application's) with its conversation; kept computers stop and keep everything. -->
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" data-testid="engine-restart-overlay" @click.self="store.restartAsk = false" @keydown.esc="store.restartAsk = false">
    <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl" role="alertdialog" aria-modal="true" aria-labelledby="engine-restart-title" data-testid="engine-restart-dialog">
      <h3 id="engine-restart-title" class="text-lg font-semibold text-gray-900">{{ t('computers.restartDialog.title') }}</h3>
      <div class="mt-2 space-y-2 text-sm leading-6 text-gray-600">
        <template v-if="closing.length">
          <p>{{ t(closing.length === 1 ? 'computers.restartDialog.closes_one' : 'computers.restartDialog.closes_other', { count: closing.length }) }}</p>
          <ul class="space-y-1 rounded-lg bg-slate-50 px-3 py-2" data-testid="engine-restart-agents">
            <li v-for="computer in closing" :key="computer.computerId" class="text-slate-800">
              <span class="font-medium">{{ computerTitleOf(computer, t) }}</span>
              <template v-if="lineOf(computer)"> · <span class="text-slate-600">{{ lineOf(computer) }}</span></template>
            </li>
          </ul>
          <p>{{ t('computers.restartDialog.lost') }}</p>
        </template>
        <p v-if="keptRunning">{{ t('computers.restartDialog.kept') }}</p>
        <p class="text-slate-500">{{ t('computers.restartDialog.time') }}</p>
      </div>
      <div class="mt-6 flex justify-end gap-2">
        <button ref="cancel" type="button" class="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="engine-restart-cancel" @click="store.restartAsk = false">{{ t('sharedFolders.cancel') }}</button>
        <button type="button" class="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2" data-testid="engine-restart-confirm" @click="store.restartEngine()">{{ t('computers.restartDialog.confirm') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { useApplicationStore } from '~/stores/applicationStore';
import { useManagedComputersStore } from '~/stores/managedComputersStore';
import type { NodeComputer } from '~/utils/computersClient';
import { computerTitleOf } from '~/utils/computerTitle';

const { t } = useLocalization();
const store = useManagedComputersStore();
const applicationStore = useApplicationStore();
const cancel = ref<HTMLButtonElement | null>(null);
const closing = computed(() => store.temporary);
const keptRunning = computed(() => store.kept.some((computer) => computer.state === 'ready' || computer.state === 'starting'));
const lineOf = (computer: NodeComputer) => (computer.owner.kind !== 'run' ? ''
  : computer.owner.application ? t('computers.applicationLine', { application: applicationStore.nameOf(computer.owner.application.applicationId, computer.owner.application.name) })
    : computer.owner.conversation ?? '');
onMounted(() => cancel.value?.focus());
</script>
