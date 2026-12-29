<template>
  <!-- autobyteus-951 (UIS-003): the second half of adding a phone to a VPN the owner runs. The WireGuard code is on the
       VPN's own page; this tab shows only AutoByteus's code, says which step comes next and leads there. -->
  <div id="phone-panel-vpn" :role="titled ? 'region' : 'tabpanel'" :aria-labelledby="titled ? 'phone-vpn-title' : 'phone-tab-vpn'" class="mt-4 rounded-xl border border-slate-200 p-5" :class="titled ? 'max-w-2xl' : ''" data-testid="phone-panel-vpn">
    <h4 v-if="titled" id="phone-vpn-title" class="mb-3 text-base font-semibold leading-6 text-slate-900">{{ name }}</h4>
    <p v-if="!vpn.list && !vpn.failure" class="text-sm text-slate-500" role="status">{{ t('settings.components.settings.phone.panel.loading') }}</p>

    <div v-else-if="!ready || !vpn.list?.server" class="flex flex-col items-start gap-3" data-testid="phone-vpn-not-ready">
      <p class="text-sm text-slate-700" :lang="notReady.lang">{{ notReady.text }}</p>
      <NuxtLink :to="settingsLink" :class="SECONDARY" data-testid="phone-vpn-open">{{ t('phoneVpn.open', { name }) }}</NuxtLink>
    </div>

    <PhoneCodeBlock v-else-if="codeOnScreen" :vpn="{ step: step?.kind === 'app' }" />

    <!-- The VPN's extension is older than AutoByteus: its page cannot add phones yet. -->
    <div v-else-if="step?.kind === 'outdated'" class="flex flex-col items-start gap-3" data-testid="phone-vpn-outdated">
      <p class="text-sm leading-6 text-slate-700">{{ t('phoneVpn.updateFirst', { name }) }}</p>
      <NuxtLink :to="settingsLink" :class="SECONDARY" data-testid="phone-vpn-open">{{ t('phoneVpn.open', { name }) }}</NuxtLink>
    </div>

    <!-- This computer only joined: its phones are added where the VPN runs. -->
    <div v-else-if="step?.kind === 'elsewhere' && !named" class="flex flex-col items-start gap-3">
      <p class="text-sm leading-6 text-slate-700" data-testid="phone-vpn-elsewhere">{{ t('phoneVpn.elsewhere', { server: vpn.list.server.name }) }}</p>
      <button type="button" :class="PRIMARY" :disabled="creating" data-testid="phone-show-qr" @click="showCode">
        <Icon icon="heroicons:qr-code-20-solid" class="h-5 w-5" aria-hidden="true" />{{ showLabel }}
      </button>
    </div>

    <!-- What the phones of this VPN need now: one sentence, and the button that helps with it. -->
    <div v-else class="flex flex-col items-start gap-3" :data-testid="`phone-vpn-${need}`">
      <p class="flex items-start gap-2 text-sm leading-6" :class="need === 'connected' ? 'font-medium text-emerald-700' : 'text-slate-900'" role="status" data-testid="phone-vpn-line">
        <Icon v-if="need === 'connected'" icon="heroicons:check-circle-20-solid" class="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
        <span v-else-if="need !== 'none'" class="mt-[7px] h-2.5 w-2.5 flex-shrink-0 rounded-full" :class="need === 'app' ? 'bg-emerald-500' : 'bg-slate-300'" aria-hidden="true" />
        <span class="min-w-0">{{ line }}</span>
      </p>
      <div class="flex flex-wrap gap-2">
        <button v-if="need === 'app'" type="button" :class="PRIMARY" :disabled="creating" data-testid="phone-show-qr" @click="showCode">
          <Icon icon="heroicons:qr-code-20-solid" class="h-5 w-5" aria-hidden="true" />{{ showLabel }}
        </button>
        <NuxtLink v-else-if="need === 'code'" :to="renewLink" :class="PRIMARY" data-testid="phone-vpn-new-code">{{ t('phoneVpn.newCode') }}</NuxtLink>
        <NuxtLink v-else-if="need === 'none'" :to="addLink" :class="PRIMARY" data-testid="phone-vpn-add">{{ t('phoneVpn.add') }}</NuxtLink>
        <template v-else>
          <!-- A further phone is not on the VPN yet, so its first step is Add another phone, not the code. -->
          <NuxtLink v-if="vpn.list.server.here" :to="addLink" :class="need === 'connected' ? PRIMARY : SECONDARY" data-testid="phone-vpn-another">{{ t('phoneVpn.another') }}</NuxtLink>
          <button v-if="need === 'connected'" type="button" :class="SECONDARY" :disabled="creating" data-testid="phone-show-qr" @click="showCode">{{ showLabel }}</button>
        </template>
      </div>
    </div>
    <p v-if="store.codeError" class="mt-3 text-sm text-red-700" role="alert" data-testid="phone-vpn-error">{{ store.codeError }}</p>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import PhoneCodeBlock from '~/components/settings/phone/PhoneCodeBlock.vue';
import { useLocalization } from '~/composables/useLocalization';
import { useExtensionsStore } from '~/stores/extensionsStore';
import { usePhoneAccessStore } from '~/stores/phoneAccessStore';
import { useVpnPhonesStore } from '~/stores/vpnPhonesStore';
import { extensionMessageTextOf } from '~/types/extensions';
import { vpnPhoneStep } from '~/utils/phoneAccess/vpnPhoneStep';

/**
 * `extensionId`/`name`: the VPN's extension; `press`: "Next: connect AutoByteus" was pressed on its own page and is not
 * taken yet; `titled`: no tab names it (Windows with WSL's NAT), so it carries the name itself.
 */
const props = defineProps<{ extensionId: string; name: string; press: boolean; titled?: boolean }>();
const emit = defineEmits<{ taken: [] }>();
/** Read once: the panel forgets a press that is taken. */
const asked = props.press;

/** How often the node is asked while the tab is open. */
const FOLLOW_EVERY_MS = 2000;
const PRIMARY = 'inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60';
const SECONDARY = 'inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60';

const { t, resolvedLocale } = useLocalization();
const store = usePhoneAccessStore();
const vpn = useVpnPhonesStore();
const extensions = useExtensionsStore();

const settingsLink = computed(() => `/settings?section=extensions&extension=${props.extensionId}`);
/** The VPN's page opens its panel at once: pressing the button here was the wish. */
const addLink = computed(() => `${settingsLink.value}&add=phone`);
const renewLink = computed(() => `${settingsLink.value}&renew=${encodeURIComponent(step.value?.phones[0]?.device ?? '')}`);
const ready = computed(() => store.readiness.vpn.ready);
const codeOnScreen = computed(() => store.codePhase === 'shown' || store.codePhase === 'expired');
const creating = computed(() => store.codePhase === 'creating');
const showLabel = computed(() => (creating.value
  ? t('settings.components.settings.phone.button.creating')
  : store.phoneAccessEnabled ? t('settings.components.settings.phone.button.showQr') : t('settings.components.settings.phone.button.turnOnAndShowQr')));

const step = computed(() => (vpn.list ? vpnPhoneStep(vpn.list) : null));
/** The name of a phone that connected while this tab is open: it is said first, until the tab is opened again. */
const named = ref('');
const need = computed(() => (named.value ? 'connected' : step.value?.kind ?? 'none'));
const namesOf = (names: string[]) => (String(resolvedLocale.value).startsWith('zh')
  ? names.join('、') : new Intl.ListFormat('en').format(names));
const line = computed(() => {
  const names = step.value?.phones.map((phone) => phone.name) ?? [];
  if (need.value === 'app') return t('phoneVpn.waitsForApp');
  if (need.value === 'code') return t('phoneVpn.needOne', { phone: namesOf(names) });
  if (need.value === 'off') return t(names.length > 1 ? 'phoneVpn.offMany' : 'phoneVpn.offOne', { phone: namesOf(names) });
  if (need.value === 'none') return t('phoneVpn.none');
  const connected = named.value ? [named.value] : names;
  return t(connected.length > 1 ? 'phoneVpn.pairedMany' : 'phoneVpn.paired', { phone: namesOf(connected), node: store.nodeName });
});

/** Why no phone can be added now: the network is not set up, or what its extension says; the node's own answer where
 *  the extension reports no problem and only the list of phones fails. */
const notReady = computed(() => {
  const item = extensions.itemOf(props.extensionId);
  const said = item && !item.needsSetup && !(item.ready && vpn.failure) ? extensionMessageTextOf(item, String(resolvedLocale.value ?? 'en')) : null;
  return said?.text ? said : { text: vpn.failure ?? t('phoneVpn.notReady'), lang: undefined };
});

let disposed = false;
let timer: ReturnType<typeof setTimeout> | null = null;
/** The phones connected to this node when last read, to notice the next one; `null` until a read answers. */
let known: Set<string> | null = null;

async function noticeNewPhone(): Promise<void> {
  try {
    await store.refreshDevices(); // also the rows under Connected phones
  } catch {
    return; // the next round reads again
  }
  if (disposed) return;
  const added = known && store.activeDevices.find((device) => device.connectionWay === 'vpn' && !known?.has(device.deviceId));
  known = new Set(store.activeDevices.map((device) => device.deviceId));
  if (!added) return;
  named.value = added.displayName;
  void store.discardCode();
}

/**
 * No phone can be added yet (the VPN's program does not run, or this node is not on the VPN): asks again. The extension's
 * line, and the ways a phone can use once the node is on the VPN, are read anew: it may just be back.
 */
async function recover(): Promise<void> {
  await Promise.all([vpn.refresh(), extensions.refresh()]);
  if (disposed || vpn.failure || !vpn.list?.server) return;
  await store.checkAgain('vpn');
}

async function read(): Promise<void> {
  await vpn.refresh();
  if (!disposed) await noticeNewPhone();
}

async function follow(): Promise<void> {
  if (!ready.value || vpn.failure) return recover();
  await read();
}

function schedule(): void {
  timer = setTimeout(() => { void follow().finally(() => { if (!disposed) schedule(); }); }, FOLLOW_EVERY_MS);
}

/** AutoByteus's code; without Phone access no phone can connect, so the button says that it turns it on. */
async function showCode(): Promise<void> {
  named.value = '';
  await store.showCode();
}

onMounted(async () => {
  await read();
  if (disposed) return;
  // Only a setup that stays takes the press: one shown for a single render, while the panel starts to load, is gone here.
  if (asked) emit('taken');
  schedule();
  // "Next: connect AutoByteus" was the press: the code is there at once, unless Phone access is off.
  if (asked && ready.value && store.phoneAccessEnabled && step.value?.kind === 'app') await showCode();
});
onBeforeUnmount(() => {
  disposed = true;
  if (timer) clearTimeout(timer);
});
</script>
