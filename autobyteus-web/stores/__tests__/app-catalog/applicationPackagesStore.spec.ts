import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { apolloClientMock, applicationStoreMock, agentDefinitionStoreMock, agentTeamDefinitionStoreMock, fileClientMock, windowNode } = vi.hoisted(() => ({
  apolloClientMock: { query: vi.fn(), mutate: vi.fn() },
  applicationStoreMock: { invalidateApplications: vi.fn(), fetchApplications: vi.fn().mockResolvedValue([]) },
  agentDefinitionStoreMock: { invalidateAgentDefinitions: vi.fn(), reloadAllAgentDefinitions: vi.fn().mockResolvedValue(undefined) },
  agentTeamDefinitionStoreMock: { invalidateAgentTeamDefinitions: vi.fn(), reloadAllAgentTeamDefinitions: vi.fn().mockResolvedValue(undefined) },
  fileClientMock: vi.fn(),
  windowNode: { nodeBaseUrl: 'http://127.0.0.1:29695' },
}))

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => apolloClientMock }))
vi.mock('~/graphql/applicationPackages', () => ({
  GET_APPLICATION_PACKAGES: { name: 'list' },
  IMPORT_APPLICATION_PACKAGE: { name: 'import' },
  RELOAD_APPLICATION_PACKAGE: { name: 'reload' },
  REMOVE_APPLICATION_PACKAGE: { name: 'remove' },
}))
vi.mock('~/stores/applicationStore', () => ({ useApplicationStore: () => applicationStoreMock }))
vi.mock('~/stores/agentDefinitionStore', () => ({ useAgentDefinitionStore: () => agentDefinitionStoreMock }))
vi.mock('~/stores/agentTeamDefinitionStore', () => ({ useAgentTeamDefinitionStore: () => agentTeamDefinitionStoreMock }))
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => windowNode }))
vi.mock('~/services/applications/applicationPackageFileClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('~/services/applications/applicationPackageFileClient')>()),
  installApplicationPackageFile: fileClientMock,
}))

import { ApplicationPackageFileError } from '~/services/applications/applicationPackageFileClient'
import { useApplicationPackagesStore, type ApplicationPackageListItem } from '../../applicationPackagesStore'

const folder: ApplicationPackageListItem = {
  packageId: 'application-local:abc', displayName: 'todo', sourceKind: 'LOCAL_PATH', sourceSummary: '/work/todo', fileName: null,
  applicationCount: 1, isPlatformOwned: false, isRemovable: true,
}
const fromFile: ApplicationPackageListItem = {
  packageId: 'application-file:todo', displayName: 'todo', sourceKind: 'FILE', sourceSummary: null, fileName: 'todo-1.0.0.tar.gz',
  applicationCount: 1, isPlatformOwned: false, isRemovable: true,
}
const refused = { graphQLErrors: [{ extensions: { code: 'NODE_ROUTE_NOT_PERMITTED' } }], message: 'refused' }

describe('applicationPackagesStore (folder and file installs, Reload, Remove)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    applicationStoreMock.fetchApplications.mockResolvedValue([])
    agentDefinitionStoreMock.reloadAllAgentDefinitions.mockResolvedValue(undefined)
    agentTeamDefinitionStoreMock.reloadAllAgentTeamDefinitions.mockResolvedValue(undefined)
  })

  const expectCatalogsRefreshed = () => {
    expect(applicationStoreMock.invalidateApplications).toHaveBeenCalledOnce()
    expect(agentDefinitionStoreMock.invalidateAgentDefinitions).toHaveBeenCalledOnce()
    expect(agentTeamDefinitionStoreMock.invalidateAgentTeamDefinitions).toHaveBeenCalledOnce()
    expect(applicationStoreMock.fetchApplications).toHaveBeenCalledWith(true)
    expect(agentDefinitionStoreMock.reloadAllAgentDefinitions).toHaveBeenCalledOnce()
    expect(agentTeamDefinitionStoreMock.reloadAllAgentTeamDefinitions).toHaveBeenCalledOnce()
  }

  it('reads the packages with their kinds and file names', async () => {
    apolloClientMock.query.mockResolvedValue({ data: { applicationPackages: [folder, fromFile] }, errors: [] })
    const store = useApplicationPackagesStore()
    await store.fetchApplicationPackages()
    expect(store.applicationPackages).toEqual([folder, fromFile])
    expect(apolloClientMock.query).toHaveBeenCalledWith(expect.objectContaining({ fetchPolicy: 'network-only' }))
  })

  it('imports a folder by its path and refreshes the application and definition catalogs', async () => {
    apolloClientMock.mutate.mockResolvedValue({ data: { importApplicationPackage: [folder] }, errors: [] })
    const store = useApplicationPackagesStore()
    await store.importApplicationPackage({ sourceKind: 'LOCAL_PATH', source: '/work/todo' })
    expect(apolloClientMock.mutate).toHaveBeenCalledWith({ mutation: { name: 'import' }, variables: { input: { sourceKind: 'LOCAL_PATH', source: '/work/todo' } } })
    expect(store.applicationPackages).toEqual([folder])
    expectCatalogsRefreshed()
  })

  it('reloads and removes a package, and refreshes the catalogs each time', async () => {
    const store = useApplicationPackagesStore()
    apolloClientMock.mutate.mockResolvedValueOnce({ data: { reloadApplicationPackage: [folder] }, errors: [] })
    await store.reloadApplicationPackage(folder.packageId)
    expect(apolloClientMock.mutate).toHaveBeenLastCalledWith({ mutation: { name: 'reload' }, variables: { packageId: folder.packageId } })
    apolloClientMock.mutate.mockResolvedValueOnce({ data: { removeApplicationPackage: [] }, errors: [] })
    await store.removeApplicationPackage(folder.packageId)
    expect(apolloClientMock.mutate).toHaveBeenLastCalledWith({ mutation: { name: 'remove' }, variables: { packageId: folder.packageId } })
    expect(store.applicationPackages).toEqual([])
    expect(applicationStoreMock.invalidateApplications).toHaveBeenCalledTimes(2)
  })

  it('keeps a failure\'s reason in error and rethrows; clearError clears it', async () => {
    apolloClientMock.mutate.mockRejectedValue(new Error('The package holds more than one application.'))
    const store = useApplicationPackagesStore()
    await expect(store.importApplicationPackage({ sourceKind: 'LOCAL_PATH', source: '/x' })).rejects.toThrow('more than one')
    expect(store.error).toBe('The package holds more than one application.')
    expect(store.loading).toBe(false)
    expect(store.notOwner).toBe(false)
    store.clearError()
    expect(store.error).toBe('')
  })

  it('a refusal for lack of the owner credential is notOwner, not an error; the next answer clears it', async () => {
    apolloClientMock.query.mockRejectedValueOnce(refused)
    const store = useApplicationPackagesStore()
    await expect(store.fetchApplicationPackages()).rejects.toBe(refused)
    expect(store.notOwner).toBe(true)
    expect(store.error).toBe('')
    apolloClientMock.query.mockResolvedValueOnce({ data: { applicationPackages: [] }, errors: [] })
    await store.fetchApplicationPackages()
    expect(store.notOwner).toBe(false)
  })

  describe('installFile (REQ-016)', () => {
    const file = Object.assign(new Blob(['x']), { name: 'todo-1.0.0.tar.gz' })

    it('sends the file to the window\'s node, reads the packages again and refreshes the catalogs', async () => {
      fileClientMock.mockResolvedValue({ packageId: fromFile.packageId, applicationName: 'Todo', replaced: false })
      apolloClientMock.query.mockResolvedValue({ data: { applicationPackages: [fromFile] }, errors: [] })
      const store = useApplicationPackagesStore()
      await expect(store.installFile(file)).resolves.toEqual({ packageId: fromFile.packageId, applicationName: 'Todo', replaced: false })
      expect(fileClientMock).toHaveBeenCalledWith('http://127.0.0.1:29695', file, false)
      expect(store.applicationPackages).toEqual([fromFile])
      expectCatalogsRefreshed()
    })

    it('passes the owner\'s confirmation to replace', async () => {
      fileClientMock.mockResolvedValue({ packageId: fromFile.packageId, applicationName: 'Todo', replaced: true })
      apolloClientMock.query.mockResolvedValue({ data: { applicationPackages: [fromFile] }, errors: [] })
      await useApplicationPackagesStore().installFile(file, true)
      expect(fileClientMock).toHaveBeenCalledWith('http://127.0.0.1:29695', file, true)
    })

    it('rethrows "already installed" without calling it an error, and keeps other refusals as the error', async () => {
      const store = useApplicationPackagesStore()
      fileClientMock.mockRejectedValueOnce(new ApplicationPackageFileError('APPLICATION_ALREADY_INSTALLED', 'Todo is already installed from a file.', 'Todo'))
      await expect(store.installFile(file)).rejects.toMatchObject({ code: 'APPLICATION_ALREADY_INSTALLED', applicationName: 'Todo' })
      expect(store.error).toBe('')
      fileClientMock.mockRejectedValueOnce(new ApplicationPackageFileError('APPLICATION_PACKAGE_REFUSED', 'The download of Todo does not match.'))
      await expect(store.installFile(file)).rejects.toMatchObject({ code: 'APPLICATION_PACKAGE_REFUSED' })
      expect(store.error).toBe('The download of Todo does not match.')
      expect(store.loading).toBe(false)
      expect(applicationStoreMock.invalidateApplications).not.toHaveBeenCalled()
    })

    it('a refusal of the node\'s request gate is notOwner: the codes and statuses it really sends', async () => {
      const store = useApplicationPackagesStore()
      const gate = [
        ['NODE_ROUTE_NOT_PERMITTED', 403], ['NODE_CREDENTIAL_REVOKED', 403], ['NODE_CREDENTIAL_REQUIRED', 401], ['NODE_CREDENTIAL_INVALID', 401],
      ] as const
      for (const [code, status] of gate) {
        store.notOwner = false
        fileClientMock.mockRejectedValueOnce(new ApplicationPackageFileError(code, 'The gate\'s sentence.', null, status))
        await expect(store.installFile(file)).rejects.toBeInstanceOf(ApplicationPackageFileError)
        expect(store.notOwner, code).toBe(true)
        expect(store.error, code).toBe('')
      }
    })

    it('a refusal of the package itself, a busy application and an unreachable node are not notOwner', async () => {
      const store = useApplicationPackagesStore()
      for (const failure of [
        new ApplicationPackageFileError('APPLICATION_PACKAGE_REFUSED', 'The package holds two applications.', null, 400),
        new ApplicationPackageFileError('APPLICATION_BUSY', 'Another action on this application is running.', null, 409),
        new ApplicationPackageFileError('NODE_UNREACHABLE', 'fetch failed'),
      ]) {
        fileClientMock.mockRejectedValueOnce(failure)
        await expect(store.installFile(file)).rejects.toBe(failure)
        expect(store.notOwner, failure.code).toBe(false)
        expect(store.error, failure.code).toBe(failure.message)
      }
    })
  })
})
