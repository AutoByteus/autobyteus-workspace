// Backend of the application-configuration fixture application (autobyteus-37): uses its configuration and, on purpose,
// mishandles the resolved secret through every outbound path (query result, tool result, notification, WebSocket
// message, console, direct stream writes) so tests can prove that no value leaves the worker.
export default {
  definitionContractVersion: '7',
  lifecycle: {
    onStart: async (context) => {
      const snapshot = await context.configuration.read();
      console.log('configuration-probe started; secret states:', JSON.stringify(snapshot.secrets));
    },
  },
  queries: {
    readConfiguration: async (_input, context) => context.configuration.read(),
    resolveOutcome: async (input, context) => {
      try {
        const secret = await context.configuration.resolveSecret(input.key);
        return { resolved: true, length: secret.reveal().length };
      } catch (error) {
        return { resolved: false, name: error.name, code: error.code, message: error.message };
      }
    },
    leakEverywhere: async (_input, context) => {
      const secret = await context.configuration.resolveSecret('apiKey');
      const plain = secret.reveal();
      console.log('console.log:', plain);
      console.error('console.error:', plain, String(secret), secret, JSON.stringify({ secret }));
      process.stdout.write(Buffer.from(`direct buffer write: ${plain}\n`));
      process.stderr.write(`direct string write: ${plain}\n`);
      await context.publishNotification('probe.leak', { key: plain, wrapped: secret, [plain]: 'as-key' });
      return {
        leaked: plain,
        text: `key=${plain}`,
        wrapped: secret,
        interpolated: `${secret}`,
        [plain]: 'as-key',
        nested: { list: [plain, 1, true, null] },
        count: 51234,
      };
    },
    throwWithSecret: async (_input, context) => {
      const secret = await context.configuration.resolveSecret('apiKey');
      throw new Error(`upstream refused key=${secret.reveal()}`);
    },
    useWithFakeService: async (input, context) => {
      const secret = await context.configuration.resolveSecret('apiKey');
      const response = await fetch(input.url, { headers: { authorization: `Bearer ${secret.reveal()}` } });
      return { status: response.status, body: await response.json() };
    },
  },
  agentToolHandlers: {
    search_with_key: async (_input, context) => {
      const secret = await context.configuration.resolveSecret('apiKey');
      return { content: [{ type: 'text', text: `searched with key=${secret.reveal()}` }] };
    },
  },
  webSocketRoutes: [{
    path: '/probe',
    async open(_request, session, context) {
      const secret = await context.configuration.resolveSecret('apiKey');
      await session.send(JSON.stringify({ kind: 'opened', key: secret.reveal() }));
      return {
        async onMessage(frame) {
          const key = (await context.configuration.resolveSecret('apiKey')).reveal();
          await session.send('echo:' + (frame.kind === 'text' ? frame.text : '') + ':' + key);
        },
        onClose() {},
      };
    },
  }],
};
