import { expect, it } from "vitest";
import { RuntimeSignInTerminal } from "../../../../src/runtime-management/agent-runtimes/runtime-sign-in-terminal.js";

const supported = process.platform === "darwin" || process.platform === "linux";
function standIn(script: string, timeout?: number) {
  return new RuntimeSignInTerminal([process.execPath, "-e", script], process.cwd(), { PATH: process.env.PATH }, timeout);
}

it.runIf(supported)("drains a short command and a long last write before ended; retains at most 64 KiB", async () => {
  const terminal = standIn("process.stdout.write('a'.repeat(100000) + 'last')");
  let text = "";
  terminal.attach({ output: data => { text += data; }, ended: () => { text += "/ended"; } });
  expect(await terminal.finished).toEqual({ gone: true, reason: "exited" });
  expect(text.startsWith("$ node ")).toBe(true);
  expect(text.endsWith("a".repeat(100000) + "last/ended")).toBe(true);
  let length = 0;
  terminal.attach({ output: data => { length += data.length; }, ended() {} });
  expect(length).toBe(65536);
});

it.runIf(supported)("lets another window finish a command after the first detaches", async () => {
  const terminal = standIn("process.stdout.write('started'); process.stdin.once('data', () => {process.stdout.write('done'); process.exit()})");
  const ready = new Promise<void>(resolve => {
    const detach = terminal.attach({ output: data => { if (data.toString() === "started") { detach(); resolve(); } }, ended() {} });
  });
  await ready;
  let output = "";
  terminal.attach({ output: data => { output += data; }, ended() {} });
  terminal.resize(26, 90);
  await terminal.write(Buffer.from("answer\r"));
  expect((await terminal.finished).gone).toBe(true);
  expect(output.endsWith("done")).toBe(true);
});

it.runIf(supported).each(["timeout", "closed"])("waits for the command group on %s", async reason => {
  const terminal = standIn("setInterval(()=>{},1000)", 300);
  if (reason === "closed") terminal.end();
  expect(await terminal.finished).toEqual({ reason, gone: true });
});
