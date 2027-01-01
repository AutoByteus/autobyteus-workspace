import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LocalControlSocket,
  localControlSocketPath,
  requestAccessCodeParts,
} from "../../../src/node-access/services/local-control-socket.js";

/**
 * Design M-2 (autobyteus-661 access codes): setup codes on demand through the node's local control socket, inside an
 * access code's parts, never in a file or a log.
 */

const roots: string[] = [];
const sockets: LocalControlSocket[] = [];
afterEach(async () => {
  await Promise.all(sockets.splice(0).map((socket) => socket.close()));
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});
// A short folder: Unix socket paths are limited to about 104 bytes.
const dataDir = async () => { const dir = await fs.mkdtemp(path.join("/tmp", "ab-lcs-")); roots.push(dir); return dir; };
/** The VPN start where a case does not ask it. */
const NO_INSTALL = { install: async () => { throw new Error("not asked"); } };
const NO_VPN = { advance: async () => { throw new Error("not asked"); } };
/** One request line on the socket of `dir`, and the node's JSON answer. */
const ask = async (dir: string, request: string): Promise<unknown> => {
  const net = await import("node:net");
  return JSON.parse(await new Promise<string>((resolve) => {
    let received = "";
    const client = net.createConnection(path.join(dir, "node-access", "local-control.sock"), () => client.write(request));
    client.on("data", (chunk) => { received += chunk.toString(); });
    client.on("end", () => resolve(received));
  }));
};

describe.skipIf(process.platform === "win32")("LocalControlSocket", () => {
  it("reads a long path once and allows more than five seconds for the install", async () => {
    const dir = await dataDir();
    const install = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5100));
      return { state: "installed" as const, problem: null };
    });
    const socket = new LocalControlSocket(dir, { parts: async () => { throw new Error("not asked"); } }, NO_VPN, { install });
    sockets.push(socket);
    await socket.start();
    const request = { folder: "/folder/".repeat(90) };
    await expect(ask(dir, `application-install ${JSON.stringify(request)}\naccess-code\n`))
      .resolves.toEqual({ state: "installed", problem: null });
    await expect(ask(dir, `application-install {"folder":"/${"x".repeat(8200)}"}\n`)).resolves.toEqual({ error: "UNKNOWN_REQUEST" });
    expect(install).toHaveBeenCalledExactlyOnceWith(request);
  }, 12000);

  it("closes during an install without waiting for it", async () => {
    const dir = await dataDir();
    const install = vi.fn(() => new Promise<never>(() => {}));
    const socket = new LocalControlSocket(dir, { parts: async () => { throw new Error("not asked"); } }, NO_VPN, { install });
    sockets.push(socket);
    await socket.start();
    const net = await import("node:net");
    const client = net.createConnection(path.join(dir, "node-access", "local-control.sock"), () => {
      client.write('application-install {"folder":"/app"}\n');
    });
    const ended = new Promise<void>((resolve) => client.once("close", () => resolve()));
    client.resume();
    await vi.waitFor(() => expect(install).toHaveBeenCalledOnce());
    await socket.close();
    await ended;
  });

  it("NAS-32 answers `access-code` with a fresh code's parts on the node's own computer; the socket is mode 0600 in a 0700 folder", async () => {
    const dir = await dataDir();
    const answered = { nodeId: "srv_node", address: null, otherAddresses: ["http://192.0.2.10:29695"], setupCode: "code-one",
      expiresAt: "2026-11-08T10:30:00.000Z" };
    const parts = vi.fn(async () => answered);
    const socket = new LocalControlSocket(dir, { parts }, NO_VPN, NO_INSTALL);
    sockets.push(socket);
    await socket.start();
    const socketPath = path.join(dir, "node-access", "local-control.sock");
    expect((await fs.stat(socketPath)).mode & 0o777).toBe(0o600);
    expect((await fs.stat(path.dirname(socketPath))).mode & 0o777).toBe(0o700);
    await expect(requestAccessCodeParts(dir)).resolves.toEqual(answered);
    expect(parts).toHaveBeenCalledOnce();
    expect(await fs.readdir(path.join(dir, "node-access"))).toEqual(["local-control.sock"]);
  });

  it("refuses any other request (an older launcher's `setup-code` included), and a client of a node that is not running is told so", async () => {
    const dir = await dataDir();
    const socket = new LocalControlSocket(dir, { parts: async () => ({ nodeId: "srv_node", address: null, otherAddresses: [], setupCode: "x", expiresAt: "y" }) }, NO_VPN, NO_INSTALL);
    sockets.push(socket);
    await socket.start();
    await expect(ask(dir, "owner-credential\n")).resolves.toEqual({ error: "UNKNOWN_REQUEST" });
    await expect(ask(dir, "setup-code\n")).resolves.toEqual({ error: "UNKNOWN_REQUEST" });
    await expect(ask(dir, "vpn-start\n")).resolves.toEqual({ error: "UNKNOWN_REQUEST" });
    await socket.close();
    await expect(requestAccessCodeParts(dir)).rejects.toThrow(/not reachable/);
  });

  it("answers `vpn-start` with one look at the VPN start, passing the port and address as asked (autobyteus-945 C7)", async () => {
    const dir = await dataDir();
    const advance = vi.fn(async (_request: { port: unknown; address: unknown }) => ({ state: "installing" }));
    const socket = new LocalControlSocket(dir, { parts: async () => { throw new Error("not asked"); } }, { advance }, NO_INSTALL);
    sockets.push(socket);
    await socket.start();
    await expect(ask(dir, 'vpn-start {"port":51821,"address":"vpn.example.com"}\n')).resolves.toEqual({ state: "installing" });
    await expect(ask(dir, "vpn-start {}\n")).resolves.toEqual({ state: "installing" });
    expect(advance.mock.calls).toEqual([[{ port: 51821, address: "vpn.example.com" }], [{ port: null, address: null }]]);
    // The last one never ends its line: the node stops reading at its limit and answers.
    for (const unreadable of ["vpn-start [1]\n", "vpn-start {\n", `vpn-start {"address":"${"a".repeat(8192)}`]) {
      await expect(ask(dir, unreadable)).resolves.toEqual({ error: "FAILED", message: "The request could not be read." });
    }
    expect(advance).toHaveBeenCalledTimes(2);
  });

  it("a data folder whose socket path is too long gets a clear error, and the node starts without the socket", async () => {
    const longDir = path.join("/tmp", "a".repeat(90));
    expect(localControlSocketPath(longDir)).toMatchObject({ ok: false, message: expect.stringContaining("Use a shorter data folder path") });
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await new LocalControlSocket(longDir, { parts: async () => ({ nodeId: "srv_node", address: null, otherAddresses: [], setupCode: "x", expiresAt: "y" }) }, NO_VPN, NO_INSTALL).start();
    expect(error).toHaveBeenCalledWith(expect.stringContaining("local control socket not opened"));
    error.mockRestore();
    await expect(requestAccessCodeParts(longDir)).rejects.toThrow(/shorter data folder/);
  });
});

describe("localControlSocketPath", () => {
  it("uses a current-user named pipe derived from the data folder on Windows", () => {
    const pipe = localControlSocketPath("C:\\Users\\me\\AppData\\autobyteus", "win32");
    expect(pipe).toMatchObject({ ok: true, path: expect.stringMatching(/^\\\\\.\\pipe\\autobyteus-node-[0-9a-f]{24}$/) });
  });
});
