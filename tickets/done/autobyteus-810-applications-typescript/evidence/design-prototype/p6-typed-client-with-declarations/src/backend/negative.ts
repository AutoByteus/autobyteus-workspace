import { defineApplication } from '@proto/backend-sdk';
export const bad = defineApplication({
  // @ts-expect-error undeclared tool handler
  agentToolHandlers: { not_declared: async () => ({}) as never },
});
