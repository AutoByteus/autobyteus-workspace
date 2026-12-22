import { IsolatedPtySession } from './src/tools/terminal/isolated-pty-session.js';
import { PtySession } from './src/tools/terminal/pty-session.js';
import { execFileSync } from 'node:child_process';
const alive = (tag: string) => { try { return execFileSync('pgrep', ['-f', tag]).toString().trim().split('\n').filter(Boolean).length } catch { return 0 } };
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
for (const [name, C] of [['Isolated', IsolatedPtySession], ['Pty', PtySession]] as const) {
  let kept = 0; const N = 10;
  for (let i = 0; i < N; i++) {
    process.env.T_FILE = '/bin/sh'; process.env.T_ARGS = JSON.stringify(['-c', 'echo opening; sleep 0.4; echo LASTLINE; exit 3']);
    const s = new C('a' + i); await s.start('/tmp'); let out = '';
    while (s.isAlive) { const d = await s.read(0.05); if (d) out += d.toString(); await sleep(10) }   // the loop shape of terminal-handler.ts
    for (let k = 0; k < 5; k++) { const d = await s.read(0.05); if (d) out += d.toString() }
    if (out.includes('LASTLINE')) kept++;
  }
  console.log(name, 'last line kept', kept, 'of', N);
  const tag = 'arch7' + name + Date.now();
  process.env.T_ARGS = JSON.stringify(['-c', `trap '' HUP; echo ready; while :; do sleep 0.2; done # ${tag}`]);
  const s = new C('b'); await s.start('/tmp'); await sleep(500); const before = alive(tag);
  await s.close(); await sleep(1500); console.log(name, 'ignores HUP: running before close', before, 'after close', alive(tag));
  try { execFileSync('pkill', ['-9', '-f', tag]) } catch {}
  const tag2 = tag + 'c';
  process.env.T_ARGS = JSON.stringify(['-c', `/bin/sh -c "trap '' HUP TERM; while :; do sleep 0.2; done # ${tag2}" & echo ready; wait`]);
  const s2 = new C('c'); await s2.start('/tmp'); await sleep(500); const b2 = alive(tag2);
  await s2.close(); await sleep(1500); console.log(name, 'child ignoring HUP/TERM: before', b2, 'after close', alive(tag2));
  try { execFileSync('pkill', ['-9', '-f', tag2]) } catch {}
}
process.exit(0);
