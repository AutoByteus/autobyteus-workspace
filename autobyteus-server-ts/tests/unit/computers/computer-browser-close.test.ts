/**
 * autobyteus-910 DS-006: `closeBrowser` as one `docker exec`, and the script it sends, run by this Node against a
 * stand-in for Chromium's DevTools. A folder stands in for `/proc`, so the wait for the browser's end runs anywhere.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WebSocketServer } from "ws";
import { closeBrowser } from "../../../src/computers/computer-browser-close.js";
import { CDP_VERSION_URL } from "../../../src/computers/computer-readiness.js";

const answer = (over: Partial<{ exitCode: number | null; stderr: string; timedOut: boolean }> = {}) =>
  ({ exitCode: 0 as number | null, stdout: "", stderr: "", truncated: false, timedOut: false, ...over });
const docker = (result = answer()) => ({
  exec: vi.fn(async (_computerId: string, _argv: readonly string[], _options: Readonly<{ timeoutMs: number }>) => result),
});

const cleanups: Array<() => void> = [];
afterEach(() => { for (const cleanup of cleanups.splice(0)) cleanup(); });

/** The script exactly as a computer gets it, but for where DevTools and the process table are; answers its exit code. */
const runScript = async (versionUrl: string, processTable: string): Promise<number | null> => {
  const sent = docker();
  await closeBrowser(sent, "cmp_1");
  const script = sent.exec.mock.calls[0]![1][3]!.replace(CDP_VERSION_URL, versionUrl).replace('"/proc/"', JSON.stringify(`${processTable}/`));
  const child = spawn(process.execPath, ["--input-type=module", "-e", script], { stdio: "ignore" });
  cleanups.push(() => child.kill("SIGKILL"));
  return new Promise((resolve) => child.once("exit", resolve));
};

const listen = async (server: http.Server) => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return (server.address() as AddressInfo).port;
};

describe("closing a computer's browser (autobyteus-910 DS-006)", () => {
  it("runs Node in the computer, for at most 10 seconds", async () => {
    const sent = docker();
    await closeBrowser(sent, "cmp_1");
    expect(sent.exec).toHaveBeenCalledExactlyOnceWith("cmp_1",
      ["node", "--input-type=module", "-e", expect.stringContaining(CDP_VERSION_URL)], { timeoutMs: 10_000 });
  });

  it("throws with the end of the error, or that the browser did not answer in time", async () => {
    const failed = docker(answer({ exitCode: 1, stderr: `${"x".repeat(400)}DevTools did not answer\n` }));
    await expect(closeBrowser(failed, "cmp_1")).rejects.toThrow(/^The browser did not close: x{277}DevTools did not answer$/);
    await expect(closeBrowser(docker(answer({ exitCode: null, timedOut: true })), "cmp_1"))
      .rejects.toThrow(/^The browser did not answer within 10 s\.$/);
  });

  it("asks which process the browser is, closes it, and ends only when that process has ended", async () => {
    const processTable = fs.mkdtempSync(path.join(os.tmpdir(), "browser-close-"));
    const browser = path.join(processTable, "4242");
    fs.writeFileSync(browser, "");
    const asked: string[] = [];
    let ended = false;
    let port = 0;
    const server = http.createServer((_request, response) => {
      response.end(JSON.stringify({ webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/browser/1` }));
    });
    const sockets = new WebSocketServer({ server });
    sockets.on("connection", (socket) => socket.on("message", (data) => {
      const { id, method } = JSON.parse(data.toString()) as { id: number; method: string };
      asked.push(method);
      if (method === "SystemInfo.getProcessInfo") {
        socket.send(JSON.stringify({ id, result: { processInfo: [{ type: "renderer", id: 1 }, { type: "browser", id: 4242 }] } }));
      } else {
        socket.close();
        setTimeout(() => { ended = true; fs.rmSync(browser); }, 300);
      }
    }));
    port = await listen(server);
    cleanups.push(() => { sockets.close(); server.close(); fs.rmSync(processTable, { recursive: true, force: true }); });

    expect(await runScript(`http://127.0.0.1:${port}/json/version`, processTable)).toBe(0);
    expect(ended).toBe(true);
    expect(asked).toEqual(["SystemInfo.getProcessInfo", "Browser.close"]);
  });

  it("fails when no browser answers", async () => {
    const server = http.createServer();
    const port = await listen(server);
    await new Promise((resolve) => server.close(resolve));
    expect(await runScript(`http://127.0.0.1:${port}/json/version`, os.tmpdir())).not.toBe(0);
  });
});
