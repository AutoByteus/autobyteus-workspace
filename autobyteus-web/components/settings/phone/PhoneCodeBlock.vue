<template>
  <!-- The VPN's tab (autobyteus-951, UIS-003): the second step of adding a phone. Step, title, the code on the left, lines
       and help on the right, Close last. -->
  <section v-if="code && vpn" class="flex flex-col items-start gap-3" data-testid="phone-code">
    <div>
      <p v-if="vpn.step" class="text-xs leading-5 text-slate-600" data-testid="phone-vpn-step">{{ t('phoneVpn.step2of2') }}</p>
      <h4 class="text-base font-semibold leading-6 text-slate-900">{{ t('phoneVpn.title') }}</h4>
    </div>

    <template v-if="expired">
      <p class="text-sm text-red-700" role="status" data-testid="phone-qr-expired">{{ t('phoneVpn.codeOver') }}</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" :class="PRIMARY" data-testid="phone-new-code" @click="store.newCode()">{{ t('phoneVpn.newCode') }}</button>
        <button type="button" :class="SECONDARY" data-testid="phone-code-close" @click="store.discardCode()">{{ t('settings.components.settings.phone.code.close') }}</button>
      </div>
    </template>

    <template v-else>
      <div class="flex w-full flex-col gap-5 sm:flex-row sm:items-start">
        <figure class="w-[208px] max-w-full flex-shrink-0 rounded-xl border border-slate-200 bg-white p-3 pb-2.5">
          <div class="aspect-square w-full">
            <img v-if="qrDataUrl" :src="qrDataUrl" :alt="t('settings.components.settings.phone.code.qrAlt')" class="h-full w-full" data-testid="phone-qr-image" />
          </div>
          <figcaption class="mt-2 flex items-center justify-center gap-1.5 text-center text-sm font-semibold text-slate-900" data-testid="phone-code-caption">
            <img src="/autobyteus-icon.svg" alt="" class="h-4 w-4" aria-hidden="true" />{{ t('phoneVpn.scanWith') }}
          </figcaption>
        </figure>
        <div class="flex min-w-0 flex-1 flex-col items-start gap-3">
          <ul class="list-disc space-y-2 pl-4 text-sm leading-6 text-slate-900 marker:text-slate-400" data-testid="phone-vpn-steps">
            <li>{{ t('phoneVpn.open1') }}<small class="block text-[0.8125rem] leading-[1.125rem] text-slate-600">{{ t('phoneVpn.noApp') }}</small></li>
            <li>{{ t('phoneVpn.open2', { node: store.nodeName }) }}</li>
          </ul>
          <p class="inline-flex items-center gap-1.5 text-sm tabular-nums" :class="secondsLeft <= 60 ? 'font-semibold text-amber-700' : 'text-slate-600'" role="timer" data-testid="phone-code-timer">
            <Icon icon="heroicons:clock-20-solid" class="h-4 w-4" aria-hidden="true" />{{ t('settings.components.settings.phone.code.validFor', { time: timeLeft }) }}
          </p>
          <div v-for="fold in folds" :key="fold.id">
            <button type="button" class="-ml-1 flex items-center gap-1 rounded text-left text-sm font-medium text-slate-700 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :aria-expanded="openFold === fold.id" :data-testid="fold.id" @click="openFold = openFold === fold.id ? '' : fold.id">
              <Icon icon="heroicons:chevron-right-20-solid" class="h-4 w-4 flex-shrink-0 text-slate-400 transition-transform" :class="openFold === fold.id ? 'rotate-90' : ''" aria-hidden="true" />{{ fold.title }}
            </button>
            <template v-if="openFold === fold.id">
              <ul v-if="fold.lines.length > 1" class="mt-1.5 list-disc space-y-1 pl-8 text-sm leading-6 text-slate-700 marker:text-slate-400" :data-testid="`${fold.id}-text`">
                <li v-for="line in fold.lines" :key="line">{{ line }}</li>
              </ul>
              <p v-else class="mt-1.5 max-w-md pl-4 text-sm leading-6 text-slate-700" :data-testid="`${fold.id}-text`">{{ fold.lines[0] }}</p>
            </template>
          </div>
        </div>
      </div>
      <button type="button" :class="SECONDARY" data-testid="phone-code-close" @click="store.discardCode()">{{ t('settings.components.settings.phone.code.close') }}</button>
    </template>
  </section>

  <!-- The shown code: QR, how the phone will connect, time left, Close / New code, and About this code (REQ-015). -->
  <div v-else-if="code" class="mt-4 flex flex-col gap-6 first:mt-0 sm:flex-row sm:items-start" data-testid="phone-code">
    <div class="relative h-[208px] w-[208px] flex-shrink-0 rounded-xl border border-slate-200 bg-white p-2.5">
      <img v-if="qrDataUrl" :src="qrDataUrl" :alt="t('settings.components.settings.phone.code.qrAlt')" class="h-full w-full transition-opacity" :class="expired ? 'opacity-10' : ''" data-testid="phone-qr-image" />
      <div v-if="expired" class="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center" data-testid="phone-qr-expired">
        <Icon icon="heroicons:clock-20-solid" class="h-6 w-6 text-slate-400" aria-hidden="true" />
        <p class="text-sm font-semibold text-slate-700">{{ t('settings.components.settings.phone.code.expired') }}</p>
      </div>
    </div>

    <div class="min-w-0 flex-1">
      <p class="flex items-center gap-2 text-base font-semibold leading-6 text-slate-900" data-testid="phone-code-line">
        <span class="h-2.5 w-2.5 flex-shrink-0 rounded-full" :class="code.way === 'local_network' ? 'bg-amber-500' : 'bg-emerald-500'" aria-hidden="true" />
        <span class="min-w-0 break-words">{{ resultLine }}</span>
      </p>
      <p class="mt-1 text-sm leading-6 text-slate-600">{{ t('settings.components.settings.phone.code.scanHint') }}</p>

      <p v-if="!expired" class="mt-3 inline-flex items-center gap-1.5 text-sm tabular-nums" :class="secondsLeft <= 60 ? 'font-semibold text-amber-700' : 'text-slate-600'" role="timer" data-testid="phone-code-timer">
        <Icon icon="heroicons:clock-20-solid" class="h-4 w-4" aria-hidden="true" />
        {{ t('settings.components.settings.phone.code.validFor', { time: timeLeft }) }}
      </p>

      <div class="mt-5 flex flex-wrap items-center gap-2">
        <button
          v-if="expired"
          type="button"
          class="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          data-testid="phone-new-code"
          @click="store.newCode()"
        >
          <Icon icon="heroicons:arrow-path-20-solid" class="h-5 w-5" aria-hidden="true" />
          {{ t('settings.components.settings.phone.code.newCode') }}
        </button>
        <button type="button" class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="phone-code-close" @click="store.discardCode()">
          {{ t('settings.components.settings.phone.code.close') }}
        </button>
      </div>
      <p class="mt-4 text-xs leading-5 text-slate-500" data-testid="phone-code-footnote">{{ t('settings.components.settings.phone.code.footnote') }}</p>
      <div v-if="code.way === 'local_network' && store.wslNetworking === 'mirrored'" class="mt-3 max-w-md" data-testid="phone-firewall-help">
        <p class="text-xs leading-5 text-slate-500">{{ t('windowsNetwork.firewallHelp') }}</p>
        <div class="mt-1 flex items-center gap-2">
          <code class="min-w-0 flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-700" :title="firewallCommand" data-testid="phone-firewall-command">{{ firewallCommand }}</code>
          <button type="button" class="inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="phone-firewall-copy" @click="copyFirewall">
            <Icon :icon="firewallCopied ? 'heroicons:check-20-solid' : 'heroicons:clipboard-document-20-solid'" class="h-3.5 w-3.5" aria-hidden="true" />
            {{ firewallCopied ? t('windowsNetwork.copied') : t('windowsNetwork.copy') }}
          </button>
        </div>
      </div>
      <button type="button" class="mt-1 flex items-center gap-1 rounded-md py-1 text-xs font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :aria-expanded="aboutOpen" data-testid="phone-about-code-toggle" @click="aboutOpen = !aboutOpen">
        <Icon icon="heroicons:chevron-right-20-solid" class="h-3.5 w-3.5 text-slate-400 transition-transform" :class="aboutOpen ? 'rotate-90' : ''" aria-hidden="true" />
        {{ t('settings.components.settings.phone.code.aboutToggle') }}
      </button>
      <p v-if="aboutOpen" class="mt-1 max-w-md text-xs leading-5 text-slate-500" data-testid="phone-about-code">{{ t('settings.components.settings.phone.code.about') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { toQrCodeDataUrl } from '~/services/qr/qrCodeDataUrlService';
import { wslFirewallCommand } from '~/utils/phoneAccess/wslFirewallCommand';
import { usePhoneAccessStore } from '~/stores/phoneAccessStore';

/** `vpn`: the VPN's tab lays the code out as its own step; `step`: a phone waits for this code. */
const props = defineProps<{ vpn?: { step: boolean } }>();
const PRIMARY = 'inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2';
const SECONDARY = 'inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

const { t } = useLocalization();
const store = usePhoneAccessStore();

const openFold = ref('');
const folds = computed(() => (props.vpn ? [
  { id: 'phone-vpn-trouble', title: t('phoneVpn.cantReach', { node: store.nodeName }), lines: [t('phoneVpn.cantReach1'), t('phoneVpn.cantReach2')] },
  { id: 'phone-about-code-toggle', title: t('settings.components.settings.phone.code.aboutToggle'), lines: [t('settings.components.settings.phone.code.about')] },
] : []));

const firewallCommand = computed(() => wslFirewallCommand(store.wslPort));
const firewallCopied = ref(false);
let copiedTimer: ReturnType<typeof setTimeout>;
async function copyFirewall() {
  await navigator.clipboard.writeText(firewallCommand.value);
  firewallCopied.value = true;
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => { firewallCopied.value = false; }, 1800);
}
onBeforeUnmount(() => clearTimeout(copiedTimer));

const code = computed(() => store.code);
const expired = computed(() => store.codePhase === 'expired');
const aboutOpen = ref(false);
const qrDataUrl = ref<string | null>(null);

const resultLine = computed(() => {
  const shown = code.value;
  if (!shown) return '';
  if (shown.typed) return t('settings.components.settings.phone.code.line.typed', { address: shown.address });
  if (shown.way === 'company_address') return t('settings.components.settings.phone.code.line.company_address', { address: shown.address });
  return t(`settings.components.settings.phone.code.line.${shown.way}`);
});

// The timer ticks once a second from the code's own expiry; at 0:00 the store marks it expired (no request).
const secondsLeft = ref(0);
let ticker: ReturnType<typeof setInterval> | null = null;
const stopTicker = (): void => {
  if (ticker) clearInterval(ticker);
  ticker = null;
};
const tick = (): void => {
  const expiresAt = code.value ? Date.parse(code.value.expiresAt) : 0;
  secondsLeft.value = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
  if (secondsLeft.value === 0) {
    stopTicker();
    store.markCodeExpired();
  }
};
const timeLeft = computed(() => `${Math.floor(secondsLeft.value / 60)}:${String(secondsLeft.value % 60).padStart(2, '0')}`);

watch(() => code.value?.sessionId, async () => {
  stopTicker();
  const shown = code.value;
  qrDataUrl.value = shown ? await toQrCodeDataUrl(shown.qrText) : null;
  if (shown && store.codePhase === 'shown') {
    tick();
    ticker = setInterval(tick, 1000);
  }
}, { immediate: true });

onBeforeUnmount(stopTicker);
</script>
