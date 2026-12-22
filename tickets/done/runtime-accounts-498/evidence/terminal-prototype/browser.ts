// Worst case on Linux: the login program opens the browser as its plain child, in its own process group. Then the program ends.
import { PtySession } from './pty-session.ts'; import { execFileSync } from 'node:child_process';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const chrome = () => { try { return execFileSync('ps', ['-eo', 'pid=,ppid=,pgid=,sid=,args=']).toString().split('\n').filter((l) => /chrom/.test(l) && !/--type=|ps -eo|crashpad/.test(l)).map((l) => l.trim().slice(0, 150)) } catch { return [] } };
const mode = process.argv[2]; console.log('before', chrome());
const s = new PtySession('b'); await s.start('/tmp', process.env, { file: '/bin/sh', args: ['-c', '/usr/bin/chromium --no-sandbox --disable-gpu --disable-dev-shm-usage --no-first-run about:blank >/dev/null 2>&1 & sleep 9; echo done'] });
let out = '', done = false; void s.whenEnded().then(() => { done = true }); const g = s.programPid!;
await sleep(7000); console.log('program group', g, 'browser while it runs:', chrome());
while (!done) { const d = await s.read(0.05); if (d) out += d } await sleep(4000);
console.log('after the program ended by itself (only the PTY closed):', chrome());
if (mode === 'group') { for (const sig of ['SIGHUP', 'SIGTERM'] as const) try { process.kill(-g, sig) } catch (e: any) { console.log(sig, e.code) } await sleep(3000); console.log('after the group was signalled:', chrome()) }
await s.close(); console.log('tail', JSON.stringify(out.slice(-120))); process.exit(0)
