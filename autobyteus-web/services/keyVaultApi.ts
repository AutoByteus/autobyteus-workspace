import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { vaultKeyringId, type AccessKeyRecord, type Sharing, type ConnectProblem, type KeyForm, type KeyVaultView, type SecretOwner, type VaultKeyring } from '~/types/keyVault'
import { authorizedFetch } from '~/utils/remoteAccess/authorizedTransport'

export class VaultRefusal extends Error {
  constructor(readonly code: string, readonly field?: string, readonly reason?: ConnectProblem, readonly notice?: string) {
    super(code)
  }
}

/** This instance belongs to one open Settings page. Neither a draft nor a late reply can follow a node switch. */
export function keyVaultApi() {
  const binding = useWindowNodeContextStore()
  const revision = binding.bindingRevision
  const current = () => revision === binding.bindingRevision
  const request = async <T>(path: string, method = 'GET', body?: object): Promise<T> => {
    if (!current()) throw new VaultRefusal('NODE_CHANGED')
    const base = binding.getBoundEndpoints().rest.replace(/\/+$/, '')
    const response = await authorizedFetch(base + '/vault' + path, {
      method,
      cache: 'no-store',
      redirect: 'error',
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    })
    const data = await response.json()
    if (!current()) throw new VaultRefusal('NODE_CHANGED')
    // Never pass a request, a response body or an exception message on to the UI.
    if (!response.ok) throw new VaultRefusal(data.code, data.field, data.reason,
      data.code === 'VAULT_SET_BY_TEST_ADDRESS' ? data.message : undefined)
    return data as T
  }
  const sharing = () => '/sharing?address=' + encodeURIComponent(new URL(binding.getBoundEndpoints().rest).origin)
  const access = '/sharing/access-keys'
  const ring = (id: string) => '/keyrings/' + encodeURIComponent(vaultKeyringId(id))
  const organization = (id: string, organizationId: string) => ring(id) + '/organizations/' + encodeURIComponent(organizationId)
  type Others = { owners: SecretOwner[] }
  return {
    current,
    sharing: () => request<Sharing>(sharing()),
    setSharing: (enabled: boolean) => request<Sharing>(sharing(), 'PUT', { sharing: enabled }),
    createAccessKey: (name: string) => request<{ accessKey: string; record: AccessKeyRecord }>(access, 'POST', { name }),
    renameAccessKey: (id: string, name: string) => request<AccessKeyRecord[]>(access + '/' + encodeURIComponent(id), 'PATCH', { name }),
    revokeAccessKey: (id: string) => request<AccessKeyRecord[]>(access + '/' + encodeURIComponent(id), 'DELETE'),
    connect: (address: string, accessKey: string) => request<KeyVaultView>('/connection', 'PUT', { address, ...(accessKey && { accessKey }) }),
    disconnect: () => request<KeyVaultView>('/connection', 'DELETE'),
    check: () => request<KeyVaultView>('/connection/check', 'POST'),
    read: () => request<KeyVaultView>(''),
    add: (id: string, form: KeyForm) => request<VaultKeyring>(ring(id) + '/organizations', 'POST', form),
    edit: (id: string, organizationId: string, form: KeyForm) => request<VaultKeyring>(organization(id, organizationId), 'PATCH', form),
    use: (id: string, organizationId: string) => request<VaultKeyring>(ring(id) + '/in-use', 'PUT', { organizationId }),
    removeKey: (id: string, organizationId: string) => request<VaultKeyring>(organization(id, organizationId) + '/key', 'DELETE'),
    remove: (id: string, organizationId: string) => request<VaultKeyring>(organization(id, organizationId), 'DELETE'),
    others: () => request<Others>('/others'),
    replace: ({ kind, ownerId }: SecretOwner, field: string, value: string) =>
      request<Others>('/others', 'PUT', { kind, ownerId, field, value }),
  }
}
