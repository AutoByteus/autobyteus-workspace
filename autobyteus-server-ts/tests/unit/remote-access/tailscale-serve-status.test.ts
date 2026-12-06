import { describe, expect, it, vi } from "vitest";
import { readTailscaleServeStatus, type RunFile } from "../../../src/remote-access/services/tailscale-serve-status.js";

/** P-1: the measured JSON on the owner's Mac (investigation notes), reformatted as fixtures for each shape. */
const P1_JSON = JSON.stringify({
  TCP: {
    "443": { HTTPS: true },
    "8443": { HTTPS: true },
    "8444": { HTTPS: true },
    "8445": { HTTPS: true },
    "8446": { HTTPS: true },
  },
  Web: {
    "normymac.tailabcd.ts.net:443": { Handlers: { "/": { Proxy: "http://127.0.0.1:29695" } } },
    "normymac.tailabcd.ts.net:8443": { Handlers: { "/": { Proxy: "http://127.0.0.1:8001" } } },
    "normymac.tailabcd.ts.net:8444": { Handlers: { "/": { Proxy: "http://127.0.0.1:5193" } } },
    "normymac.tailabcd.ts.net:8445": { Handlers: { "/": { Proxy: "http://127.0.0.1:4851" } } },
    "normymac.tailabcd.ts.net:8446": { Handlers: { "/": { Proxy: "http://127.0.0.1:5233" } } },
  },
});

const runFileResolving = (stdout: string): RunFile => vi.fn(async () => ({ stdout }));

describe("readTailscaleServeStatus", () => {
  it("P-1: parses every served port ascending with the loopback port its web root proxies to", async () => {
    const runFile = runFileResolving(P1_JSON);
    await expect(readTailscaleServeStatus("darwin", runFile)).resolves.toEqual({
      status: "read",
      servedPorts: [
        { port: 443, localPort: 29695 },
        { port: 8443, localPort: 8001 },
        { port: 8444, localPort: 5193 },
        { port: 8445, localPort: 4851 },
        { port: 8446, localPort: 5233 },
      ],
    });
    expect(runFile).toHaveBeenCalledWith(
      "/Applications/Tailscale.app/Contents/MacOS/Tailscale",
      ["serve", "status", "--json"],
      expect.objectContaining({ timeout: 2000 }),
    );
  });

  it("empty output and {} both mean read with no served ports", async () => {
    await expect(readTailscaleServeStatus("linux", runFileResolving(""))).resolves.toEqual({ status: "read", servedPorts: [] });
    await expect(readTailscaleServeStatus("linux", runFileResolving("{}"))).resolves.toEqual({ status: "read", servedPorts: [] });
  });

  it("a TCP forward with no Web proxy has localPort null", async () => {
    const raw = JSON.stringify({ TCP: { "2222": { TCPForward: "127.0.0.1:2222" } }, Web: {} });
    await expect(readTailscaleServeStatus("linux", runFileResolving(raw))).resolves.toEqual({
      status: "read",
      servedPorts: [{ port: 2222, localPort: null }],
    });
  });

  it("a path handler (no root '/') or a non-proxy root handler has localPort null", async () => {
    const raw = JSON.stringify({
      TCP: { "8443": { HTTPS: true }, "8444": { HTTPS: true } },
      Web: {
        "normymac.tailabcd.ts.net:8443": { Handlers: { "/api": { Proxy: "http://127.0.0.1:9001" } } },
        "normymac.tailabcd.ts.net:8444": { Handlers: { "/": { Text: "hello" } } },
      },
    });
    await expect(readTailscaleServeStatus("linux", runFileResolving(raw))).resolves.toEqual({
      status: "read",
      servedPorts: [
        { port: 8443, localPort: null },
        { port: 8444, localPort: null },
      ],
    });
  });

  it("localhost and [::1] loopback forms are recognised too", async () => {
    const raw = JSON.stringify({
      TCP: { "8443": { HTTPS: true }, "8444": { HTTPS: true } },
      Web: {
        "n.ts.net:8443": { Handlers: { "/": { Proxy: "http://localhost:8001" } } },
        "n.ts.net:8444": { Handlers: { "/": { Proxy: "http://[::1]:8002" } } },
      },
    });
    await expect(readTailscaleServeStatus("linux", runFileResolving(raw))).resolves.toEqual({
      status: "read",
      servedPorts: [
        { port: 8443, localPort: 8001 },
        { port: 8444, localPort: 8002 },
      ],
    });
  });

  it("on darwin, falls back from the app bundle binary to tailscale on PATH when the bundle is missing (ENOENT)", async () => {
    const enoent = Object.assign(new Error("not found"), { code: "ENOENT" });
    const runFile: RunFile = vi.fn()
      .mockRejectedValueOnce(enoent)
      .mockResolvedValueOnce({ stdout: "{}" });
    await expect(readTailscaleServeStatus("darwin", runFile)).resolves.toEqual({ status: "read", servedPorts: [] });
    expect(runFile).toHaveBeenCalledTimes(2);
    expect((runFile as ReturnType<typeof vi.fn>).mock.calls[1]![0]).toBe("tailscale");
  });

  it("unreadable when every candidate program is missing (ENOENT)", async () => {
    const enoent = Object.assign(new Error("not found"), { code: "ENOENT" });
    const runFile: RunFile = vi.fn().mockRejectedValue(enoent);
    await expect(readTailscaleServeStatus("darwin", runFile)).resolves.toEqual({ status: "unreadable" });
    expect(runFile).toHaveBeenCalledTimes(2);
  });

  it("unreadable on a timeout, without trying a further candidate (RSK-002)", async () => {
    const timeout = Object.assign(new Error("killed"), { killed: true, signal: "SIGTERM" });
    const runFile: RunFile = vi.fn().mockRejectedValue(timeout);
    await expect(readTailscaleServeStatus("darwin", runFile)).resolves.toEqual({ status: "unreadable" });
    expect(runFile).toHaveBeenCalledTimes(1);
  });

  it("unreadable on unparsable output (Linux/other platforms only try tailscale once)", async () => {
    await expect(readTailscaleServeStatus("linux", runFileResolving("not json"))).resolves.toEqual({ status: "unreadable" });
  });

  it("runs exactly `serve status --json`, no other arguments (REQ-007)", async () => {
    const runFile = runFileResolving("{}");
    await readTailscaleServeStatus("linux", runFile);
    expect(runFile).toHaveBeenCalledWith("tailscale", ["serve", "status", "--json"], expect.objectContaining({ timeout: 2000 }));
  });

  it("CRR-003 (API-01): the call carries TAILSCALE_BE_CLI=1, so the macOS app-bundle binary stays in CLI mode with no shell ancestry", async () => {
    const runFile = runFileResolving(P1_JSON);
    await readTailscaleServeStatus("darwin", runFile);
    expect(runFile).toHaveBeenCalledWith(
      "/Applications/Tailscale.app/Contents/MacOS/Tailscale",
      ["serve", "status", "--json"],
      expect.objectContaining({ env: expect.objectContaining({ TAILSCALE_BE_CLI: "1" }) }),
    );
  });
});
