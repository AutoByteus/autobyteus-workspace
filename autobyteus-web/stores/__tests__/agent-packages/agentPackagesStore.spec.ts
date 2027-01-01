import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { SkillNameConflictError } from '~/utils/skills/skillNames'

const {
  apolloClientMock,
  applicationStoreMock,
  agentDefinitionStoreMock,
  agentTeamDefinitionStoreMock,
} = vi.hoisted(() => ({
  apolloClientMock: {
    query: vi.fn(),
    mutate: vi.fn(),
  },
  applicationStoreMock: {
    invalidateApplications: vi.fn(),
    fetchApplications: vi.fn().mockResolvedValue([]),
  },
  agentDefinitionStoreMock: {
    invalidateAgentDefinitions: vi.fn(),
    reloadAllAgentDefinitions: vi.fn().mockResolvedValue(undefined),
  },
  agentTeamDefinitionStoreMock: {
    invalidateAgentTeamDefinitions: vi.fn(),
    reloadAllAgentTeamDefinitions: vi.fn().mockResolvedValue(undefined),
  },
}))

vi.mock('~/utils/apolloClient', () => ({
  getApolloClient: () => apolloClientMock,
}))

vi.mock('~/graphql/agentPackages', () => ({
  CHECK_AGENT_PACKAGE_UPDATES: {},
  GET_AGENT_PACKAGES: {},
  IMPORT_AGENT_PACKAGE: {},
  RELOAD_AGENT_PACKAGE: {},
  REMOVE_AGENT_PACKAGE: {},
  UPDATE_AGENT_PACKAGE: {},
}))

vi.mock('~/stores/applicationStore', () => ({
  useApplicationStore: () => applicationStoreMock,
}))

vi.mock('~/stores/agentDefinitionStore', () => ({
  useAgentDefinitionStore: () => agentDefinitionStoreMock,
}))

vi.mock('~/stores/agentTeamDefinitionStore', () => ({
  useAgentTeamDefinitionStore: () => agentTeamDefinitionStoreMock,
}))

import { useWindowNodeContextStore } from '../../windowNodeContextStore'
import { useAgentPackagesStore } from '../../agentPackagesStore'

const expectDependentCatalogRefresh = () => {
  expect(applicationStoreMock.invalidateApplications).toHaveBeenCalledOnce()
  expect(agentDefinitionStoreMock.invalidateAgentDefinitions).toHaveBeenCalledOnce()
  expect(agentTeamDefinitionStoreMock.invalidateAgentTeamDefinitions).toHaveBeenCalledOnce()
  expect(applicationStoreMock.fetchApplications).toHaveBeenCalledWith(true)
  expect(agentDefinitionStoreMock.reloadAllAgentDefinitions).toHaveBeenCalledOnce()
  expect(agentTeamDefinitionStoreMock.reloadAllAgentTeamDefinitions).toHaveBeenCalledOnce()
}

describe('agentPackagesStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    applicationStoreMock.fetchApplications.mockResolvedValue([])
    agentDefinitionStoreMock.reloadAllAgentDefinitions.mockResolvedValue(undefined)
    agentTeamDefinitionStoreMock.reloadAllAgentTeamDefinitions.mockResolvedValue(undefined)
  })

  describe('the AutoByteus package on New chat', () => {
    const builtIn = { source: '/node/data' }
    const github = { sourceKind: 'GITHUB_REPOSITORY', source: 'https://github.com/AutoByteus/autobyteus-agents' } as const
    const list = (...entries: { source: string }[]) => ({ data: { agentPackages: [builtIn, ...entries] } })

    it('does not claim absence until the node is ready, then reads once and follows changes', async () => {
      const ready = vi.spyOn(useWindowNodeContextStore(), 'waitForBoundBackendReady')
        .mockResolvedValueOnce(false).mockResolvedValue(true)
      apolloClientMock.query.mockResolvedValueOnce(list()).mockResolvedValueOnce(list(github))
        .mockResolvedValueOnce(list({ source: '/other/package' }))
      const store = useAgentPackagesStore()

      await store.readOnce()
      expect(apolloClientMock.query).not.toHaveBeenCalled()
      expect(store.autobyteusPackageMissing).toBe(false)
      await store.readOnce()
      expect(store.autobyteusPackageMissing).toBe(true)
      await store.readOnce()
      expect(ready).toHaveBeenCalledTimes(2)
      expect(apolloClientMock.query).toHaveBeenCalledOnce()

      await store.reloadIfLoaded()
      expect(store.autobyteusPackageMissing).toBe(false)
      await store.reloadIfLoaded()
      expect(store.autobyteusPackageMissing).toBe(true)
    })

    it('logs a failed read without rejecting and tries again on the next visit', async () => {
      vi.spyOn(useWindowNodeContextStore(), 'waitForBoundBackendReady').mockResolvedValue(true)
      const error = new Error('Node disconnected')
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})
      apolloClientMock.query.mockRejectedValueOnce(error).mockResolvedValueOnce(list())
      const store = useAgentPackagesStore()
      try {
        await store.readOnce()
        expect(log).toHaveBeenCalledWith('Failed to read agent packages:', error)
        expect(store.autobyteusPackageMissing).toBe(false)
      } finally {
        log.mockRestore()
      }
      await store.readOnce()
      expect(store.autobyteusPackageMissing).toBe(true)
    })

    it('keeps the line after a failed import and removes it on success without another read', async () => {
      apolloClientMock.query.mockResolvedValueOnce(list())
      apolloClientMock.mutate.mockRejectedValueOnce(new Error('Import failed'))
        .mockResolvedValueOnce({ data: { importAgentPackage: [builtIn, github] } })
      const store = useAgentPackagesStore()
      await store.fetchAgentPackages()
      await expect(store.importAgentPackage(github)).rejects.toThrow('Import failed')
      expect(store.autobyteusPackageMissing).toBe(true)
      await store.importAgentPackage(github)
      expect(store.autobyteusPackageMissing).toBe(false)
      expect(apolloClientMock.query).toHaveBeenCalledOnce()
    })
  })

  it('refreshes dependent catalogs after a successful package import', async () => {
    apolloClientMock.mutate.mockResolvedValue({
      data: {
        importAgentPackage: [{ packageId: 'pkg-1', displayName: 'Pkg 1' }],
      },
      errors: [],
    })

    const store = useAgentPackagesStore()
    await store.importAgentPackage({
      sourceKind: 'LOCAL_PATH',
      source: '/tmp/pkg-1',
    })

    expect(store.agentPackages).toEqual([{ packageId: 'pkg-1', displayName: 'Pkg 1' }])
    expectDependentCatalogRefresh()
  })

  it('refreshes dependent catalogs after a successful package removal', async () => {
    apolloClientMock.mutate.mockResolvedValue({
      data: {
        removeAgentPackage: [{ packageId: 'built-in:default', displayName: 'Built-in' }],
      },
      errors: [],
    })

    const store = useAgentPackagesStore()
    await store.removeAgentPackage('pkg-2')

    expect(store.agentPackages).toEqual([{ packageId: 'built-in:default', displayName: 'Built-in' }])
    expectDependentCatalogRefresh()
  })

  it('refreshes dependent catalogs after a local package reload', async () => {
    apolloClientMock.mutate.mockResolvedValue({
      data: {
        reloadAgentPackage: [{ packageId: 'pkg-1', displayName: 'Pkg 1 reloaded' }],
      },
      errors: [],
    })

    const store = useAgentPackagesStore()
    await store.reloadAgentPackage('pkg-1')

    expect(store.agentPackages).toEqual([{ packageId: 'pkg-1', displayName: 'Pkg 1 reloaded' }])
    expect(store.isPackageActionLoading('pkg-1')).toBe(false)
    expectDependentCatalogRefresh()
  })

  it('updates package state after checking GitHub updates without refreshing dependent catalogs', async () => {
    apolloClientMock.mutate.mockResolvedValue({
      data: {
        checkAgentPackageUpdates: [{ packageId: 'github:pkg', displayName: 'GitHub Pkg' }],
      },
      errors: [],
    })

    const store = useAgentPackagesStore()
    await store.checkAgentPackageUpdates(['github:pkg'])

    expect(store.agentPackages).toEqual([{ packageId: 'github:pkg', displayName: 'GitHub Pkg' }])
    expect(applicationStoreMock.invalidateApplications).not.toHaveBeenCalled()
    expect(agentDefinitionStoreMock.invalidateAgentDefinitions).not.toHaveBeenCalled()
    expect(agentTeamDefinitionStoreMock.invalidateAgentTeamDefinitions).not.toHaveBeenCalled()
  })

  it('refreshes dependent catalogs after a managed GitHub package update', async () => {
    apolloClientMock.mutate.mockResolvedValue({
      data: {
        updateAgentPackage: [{ packageId: 'github:pkg', displayName: 'GitHub Pkg updated' }],
      },
      errors: [],
    })

    const store = useAgentPackagesStore()
    await store.updateAgentPackage('github:pkg')

    expect(store.agentPackages).toEqual([{ packageId: 'github:pkg', displayName: 'GitHub Pkg updated' }])
    expect(store.isPackageActionLoading('github:pkg')).toBe(false)
    expectDependentCatalogRefresh()
  })

  it.each(['importAgentPackage', 'reloadAgentPackage', 'updateAgentPackage'] as const)(
    '%s turns SKILL_NAME_CONFLICT into a typed error without a store error or catalog refresh (D-19)', async (action) => {
      apolloClientMock.mutate.mockRejectedValue({ message: 'Duplicate skill names: dup', graphQLErrors: [{ message: 'Duplicate skill names: dup', extensions: { code: 'SKILL_NAME_CONFLICT', conflicts: [{ name: 'dup', existingPath: '/skills/dup', incomingPath: '/pkg/agents/a/skills/dup' }] } }] })
      const store = useAgentPackagesStore()

      const error = await (action === 'importAgentPackage'
        ? store.importAgentPackage({ sourceKind: 'LOCAL_PATH', source: '/tmp/pkg' })
        : store[action]('pkg-1')).catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(SkillNameConflictError)
      expect((error as SkillNameConflictError).conflicts).toEqual([{ name: 'dup', existingPath: '/skills/dup', incomingPath: '/pkg/agents/a/skills/dup' }])
      expect(store.error).toBe('')
      expect(applicationStoreMock.invalidateApplications).not.toHaveBeenCalled()
    })
})
