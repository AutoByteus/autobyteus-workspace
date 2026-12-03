import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApplicationPackageFileError, installApplicationPackageFile } from '../applicationPackageFileClient'

/** Install from a file reaches the node by one REST call (design-spec C-4): the file as the body, its name and `replace` in the query. */
describe('installApplicationPackageFile', () => {
  afterEach(() => vi.unstubAllGlobals())
  const answer = (status: number, body: unknown) => vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }))
  const file = Object.assign(new Blob(['bytes']), { name: 'todo 1.0.0.tar.gz' })

  it('posts the file as application/octet-stream to the node and returns what was installed', async () => {
    const fetch = answer(200, { packageId: 'application-file:todo', applicationName: 'Todo', replaced: false })
    vi.stubGlobal('fetch', fetch)
    await expect(installApplicationPackageFile('http://127.0.0.1:29695/', file, false))
      .resolves.toEqual({ packageId: 'application-file:todo', applicationName: 'Todo', replaced: false })
    expect(fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:29695/rest/application-package-files?fileName=todo%201.0.0.tar.gz&replace=false',
      { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file },
    )
  })

  it('asks for a replacement only when told to', async () => {
    const fetch = answer(200, { packageId: 'application-file:todo', applicationName: 'Todo', replaced: true })
    vi.stubGlobal('fetch', fetch)
    const installed = await installApplicationPackageFile('http://10.0.0.2:8000', file, true)
    expect(installed.replaced).toBe(true)
    expect(String(fetch.mock.calls[0][0])).toBe('http://10.0.0.2:8000/rest/application-package-files?fileName=todo%201.0.0.tar.gz&replace=true')
  })

  it('throws the node\'s code and message, with the application a 409 would replace', async () => {
    vi.stubGlobal('fetch', answer(409, { code: 'APPLICATION_ALREADY_INSTALLED', message: 'Todo is already installed from a file.', applicationName: 'Todo' }))
    const failure = await installApplicationPackageFile('http://n:1', file, false).catch((error: unknown) => error) as ApplicationPackageFileError
    expect(failure).toBeInstanceOf(ApplicationPackageFileError)
    expect(failure).toMatchObject({ code: 'APPLICATION_ALREADY_INSTALLED', message: 'Todo is already installed from a file.', applicationName: 'Todo' })

    vi.stubGlobal('fetch', answer(400, { code: 'APPLICATION_PACKAGE_REFUSED', message: 'The package holds an entry it may not have: ../x.' }))
    await expect(installApplicationPackageFile('http://n:1', file, false))
      .rejects.toMatchObject({ code: 'APPLICATION_PACKAGE_REFUSED', applicationName: null })
  })

  it('keeps the HTTP status, and reads the code of the node\'s request gate from its body', async () => {
    vi.stubGlobal('fetch', answer(403, { error: 'NODE_ROUTE_NOT_PERMITTED', code: 'NODE_ROUTE_NOT_PERMITTED', message: 'This credential may not do that.' }))
    await expect(installApplicationPackageFile('http://n:1', file, false))
      .rejects.toMatchObject({ code: 'NODE_ROUTE_NOT_PERMITTED', status: 403, message: 'This credential may not do that.' })
    vi.stubGlobal('fetch', answer(400, { code: 'APPLICATION_PACKAGE_REFUSED', message: 'The package holds two applications.' }))
    await expect(installApplicationPackageFile('http://n:1', file, false)).rejects.toMatchObject({ status: 400 })
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('fetch failed') }))
    await expect(installApplicationPackageFile('http://n:1', file, false)).rejects.toMatchObject({ code: 'NODE_UNREACHABLE', status: null })
  })

  it('names an answer without a body by its HTTP status, and an unreachable node by NODE_UNREACHABLE', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('Forbidden', { status: 403 })))
    await expect(installApplicationPackageFile('http://n:1', file, false)).rejects.toMatchObject({ code: 'HTTP_403', message: 'The node answered HTTP 403.' })
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('fetch failed') }))
    await expect(installApplicationPackageFile('http://n:1', file, false)).rejects.toMatchObject({ code: 'NODE_UNREACHABLE', message: 'fetch failed' })
  })
})
