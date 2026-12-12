import { defineApplication } from '../../sdk/backend-types.js';
export const withRoutes = defineApplication({
  definitionContractVersion: '7',
  routes: [{ method: 'GET', path: '/health', handler: async () => ({ status: 200, body: { ok: true } }) }],
  graphql: { execute: async (request) => ({ data: { op: request.operationName ?? null } }) },
});
