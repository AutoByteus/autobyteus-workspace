import { defineApplication, type ApplicationHandlerContext } from '@proto/backend-sdk';
type Lead = { id: string; createdAt: Date };
export default defineApplication({
  queries: {
    listLeads: async (input: { limit: number }, context: ApplicationHandlerContext): Promise<Lead[]> => {
      const { values } = await context.configuration.read();
      const max: number = values.maxLeads;              // default -> non-null number
      const region: 'eu' | 'us' | null = values.region; // choice without default -> union | null
      return [{ id: `${region}-${Math.min(input.limit, max)}`, createdAt: new Date() }];
    },
  },
  commands: { ping: async () => 'pong' as const },
  agentToolHandlers: {
    save_note: async (input) => {
      const t: string = input.title;
      const c: number | undefined = input.count;
      // @ts-expect-error mood is 'calm' | 'busy'
      const m: number = input.mood;
      void t; void c; void m;
      return { content: [{ type: 'text', text: 'ok' }] } as never;
    },
  },
});
