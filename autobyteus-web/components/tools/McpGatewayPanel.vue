<template>
  <section class="flex h-full flex-col" data-testid="mcp-gateway-panel">
    <div class="mx-auto w-full max-w-5xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <header class="flex flex-col gap-2">
        <p class="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">{{ t('tools.components.tools.McpGatewayPanel.external_mcp_gateway') }}</p>
        <h2 class="text-2xl font-semibold tracking-tight text-gray-900">{{ t('tools.components.tools.McpGatewayPanel.connect_external_mcp_clients') }}</h2>
        <p class="max-w-2xl text-sm leading-6 text-gray-600">
          {{ t('tools.components.tools.McpGatewayPanel.configure_external_clients') }}
        </p>
      </header>

      <div class="mt-6 grid gap-4 lg:grid-cols-5">
        <div class="min-w-0 rounded-xl border border-slate-200 bg-slate-50/80 p-4 lg:col-span-3">
          <fieldset class="min-w-0">
            <legend class="mb-2 text-sm font-medium text-gray-700">{{ t('tools.components.tools.McpGatewayPanel.endpoint') }}</legend>
            <ul class="space-y-3">
              <li v-for="(row, index) in endpointRows" :key="row.url" data-testid="mcp-gateway-endpoint-row" :data-reach="row.reach">
                <div class="flex items-center justify-between gap-3">
                  <label class="flex min-w-0 items-center gap-2 text-sm text-gray-600" :class="{ 'cursor-pointer': hasChoice }">
                    <input
                      v-if="hasChoice"
                      type="radio"
                      name="mcp-gateway-address"
                      class="h-4 w-4 flex-shrink-0 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      :value="row.url"
                      :checked="row.url === pickedRow.url"
                      @change="pickedUrl = row.url"
                    >
                    <span :id="`mcp-gateway-address-${index}`">{{ t(row.labelKey) }}</span>
                  </label>
                  <button
                    type="button"
                    class="inline-flex flex-shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors"
                    :class="copiedTarget === `address:${row.url}`
                      ? 'border-green-200 bg-green-50 text-green-700'
                      : 'border-indigo-100 text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50'"
                    :aria-describedby="`mcp-gateway-address-${index}`"
                    data-testid="mcp-gateway-copy-endpoint"
                    @click="copyAddress(row.url)"
                  >
                    <Icon v-if="copiedTarget === `address:${row.url}`" icon="heroicons:check-20-solid" aria-hidden="true" class="h-4 w-4" />
                    <Icon v-else icon="heroicons:document-duplicate-20-solid" aria-hidden="true" class="h-4 w-4" />
                    <span>{{ copiedTarget === `address:${row.url}`
                      ? t('tools.components.tools.McpGatewayPanel.copied')
                      : t('tools.components.tools.McpGatewayPanel.copy') }}</span>
                  </button>
                </div>
                <div
                  class="mt-1 flex min-w-0 flex-wrap rounded-lg border border-gray-200 bg-white px-3 py-2 font-mono text-sm leading-6 text-gray-900 shadow-inner"
                  :title="row.url"
                  data-testid="mcp-gateway-endpoint"
                >
                  <span class="max-w-full flex-shrink-0 break-all">{{ row.shown }}</span>
                  <!-- The certificate's fingerprint: one line, cut, on a line of its own when less than "#cert…" would
                       fit beside the address. Copy and the config always hold all of it. -->
                  <span v-if="row.fingerprintPart" class="min-w-[6ch] flex-1 truncate text-gray-500">{{ row.fingerprintPart }}</span>
                </div>
              </li>
            </ul>
          </fieldset>
          <p v-if="hasChoice" class="mt-3 text-xs leading-5 text-gray-500" data-testid="mcp-gateway-https-note">
            {{ t('tools.components.tools.McpGatewayPanel.https_for_nodes') }}
          </p>
          <p v-if="nodeAddresses?.localNetworkRefused" class="mt-3 text-sm leading-6 text-gray-600" data-testid="mcp-gateway-local-network-refused">
            {{ t('tools.components.tools.McpGatewayPanel.local_network_not_allowed') }}
            <NuxtLink to="/nodes?nodeTab=phoneSetup" class="font-medium text-blue-700 underline">{{ t('tools.components.tools.McpGatewayPanel.allow_in_phone_setup') }}</NuxtLink>
          </p>
        </div>

        <div class="rounded-xl border border-blue-100 bg-blue-50/80 p-4 text-sm text-blue-800 lg:col-span-2" data-testid="mcp-gateway-token">
          <p class="font-semibold">{{ t('tools.components.tools.McpGatewayPanel.gateway_token') }}</p>
          <p class="mt-1 leading-6">{{ t('tools.components.tools.McpGatewayPanel.token_guidance') }}</p>
          <p v-if="tokenError" class="mt-2 text-red-700" role="alert" data-testid="mcp-gateway-token-error">{{ tokenError }}</p>
          <template v-else-if="token">
            <div class="mt-2 rounded-lg border border-blue-200 bg-white px-3 py-2 font-mono text-xs leading-5 text-gray-900" data-testid="mcp-gateway-token-value">
              <span class="break-all">{{ tokenShown ? token.token : maskedToken }}</span>
            </div>
            <div class="mt-2 flex flex-wrap gap-2">
              <button type="button" class="rounded-md border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100" data-testid="mcp-gateway-token-show" @click="tokenShown = !tokenShown">
                {{ tokenShown ? t('tools.components.tools.McpGatewayPanel.hide') : t('tools.components.tools.McpGatewayPanel.show') }}
              </button>
              <button type="button" class="rounded-md border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100" data-testid="mcp-gateway-token-copy" @click="copyToken">
                {{ tokenCopied ? t('tools.components.tools.McpGatewayPanel.copied') : t('tools.components.tools.McpGatewayPanel.copy') }}
              </button>
              <button
                v-if="token.source === 'node'"
                type="button"
                class="rounded-md border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                :disabled="regenerating"
                data-testid="mcp-gateway-token-regenerate"
                @click="regenerateToken"
              >
                {{ t('tools.components.tools.McpGatewayPanel.regenerate') }}
              </button>
            </div>
            <p class="mt-2 text-xs leading-5 text-blue-700">
              {{ token.source === 'environment'
                ? t('tools.components.tools.McpGatewayPanel.token_from_environment')
                : t('tools.components.tools.McpGatewayPanel.regenerate_hint') }}
            </p>
          </template>
        </div>
      </div>

      <div class="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
        <div class="mb-3 flex items-center justify-between gap-3">
          <h3 class="text-sm font-medium text-gray-700">{{ t('tools.components.tools.McpGatewayPanel.example_client_config') }}</h3>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors"
            :class="configCopied
              ? 'border-green-200 bg-green-50 text-green-700'
              : 'border-indigo-100 text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50'"
            data-testid="mcp-gateway-copy-json"
            @click="copyConfigSnippet"
          >
            <Icon v-if="configCopied" icon="heroicons:check-20-solid" aria-hidden="true" class="h-4 w-4" />
            <Icon v-else icon="heroicons:document-duplicate-20-solid" aria-hidden="true" class="h-4 w-4" />
            <span>{{ configCopyLabel }}</span>
          </button>
        </div>
        <pre class="max-h-72 overflow-auto rounded-lg bg-gray-950 p-4 text-xs leading-5 text-gray-100"><code>{{ configSnippet }}</code></pre>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import apiService from '~/services/api';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useLocalization } from '~/composables/useLocalization';
import type { TranslationKey } from '~/localization/runtime/types';

type CopyTarget = `address:${string}` | 'config' | 'token';
/** An https address another AutoByteus node can use, as the node lists them (autobyteus-916). */
type NodeAddress = { reach: 'docker-same-computer' | 'local-network' | 'private-network'; url: string };
type NodeAddressList = { addresses: NodeAddress[]; localNetworkRefused: boolean };
/** A row of the Endpoint card. `url` is what is copied; `shown` and `fingerprintPart` are it, split at `#` for the eye. */
type EndpointRow = { reach: 'window' | NodeAddress['reach']; labelKey: TranslationKey; url: string; shown: string; fingerprintPart: string };
/** The node's MCP gateway token (autobyteus-437 NA-12): every client needs it, this computer included. */
type GatewayToken = { token: string; source: 'environment' | 'node' };

const { t } = useLocalization();
const windowNodeContextStore = useWindowNodeContextStore();

const copiedTarget = ref<CopyTarget | null>(null);
let copyResetTimer: ReturnType<typeof setTimeout> | null = null;

const gatewayUrl = computed(() => {
  if (!windowNodeContextStore.initialized) {
    throw new Error('MCP gateway endpoint requested before window node binding.');
  }
  return `${windowNodeContextStore.nodeBaseUrl.replace(/\/+$/, '')}/mcp/gateway`;
});

const REACH_LABELS: Record<NodeAddress['reach'], TranslationKey> = {
  'docker-same-computer': 'tools.components.tools.McpGatewayPanel.address_docker_same_computer',
  'local-network': 'tools.components.tools.McpGatewayPanel.address_local_network',
  'private-network': 'tools.components.tools.McpGatewayPanel.address_private_network',
};

const nodeAddresses = ref<NodeAddressList | null>(null);
const loadNodeAddresses = async () => {
  try {
    nodeAddresses.value = (await apiService.get<NodeAddressList>('/mcp-gateway/addresses',
      { params: { address: windowNodeContextStore.nodeBaseUrl } })).data;
  } catch {
    // The window's own address and the config work without the list.
  }
};

const toRow = (reach: EndpointRow['reach'], labelKey: TranslationKey, url: string): EndpointRow => {
  const hash = url.indexOf('#');
  return { reach, labelKey, url, shown: hash < 0 ? url : url.slice(0, hash), fingerprintPart: hash < 0 ? '' : url.slice(hash) };
};
/** The window's own address first, then those the node lists for other nodes. */
const endpointRows = computed(() => [
  toRow('window', 'tools.components.tools.McpGatewayPanel.address_this_computer', gatewayUrl.value),
  ...(nodeAddresses.value?.addresses ?? []).map(({ reach, url }) => toRow(reach, REACH_LABELS[reach], url)),
]);
const hasChoice = computed(() => endpointRows.value.length > 1);
const pickedUrl = ref<string | null>(null);
const pickedRow = computed(() => endpointRows.value.find(({ url }) => url === pickedUrl.value) ?? endpointRows.value[0]!);

const configSnippet = computed(() => JSON.stringify({
  mcpServers: {
    autobyteus: {
      type: 'streamable-http',
      url: pickedRow.value.url,
      headers: {
        Authorization: t('tools.components.tools.McpGatewayPanel.bearer_token_placeholder'),
      },
    },
  },
}, null, 2));

const token = ref<GatewayToken | null>(null);
const tokenError = ref<string | null>(null);
const tokenShown = ref(false);
const regenerating = ref(false);
const maskedToken = computed(() => (token.value ? `${token.value.token.slice(0, 5)}${'•'.repeat(24)}` : ''));
const tokenCopied = computed(() => copiedTarget.value === 'token');

const loadToken = async () => {
  try {
    token.value = (await apiService.get<GatewayToken>('/mcp-gateway/token')).data;
    tokenError.value = null;
  } catch {
    tokenError.value = t('tools.components.tools.McpGatewayPanel.token_unavailable');
  }
};

const regenerateToken = async () => {
  regenerating.value = true;
  try {
    token.value = (await apiService.post<GatewayToken>('/mcp-gateway/token/regenerate')).data;
    tokenShown.value = true;
  } catch {
    tokenError.value = t('tools.components.tools.McpGatewayPanel.token_unavailable');
  } finally {
    regenerating.value = false;
  }
};

const copyToken = () => {
  if (token.value) void copyText(token.value.token, 'token');
};

onMounted(() => { void loadToken(); void loadNodeAddresses(); });

const configCopied = computed(() => copiedTarget.value === 'config');
const configCopyLabel = computed(() => configCopied.value
  ? t('tools.components.tools.McpGatewayPanel.copied')
  : t('tools.components.tools.McpGatewayPanel.copy_json'));

const markCopied = (target: CopyTarget) => {
  copiedTarget.value = target;

  if (copyResetTimer) {
    clearTimeout(copyResetTimer);
  }

  copyResetTimer = setTimeout(() => {
    if (copiedTarget.value === target) {
      copiedTarget.value = null;
    }
    copyResetTimer = null;
  }, 2000);
};

const copyText = async (value: string, target: CopyTarget) => {
  try {
    if (!navigator.clipboard?.writeText) {
      throw new Error('Clipboard API is unavailable.');
    }
    await navigator.clipboard.writeText(value);
    markCopied(target);
  } catch (error) {
    console.warn('Failed to copy MCP gateway text:', error);
  }
};

const copyAddress = (url: string) => {
  void copyText(url, `address:${url}`);
};

const copyConfigSnippet = () => {
  void copyText(configSnippet.value, 'config');
};

onBeforeUnmount(() => {
  if (copyResetTimer) {
    clearTimeout(copyResetTimer);
  }
});
</script>
