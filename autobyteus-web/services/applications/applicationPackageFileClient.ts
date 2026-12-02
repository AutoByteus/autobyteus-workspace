import { deriveNodeEndpoints } from '~/utils/nodeEndpoints'

/**
 * Installs a released application file on a node: `POST <node>/rest/application-package-files?fileName=&replace=` with
 * the file as `application/octet-stream` (design-spec C-4). The desktop attaches the node's owner credential by the
 * request's origin, as for the extensions' actions. The node answers `{ packageId, applicationName, replaced }`, or
 * `{ code, message }` with `APPLICATION_ALREADY_INSTALLED` (409, with `applicationName`), `APPLICATION_BUSY` (409),
 * `APPLICATION_PACKAGE_REFUSED` (400, 413, 500).
 */
export class ApplicationPackageFileError extends Error {
  constructor(
    readonly code: string,
    message: string,
    /** For `APPLICATION_ALREADY_INSTALLED`: the application the file would replace. */
    readonly applicationName: string | null = null,
  ) {
    super(message)
  }
}

export interface InstalledApplicationFile {
  packageId: string
  applicationName: string
  replaced: boolean
}

export const installApplicationPackageFile = async (
  nodeBaseUrl: string,
  file: Blob & { name: string },
  replace: boolean,
): Promise<InstalledApplicationFile> => {
  const query = `fileName=${encodeURIComponent(file.name)}&replace=${replace ? 'true' : 'false'}`
  const url = `${deriveNodeEndpoints(nodeBaseUrl).rest}/application-package-files?${query}`
  let response: Response
  try {
    response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file })
  } catch (cause) {
    throw new ApplicationPackageFileError('NODE_UNREACHABLE', cause instanceof Error ? cause.message : String(cause))
  }
  const body = await response.json().catch(() => null) as
    { code?: string; message?: string; applicationName?: string } & Partial<InstalledApplicationFile> | null
  if (!response.ok) {
    throw new ApplicationPackageFileError(
      body?.code ?? `HTTP_${response.status}`,
      body?.message ?? `The node answered HTTP ${response.status}.`,
      body?.applicationName ?? null,
    )
  }
  return { packageId: body?.packageId ?? '', applicationName: body?.applicationName ?? '', replaced: body?.replaced === true }
}
