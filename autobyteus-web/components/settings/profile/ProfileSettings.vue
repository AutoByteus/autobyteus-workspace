<template>
  <!-- Settings → Profile (autobyteus-674 W-4): the person's picture on this node, shown beside their messages. -->
  <section
    class="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    data-testid="settings-profile-panel"
  >
    <div class="space-y-2 border-b border-slate-200 pb-4">
      <p class="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">{{ t('settings.profile.eyebrow') }}</p>
      <h2 class="text-3xl font-semibold text-slate-900">{{ t('settings.profile.title') }}</h2>
      <p class="text-sm text-slate-600">{{ t('settings.profile.description') }}</p>
    </div>

    <div class="mt-6 flex flex-wrap items-center gap-5">
      <PersonAvatar
        class="h-20 w-20 rounded-full border border-sky-200 bg-white"
        icon-class="h-16 w-16 text-sky-600"
        :avatar-url="store.avatarUrl"
        data-testid="settings-profile-preview"
      />
      <div class="space-y-2">
        <input
          ref="picker"
          type="file"
          :accept="ACCEPTED_TYPES.join(',')"
          class="sr-only"
          tabindex="-1"
          :disabled="pending"
          :aria-label="store.avatarUrl ? t('settings.profile.change') : t('settings.profile.upload')"
          data-testid="settings-profile-file-input"
          @change="upload"
        >
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            :disabled="pending"
            data-testid="settings-profile-upload"
            @click="picker?.click()"
          >
            {{ store.avatarUrl ? t('settings.profile.change') : t('settings.profile.upload') }}
          </button>
          <button
            v-if="store.avatarUrl"
            type="button"
            class="rounded-lg px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            :disabled="pending"
            data-testid="settings-profile-remove"
            @click="remove"
          >
            {{ t('settings.profile.remove') }}
          </button>
        </div>
        <p class="text-xs text-slate-500">{{ t('settings.profile.formats') }}</p>
      </div>
    </div>
    <p v-if="pending" class="mt-4 text-sm text-slate-600" role="status">{{ t('settings.profile.saving') }}</p>
    <p v-if="error" class="mt-4 text-sm text-red-700" role="alert" data-testid="settings-profile-error">{{ error }}</p>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import PersonAvatar from '~/components/common/PersonAvatar.vue';
import { useFileUploadStore } from '~/stores/fileUploadStore';
import { usePersonProfileStore } from '~/stores/personProfileStore';
import { useLocalization } from '~/composables/useLocalization';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

const { t } = useLocalization();
const store = usePersonProfileStore();
const uploadStore = useFileUploadStore();
const picker = ref<HTMLInputElement | null>(null);
const pending = ref(false);
const error = ref('');
let disposed = false;
onBeforeUnmount(() => { disposed = true; });
// The section shows what the node keeps now (another window may have changed it).
void store.reload();

const run = async (work: () => Promise<void>): Promise<void> => {
  pending.value = true; error.value = '';
  try {
    await work();
  } catch (cause) {
    console.warn('Your picture could not be saved.', cause);
    if (!disposed) error.value = t('settings.profile.saveFailed');
  } finally {
    if (!disposed) pending.value = false;
  }
};

const upload = async (event: Event): Promise<void> => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || pending.value) return;
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
    error.value = t('settings.profile.invalidType'); return;
  }
  await run(async () => {
    const address = (await uploadStore.uploadFile(file))?.trim();
    if (!address) throw new Error('The upload returned no address.');
    await store.saveAvatar(address);
  });
};

const remove = (): Promise<void> => run(() => store.saveAvatar(null));
</script>
