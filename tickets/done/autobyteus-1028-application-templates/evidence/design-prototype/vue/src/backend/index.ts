import { randomUUID } from 'node:crypto';
import {
  buildEffectiveAgentRunLaunch,
  defineApplication,
  type ApplicationHandlerContext,
} from '@autobyteus/application-backend-sdk';
import { createTaskStore, type Task } from './task-store.js';

/** What the page shows: the tasks, and the conversation with the agent once there is one. */
export type Board = { tasks: Task[]; conversationId: string | null };

const tasksOf = (context: ApplicationHandlerContext) => createTaskStore(context.storage.appDatabasePath);

/** Tells the page that the tasks changed (it reads the board again). */
const tasksChanged = (context: ApplicationHandlerContext) => context.publishNotification('tasks.changed', null);

const conversationId = async (context: ApplicationHandlerContext): Promise<string | null> => {
  const bindings = await context.agentExecution.list();
  return bindings.find((binding) => binding.status !== 'ORPHANED')?.bindingId ?? null;
};

const answer = (text: string) => ({ content: [{ type: 'text' as const, text }] });

export default defineApplication({
  definitionContractVersion: '7',
  queries: {
    board: async (_input, context): Promise<Board> => ({
      tasks: tasksOf(context).list(),
      conversationId: await conversationId(context),
    }),
  },
  commands: {
    /** The user's first message starts the agent. Later messages go through the chat on the page. */
    start: async (input: { goal: string }, context) => {
      const goal = input.goal.trim();
      if (!goal) throw new Error('Say what you want to get done.');
      const planner = await context.agentResources.requireRunnable('planner');
      await context.agentExecution.startAgent({
        launchRequestId: randomUUID(),
        executionResourceRef: planner.executionResourceRef,
        launch: buildEffectiveAgentRunLaunch({ configuration: planner }),
        initialInput: { text: goal },
      });
    },
    setDone: async (input: { id: number; done: boolean }, context) => {
      tasksOf(context).setDone(input.id, input.done);
      await tasksChanged(context);
    },
    /** Deletes the tasks and the conversation. The next start uses your latest agent instructions. */
    startOver: async (_input, context) => {
      for (const binding of await context.agentExecution.list()) await context.agentExecution.delete(binding.bindingId);
      tasksOf(context).clear();
      await tasksChanged(context);
    },
  },
  // The agent's tools, declared in application.json (`agentTools`) and given to the agent in its agent-config.json.
  agentToolHandlers: {
    list_tasks: async (_input, context) => answer(JSON.stringify(tasksOf(context).list())),
    add_tasks: async (input, context) => {
      tasksOf(context).add(input.titles);
      await tasksChanged(context);
      return answer(`Added ${input.titles.length} tasks.`);
    },
    change_task: async (input, context) => {
      const tasks = tasksOf(context);
      const found = input.change === 'remove' ? tasks.remove(input.id) : tasks.setDone(input.id, input.change === 'done');
      if (!found) return { ...answer(`There is no task ${input.id}. Call list_tasks.`), isError: true };
      await tasksChanged(context);
      return answer('Done.');
    },
  },
});
