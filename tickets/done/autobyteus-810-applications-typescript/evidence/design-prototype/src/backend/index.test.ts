import { describe, expect, it } from 'vitest';
import backend from './index.js';
import { createTestHandlerContext } from './testing/create-test-handler-context.js';
describe('notes backend', () => {
  it('reports status from storage', async () => {
    const context = createTestHandlerContext({ storage: { rootPath: '/tmp/x' } as never });
    await expect(backend.queries.status(undefined, context)).resolves.toEqual({ ok: true, root: '/tmp/x' });
  });
  it('fails loudly on a part the test did not give', async () => {
    const context = createTestHandlerContext();
    await expect(backend.commands.addNote({ title: 'a' }, context)).rejects.toThrow(/context.storage is not part of this test context/);
  });
});
