import fs from "node:fs/promises";
import path from "node:path";
import fastify from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { registerNodeAccessRoutes } from "../../../src/api/rest/node-access.js";
import { routeAccessFor } from "../../../src/api/security/node-route-permissions.js";
import { ACCESS_CODE_PREFIX, formatAccessCode, readAccessCode } from "../../../src/node-access/domain/access-code.js";
import { AccessCodeService } from "../../../src/node-access/services/access-code-service.js";
import { LocalControlSocket, requestAccessCodeParts } from "../../../src/node-access/services/local-control-socket.js";
import { runNodeAccessCli } from "../../../src/node-access/node-access-cli-command.js";

/**
 * autobyteus-661 pairing-contract §6, REQ-021: the access code, today's setup code (NA-5) with the node it is for and
 * where another computer reaches it. Made by the owner (Create access code) or on the node's computer (CLI, launcher).
 */

const NODE = "srv_8f2c41d0a9b3PoCNodeId000000000000000";
const SETUP = { setupCode: "setup-one-time", expiresAt: "2026-11-30T10:30:00.000Z" };
const cleanups: Array<() => Promise<unknown> | unknown> = [];
afterEach(async () => { for (const cleanup of cleanups.splice(0).reverse()) await cleanup(); });

const service = (reachable: string | null, others: string[] = []) => {
  const create = vi.fn(() => SETUP)
  return { create, codes: new AccessCodeService({ setupCodes: { create }, ownNodeId: async () => NODE,
    reachableAddresses: async () => (reachable ? { address: reachable, otherAddresses: others } : null) }) };
};
const bodyOf = (code: string) => JSON.parse(Buffer.from(code.slice(ACCESS_CODE_PREFIX.length), "base64url").toString("utf8"));

describe("access code format", () => {
  it("is abps_ + base64url of {nodeId, address, setupCode, expiresAt}, read back strictly", () => {
    const code = formatAccessCode({ nodeId: NODE, address: "http://100.88.80.80:8000", ...SETUP });
    expect(code.startsWith(ACCESS_CODE_PREFIX)).toBe(true);
    expect(JSON.parse(Buffer.from(code.slice(5), "base64url").toString("utf8"))).toEqual({ nodeId: NODE, address: "100.88.80.80:8000", ...SETUP });
    expect(readAccessCode(` ${code} `)).toEqual({ nodeId: NODE, address: "100.88.80.80:8000", otherAddresses: [], ...SETUP });
    for (const bad of ["", "abps_", "abps_!!!", `abpi_${code.slice(5)}`, ACCESS_CODE_PREFIX + Buffer.from('{"nodeId":"x"}').toString("base64url"),
      formatAccessCode({ nodeId: NODE, address: "no port", ...SETUP }), formatAccessCode({ nodeId: NODE, address: "1.2.3.4:5", setupCode: "c", expiresAt: "never" })]) {
      expect(readAccessCode(bad)).toBeNull();
    }
  });
});

describe("access code format: other addresses (autobyteus-944)", () => {
  const code = (body: Record<string, unknown>) => ACCESS_CODE_PREFIX + Buffer.from(JSON.stringify(body)).toString("base64url");
  const fields = { nodeId: NODE, address: "100.64.0.2:8000", ...SETUP };

  it("names the node's other addresses after the default: none left out, never the default again, at most 8", () => {
    const written = formatAccessCode({ ...fields, address: "http://100.64.0.2:8000", otherAddresses: ["http://192.0.2.10:29695", "100.64.0.2:8000", "192.0.2.10:29695"] });
    expect(bodyOf(written)).toEqual({ ...fields, otherAddresses: ["192.0.2.10:29695"] });
    expect(readAccessCode(written)).toEqual({ ...fields, otherAddresses: ["192.0.2.10:29695"] });
    expect(bodyOf(formatAccessCode({ ...fields, otherAddresses: ["100.64.0.2:8000"] }))).toEqual(fields);
    const many = Array.from({ length: 11 }, (_, index) => `192.0.2.${index + 1}:29695`);
    expect(readAccessCode(formatAccessCode({ ...fields, otherAddresses: many }))?.otherAddresses).toEqual(many.slice(0, 8));
  });

  it("is not an access code when its other addresses are malformed", () => {
    expect(readAccessCode(code(fields))).not.toBeNull();
    for (const otherAddresses of [null, "192.0.2.10:29695", [8000], ["192.0.2.10"], ["http://192.0.2.10:29695"], Array(9).fill("192.0.2.10:29695")]) {
      expect(readAccessCode(code({ ...fields, otherAddresses }))).toBeNull();
    }
  });
});

describe("AccessCodeService", () => {
  it("carries this node's reachable address and a fresh setup code; no address, no code", async () => {
    const reachable = service("http://100.88.80.80:8000");
    await expect(reachable.codes.address()).resolves.toBe("100.88.80.80:8000");
    const created = await reachable.codes.create();
    expect(readAccessCode(created.accessCode)).toEqual({ nodeId: NODE, address: "100.88.80.80:8000", otherAddresses: [], ...SETUP });
    expect(created).toMatchObject({ expiresAt: SETUP.expiresAt, address: "100.88.80.80:8000" });
    const none = service(null);
    await expect(none.codes.address()).resolves.toBeNull();
    await expect(none.codes.create()).rejects.toMatchObject({ code: "NODE_NO_REACHABLE_ADDRESS", statusCode: 409 });
    expect(none.create).not.toHaveBeenCalled();
  });

  it("autobyteus-944 AC-008 a code and the socket's parts carry the other addresses; the answer's address stays the default", async () => {
    const both = service("http://100.64.0.2:8000", ["http://192.0.2.10:29695"]);
    const created = await both.codes.create();
    expect(created.address).toBe("100.64.0.2:8000");
    expect(readAccessCode(created.accessCode)).toMatchObject({ address: "100.64.0.2:8000", otherAddresses: ["192.0.2.10:29695"] });
    await expect(both.codes.parts()).resolves.toEqual({ nodeId: NODE, address: "100.64.0.2:8000", otherAddresses: ["192.0.2.10:29695"], ...SETUP });
  });
});

/** The socket's other request, which these cases do not make. */
const NO_INSTALL = { install: async () => { throw new Error("not asked"); } };
const NO_VPN = { advance: async () => { throw new Error("not asked"); } };

describe.skipIf(process.platform === "win32")("access-code on the local control socket", () => {
  it("NAS-32 answers the code's parts on the node's own computer; the client adds an address when the node has none", async () => {
    const dir = await fs.mkdtemp(path.join("/tmp", "ab-acc-"));
    cleanups.push(() => fs.rm(dir, { recursive: true, force: true }));
    const { codes } = service(null);
    const socket = new LocalControlSocket(dir, codes, NO_VPN, NO_INSTALL);
    await socket.start();
    cleanups.push(() => socket.close());
    await expect(requestAccessCodeParts(dir)).resolves.toEqual({ nodeId: NODE, address: null, otherAddresses: [], ...SETUP });
  });
});

describe("node-access CLI access-code", () => {
  const run = async (args: string[]) => {
    const out: string[] = [];
    const err: string[] = [];
    const code = await runNodeAccessCli(args, { log: (line) => out.push(line), error: (line) => err.push(line) });
    return { code, out: out.join("\n"), err: err.join("\n") };
  };
  const nodeAt = async (reachable: string | null, others: string[] = []) => {
    const dir = await fs.mkdtemp(path.join("/tmp", "ab-cli-"));
    cleanups.push(() => fs.rm(dir, { recursive: true, force: true }));
    const socket = new LocalControlSocket(dir, service(reachable, others).codes, NO_VPN, NO_INSTALL);
    await socket.start();
    cleanups.push(() => socket.close());
    return dir;
  };

  it("NAS-32 prints an access code with the node's own address, or --address; none at all is exit 1", async () => {
    const reachable = await nodeAt("http://100.88.80.80:29695");
    const printed = await run(["access-code", "--data-dir", reachable]);
    expect(printed.code).toBe(0);
    const code = /Access code: (\S+)/.exec(printed.out)?.[1] ?? "";
    expect(readAccessCode(code)).toEqual({ nodeId: NODE, address: "100.88.80.80:29695", otherAddresses: [], ...SETUP });
    expect(printed.out).toContain(`Valid once, until ${SETUP.expiresAt}.`);
    const loopbackOnly = await nodeAt(null);
    const passed = await run(["access-code", "--data-dir", loopbackOnly, "--address", "192.168.2.124:8001"]);
    expect(readAccessCode(/Access code: (\S+)/.exec(passed.out)?.[1] ?? "")?.address).toBe("192.168.2.124:8001");
    const none = await run(["access-code", "--data-dir", loopbackOnly]);
    expect(none).toMatchObject({ code: 1, out: "" });
    expect(none.err).toContain("Pass --address <host:port>");
  });

  it("autobyteus-944 passes the node's other addresses on, without the one --address names", async () => {
    const dir = await nodeAt("http://100.64.0.2:29695", ["http://192.0.2.10:29695", "http://198.51.100.4:29695"]);
    const printed = async (args: string[]) =>
      readAccessCode(/Access code: (\S+)/.exec((await run(["access-code", "--data-dir", dir, ...args])).out)?.[1] ?? "");
    await expect(printed([])).resolves.toMatchObject({ address: "100.64.0.2:29695", otherAddresses: ["192.0.2.10:29695", "198.51.100.4:29695"] });
    await expect(printed(["--address", "192.0.2.10:29695"])).resolves.toMatchObject({ address: "192.0.2.10:29695", otherAddresses: ["198.51.100.4:29695"] });
  });

  it("refuses a malformed --address, an unknown command and the former setup-code (exit 2); a stopped node is exit 1", async () => {
    const dir = await nodeAt(null);
    const bad = await run(["access-code", "--data-dir", dir, "--address", "no port"]);
    expect(bad).toMatchObject({ code: 2, out: "" });
    expect(bad.err).toContain("--address must be <host>:<port>");
    expect(await run(["setup-code", "--data-dir", dir])).toMatchObject({ code: 2, out: "" });
    expect((await run(["setup-code", "--data-dir", dir])).err).toContain("setup-code is now access-code");
    expect(await run(["access-code"])).toMatchObject({ code: 2 });
    const stopped = await fs.mkdtemp(path.join("/tmp", "ab-cli-"));
    cleanups.push(() => fs.rm(stopped, { recursive: true, force: true }));
    expect(await run(["access-code", "--data-dir", stopped])).toMatchObject({ code: 1, out: "" });
  });
});

describe("this node's answer about an address (REST, autobyteus-944)", () => {
  it("NAS-55 is the owner's; it asks about the address given", async () => {
    const access = routeAccessFor({ method: "GET", route: "/rest/node-access/local-network", isWebSocketUpgrade: false });
    expect(access.kind === "clients" ? [...access.permitted] : access.kind).toEqual(["owner"]);
    const asked: string[] = [];
    const app = fastify();
    await app.register(async (rest) => registerNodeAccessRoutes(rest, { setupCodes: {} as never, ownerCredentials: {} as never, accessCodes: {} as never,
      launchController: async () => ({ desktopName: "x", since: "y" }), localNetworkOf: async (address) => { asked.push(address); return "notAccepted"; } }),
      { prefix: "/rest" });
    cleanups.push(() => app.close());
    const answer = await app.inject({ method: "GET", url: `/rest/node-access/local-network?address=${encodeURIComponent("http://192.0.2.10:29695")}` });
    expect(answer.json()).toEqual({ localNetwork: "notAccepted" });
    expect(asked).toEqual(["http://192.0.2.10:29695"]);
  });
});

describe("Create access code (REST)", () => {
  it("NAS-55 is the owner's; it says where the code would point, and 409 when no other computer could reach this node", async () => {
    for (const route of ["/rest/node-access/access-codes", "/rest/node-access/access-codes/address"]) {
      const access = routeAccessFor({ method: "POST", route, isWebSocketUpgrade: false });
      expect(access.kind === "clients" ? [...access.permitted] : access.kind).toEqual(["owner"]);
    }
    const build = async (reachable: string | null) => {
      const app = fastify();
      await app.register(async (rest) => registerNodeAccessRoutes(rest, { setupCodes: {} as never, ownerCredentials: {} as never, launchController: async () => ({ desktopName: "x", since: "y" }), localNetworkOf: async () => "none", accessCodes: service(reachable).codes }), { prefix: "/rest" });
      cleanups.push(() => app.close());
      return app;
    };
    const on = await build("http://100.88.80.80:8000");
    expect((await on.inject({ method: "GET", url: "/rest/node-access/access-codes/address" })).json()).toEqual({ address: "100.88.80.80:8000" });
    const made = await on.inject({ method: "POST", url: "/rest/node-access/access-codes" });
    expect(made.statusCode).toBe(201);
    expect(readAccessCode(made.json().accessCode)).toMatchObject({ nodeId: NODE, address: "100.88.80.80:8000" });
    expect(made.json()).toEqual({ accessCode: expect.any(String), expiresAt: SETUP.expiresAt, address: "100.88.80.80:8000" });
    const off = await build(null);
    expect((await off.inject({ method: "GET", url: "/rest/node-access/access-codes/address" })).json()).toEqual({ address: null });
    const refused = await off.inject({ method: "POST", url: "/rest/node-access/access-codes" });
    expect(refused.statusCode).toBe(409);
    expect(refused.json()).toMatchObject({ code: "NODE_NO_REACHABLE_ADDRESS" });
  });
});
