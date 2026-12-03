// Test-only observation hook (not part of the product), loaded into the ENGINE process through NODE_OPTIONS
// (Electron's run-as-node honors it). It writes what the runner and the host do while stopping:
// the IPC `stop` message, the signals, the host's HTTP servers being closed, the IPC disconnect and the exit code.
// A process that dies by a signal's default action or by SIGKILL writes no `exit event` line.
if (!process.versions.electron) return; // the devkit itself (system Node) also loads NODE_OPTIONS: stay silent there
const fs = require('node:fs');
const net = require('node:net');
const file = process.env.AB45_EXIT_LOG;
const note = (text) => { try { fs.appendFileSync(file, `${new Date().toISOString()} engine-pid=${process.pid} ${text}\n`); } catch {} };
note('preload loaded');
process.on('exit', (code) => note(`exit event code=${code}`));
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => note(`received ${signal}`));
process.on('disconnect', () => note('IPC disconnect'));
process.on('message', (message) => note(`IPC message ${JSON.stringify(message && message.command)}`));
const originalClose = net.Server.prototype.close;
net.Server.prototype.close = function patchedClose(...args) {
  try { const a = this.address(); note(`net.Server.close called (listening on ${a && a.port})`); } catch { note('net.Server.close called'); }
  return originalClose.apply(this, args);
};
