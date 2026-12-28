<template>
  <!-- Nodes › Phone Setup (autobyteus-395): connect a phone to the window's node, one tab per way to connect. -->
  <section class="mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" data-testid="phones-panel">
    <div class="px-6 pb-6 pt-6">
      <!-- autobyteus-951: the switch stands beside the title while the card has room for both, else under it on the left. -->
      <div class="phones-head">
        <div class="phones-head-row">
          <div class="min-w-0 max-w-xl flex-1">
            <h3 class="text-lg font-semibold leading-7 text-slate-900">{{ t('settings.components.settings.phone.panel.title') }}</h3>
            <p class="mt-0.5 text-sm leading-6 text-slate-500" data-testid="phones-subtitle">
              {{ subtitle.before }}<span class="font-medium text-slate-700">{{ store.nodeName }}</span>{{ subtitle.after }}
            </p>
          </div>
          <div class="phones-access" data-testid="phone-access">
            <div class="phones-access-switch flex items-center gap-3">
              <span id="phone-access-label" class="text-sm font-medium text-slate-900">{{ t('settings.components.settings.phone.access.label') }}</span>
              <span class="text-sm font-medium" :class="store.phoneAccessEnabled ? 'text-emerald-700' : 'text-slate-500'" data-testid="phone-access-state">
                {{ store.phoneAccessEnabled ? t('settings.components.settings.phone.access.on') : t('settings.components.settings.phone.access.off') }}
              </span>
              <button
                type="button"
                role="switch"
                class="relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-60"
                :class="store.phoneAccessEnabled ? 'bg-emerald-500' : 'bg-slate-300'"
                :aria-checked="store.phoneAccessEnabled"
                aria-labelledby="phone-access-label"
                :disabled="store.isLoading"
                data-testid="phone-access-switch"
                @click="store.setPhoneAccessEnabled(!store.phoneAccessEnabled)"
              >
                <span aria-hidden="true" class="inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform" :class="store.phoneAccessEnabled ? 'translate-x-5' : 'translate-x-0.5'" />
              </button>
            </div>
            <p class="mt-1 text-xs leading-5 text-slate-500" data-testid="phone-access-line">
              {{ store.phoneAccessEnabled ? t('settings.components.settings.phone.access.onLine') : t('settings.components.settings.phone.access.offLine') }}
            </p>
          </div>
        </div>
      </div>

      <p v-if="store.loadError" class="mt-4 text-sm text-red-600" role="alert" data-testid="phones-load-error">{{ store.loadError }}</p>

      <p v-if="store.isLoading" class="mt-5 text-sm text-slate-500" role="status" data-testid="phones-loading">{{ t('settings.components.settings.phone.panel.loading') }}</p>
      <!-- autobyteus-945: under WSL's NAT other devices cannot reach this node, so there are no tabs. A phone on the
           owner's VPN still can: the VPN's setup stands above the card, under its name. -->
      <template v-else-if="store.wslNetworking === 'nat'">
        <VpnPhoneSetup v-if="ownVpn" v-bind="vpnSetup" titled @taken="press = false" />
        <WslNetworkSetupCard :port="store.wslPort" :docker-name="store.kind === 'local_container' ? store.nodeName : undefined" @reload="open" />
      </template>
      <template v-else>
        <p v-if="blockedMessage" class="mt-4 flex max-w-2xl items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm leading-6 text-slate-700" role="status" data-testid="phones-blocked">
          <Icon icon="heroicons:exclamation-triangle-20-solid" class="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-500" aria-hidden="true" />
          {{ blockedMessage }}
        </p>

        <div class="mt-5">
          <div class="inline-flex w-fit max-w-full flex-wrap gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1 md:rounded-full" role="tablist" :aria-label="t('settings.components.settings.phone.tabs.aria')">
            <button
              v-for="way in CONNECTION_WAY_TABS"
              :id="`phone-tab-${way}`"
              :key="way"
              type="button"
              role="tab"
              :aria-selected="store.selectedWay === way"
              :aria-controls="`phone-panel-${way}`"
              :tabindex="store.selectedWay === way ? 0 : -1"
              class="flex max-w-full items-center gap-2 rounded-[1.25rem] px-4 py-2 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              :class="store.selectedWay === way ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
              :data-testid="`phone-tab-${way}`"
              @click="store.selectWay(way)"
              @keydown="onTabKey($event, way)"
            >
              <span class="h-2 w-2 flex-shrink-0 rounded-full" :class="store.readiness[way].ready ? 'bg-emerald-500' : 'bg-slate-300'" aria-hidden="true" />
              <!-- autobyteus-945: a VPN's name can be long; on a narrow window "Recommended" goes under it. -->
              <span class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                {{ way === 'vpn' && ownVpn ? ownVpnName : t(`settings.components.settings.phone.way.${way}`) }}
                <span v-if="recommendedWay === way" class="whitespace-nowrap rounded-full bg-blue-50 px-2 py-0.5 text-[0.6875rem] font-semibold leading-4 text-blue-700" data-testid="phone-recommended">
                  {{ t('settings.components.settings.phone.tabs.recommended') }}
                </span>
              </span>
            </button>
          </div>
        </div>

        <!-- autobyteus-945: with a VPN the owner runs as the node's provider, the VPN tab adds the phone to it. -->
        <VpnPhoneSetup v-if="ownVpn && store.selectedWay === 'vpn'" v-bind="vpnSetup" @taken="press = false" />
        <PhoneWayTab v-else :key="store.selectedWay" :way="store.selectedWay" />
      </template>
    </div>

    <ConnectedPhones />
  </section>
</template>

<script setup lang="ts">
import WslNetworkSetupCard from './WslNetworkSetupCard.vue';
import { Icon } from '@iconify/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ConnectedPhones from '~/components/settings/phone/ConnectedPhones.vue';
import PhoneWayTab from '~/components/settings/phone/PhoneWayTab.vue';
import VpnPhoneSetup from '~/components/settings/phone/VpnPhoneSetup.vue';
import { useExtensionsStore } from '~/stores/extensionsStore';
import { extensionTextOf } from '~/types/extensions';
import { phoneSetupTextKey } from '~/utils/phoneAccess/phoneSetupTextKey';
import { useLocalization } from '~/composables/useLocalization';
import { usePhoneAccessStore } from '~/stores/phoneAccessStore';
import type { ConnectionWay } from '~/types/remoteAccess';
import { CONNECTION_WAY_TABS } from '~/utils/phoneAccess/phoneConnectionWays';

const { t, resolvedLocale } = useLocalization();
const store = usePhoneAccessStore();
const route = useRoute();
const router = useRouter();
/**
 * autobyteus-945, autobyteus-951: "Next: connect AutoByteus" on the VPN's page arrives in the address. One press shows
 * one code: the request is read once and taken out of the address, so this page opened again, or reloaded, does not
 * repeat it. `press` keeps it until a VPN setup that stays takes it (`taken`).
 */
const asked = route?.query.way === 'vpn';
const press = shallowRef(asked);
if (asked) {
  const rest = Object.fromEntries(Object.entries(route.query).filter(([key]) => key !== 'way'));
  void router.replace({ query: rest, hash: route.hash });
}
/** autobyteus-945: the node's provider while it is a VPN the owner runs, and on; its tab carries its name. */
const extensions = useExtensionsStore();
const ownVpn = computed(() => {
  const item = extensions.networkExtension;
  return item?.ownerRun && item.state === 'installed' && item.enabled ? item : null;
});
const ownVpnName = computed(() => (ownVpn.value ? extensionTextOf(ownVpn.value, String(resolvedLocale.value ?? 'en')).name : ''));
/** What the VPN's setup is given, wherever it stands. */
const vpnSetup = computed(() => ({
  extensionId: ownVpn.value?.id ?? '',
  name: ownVpnName.value,
  press: press.value,
}));
const recommendedWay = computed(() => (ownVpn.value && store.readiness.vpn.ready ? 'vpn' : store.recommendedWay));

const NAME_MARK = '⁣';
/** The subtitle around the node's name, so the name can be set in its own weight. */
const subtitle = computed(() => {
  const key = ownVpn.value && store.selectedWay === 'vpn' ? 'phoneVpn.subtitle' : 'settings.components.settings.phone.panel.subtitle';
  const [before = '', after = ''] = t(key, { name: NAME_MARK }).split(NAME_MARK);
  return { before, after };
});

const blockedMessage = computed(() => {
  if (store.blockedReason === 'docker_unpublished') {
    return t('settings.components.settings.phone.blocked.dockerUnpublished', { name: store.nodeName });
  }
  return store.blockedReason === 'no_network'
    ? t(phoneSetupTextKey(store.kind, 'blocked.noNetwork'), { name: store.nodeName })
    : null;
});

/** WAI-ARIA tabs: Left/Right/Home/End move and select. */
function onTabKey(event: KeyboardEvent, way: ConnectionWay): void {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const index = CONNECTION_WAY_TABS.indexOf(way);
  const count = CONNECTION_WAY_TABS.length;
  const next = event.key === 'Home' ? 0
    : event.key === 'End' ? count - 1
      : (index + (event.key === 'ArrowRight' ? 1 : -1) + count) % count;
  const nextWay = CONNECTION_WAY_TABS[next]!;
  store.selectWay(nextWay);
  void nextTick(() => document.getElementById(`phone-tab-${nextWay}`)?.focus());
}

/** Reads the node's provider and the ways: at the start, and again after the WSL card restarted the node. */
async function open(): Promise<void> {
  await Promise.all([store.load(), extensions.refresh()]);
  // The VPN's tab opens first; "Next: connect AutoByteus" on the VPN's own page asks for it too. Without tabs (WSL's NAT) nothing
  // else selects the way a code is made for, so it is selected whether or not the VPN is ready yet.
  if (ownVpn.value && (store.wslNetworking === 'nat' || asked || store.readiness.vpn.ready)) store.selectWay('vpn');
}

onMounted(() => { void open(); });

// Leaving the page discards the shown code (REQ-015).
onBeforeUnmount(() => {
  void store.discardCode();
});
</script>

<style scoped>
.phones-head { container-type: inline-size; }
.phones-head-row { display: flex; flex-direction: column; gap: 0.75rem; }
@container (min-width: 40rem) {
  .phones-head-row { flex-direction: row; align-items: flex-start; justify-content: space-between; column-gap: 2rem; }
  .phones-access { max-width: 20rem; flex-shrink: 0; text-align: right; }
  .phones-access-switch { justify-content: flex-end; }
}
</style>
