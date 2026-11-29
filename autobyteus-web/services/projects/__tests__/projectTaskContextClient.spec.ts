import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createProjectTaskContextClient } from '../projectTaskContextClient'
import { ContextFileUploadError } from '~/utils/contextFiles/contextFileUploadFailure'

const { node, transport } = vi.hoisted(() => ({
  node: {bindingRevision: 1, getBoundEndpoints: () => ({rest: 'http://node/rest/'}), waitForBoundBackendReady: vi.fn(async () => true)},
  transport: {fetchWithRemoteAccessCredential: vi.fn(), getActiveRemoteAccessCredential: vi.fn(() => null)},
}))
vi.mock('~/stores/windowNodeContextStore', () => ({useWindowNodeContextStore: () => node}))
vi.mock('~/utils/remoteAccess/authorizedTransport', () => transport)

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})
const file = new File(['x'], 'clip.mp4', {type: 'video/mp4'})

describe('Project Task context client: upload failures', () => {
  beforeEach(() => { vi.resetAllMocks(); node.waitForBoundBackendReady.mockResolvedValue(true) })

  it.each([
    [json(415, {error: {code: 'CONTEXT_FILE_TYPE_UNSUPPORTED', message: 'Unsupported file type: x'}}), {reason: 'unsupported_type'}],
    [json(507, {error: {code: 'CONTEXT_FILE_DISK_FULL', message: 'The node has no free disk space for this file.'}}), {reason: 'disk_full'}],
    [json(400, {error: {code: 'TASK_CONTEXT_INVALID', message: 'Context bytes are incomplete.'}}), {reason: 'other'}],
    [json(404, {error: {code: 'PROJECT_NOT_FOUND', message: 'Project was not found.'}}), {reason: 'other'}],
  ])('turns the upload answer %# into a typed failure (the route group\'s {error} envelope)', async (response, failure) => {
    transport.fetchWithRemoteAccessCredential.mockResolvedValue(response)
    const error = await createProjectTaskContextClient('p').upload('d', file).catch((e) => e)
    expect(error).toBeInstanceOf(ContextFileUploadError)
    expect(error.failure).toEqual(failure)
  })

  it('reports a lost connection as interrupted', async () => {
    transport.fetchWithRemoteAccessCredential.mockRejectedValue(new TypeError('Failed to fetch'))
    const error = await createProjectTaskContextClient('p').upload('d', file).catch((e) => e)
    expect(error.failure).toEqual({reason: 'interrupted'})
  })

  it('keeps the other operations\' error text as before', async () => {
    transport.fetchWithRemoteAccessCredential.mockResolvedValue(json(404, {error: {code: 'TASK_CONTEXT_NOT_FOUND', message: 'Task context was not found.'}}))
    await expect(createProjectTaskContextClient('p').remove('d', 'ctx_a__b.txt')).rejects.toThrow('Task context was not found.')
  })
})
