import { LOCAL_APPLICATION_INSTALL_REQUEST, NODE_LOCAL_CONTROL_SOCKET, type LocalApplicationInstallAnswer } from "@autobyteus/application-sdk-contracts";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import type { CreatedSetupCode } from "./setup-code-service.js";

/**
 * The node's local control socket (NA-5, design M-2): reachable only on the node's own computer by the data folder's
 * user (Unix socket with mode 0600 in a 0700 folder; on Windows a named pipe), or by `docker exec` into its
 * container. Protocol: one line in, one JSON line out, then the socket closes.
 *
 *   → `access-code\n`
 *   ← `{"nodeId":"srv_…","address":"host:port"|null,"otherAddresses":["host:port"],"setupCode":"…","expiresAt":"…"}\n`
 *     (the parts of an access code, autobyteus-661 pairing-contract §6: a fresh setup code, valid 30 minutes, single
 *     use; the client adds the address when the node has none, e.g. the Docker launcher, which knows where it published
 *     the node; a node in a container has no other addresses)
 *   → `vpn-start {"port":51820|null,"address":"203.0.113.7"|null}\n` (autobyteus-945, the cloud command)
 *   ← one look at starting this node's own VPN, answered at once; the launcher asks again every second:
 *     `{"state":"installing"|"starting"}`, `{"state":"running","joinCode":…,"expiresAt":…,"port":…,"address":…}` or
 *     `{"error":…,"message":…}`
 *   → `application-install {"folder":"/absolute/package/folder"}\n` (the local devkit)
 *   ← `{"error":"UNKNOWN_REQUEST"}\n` for anything else (an older launcher's `setup-code` included: update it)
 *
 * The codes are written only to the client that asked; never to a file or a log.
 */
const ACCESS_CODE_REQUEST = "access-code";
const VPN_START_REQUEST = "vpn-start ";

/** The parts of an access code the socket answers with. */
type AccessCodeParts = Readonly<{ nodeId: string; address: string | null; otherAddresses: readonly string[] } & CreatedSetupCode>;

/** The longest Unix socket path the platforms accept (macOS: 104 bytes including the terminator; Linux: 108). */
const MAX_UNIX_SOCKET_PATH_BYTES = 103;
/** Leave room for an absolute folder path and JSON escaping. */
const MAX_REQUEST_BYTES = 8 * 1024;
const INSTALL_PREFIX = LOCAL_APPLICATION_INSTALL_REQUEST + " ";

/** The one step the socket asks of the VPN start (the node's private network implements it). */
type VpnStart = Readonly<{ advance(request: Readonly<{ port: unknown; address: unknown }>): Promise<object> }>;

type LocalControlSocketPath =
  | Readonly<{ ok: true; path: string }>
  | Readonly<{ ok: false; message: string }>;

/** Where the node with this data folder listens. Both the node and its clients (the CLI, the launcher) use it. */
export const localControlSocketPath = (dataDir: string, platform: NodeJS.Platform = process.platform): LocalControlSocketPath => {
  const resolvedDataDir = path.resolve(dataDir);
  if (platform === "win32") {
    const id = createHash("sha256").update(resolvedDataDir.toLowerCase(), "utf8").digest("hex").slice(0, 24);
    return { ok: true, path: `\\\\.\\pipe\\autobyteus-node-${id}` };
  }
  const socketPath = path.join(resolvedDataDir, NODE_LOCAL_CONTROL_SOCKET);
  if (Buffer.byteLength(socketPath, "utf8") > MAX_UNIX_SOCKET_PATH_BYTES) {
    return {
      ok: false,
      message: `The node's local control socket path is ${Buffer.byteLength(socketPath, "utf8")} bytes, longer than the `
        + `${MAX_UNIX_SOCKET_PATH_BYTES} bytes a Unix socket path may have: ${socketPath}. Use a shorter data folder path.`,
    };
  }
  return { ok: true, path: socketPath };
};

export class LocalControlSocket {
  private readonly connections = new Set<net.Socket>();
  private server: net.Server | null = null;

  constructor(
    private readonly dataDir: string,
    private readonly accessCodes: Readonly<{ parts(): Promise<AccessCodeParts> }>,
    private readonly vpnStart: VpnStart,
    private readonly applications: { install(request: unknown): Promise<LocalApplicationInstallAnswer> },
  ) {}

  /** Opens the socket. A path the platform cannot use is reported and the node starts without the socket. */
  async start(): Promise<void> {
    const location = localControlSocketPath(this.dataDir);
    if (!location.ok) {
      console.error(`Node access: local control socket not opened. ${location.message}`);
      return;
    }
    if (process.platform !== "win32") {
      await fs.mkdir(path.dirname(location.path), { recursive: true, mode: 0o700 });
      await fs.chmod(path.dirname(location.path), 0o700);
      await fs.rm(location.path, { force: true });
    }
    const server = net.createServer((socket) => this.answer(socket));
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(location.path, () => {
        server.off("error", reject);
        resolve();
      });
    });
    if (process.platform !== "win32") {
      await fs.chmod(location.path, 0o600);
    }
    this.server = server;
  }

  async close(): Promise<void> {
    const server = this.server;
    this.server = null;
    if (!server) return;
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      for (const connection of this.connections) connection.destroy();
    });
  }

  private answer(socket: net.Socket): void {
    this.connections.add(socket);
    socket.once("close", () => this.connections.delete(socket));
    let received = "";
    socket.setEncoding("utf8");
    socket.setTimeout(5_000, () => socket.destroy());
    socket.on("error", () => undefined);
    socket.on("data", (chunk: string) => {
      received += chunk;
      const newline = received.indexOf("\n");
      const line = newline < 0 ? received : received.slice(0, newline);
      const tooLong = Buffer.byteLength(line) > MAX_REQUEST_BYTES;
      if (newline < 0 && !tooLong) return;
      socket.removeAllListeners("data");
      socket.setTimeout(0); // Five seconds to read the request, not to complete an install.
      const request = tooLong ? (line.startsWith(VPN_START_REQUEST) ? VPN_START_REQUEST : "") : line.trim();
      void this.reply(request).then((reply) => socket.end(`${JSON.stringify(reply)}\n`), () => socket.end(`${JSON.stringify({ error: "FAILED" })}\n`));
    });
  }

  private async reply(request: string): Promise<unknown> {
    if (request === ACCESS_CODE_REQUEST) return this.accessCodes.parts();
    if (request.startsWith(INSTALL_PREFIX)) {
      let value: unknown;
      try { value = JSON.parse(request.slice(INSTALL_PREFIX.length)); } catch { value = null; }
      return this.applications.install(value);
    }
    if (request.startsWith(VPN_START_REQUEST)) {
      const asked = vpnRequestOf(request.slice(VPN_START_REQUEST.length));
      return asked ? this.vpnStart.advance(asked) : { error: "FAILED", message: "The request could not be read." };
    }
    return { error: "UNKNOWN_REQUEST" };
  }
}

/** The JSON object after `vpn-start`; `null` when it is not one. Its values are the VPN start's to check. */
const vpnRequestOf = (json: string): Readonly<{ port: unknown; address: unknown }> | null => {
  try {
    const value: unknown = JSON.parse(json);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const { port, address } = value as { port?: unknown; address?: unknown };
    return { port: port ?? null, address: address ?? null };
  } catch {
    return null;
  }
};

/** The client side: asks the node with this data folder for the parts of an access code. Used by the node-access CLI. */
export const requestAccessCodeParts = async (dataDir: string): Promise<AccessCodeParts> => {
  const location = localControlSocketPath(dataDir);
  if (!location.ok) throw new Error(location.message);
  return new Promise<AccessCodeParts>((resolve, reject) => {
    let received = "";
    const socket = net.createConnection(location.path, () => socket.write(`${ACCESS_CODE_REQUEST}\n`));
    socket.setEncoding("utf8");
    socket.setTimeout(5_000, () => socket.destroy(new Error("The node did not answer in time.")));
    socket.on("data", (chunk: string) => { received += chunk; });
    socket.on("error", (error) => reject(new Error(`The node is not reachable at ${location.path}: ${error.message}`)));
    socket.on("end", () => {
      try {
        const reply = JSON.parse(received) as Partial<AccessCodeParts> & { error?: string };
        if (typeof reply.nodeId === "string" && typeof reply.setupCode === "string" && typeof reply.expiresAt === "string" && Array.isArray(reply.otherAddresses)) {
          resolve({ nodeId: reply.nodeId, address: typeof reply.address === "string" ? reply.address : null, otherAddresses: reply.otherAddresses,
            setupCode: reply.setupCode, expiresAt: reply.expiresAt });
        } else {
          reject(new Error(reply.error === "UNKNOWN_REQUEST"
            ? "This node did not answer access-code: update it, then try again."
            : `The node refused the request: ${reply.error ?? "no access code"}`));
        }
      } catch {
        reject(new Error("The node's answer could not be read."));
      }
    });
  });
};

