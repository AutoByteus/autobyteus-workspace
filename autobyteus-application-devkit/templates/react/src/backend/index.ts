import { randomUUID } from 'node:crypto';
import { buildEffectiveAgentRunLaunch, defineApplication, type ApplicationHandlerContext } from '@autobyteus/application-backend-sdk';
import { createBriefStore } from './brief-store.js';

const briefs = (context: ApplicationHandlerContext) => createBriefStore(context.storage.appDatabasePath);
const changed = (context: ApplicationHandlerContext) => context.publishNotification('briefs.changed', null);
const answer = (text: string) => ({ content: [{ type: 'text' as const, text }] });
const notReady = { ...answer('The brief is not ready yet. Try again.'), isError: true };

export default defineApplication({
  definitionContractVersion: '7',
  queries: {
    briefs: async (_input, context) => briefs(context).list(),
  },
  commands: {
    startBrief: async (input: { topic: string }, context) => {
      const topic = input.topic.trim();
      if (!topic) throw new Error('Enter a topic.');
      const writer = await context.agentResources.requireRunnable('brief-writer');
      const conversation = await context.agentExecution.startAgent({
        launchRequestId: randomUUID(),
        executionResourceRef: writer.executionResourceRef,
        launch: buildEffectiveAgentRunLaunch({ configuration: writer }),
        initialInput: { text: topic },
      });
      // Only create a brief when the agent has started.
      return briefs(context).start(topic, conversation.bindingId);
    },
    approveBrief: async (input: { id: number }, context) => {
      briefs(context).approve(input.id);
      await changed(context);
    },
    deleteBrief: async (input: { id: number }, context) => {
      const store = briefs(context);
      const brief = store.list().find((item) => item.id === input.id);
      if (!brief) return;
      await context.agentExecution.delete(brief.conversationId);
      store.remove(brief.id);
      await changed(context);
    },
  },
  // A tool acts on its own conversation's brief. The agent never supplies a brief id.
  agentToolHandlers: {
    read_brief: async (_input, context) => {
      const brief = briefs(context).read(context.caller.bindingId);
      return brief ? answer(JSON.stringify({ topic: brief.topic, title: brief.title, body: brief.body })) : notReady;
    },
    write_brief: async ({ title, body }, context) => {
      if (!briefs(context).write(context.caller.bindingId, title, body)) return notReady;
      await changed(context);
      return answer('The brief is on the page.');
    },
  },
});
