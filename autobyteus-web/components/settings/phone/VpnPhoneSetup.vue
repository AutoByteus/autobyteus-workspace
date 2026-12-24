<template>
  <!-- autobyteus-945 (UC-005, REQ-013): a phone on a VPN the owner runs, with one scan: the WireGuard app scans the code,
       its switch goes on, and AutoByteus connects with one tap when it is opened. "AutoByteus asks for a code?" shows Phone
       Setup's own code instead: never two codes at once. -->
  <div id="phone-panel-vpn" :role="titled ? 'region' : 'tabpanel'" :aria-labelledby="titled ? 'phone-vpn-title' : 'phone-tab-vpn'" class="mt-4 rounded-xl border border-slate-200 p-5" :class="titled ? 'max-w-2xl' : ''" data-testid="phone-panel-vpn">
    <h4 v-if="titled" id="phone-vpn-title" class="mb-3 text-base font-semibold leading-6 text-slate-900">{{ name }}</h4>
    <p v-if="!vpn.list && !vpn.failure" class="text-sm text-slate-500" role="status">{{ t('settings.components.settings.phone.panel.loading') }}</p>

    <div v-else-if="!ready || noAddress || !vpn.list" class="flex flex-col items-start gap-3" data-testid="phone-vpn-not-ready">
      <p class="text-sm text-slate-700" :lang="notReady.lang">{{ notReady.text }}</p>
      <NuxtLink :to="settingsLink" :class="SECONDARY" data-testid="phone-vpn-open">{{ t('phoneVpn.open', { name }) }}</NuxtLink>
    </div>

    <!-- A phone that only needed a new code: AutoByteus on it knows this node already. -->
    <div v-else-if="renewed" class="flex flex-col items-start gap-3" data-testid="phone-vpn-renewed">
      <p :class="DONE" role="status"><Icon icon="heroicons:check-circle-20-solid" class="h-5 w-5 flex-shrink-0" aria-hidden="true" />{{ t('phoneVpn.renewed', { phone: renewingName }) }}</p>
      <NuxtLink :to="settingsLink" :class="SECONDARY" data-testid="phone-vpn-open">{{ t('phoneVpn.open', { name }) }}</NuxtLink>
    </div>

    <div v-else-if="connected" class="flex flex-col items-start gap-3" data-testid="phone-vpn-done">
      <p :class="DONE" role="status"><Icon icon="heroicons:check-circle-20-solid" class="h-5 w-5 flex-shrink-0" aria-hidden="true" />{{ t('phoneVpn.paired', { phone: connected, node: store.nodeName }) }}</p>
      <button type="button" :class="SECONDARY" data-testid="phone-vpn-another" @click="another">{{ t('phoneVpn.another') }}</button>
    </div>

    <!-- The fallback, and a phone that is on the VPN already: Phone Setup's own code, as on the other tabs. -->
    <PhoneCodeBlock v-else-if="codeOnScreen" />

    <!-- This computer only joined: its phones are added where the VPN runs. -->
    <div v-else-if="vpn.list.server && !vpn.list.server.here">
      <p class="text-sm leading-6 text-slate-700" data-testid="phone-vpn-elsewhere">{{ t('phoneVpn.elsewhere', { server: vpn.list.server.name }) }}</p>
      <p class="mt-3 text-sm leading-6 text-slate-700">{{ t('phoneVpn.already', { node: store.nodeName }) }}</p>
      <button type="button" class="mt-3" :class="PRIMARY" :disabled="store.codePhase === 'creating'" data-testid="phone-show-qr" @click="showAppCode">
        <Icon icon="heroicons:qr-code-20-solid" class="h-5 w-5" aria-hidden="true" />{{ showLabel }}
      </button>
    </div>

    <div v-else class="flex flex-col gap-6 sm:flex-row sm:items-start">
      <div v-if="qr" class="relative aspect-square w-[208px] max-w-full flex-shrink-0 rounded-xl border border-slate-200 bg-white p-2.5">
        <img :src="qr" :alt="t('phoneVpn.qrAlt')" class="h-full w-full transition-opacity" :class="onVpn ? 'opacity-10' : ''" data-testid="phone-vpn-qr">
        <Icon v-if="onVpn" icon="heroicons:check-circle-20-solid" class="absolute inset-0 m-auto h-14 w-14 text-emerald-500" aria-hidden="true" />
      </div>
      <div class="min-w-0 flex-1">
        <ol class="space-y-2.5" data-testid="phone-vpn-steps">
          <li v-for="(step, index) in steps" :key="index" class="flex items-start gap-3 text-sm leading-6" :class="onVpn && index < 2 ? 'text-slate-500' : 'text-slate-900'">
            <span class="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold" :class="onVpn && index < 2 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'" aria-hidden="true">
              <Icon v-if="onVpn && index < 2" icon="heroicons:check-20-solid" class="h-4 w-4" /><template v-else>{{ index + 1 }}</template>
            </span>
            <span class="min-w-0" :class="onVpn && index === 2 ? 'font-semibold' : ''">{{ step }}</span>
          </li>
        </ol>
        <template v-if="qr">
          <p class="mt-4 flex items-center gap-2 text-sm text-slate-700" role="status" data-testid="phone-vpn-waiting">
            <span class="h-3.5 w-3.5 flex-shrink-0 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ onVpn ? t('phoneVpn.waitingApp') : t('phoneVpn.waiting') }}
          </p>
          <button v-if="onVpn" type="button" class="mt-3" :class="LINK" data-testid="phone-vpn-app-code" @click="showAppCode">{{ t('phoneVpn.asksForCode') }}</button>
          <template v-else>
            <button type="button" class="mt-3 flex items-center gap-1 rounded text-left text-sm font-medium text-slate-700 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :aria-expanded="troubleOpen" data-testid="phone-vpn-trouble" @click="troubleOpen = !troubleOpen">
              <Icon icon="heroicons:chevron-right-20-solid" class="h-4 w-4 flex-shrink-0 text-slate-400 transition-transform" :class="troubleOpen ? 'rotate-90' : ''" aria-hidden="true" />{{ t('phoneVpn.trouble') }}
            </button>
            <div v-if="troubleOpen" class="pl-5" data-testid="phone-vpn-trouble-list">
              <ul class="mt-1 list-disc space-y-1 pl-4 text-sm leading-6 text-slate-700">
                <li>{{ t('phoneVpn.trouble1') }}</li>
                <li>{{ t('phoneVpn.trouble2') }}</li>
                <li v-if="vpn.list.server">{{ t('phoneVpn.trouble3', { port: String(vpn.list.server.port) }) }}</li>
              </ul>
              <button type="button" class="mt-2" :class="LINK" data-testid="phone-vpn-new-code" @click="showVpnCode">{{ t('phoneVpn.newCode') }}</button>
            </div>
          </template>
        </template>
        <div v-else class="mt-4 flex flex-col items-start gap-3">
          <button type="button" :class="PRIMARY" :disabled="making" data-testid="phone-vpn-show" @click="showVpnCode">
            <Icon icon="heroicons:qr-code-20-solid" class="h-5 w-5" aria-hidden="true" />{{ making ? t('settings.components.settings.phone.button.creating') : showLabel }}
          </button>
          <button v-if="hasPhone && !renewingName" type="button" :class="LINK" data-testid="phone-vpn-app-code" @click="showAppCode">{{ t('phoneVpn.onItAlready') }}</button>
        </div>
      </div>
    </div>
    <p v-if="error || store.codeError" class="mt-3 text-sm text-red-700" role="alert" data-testid="phone-vpn-error">{{ error || store.codeError }}</p>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import PhoneCodeBlock from '~/components/settings/phone/PhoneCodeBlock.vue';
import { useLocalization } from '~/composables/useLocalization';
import { toQrCodeDataUrl } from '~/services/qr/qrCodeDataUrlService';
import { useExtensionsStore } from '~/stores/extensionsStore';
import { usePhoneAccessStore } from '~/stores/phoneAccessStore';
import { useVpnPhonesStore } from '~/stores/vpnPhonesStore';
import { extensionMessageTextOf } from '~/types/extensions';
import { formatPhoneAccessRequestError } from '~/utils/phoneAccessRemoteNode';

/**
 * `extensionId`/`name`: the VPN's extension; `press`: "Add a phone" or "New code" (`renew`, the phone) pressed on its own
 * page and not taken yet; `titled`: no tab names it (Windows with WSL's NAT), so it carries the name itself.
 */
const props = defineProps<{ extensionId: string; name: string; press: { renew: string } | null; titled?: boolean }>();
const emit = defineEmits<{ taken: [] }>();
/** Read once: the panel forgets a press that is taken. */
const asked = props.press !== null;
const renew = props.press?.renew ?? '';

/** How often the node is asked while a code is shown, or while no phone can be added yet. */
const FOLLOW_EVERY_MS = 2000;
const PRIMARY = 'inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60';
const SECONDARY = 'inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const LINK = 'block rounded text-left text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const DONE = 'flex items-center gap-2 text-sm font-medium text-emerald-700';

const { t, resolvedLocale } = useLocalization();
const store = usePhoneAccessStore();
const vpn = useVpnPhonesStore();
const extensions = useExtensionsStore();

const settingsLink = computed(() => `/settings?section=extensions&extension=${props.extensionId}`);
const ready = computed(() => store.readiness.vpn.ready);
const codeOnScreen = computed(() => store.codePhase === 'shown' || store.codePhase === 'expired');

/** The WireGuard code on screen, and the phone it was made for. */
const qr = ref<string | null>(null);
const device = ref<string | null>(null);
const making = ref(false);
const troubleOpen = ref(false);
const noAddress = ref(false);
const error = ref('');
/** The name of the phone that uses this node now. */
const connected = ref('');
/** The phones paired before Phone Setup's own code was shown, to notice the new one. */
let knownPhones: Set<string> | null = null;

const phone = computed(() => vpn.list?.phones.find((entry) => entry.device === device.value) ?? null);
/** The phone that scanned is on the VPN. */
const onVpn = computed(() => Boolean(qr.value && phone.value?.onNetwork));
/** A new code for a phone the node knows (the VPN's address or port changed). */
const renewingName = computed(() => (renew ? vpn.list?.phones.find((entry) => entry.device === renew)?.name ?? '' : ''));
const renewed = computed(() => Boolean(renewingName.value && device.value === renew && phone.value?.onNetwork));
const hasPhone = computed(() => vpn.list?.phones.some((entry) => entry.onNetwork || entry.paired) ?? false);
const steps = computed(() => (renewingName.value
  ? [t('phoneVpn.renew1', { phone: renewingName.value }), t('phoneVpn.renew2')]
  : [t('phoneVpn.step1'), t('phoneVpn.step2'), t('phoneVpn.step3')]));
const showLabel = computed(() => (store.codePhase === 'creating'
  ? t('settings.components.settings.phone.button.creating')
  : store.phoneAccessEnabled ? t('settings.components.settings.phone.button.showQr') : t('settings.components.settings.phone.button.turnOnAndShowQr')));
/** Why no phone can be added now: the address is unknown, the network is not set up, or what its extension says; the
 *  node's own answer where the extension reports no problem and only the list of phones fails. */
const notReady = computed(() => {
  if (noAddress.value) return { text: t('phoneVpn.noAddress'), lang: undefined };
  const item = extensions.itemOf(props.extensionId);
  const line = item && !item.needsSetup && !(item.ready && vpn.failure) ? extensionMessageTextOf(item, String(resolvedLocale.value ?? 'en')) : null;
  return line?.text ? line : { text: vpn.failure ?? t('phoneVpn.notReady'), lang: undefined };
});

let disposed = false;
let timer: ReturnType<typeof setTimeout> | null = null;

function finish(name: string): void {
  connected.value = name;
  qr.value = null;
  device.value = null;
  knownPhones = null;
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

/** Looks for what the phone did, while a code is shown. */
async function follow(): Promise<void> {
  if (!ready.value || vpn.failure) return recover();
  if (!qr.value && store.codePhase !== 'shown') return;
  await vpn.refresh();
  if (disposed) return;
  if (renewingName.value) {
    if (renewed.value) qr.value = null;
    return;
  }
  if (phone.value?.paired) {
    const { name } = phone.value;
    await store.refreshDevices().catch(() => undefined); // its row under Connected phones (VIS-055)
    if (!disposed) finish(name);
    return;
  }
  if (!knownPhones) return;
  await store.refreshDevices().catch(() => undefined);
  const added = store.activeDevices.find((entry) => !knownPhones?.has(entry.deviceId));
  if (added && !disposed) finish(added.displayName);
}

function schedule(): void {
  timer = setTimeout(() => { void follow().finally(() => { if (!disposed) schedule(); }); }, FOLLOW_EVERY_MS);
}

/** A code for the WireGuard app. Without Phone access no phone can connect, so the button says that it turns it on. */
async function showVpnCode(): Promise<void> {
  if (making.value) return;
  making.value = true;
  error.value = '';
  troubleOpen.value = false;
  try {
    if (!store.phoneAccessEnabled) await store.setPhoneAccessEnabled(true);
    await store.discardCode();
    knownPhones = null;
    const code = await vpn.add(renewingName.value ? renew : null);
    if ('refused' in code) {
      qr.value = null;
      noAddress.value = code.refused === 'noAddress';
      await vpn.refresh();
      return;
    }
    const image = await toQrCodeDataUrl(code.qrText);
    qr.value = null;
    device.value = null;
    await vpn.refresh(); // the phone's row as it is with this code
    if (disposed) return;
    device.value = code.device;
    qr.value = image;
  } catch (cause) {
    error.value = formatPhoneAccessRequestError(cause);
  } finally {
    making.value = false;
  }
}

/** Phone Setup's own code: AutoByteus on the phone asked for one, or the phone was on the VPN before. */
async function showAppCode(): Promise<void> {
  qr.value = null;
  await store.refreshDevices().catch(() => undefined);
  knownPhones = new Set(store.activeDevices.map((entry) => entry.deviceId));
  await store.showCode();
}

function another(): void {
  connected.value = '';
  if (vpn.list?.server?.here) void showVpnCode();
}

onMounted(async () => {
  await vpn.refresh();
  if (disposed) return;
  // Only a setup that stays takes the press: one shown for a single render, while the panel starts to load, is gone here.
  if (asked) emit('taken');
  schedule();
  // "Add a phone" on the VPN's own page was the press: the code is there at once, unless Phone access is off.
  if (asked && ready.value && store.phoneAccessEnabled && vpn.list?.server?.here) await showVpnCode();
});
onBeforeUnmount(() => {
  disposed = true;
  if (timer) clearTimeout(timer);
});
</script>
