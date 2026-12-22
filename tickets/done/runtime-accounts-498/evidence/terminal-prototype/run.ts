// The one-command mode of the shared terminal sessions, and the end of its program (design-spec.md, DS-009; AR-017). Stand-in programs only.
// Run beside copies of pty-session.ts, isolated-pty-session.ts, isolated-pty-bridge-source.ts and node-pty-bootstrap.ts of origin/personal @ 4f85e08da4
// with imports ending in .ts, one-command-session.patch applied, and node-pty in node_modules: node --experimental-strip-types run.ts
import { readdirSync } from 'node:fs';
import { IsolatedPtySession } from './isolated-pty-session.ts';
import { PtySession } from './pty-session.ts';
import { execFileSync } from 'node:child_process';
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const alive = (tag: string) => { try { return execFileSync('pgrep', ['-f', tag]).toString().trim().split('\n').filter(Boolean).length } catch { return 0 } };
const signal = (pgid: number, s: any) => { try { process.kill(-pgid, s); return true } catch (e: any) { if (e.code === 'ESRCH') return false; if (e.code === 'EPERM') return 'EPERM' as any; throw e } };
// The end owned by RuntimeSignInTerminal: the program's own process group, then the session.
const gone = async (pgid: number, ms: number) => { const until = Date.now() + ms; while (Date.now() < until) { if (signal(pgid, 0) === false) return true; await sleep(25) } return signal(pgid, 0) === false };
const end = async (s: any) => { const g = s.programPid; signal(g, 'SIGHUP'); signal(g, 'SIGTERM'); let how = 'asked'; if (!await gone(g, 1000)) { signal(g, 'SIGKILL'); how = 'forced'; if (!await gone(g, 2000)) how = 'NOT GONE' } await s.close(); return how };
const sh = (script: string) => ({ file: '/bin/sh', args: ['-c', script] });
const cases = async (name: string, C: any) => {
  const N = 40; let kept = 0, big = 0;
  await Promise.all(Array.from({ length: 4 }, async (_, w) => { for (let i = w; i < N; i += 4) {
    const s = new C('k' + i); const heavy = i % 2 === 1; await s.start('/tmp', process.env, sh(heavy ? 'i=0; while [ $i -lt 400 ]; do echo line $i 0123456789012345678901234567890123456789; i=$((i+1)); done; echo LASTLINE; exit 3' : i % 4 ? 'echo LASTLINE' : 'echo opening; sleep 0.3; echo LASTLINE; exit 3'));
    let out = '', done = false; void s.whenEnded().then(() => { done = true }); while (!done) { const d = await s.read(0.05); if (d) out += d; if (heavy) await sleep(2) }
    if (out.includes('LASTLINE')) kept++; if (heavy && (out.match(/line \d+ /g) ?? []).length === 400) big++;
    if (await gone(s.programPid, 500) !== true) console.log('left after own end') ; await s.close()
  } }));
  console.log(name, `last line kept ${kept} of ${N}; long output complete ${big} of ${N / 2}`);
  for (const [what, script] of [['obeys', 'while :; do sleep 0.2; done # TAG'], ['ignores HUP', `trap '' HUP; while :; do sleep 0.2; done # TAG`], ['child ignores HUP and TERM', `/bin/sh -c "trap '' HUP TERM; while :; do sleep 0.2; done # TAG" & echo ready; wait`], ['program ends, child ignoring HUP and TERM stays', `/bin/sh -c "trap '' HUP TERM; while :; do sleep 0.2; done # TAG" & sleep 0.4; exit 0`]] as const) {
    const tag = 'ra498' + name + Math.random().toString(36).slice(2); const s = new C(tag); await s.start('/tmp', process.env, sh(script.replaceAll('TAG', tag))); await sleep(900); const before = alive(tag); const t = Date.now(); const how = await end(s); console.log(name, `${what}: before ${before}, ${how} in ${Date.now() - t} ms, left ${alive(tag)}`); try { execFileSync('pkill', ['-9', '-f', tag]) } catch {}
  }
  // What the program started in a process group of its own (a browser) is the user's, and stays.
  const tag = 'ra498own' + name; const s = new C('own'); await s.start('/tmp', process.env, { file: process.execPath, args: ['-e', `require('child_process').spawn('/bin/sh',['-c','i=0; while [ $i -lt 60 ]; do sleep 0.2; i=$((i+1)); done # ${tag}'],{detached:true,stdio:'ignore'}).unref();setTimeout(()=>{},30000)`] }); await sleep(900); const was = alive(tag); await end(s); await sleep(300); console.log(name, 'detached before:', was, 'after:', alive(tag)); console.log(name, 'detached (a browser):', alive(tag) ? 'stays open' : 'was ended'); try { execFileSync('pkill', ['-9', '-f', tag]) } catch {}
  const b = new C('bash'); await b.start('/tmp'); await b.write('echo SHELL-$((40+2))\n'); let o = ''; for (let i = 0; i < 20 && !o.includes('SHELL-42'); i++) o += (await b.read(0.1)) ?? ''; await b.close(); console.log(name, 'shell as today:', o.includes('SHELL-42'));
};
await Promise.all([cases('isolated', IsolatedPtySession), cases('pty', PtySession)]);


{ let ok = 0; const M = 100; const fds = () => { try { return readdirSync('/proc/self/fd').length } catch { return 0 } }; const f0 = fds();
  await Promise.all(Array.from({ length: 4 }, async () => { for (let i = 0; i < M / 4; i++) { const s = new PtySession('q'); await s.start('/tmp', process.env, sh('echo LASTLINE')); let out = '', done = false; void s.whenEnded().then(() => { done = true }); while (!done) { const d = await s.read(0.05); if (d) out += d } if (out.includes('LASTLINE')) ok++; await s.close() } }));
  console.log(`pty instant program: kept ${ok} of ${M}; open files before ${f0}, after ${fds()}`) }
process.exit(0);
