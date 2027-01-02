import type { ProjectTask } from '~/types/project'
import { isOpenTaskStatus } from '~/utils/projects/taskStatusPresentation'

export type BuiltAppState = 'building' | 'stopped' | 'new' | 'ready' | 'refused'
const keyOf = (task: ProjectTask) => Number(task.taskKey.split('-').at(-1))

/** Assignment times aren't recorded. The highest numbered open part with a root decides, not
 * the highest whose sender still happens to be in history. */
export function builtAppState(tasks: readonly ProjectTask[] | null, refused: boolean,
  conversations: ReadonlySet<string>, working: (runId: string) => boolean) {
  const open = tasks?.filter(task => isOpenTaskStatus(task.status)).sort((a, b) => keyOf(a) - keyOf(b)) ?? []
  const sender = open.findLast(task => task.root)?.root?.delegatingRun
  const runId = sender?.kind === 'agent' && conversations.has(sender.runId) ? sender.runId : null
  const live = open.find(({ root }) => root && !root.closed && ['running', 'initializing', 'idle'].includes(root.status))
  const part = live ?? open.find(task => task.status === 'IN_PROGRESS') ?? open[0]
  const state: BuiltAppState | null = !tasks ? null
    : live || (runId && working(runId)) ? 'building'
    : refused ? 'refused'
    : part ? 'stopped'
    : tasks.length ? 'ready' : 'new'
  return { state, runId, task: part?.title ?? '' }
}
