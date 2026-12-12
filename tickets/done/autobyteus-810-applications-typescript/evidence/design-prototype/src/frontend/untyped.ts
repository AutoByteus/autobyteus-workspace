import { startApplication } from '../../sdk/frontend-types.js';
startApplication({ rootElement: null, onBootstrapped: async ({ applicationClient }) => {
  const r: unknown = await applicationClient.backend.query('anything', { x: 1 });   // today's behavior
  void r;
}});
