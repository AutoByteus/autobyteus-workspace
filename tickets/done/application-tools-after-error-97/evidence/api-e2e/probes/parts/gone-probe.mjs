// API-25: after a failed turn the CLI program is gone; is the next message accepted? On fresh single runs, with and
// without a turn that worked before the failed one.
import fs from 'node:fs';

/** Every process under the node, with its parent and process group, to show what a killed CLI leaves in its group. */
const describeGroups = (root) => {
  const rows = [];
  for (const entry of fs.readdirSync('/proc').filter((name) => /^\d+$/.test(name))) {
    try {
      const stat = fs.readFileSync(`/proc/${entry}/stat`, 'utf8');
      const [, ppid, pgrp] = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
      const argv = fs.readFileSync(`/proc/${entry}/cmdline`, 'utf8').split('\0').filter(Boolean);
      rows.push({ pid: Number(entry), ppid: Number(ppid), pgrp: Number(pgrp), argv: argv.map((part) => part.split('/').at(-1)).join(' ').slice(0, 90) });
    } catch { /* gone */ }
  }
  const under = (row) => { for (let at = row; at; at = rows.find((each) => each.pid === at.ppid)) if (at.ppid === root) return true; return false; };
  return rows.filter(under).map((row) => `  pid ${row.pid} ppid ${row.ppid} pgrp ${row.pgrp} ${row.argv}`).join('\n');
};

export default async (ctx) => {
  const { cli, standin, node, model, folder, note, sleep, until, stored, cliPids } = ctx;
  const stamp = Date.now();
  let described = false;
  for (const variant of Array.from({ length: fs.existsSync(`${ctx.folder}/../ab97-gone-runs`) ? Number(fs.readFileSync(`${ctx.folder}/../ab97-gone-runs`, 'utf8')) : 8 }, (_, i) => (i % 2 ? 'first-turn-failed' : 'worked-before'))) {
    const name = `gp${stamp}-${variant}-${Math.random().toString(36).slice(2, 6)}`;
    const { bindingId } = await node.q('startSolo', { launchRequestId: name, runtimeKind: cli.runtimeKind, model, workspace: `${folder}/workspace` });
    if (variant === 'worked-before') {
      await node.say(bindingId, `AFT:record#${name}-hello`);
      await stored(`${name}-hello`);
      await sleep(1_000);
    }
    await node.say(bindingId, `AFT:refuse#${name}-bad`);
    await node.bindingReads(bindingId, 'FAILED');
    await sleep(2_500);
    const pids = cliPids(node.server.child.pid);
    if (!described) { described = true; console.log(describeGroups(node.server.child.pid)); }
    for (const pid of pids) process.kill(pid, 'SIGKILL');
    await until('the CLI processes are gone', () => cliPids(node.server.child.pid), (now) => !pids.some((pid) => now.includes(pid)), 20_000);
    await sleep(6_000);
    const sends = [];
    for (let i = 0; i < 4; i += 1) {
      const sent = await node.say(bindingId, `AFT:record#${name}-back${i}`);
      sends.push(sent.error ?? 'accepted');
      if (!sent.error) { await stored(`${name}-back${i}`).catch((error) => sends.push(String(error.message).slice(0, 80))); break; }
      await sleep(5_000);
    }
    await sleep(1_500);
    note(`${variant}: killed ${JSON.stringify(pids)}; sends ${JSON.stringify(sends)}; binding ${JSON.stringify(await node.binding(bindingId))}`.slice(0, 600));
    if (sends[0] !== 'accepted') {
      console.log(node.server.output().split('\n').filter((line) => /not accepting|WARN|ERROR/i.test(line)).slice(-6).map((line) => line.slice(0, 400)).join('\n'));
    }
    await node.q('stop', { bindingId }).catch((error) => note(`stop: ${error.message.slice(0, 120)}`));
  }
  const count = (pattern) => node.server.output().split(pattern).length - 1;
  // These lines appear only with the temporary console line in `dist` that the evidence header describes.
  console.log(node.server.output().split('\n').filter((line) => line.includes('AB97REL')).join('\n'));
  console.log(`node log: CODEX_THREAD_RELEASE_FAILED ${count('CODEX_THREAD_RELEASE_FAILED')}, "client is not started" ${count('client is not started')}`);
  return [];
};
