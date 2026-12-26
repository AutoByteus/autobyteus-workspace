import { it, expect, vi } from 'vitest';
import fastify from 'fastify';
import { NativeCommandShutdown } from '../../../src/compositions/native-command-shutdown.js';
import { BackgroundProcessManager } from 'autobyteus-ts/tools/terminal/background-process-manager.js';
import { ProcessGroupObserver } from 'autobyteus-ts/tools/terminal/command-execution/process-group-observer.js';
it('drains real commands before the remaining Fastify cleanup, retaining commands after their manager is discarded', async () => {
  const owner = new NativeCommandShutdown(); const app = fastify();
  owner.install(app);
  let pid = 0;
  app.addHook('onClose', async () => owner.close(async () => {
    expect((await new ProcessGroupObserver().snapshot()).some(p => p.pid === pid)).toBe(false);
  }));
  const manager = new BackgroundProcessManager({ scope: owner.scope });
  try {
    const outcome = await manager.run('sleep 60', process.cwd(), { background: true });
    pid = outcome.kind === 'ended' ? outcome.started[0].pid : 0;
    await app.ready(); await app.close(); expect(owner.scope.size).toBe(0);
  } finally { await owner.scope.close(); }
});
it('still attempts remaining host cleanup after native failure and caches the aggregate', async () => {
  const owner = new NativeCommandShutdown();
  vi.spyOn(owner.scope, 'close').mockResolvedValue({ outcomes: [{ outcome: 'unconfirmed', reason: 'inspection denied' }] });
  const cleanup = vi.fn(async () => { throw new Error('other resource failed'); });
  const close = owner.close(cleanup); expect(owner.close(cleanup)).toBe(close);
  await expect(close).rejects.toBeInstanceOf(AggregateError); expect(cleanup).toHaveBeenCalledOnce();
});
