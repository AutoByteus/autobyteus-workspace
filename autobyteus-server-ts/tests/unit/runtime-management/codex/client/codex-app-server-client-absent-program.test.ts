/**
 * A `codex` program that is missing, or ends at once, with real processes (autobyteus-68, REQ-005/REQ-006): the start
 * fails with one plain sentence, whenever the first request comes, and nothing ends the process that asked. A write to
 * an ended process raises `EPIPE` on its stdin; unheard, vitest reports it as an uncaught error and the run fails.
 */
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CodexAppServerClient } from "../../../../../src/runtime-management/codex/client/codex-app-server-client.js";

const NOT_INSTALLED = "Codex App Server isn't installed on this node. Install it in Settings → Agent Runtimes.";
const REQUEST_LIMIT_MS = 5_000;

/** When the first request is made, after `start()` has returned: at once, on the next turns, and later. */
const FIRST_REQUEST_AFTER: ReadonlyArray<readonly [string, () => Promise<void>]> = [
  ["at once", async () => undefined],
  ["at nextTick", () => new Promise<void>((resolve) => process.nextTick(resolve))],
  ["at setImmediate", () => new Promise<void>((resolve) => setImmediate(resolve))],
  ...[0, 1, 2, 5, 20, 100].map((ms) =>
    [`after ${ms} ms`, () => new Promise<void>((resolve) => setTimeout(resolve, ms))] as const),
];

describe.skipIf(process.platform === "win32")("CodexAppServerClient without a working codex program", () => {
  let folder: string;
  const clients: CodexAppServerClient[] = [];
  const program = (name: string, script: string): string => {
    const file = path.join(folder, name);
    writeFileSync(file, `#!/bin/sh\n${script}\n`);
    chmodSync(file, 0o755);
    return file;
  };

  beforeAll(() => { folder = mkdtempSync(path.join(tmpdir(), "codex-absent-")); });
  afterAll(() => rmSync(folder, { recursive: true, force: true }));
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(async () => {
    await Promise.all(clients.splice(0).map((client) => client.close()));
    vi.restoreAllMocks();
  });

  /** The first request's refusal. It must come from the process's end, not from the request's time limit. */
  const firstRefusal = async (command: string, cwd: string, wait: () => Promise<void>): Promise<string> => {
    const client = new CodexAppServerClient({ command, args: ["app-server"], cwd, requestTimeoutMs: REQUEST_LIMIT_MS });
    clients.push(client);
    await client.start();
    await wait();
    const startedAt = Date.now();
    const refused = await client.request("initialize", {}).then(() => "answered", (error: Error) => error.message);
    expect(Date.now() - startedAt).toBeLessThan(REQUEST_LIMIT_MS - 1_000);
    return refused;
  };

  // The shim AutoByteus writes for a runtime without a copy (`runtime-shim.ts`): a message and exit 127.
  it("says that Codex is not installed for a program that ends at once with 127, whenever the request comes", async () => {
    const shim = program("shim", 'echo "codex is not installed on this node yet." >&2\nexit 127');
    for (let round = 0; round < 3; round += 1) {
      for (const [when, wait] of FIRST_REQUEST_AFTER) {
        expect(await firstRefusal(shim, folder, wait), `${when}, round ${round}`).toBe(NOT_INSTALLED);
      }
    }
  });

  it("says that Codex is not installed for a program that is not there, and again on a later request", async () => {
    for (const [when, wait] of FIRST_REQUEST_AFTER) {
      expect(await firstRefusal(path.join(folder, "no-codex"), folder, wait), when).toBe(NOT_INSTALLED);
      await expect(clients.at(-1)!.request("account/read", {}), when).rejects.toThrow(NOT_INSTALLED);
    }
  });

  it("keeps the technical text when the folder is missing, not the program", async () => {
    const program127 = program("present", "exit 0");
    for (const [when, wait] of FIRST_REQUEST_AFTER) {
      const refused = await firstRefusal(program127, path.join(folder, "no-such-folder"), wait);
      expect(refused, when).toContain("Codex app server process error:");
      expect(refused, when).toContain("code=ENOENT");
    }
  });

  it("keeps the exit code's text for a program that ends at once with another code", async () => {
    const broken = program("broken", "exit 3");
    for (const [when, wait] of FIRST_REQUEST_AFTER) {
      expect(await firstRefusal(broken, folder, wait), when).toBe("Codex app server process closed unexpectedly (3).");
    }
  });
});
