import { authorizedFetch } from '~/utils/remoteAccess/authorizedTransport'

export const readErrorMessage = async (response: Response): Promise<string> => {
  const payload = await response.json().catch(() => null) as { detail?: string; message?: string } | null
  return payload?.detail || payload?.message || `Request failed with status ${response.status}.`
}

/** One authorized JSON request to the node's REST API (`restBaseUrl` is the bound endpoint); throws the server's `detail`. */
export const fetchApplicationJson = async <T>(
  restBaseUrl: string,
  path: string,
  init?: RequestInit,
): Promise<T> => {
  const response = await authorizedFetch(`${restBaseUrl.replace(/\/+$/, '')}${path}`, init)
  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }
  return await response.json() as T
}
