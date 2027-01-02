import { describe, expect, it } from 'vitest'
import type { ProjectTask, TaskRootStatus } from '~/types/project'
import { builtAppState } from '~/utils/appBuilder/builtAppState'
import { appIdeasFor } from '~/utils/appBuilder/appIdeas'
import { resolveApplicationLink, applicationLinkId } from '~/utils/application/applicationLink'
import { withAppNote } from '~/utils/appBuilder/appMessageNote'
import { presentSentUserMessage } from '~/utils/conversation/sentUserMessage'

function part(n: number, status: ProjectTask['status'], runId?: string, worker: TaskRootStatus = 'offline') {
  return { taskKey: 'book-' + n, title: 'Chapter ' + n, status,
    root: runId ? { delegatingRun: { kind: 'agent', runId }, closed: false, status: worker } : null } as ProjectTask
}
const read = (tasks: ProjectTask[] | null, refused = false, working = false) =>
  builtAppState(tasks, refused, new Set(['first', 'second']), () => working)

describe('a project of a built app', () => {
  it('distinguishes no answer, no work and no open work', () => {
    expect(read(null, true).state).toBeNull()
    expect(read([]).state).toBe('new')
    expect(read([part(1, 'DONE'), part(2, 'CANCELLED', 'first', 'idle')]).state).toBe('ready')
    expect(read([part(2, 'TODO')])).toEqual({ runId: null, task: 'Chapter 2', state: 'stopped' })
  })

  it('takes the last numbered open assignment, independently of the title or array order', () => {
    const tasks = [part(10, 'TODO', 'second'), part(2, 'IN_PROGRESS', 'first'), part(11, 'TODO'), part(12, 'DONE', 'first')]
    expect(read(tasks)).toEqual({ runId: 'second', task: 'Chapter 2', state: 'stopped' })
    expect(read([...tasks, part(13, 'TODO', 'other')]).runId).toBeNull()
    expect(read(tasks, true).state).toBe('refused')
    expect(read(tasks, true, true).state).toBe('building')
  })

  it('counts an idle but live team as building unless closed; its part names the line', () => {
    const live = part(20, 'TODO', 'first', 'idle')
    const tasks = [part(3, 'IN_PROGRESS'), live]
    expect(read(tasks, true)).toMatchObject({ state: 'building', task: 'Chapter 20' })
    live.root!.closed = true
    expect(read(tasks).state).toBe('stopped')
    expect((['stopped', 'building', 'refused'] as const).map(state => appIdeasFor({ state })[0]))
      .toEqual(['goOn', 'going', 'repair'])
  })

  it('shows only the request; like names carry distinct exact folders', () => {
    const words = 'Book: add a map.\n\n[App]\n- Name: kept'
    for (const folder of ['/home/Green Book', '/home/红书/[App]']) {
      const text = withAppNote(words, { name: 'Book', folder })
      expect(text.endsWith('- Folder: ' + folder)).toBe(true)
      expect(presentSentUserMessage(text).text).toBe(words)
    }
  })

  it('accepts one segment; matches exact ids before short ids, preferring project candidates', () => {
    expect(applicationLinkId('/applications/a%20b')).toBe('a b')
    for (const href of ['/applications/a/b', '/applications/%FF', '/applications/a?b', 'https://other/applications/a']) {
      expect(applicationLinkId(href)).toBeNull()
    }
    const a = { id: 'one', localApplicationId: 'book', projectFolder: '/book' }
    const b = { ...a, id: 'two' }
    expect(resolveApplicationLink('book', [a, b]).kind).toBe('several')
    expect(resolveApplicationLink('book', [a, { ...b, projectFolder: null }])).toEqual({ kind: 'app', id: 'one' })
    expect(resolveApplicationLink('book', [{ ...a, id: 'book' }, b])).toEqual({ kind: 'app', id: 'book' })
    expect(resolveApplicationLink('book', []).kind).toBe('gone')
  })
})
