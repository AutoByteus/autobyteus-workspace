import { defineApplication } from '@autobyteus/application-backend-sdk';

export default defineApplication({
  definitionContractVersion: '7',
  queries: {
    // A query without input: the page calls `query('status')`.
    status: async (_input, context) => ({
      ok: true,
      applicationId: context.requestContext?.applicationId ?? null,
      storageRoot: context.storage.rootPath,
      checkedAt: new Date(),
    }),
  },
  commands: {
    // A declared input types the page's call: `command('echo', { message: 'hi' })`. Types do not check the request
    // at run time; check what you rely on.
    echo: async (input: { message: string }) => ({
      message: input.message,
      length: input.message.length,
    }),
  },
  routes: [
    {
      method: 'GET',
      path: '/health',
      handler: async (_request, context) => ({
        status: 200,
        body: {
          ok: true,
          applicationId: context.requestContext?.applicationId ?? null,
        },
      }),
    },
  ],
  graphql: {
    execute: async (request, context) => ({
      data: {
        operationName: request.operationName ?? null,
        applicationId: context.requestContext?.applicationId ?? null,
      },
    }),
  },
});
