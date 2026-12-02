// A terminal window that a test can close: a pseudo-terminal with an interactive shell, run by
// pty-terminal.py (POSIX only, needs python3 and bash).
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const harness = path.join(path.dirname(fileURLToPath(import.meta.url)), 'pty-terminal.py');

export const canOpenTerminalWindow = process.platform !== 'win32'
  && spawnSync('python3', ['--version'], { stdio: 'ignore' }).status === 0
  && spawnSync('bash', ['--version'], { stdio: 'ignore' }).status === 0;

export const terminalWindowSkipReason = canOpenTerminalWindow
  ? false
  : 'needs a POSIX system with python3 and bash (a pseudo-terminal)';

const shellQuote = (text) => `'${String(text).replaceAll("'", "'\\''")}'`;

export const commandLine = (...words) => words.map(shellQuote).join(' ');

// Runs `line` as a job of the shell in the window and resolves once the job printed `marker`.
// `closeWindow()` closes the terminal and resolves when the shell has ended.
export const openTerminalWindow = async (line, marker, { cwd, env } = {}) => {
  const child = spawn('python3', ['-I', harness, line, marker], {
    cwd,
    env: env ?? process.env,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let output = '';
  let ended = false;
  const waiting = new Set();
  const notify = () => waiting.forEach((check) => check());
  child.stdout.on('data', (chunk) => { output += chunk; notify(); });
  child.stderr.on('data', (chunk) => { output += chunk; notify(); });
  const exited = new Promise((resolve) => child.on('exit', (code) => { ended = true; notify(); resolve(code); }));
  const waitForLine = (text, timeoutMs) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for '${text}' from the terminal harness (${output})`)), timeoutMs);
    const check = () => {
      if (output.includes(text)) {
        clearTimeout(timer);
        waiting.delete(check);
        resolve();
      } else if (ended) {
        clearTimeout(timer);
        waiting.delete(check);
        reject(new Error(`The terminal harness ended before '${text}' (${output})`));
      }
    };
    waiting.add(check);
    check();
  });
  await waitForLine('ready', 100_000);
  return {
    closeWindow: async () => {
      child.stdin.write('close\n');
      await waitForLine('closed', 60_000);
      await exited;
    },
    kill: () => child.kill('SIGKILL'),
  };
};
