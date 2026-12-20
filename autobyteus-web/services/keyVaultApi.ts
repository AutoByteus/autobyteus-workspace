import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { vaultKeyringId, type KeyForm, type KeyVaultView, type SecretOwner, type VaultKeyring } from '~/types/keyVault'
import { authorizedFetch } from '~/utils/remoteAccess/authorizedTransport'

export class VaultRefusal extends Error {
  constructor(readonly code: string, readonly field?: string) {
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
    if (!response.ok) throw new VaultRefusal(data.code, data.field)
    return data as T
  }
  const ring = (id: string) => '/keyrings/' + encodeURIComponent(vaultKeyringId(id))
  const key = (id: string, keyId: string) => ring(id) + '/keys/' + encodeURIComponent(keyId)
  type Others = { owners: SecretOwner[] }
  return {
    current,
    read: () => request<KeyVaultView>(''),
    add: (id: string, form: KeyForm) => request<VaultKeyring>(ring(id) + '/keys', 'POST', form),
    edit: (id: string, keyId: string, form: KeyForm) => request<VaultKeyring>(key(id, keyId), 'PATCH', form),
    use: (id: string, keyId: string) => request<VaultKeyring>(ring(id) + '/in-use', 'PUT', { keyId }),
    remove: (id: string, keyId: string) => request<VaultKeyring>(key(id, keyId), 'DELETE'),
    others: () => request<Others>('/others'),
    replace: ({ kind, ownerId }: SecretOwner, field: string, value: string) =>
      request<Others>('/others', 'PUT', { kind, ownerId, field, value }),
  }
}
