import type { ComputerDocker } from "./computer-docker.js";
import { CDP_VERSION_URL } from "./computer-readiness.js";

/** How long closing a computer's browser may take before its stop goes on without it. */
const CLOSE_DEADLINE_MS = 10_000;

/**
 * Run by Node inside the computer, where DevTools listens. It asks Chromium for its process ID, tells it to close and
 * waits for that process to end: the connection ends earlier than Chromium's last writes.
 */
const SCRIPT = `
import { existsSync } from "node:fs";
const { webSocketDebuggerUrl } = await (await fetch("${CDP_VERSION_URL}")).json();
const socket = new WebSocket(webSocketDebuggerUrl);
const pid = await new Promise((resolve, reject) => {
  socket.onerror = () => reject(new Error("DevTools did not answer"));
  socket.onopen = () => socket.send('{"id":1,"method":"SystemInfo.getProcessInfo"}');
  socket.addEventListener("message", ({ data }) => resolve(JSON.parse(data).result.processInfo.find(({ type }) => type === "browser").id), { once: true });
});
socket.send('{"id":2,"method":"Browser.close"}');
while (existsSync("/proc/" + pid)) await new Promise((resolve) => setTimeout(resolve, 50));
process.exit(0);
`;

/**
 * Closes a running computer's browser as a user closes it, so that it writes what it holds to disk (autobyteus-910
 * DS-006): Chromium saves a login only every half minute or so, and a container's stop ends it before that.
 * Throws when the browser was not closed; the computer is stopped all the same.
 */
export const closeBrowser = async (docker: Pick<ComputerDocker, "exec">, computerId: string): Promise<void> => {
  const result = await docker.exec(computerId, ["node", "--input-type=module", "-e", SCRIPT], { timeoutMs: CLOSE_DEADLINE_MS });
  if (result.exitCode === 0) return;
  throw new Error(result.timedOut
    ? `The browser did not answer within ${CLOSE_DEADLINE_MS / 1000} s.`
    : `The browser did not close: ${result.stderr.trim().slice(-300)}`);
};
