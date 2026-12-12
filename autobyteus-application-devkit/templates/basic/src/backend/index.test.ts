import { describe, expect, it } from 'vitest';
import { createTestHandlerContext } from '@autobyteus/application-backend-sdk/testing';
import backend from './index.js';

describe('backend', () => {
  it('reports its status and storage', async () => {
    const context = createTestHandlerContext({
      storage: {
        rootPath: '/tmp/app-data',
        runtimePath: '/tmp/app-data/runtime',
        logsPath: '/tmp/app-data/logs',
        appDatabasePath: '/tmp/app-data/app.sqlite',
        appDatabaseUrl: 'file:/tmp/app-data/app.sqlite',
        assetsPath: null,
      },
    });

    const status = await backend.queries.status(undefined, context);

    expect(status).toMatchObject({ ok: true, applicationId: 'test-application', storageRoot: '/tmp/app-data' });
  });

  it('echoes a message', async () => {
    await expect(backend.commands.echo({ message: 'hello' }, createTestHandlerContext()))
      .resolves.toEqual({ message: 'hello', length: 5 });
  });
});
