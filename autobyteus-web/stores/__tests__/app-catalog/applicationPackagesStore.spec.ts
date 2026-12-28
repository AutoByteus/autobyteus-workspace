import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { apolloClientMock, applicationStoreMock, agentDefinitionStoreMock, agentTeamDefinitionStoreMock } = vi.hoisted(() => ({
  apolloClientMock: { query: vi.fn(), mutate: vi.fn() },
  applicationStoreMock: { invalidateApplications: vi.fn(), fetchApplications: vi.fn().mockResolvedValue([]) },
  agentDefinitionStoreMock: { invalidateAgentDefinitions: vi.fn(), reloadAllAgentDefinitions: vi.fn().mockResolvedValue(undefined) },
  agentTeamDefinitionStoreMock: { invalidateAgentTeamDefinitions: vi.fn(), reloadAllAgentTeamDefinitions: vi.fn().mockResolvedValue(undefined) },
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
/** A refusal as the Apollo client raises it: the node's sentence, its code and, for a replace, the application. */
const refusalOf = (code: string, message: string, extensions: Record<string, unknown> = {}) =>
  Object.assign(new Error(message), { graphQLErrors: [{ message, extensions: { code, ...extensions } }] })

describe('applicationPackagesStore (installs from a path on the node, Reload, Remove)', () => {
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
    await expect(store.importApplicationPackage({ sourceKind: 'LOCAL_PATH', source: '/work/todo' })).resolves.toBeNull()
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

  describe('a package file at a path (autobyteus-940)', () => {
    const input = { sourceKind: 'LOCAL_PATH' as const, source: '/srv/todo-1.0.0.tar.gz' }

    it('sends the owner\'s answers with the path', async () => {
      apolloClientMock.mutate.mockResolvedValue({ data: { importApplicationPackage: [fromFile] }, errors: [] })
      const answered = { ...input, acceptUncheckedFile: true, replace: true }
      const store = useApplicationPackagesStore()
      await expect(store.importApplicationPackage(answered)).resolves.toBeNull()
      expect(apolloClientMock.mutate).toHaveBeenCalledWith({ mutation: { name: 'import' }, variables: { input: answered } })
      expect(store.applicationPackages).toEqual([fromFile])
      expectCatalogsRefreshed()
    })

    it('resolves to the node\'s question, which is not an error and changes nothing', async () => {
      const store = useApplicationPackagesStore()
      apolloClientMock.mutate.mockRejectedValueOnce(refusalOf('APPLICATION_FILE_NOT_CHECKED', 'todo is not from the list.'))
      await expect(store.importApplicationPackage(input)).resolves.toEqual({ kind: 'unchecked' })
      const application = { packageId: 'application-file:todo', name: 'Todo' }
      apolloClientMock.mutate.mockRejectedValueOnce(refusalOf('APPLICATION_ALREADY_INSTALLED', 'Todo is already installed from a file.', { application }))
      await expect(store.importApplicationPackage(input)).resolves.toEqual({ kind: 'replace', application })
      expect(store.error).toBe('')
      expect(store.loading).toBe(false)
      expect(applicationStoreMock.invalidateApplications).not.toHaveBeenCalled()
    })

    it('keeps every other refusal as the error, one without an application to replace included', async () => {
      const store = useApplicationPackagesStore()
      for (const failure of [
        refusalOf('APPLICATION_ALREADY_INSTALLED', 'This application is already installed.'),
        refusalOf('APPLICATION_PACKAGE_REFUSED', 'There is no file or folder at /srv/todo-1.0.0.tar.gz on this node.'),
        refusalOf('APPLICATION_BUSY', 'Another action on this application is running.'),
      ]) {
        apolloClientMock.mutate.mockRejectedValueOnce(failure)
        await expect(store.importApplicationPackage(input)).rejects.toBe(failure)
        expect(store.error).toBe(failure.message)
        expect(store.notOwner).toBe(false)
      }
    })

    it('a refusal of the node\'s request gate is notOwner', async () => {
      const store = useApplicationPackagesStore()
      for (const failure of [refused, { networkError: { statusCode: 401 }, message: 'Response not successful' }]) {
        store.notOwner = false
        apolloClientMock.mutate.mockRejectedValueOnce(failure)
        await expect(store.importApplicationPackage(input)).rejects.toBe(failure)
        expect(store.notOwner).toBe(true)
        expect(store.error).toBe('')
      }
    })
  })
})
