/**
 * Node installs on a real image node through GraphQL (autobyteus-344 and autobyteus-884).
 *
 * A test-owned container from an image older than its vendors' newest runtimes (default `autobyteus/autobyteus-server:beta`,
 * which also lacks dsh), bound to 127.0.0.1 on a free port with fresh anonymous volumes, runs this worktree's server
 * package mounted read-only over `/opt/autobyteus/server-package` (TESTING.md, Docker server nodes). The image has
 * `/opt/autobyteus/system-level`, so the node installs its agent runtimes into `/home/autobyteus/data/agent-runtimes` with
 * the real installer and the private Node (Linux only, so these cases need a container). The test reaches the node as
 * the desktop app does: a setup code from the node's CLI, exchanged for an owner credential.
 *
 * Every version is a real vendor version. The node starts with automatic updates off (`AUTO_UPDATE_AGENT_RUNTIMES=false`)
 * so the cases decide when anything installs. The node reads each runtime's newest version from its vendor; its npm
 * installs go through `npm_config_registry`, a registry in this test that passes every request to registry.npmjs.org,
 * except that, when a case asks for it, Codex's newest version is a broken copy (`codex --version` exits 1) — a newest
 * version that does not start on this node.
 *
 * NI-01 (AC-007, UC-007, DS-002): automatic updates off: the check finds the newer versions and a pass goes by; nothing
 *   installs or updates (dsh, missing on the image, stays missing) and the image copies stay in use; five shims.
 * NI-02 (UC-004, C-10): three manual updates at the same time (one npm install and two vendor scripts) all succeed, each
 *   records just the active copy. The shims run the new versions and nothing is left in staging.
 * NI-04 (AC-005, C-10): Codex's newest version fails its check: the node keeps the version it had, which still runs,
 *   skips the broken one and Update refuses it.
 * NI-05 (T-1, UC-001, DS-001, DS-009): automatic updates on: the next check installs dsh into the store with the private
 *   Node, the server (whose `PATH` starts with the store's `bin`; dsh exists nowhere else) finds it available, and the
 *   skipped versions are not installed.
 * NI-06 (UC-009, UC-008): a restart keeps the store, the active and skipped versions and the files in the
 *   runtimes' home folders.
 *
 * Gate: RUN_NODE_INSTALLS_CONTAINER_E2E=1, Docker, and NODE_INSTALLS_CONTAINER_SERVER_PACKAGE: this worktree's server
 * package for the image's platform, built with
 *   docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package \
 *     --platform linux/<arch> --output type=local,dest=<new folder> .
 * NODE_INSTALLS_CONTAINER_IMAGE names the image, NODE_INSTALLS_CONTAINER_HOST the name the container reaches this test's
 * registry at (default `host.docker.internal`). The image must be older than the vendors' newest Codex, Claude Code and
 * Grok Build and lack dsh, as `:beta` 1.5.16-beta.1 is. Needs the network (npm, nodejs.org, the vendors). The container is
 * removed with its volumes. Command (in autobyteus-server-ts):
 *   RUN_NODE_INSTALLS_CONTAINER_E2E=1 NODE_INSTALLS_CONTAINER_SERVER_PACKAGE=<folder> \
 *     pnpm exec vitest run tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts --no-watch
 * NI-07: stable Update, Switch, a real agent on a local model and restart.
 * NI-08 alone: set NODE_INSTALLS_NATIVE_IMAGE to the branch image tag (fresh volumes, no package or level mount).
 * NI-09 alone: set NODE_INSTALLS_AUTOMATIC_GROK=1 with the package and older image. Needs an available
 * stable update, so use a separate container from NI-02 (which installs that same update manually).
 * NODE_INSTALLS_CONTAINER_EVIDENCE_DIR (optional) receives each case's summary.
 */
import { grokNodeInstalls } from "../../helpers/grok-node-installs.js";
import { dockerNodeSystemLevel } from "../../../support/docker-node-system-level.js";
import { execFile } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { create as createTar } from "tar";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { attachOwnerCredential } from "../../../../../test-support/node-access/owner-credential-attachment.mjs";
import { readAccessCode } from "../../../../src/node-access/domain/access-code.js";

type Json = Record<string, any>;
const execFileAsync = promisify(execFile);
const GATE = process.env.RUN_NODE_INSTALLS_CONTAINER_E2E === "1";
const PACKAGE_DIR = process.env.NODE_INSTALLS_CONTAINER_SERVER_PACKAGE ?? "";
const IMAGE = process.env.NODE_INSTALLS_CONTAINER_IMAGE ?? "autobyteus/autobyteus-server:beta";
const HOST_NAME = process.env.NODE_INSTALLS_CONTAINER_HOST ?? "host.docker.internal";
const EVIDENCE_DIR = process.env.NODE_INSTALLS_CONTAINER_EVIDENCE_DIR?.trim() || "";
const level = dockerNodeSystemLevel();
const NATIVE = process.env.NODE_INSTALLS_NATIVE_IMAGE;
const AUTOMATIC_GROK = process.env.NODE_INSTALLS_AUTOMATIC_GROK === "1";
const READY = GATE && (!!NATIVE || (!!PACKAGE_DIR && fs.existsSync(path.join(PACKAGE_DIR, "dist", "app.js"))));
const STORE = "/home/autobyteus/data/agent-runtimes";
const CODEX = "codex_app_server";
const CLAUDE = "claude_agent_sdk";
const AGY = "antigravity_cli";
const GROK = "grok_build";
const DSH = "deepseek_harness";
const COMMAND: Readonly<Record<string, string>> = { [CODEX]: "codex", [CLAUDE]: "claude", [AGY]: "agy", [GROK]: "grok", [DSH]: "dsh" };
/** One update pass ticks every minute; a little over a tick. */
const ONE_PASS_MS = 75_000;
const container = `ab344-node-installs-${randomBytes(4).toString("hex")}`;
const ROW = `runtimeKind installed installedVersion skippedVersion { version }
  updates { state latestVersion channel newerChannel { channel version switchCommand } } operation { kind state fromVersion toVersion error }`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(check: () => T | null | undefined | false | Promise<T | null | undefined | false>, label: string, ms = 180_000): Promise<T> => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) {
    try { const value = await check(); if (value) return value; } catch (error) { last = error; }
    await wait(1_000);
  }
  throw new Error(`Timed out: ${label}${last ? ` (${String(last)})` : ""}`);
};
const freePort = () => new Promise<number>((resolve, reject) => {
  const server = net.createServer();
  server.once("error", reject);
  server.listen(0, "127.0.0.1", () => { const port = (server.address() as net.AddressInfo).port; server.close(() => resolve(port)); });
});
const docker = async (...args: string[]) => (await execFileAsync("docker", args, { maxBuffer: 64 * 1024 * 1024 })).stdout;
const record = async (name: string, value: unknown) => {
  if (!EVIDENCE_DIR) return;
  await fsp.mkdir(EVIDENCE_DIR, { recursive: true });
  await fsp.writeFile(path.join(EVIDENCE_DIR, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
};

/** The test's npm registry: registry.npmjs.org, where a package asked for has a broken copy as its newest version. */
class TestRegistry {
  private server: http.Server | null = null;
  private readonly dir = fs.mkdtempSync(path.join(os.tmpdir(), "ab344-registry-"));
  private readonly broken = new Map<string, string>();
  private readonly tarballs = new Map<string, Buffer>();
  private slowScope: Readonly<{ prefix: string; ms: number }> | null = null;
  readonly served: string[] = [];
  /** Tarballs streamed slowly so far, by path. */
  readonly slowStarted: string[] = [];
  port = 0;

  async start(): Promise<void> {
    this.server = http.createServer((req, res) => { void this.answer(req, res); });
    await new Promise<void>((resolve) => this.server!.listen(0, "127.0.0.1", resolve));
    this.port = (this.server.address() as net.AddressInfo).port;
  }

  async stop(): Promise<void> {
    this.server?.closeAllConnections();
    await new Promise<void>((resolve) => (this.server ? this.server.close(() => resolve()) : resolve()));
    fs.rmSync(this.dir, { recursive: true, force: true });
  }

  /** From now on the package's newest version installs a copy whose `bin` (the entry the node runs) exits 1. */
  breakNewest(packageName: string, bin: string): void { this.broken.set(packageName, bin); }

  /** From now on tarballs whose path starts with `/<prefix>` are streamed over `ms` (an install still downloading). */
  slow(prefix: string, ms: number): void { this.slowScope = { prefix: `/${prefix}`, ms }; }

  private async streamSlowly(res: http.ServerResponse, body: Buffer, ms: number): Promise<void> {
    res.writeHead(200, { "content-type": "application/octet-stream", "content-length": String(body.length) });
    const steps = 60;
    const size = Math.ceil(body.length / steps);
    for (let offset = 0; offset < body.length; offset += size) {
      res.write(body.subarray(offset, offset + size));
      await wait(ms / steps);
    }
    res.end();
  }

  private async brokenTarball(packageName: string, version: string, bin: string): Promise<Buffer> {
    const key = `${packageName}@${version}`;
    const known = this.tarballs.get(key);
    if (known) return known;
    const root = await fsp.mkdtemp(path.join(this.dir, "pkg-"));
    await fsp.mkdir(path.join(root, "package", path.dirname(bin)), { recursive: true });
    await fsp.writeFile(path.join(root, "package", "package.json"), JSON.stringify({ name: packageName, version, bin: { [path.basename(bin, ".js")]: bin } }));
    await fsp.writeFile(path.join(root, "package", bin), `#!/usr/bin/env node\nconsole.error("ab344 broken ${key}");\nprocess.exit(1);\n`, { mode: 0o755 });
    const file = path.join(root, "broken.tgz");
    await createTar({ gzip: true, cwd: root, file, portable: true }, ["package"]);
    const tarball = await fsp.readFile(file);
    this.tarballs.set(key, tarball);
    return tarball;
  }

  private async answer(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const url = req.url ?? "/";
    try {
      const own = /^\/ab344-broken\/(.+)\.tgz$/.exec(url);
      if (own && this.tarballs.has(decodeURIComponent(own[1]!))) {
        this.served.push(decodeURIComponent(own[1]!));
        res.writeHead(200, { "content-type": "application/octet-stream" }).end(this.tarballs.get(decodeURIComponent(own[1]!)));
        return;
      }
      const upstream = await fetch(`https://registry.npmjs.org${url}`, { headers: { accept: req.headers.accept ?? "application/json" } });
      const body = Buffer.from(await upstream.arrayBuffer());
      const slow = this.slowScope;
      if (slow && upstream.ok && url.startsWith(slow.prefix) && url.includes("/-/")) {
        this.slowStarted.push(url);
        await this.streamSlowly(res, body, slow.ms);
        return;
      }
      const packageName = decodeURIComponent(url.split("?")[0]!.slice(1));
      const bin = this.broken.get(packageName);
      if (bin && upstream.ok) {
        const doc = JSON.parse(body.toString("utf8")) as Json;
        const version = doc["dist-tags"]?.latest as string;
        const tarball = await this.brokenTarball(packageName, version, bin);
        doc.versions[version] = {
          name: packageName, version, bin: { [path.basename(bin, ".js")]: bin },
          dist: {
            tarball: `http://${HOST_NAME}:${this.port}/ab344-broken/${encodeURIComponent(`${packageName}@${version}`)}.tgz`,
            shasum: createHash("sha1").update(tarball).digest("hex"),
            integrity: `sha512-${createHash("sha512").update(tarball).digest("base64")}`,
          },
        };
        res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(doc));
        return;
      }
      res.writeHead(upstream.status, { "content-type": upstream.headers.get("content-type") ?? "application/json" }).end(body);
    } catch (error) {
      res.writeHead(502).end(String(error));
    }
  }
}

describe.skipIf(!READY)("Node installs on a real image node, through GraphQL", () => {
  const registry = new TestRegistry();
  let url = "";
  let detach: (() => void) | null = null;
  const image: Record<string, string | null> = {};

  const gql = async <T = any>(query: string, variables: Json = {}): Promise<{ data?: T; errors?: Array<{ message: string; extensions?: Json }> }> =>
    await (await fetch(`${url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) })).json() as never;
  const data = async <T = any>(query: string, variables: Json = {}): Promise<T> => {
    const body = await gql<T>(query, variables);
    if (!body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  const rows = async (): Promise<Record<string, Json>> =>
    Object.fromEntries((await data<{ agentRuntimes: Json[] }>(`{ agentRuntimes { ${ROW} } }`)).agentRuntimes.map((row) => [row.runtimeKind, row]));
  const check = async () => { await data("mutation { checkAgentRuntimes }"); };
  const refusal = async (mutation: string, kind: string): Promise<Json | null> => {
    const body = await gql(mutation, { kind });
    return body.errors?.[0] ? { code: body.errors[0].extensions?.code, message: body.errors[0].message } : null;
  };
  const update = (kind: string) => refusal("mutation($kind:String!){ updateAgentRuntime(runtimeKind: $kind) }", kind);
  const storeState = async (): Promise<Json> =>
    JSON.parse(await docker("exec", container, "cat", STORE + "/state.json")).runtimes;
  const shimVersion = async (kind: string) =>
    (await docker("exec", container, "sh", "-c", `${STORE}/bin/${COMMAND[kind]} --version 2>&1 || true`)).trim();
  const staging = async () => (await docker("exec", container, "sh", "-c", `ls -A ${STORE}/.staging 2>/dev/null; ls -d ${STORE}/.npm-cache 2>/dev/null || true`))
    .split("\n").filter(Boolean);
  const settled = async (kinds: string[], label: string, ms: number) => await until(async () => {
    const current = await rows();
    return kinds.every((kind) => current[kind]!.operation && current[kind]!.operation.state !== "RUNNING") ? current : null;
  }, label, ms);
  const healthy = () => until(async () => (await fetch(`${url}/rest/health`)).ok, "the node's health", 300_000);

  const grok = grokNodeInstalls({ container, docker, data, until, row: async () => (await rows())[GROK]! });
  let home: string;
  beforeAll(async () => {
    if (!READY) return;
    if (!NATIVE) await registry.start();
    const port = await freePort();
    url = `http://127.0.0.1:${port}`;
    await docker("run", "-d", "--name", container, "--cap-add", "SYS_ADMIN", "--security-opt", "seccomp=unconfined",
      "-p", `127.0.0.1:${port}:8000`, "-e", `AUTOBYTEUS_SERVER_HOST=${url}`, "-e", "AUTO_UPDATE_AGENT_RUNTIMES=false",
      ...await grok.localModel(HOST_NAME),
      ...(NATIVE ? [] : ["-e", `npm_config_registry=http://${HOST_NAME}:${registry.port}/`]),
      "-v", "/home/autobyteus/data", "-v", "/root", "-v", "/app/autobyteus-server-ts/workspace", "-v", "/home/vncuser/.config/chromium",
      ...(NATIVE ? [NATIVE] : ["-v", `${path.resolve(PACKAGE_DIR)}:/opt/autobyteus/server-package:ro`, ...level.mount(), IMAGE]));
    await healthy();
    const setup = await docker("exec", container, "node", "/opt/autobyteus/server-package/dist/node-access-cli.js", "access-code",
      "--data-dir", "/home/autobyteus/data", "--address", new URL(url).host);
    const setupCode = readAccessCode(/Access code: (\S+)/.exec(setup)?.[1] ?? "")?.setupCode;
    const exchange = await fetch(`${url}/rest/node-access/setup-exchanges`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ setupCode, desktopName: "ab344 node installs test" }) });
    expect(exchange.status).toBe(201);
    detach = attachOwnerCredential(url, ((await exchange.json()) as { credential: string }).credential);
    // Files a vendor login would leave in each runtime's home folder (UC-008): no credential, only markers.
    await docker("exec", container, "sh", "-c", "for d in .codex .claude .gemini .grok; do mkdir -p /root/$d && echo ab344 > /root/$d/ab344-marker; done");
    home = await grok.marker();
  }, 420_000);

  afterAll(async () => {
    detach?.();
    if (READY) {
      await record("NI-container-log-tail", (await docker("logs", "--tail", "300", container).catch(() => "")).split("\n"));
      await execFileAsync("docker", ["rm", "-f", "-v", container]).catch(() => undefined);
      level.dispose();
      await grok.dispose();
    }
    await registry.stop();
  }, 120_000);

  if (NATIVE) {
    it("NI-08: fresh native image reports unified 2.x without Switch", async () => {
      await check();
      const base = await grok.checked("unified");
      expect(base.installedVersion).toMatch(/^2\./);
      const active = await until(async () => (await storeState()).grok, "image reconciliation");
      expect(active).toEqual({ active: { source: "image", version: base.installedVersion } });
      await record("NI-08", { base });
    }, 5 * 60_000);
    return;
  }

  if (AUTOMATIC_GROK) {
    it("NI-09: running Grok blocks Update and Switch; automatic update waits and stays on stable", async () => {
      await check();
      const result = await grok.automaticUpdate(url);
      expect(await grok.files()).toBe(home);
      await record("NI-09", result);
    }, 20 * 60_000);
    return;
  }

  it("NI-01 (AC-007): automatic updates off: newer versions are found, a pass goes by, nothing installs or updates", async () => {
    const mode = await data<{ agentRuntimeInstallMode: string; updateAutomationSettings: Json }>(
      "{ agentRuntimeInstallMode updateAutomationSettings { checksAgentRuntimes automaticUpdates { agentRuntimes } } }");
    expect(mode.agentRuntimeInstallMode).toBe("NODE");
    expect(mode.updateAutomationSettings).toMatchObject({ checksAgentRuntimes: true, automaticUpdates: { agentRuntimes: false } });
    const shims = (await docker("exec", container, "ls", `${STORE}/bin`)).split("\n").filter(Boolean).sort();
    expect(shims).toEqual(["agy", "claude", "codex", "dsh", "grok"]);

    await check();
    const found = await until(async () => {
      const current = await rows();
      return [CODEX, CLAUDE, GROK].every((kind) => current[kind]!.updates.state === "UPDATE_AVAILABLE") ? current : null;
    }, "newer versions found", 180_000);
    await wait(ONE_PASS_MS);
    const after = await rows();
    const state = JSON.parse(await docker("exec", container, "cat", `${STORE}/state.json`)) as Json;
    await record("NI-01", { mode, shims, found, after, state });
    for (const kind of [CODEX, CLAUDE, AGY, GROK]) {
      image[kind] = found[kind]!.installedVersion;
      expect(after[kind]!.installedVersion, kind).toBe(found[kind]!.installedVersion);
      expect(after[kind]!.operation, kind).toBeNull();
      expect(state.runtimes[COMMAND[kind]!].active.source, kind).toBe("image");
    }
    expect(after[DSH]!.installed, "dsh stays missing").toBe(false);
    expect(after[DSH]!.operation).toBeNull();
  }, 10 * 60_000);

  it("NI-02 (C-10): three updates at the same time all succeed, record only the active copies and leave nothing in staging", async () => {
    // What a node's first pass on an older image does: installs of several runtimes at once. Claude's download is held
    // open, so Grok's and Antigravity's scripts can finish while the npm install still runs.
    const kinds = [GROK, CLAUDE, AGY];
    await check();
    const before = await until(async () => {
      const current = await rows();
      return kinds.every(kind => current[kind]!.updates.state === "UPDATE_AVAILABLE") ? current : null;
    }, "three updates available");
    registry.slow("@anthropic-ai/claude-code", 120_000);
    expect(await update(CLAUDE), CLAUDE).toBeNull();
    await until(() => registry.slowStarted.length > 0, "Claude's download under way", 300_000);
    const started = await Promise.all([GROK, AGY].map(async (kind) => [kind, await update(kind)] as const));
    for (const [kind, refused] of started) expect(refused, kind).toBeNull();
    const firstDone = await until(async () => {
      const current = await rows();
      return [GROK, AGY].some((kind) => current[kind]!.operation && current[kind]!.operation.state !== "RUNNING") ? current : null;
    }, "an update finished", 10 * 60_000);
    const claudeWhenOtherFinished = firstDone[CLAUDE]!.operation?.state;
    const done = await settled(kinds, "the three updates", 15 * 60_000);
    registry.slow("-none-", 0);
    const shims = Object.fromEntries(await Promise.all(kinds.map(async (kind) => [kind, await shimVersion(kind)] as const)));
    const left = await staging();
    const state = await storeState();
    await record("NI-02", { kinds, state, claudeWhenOtherFinished, slowTarballs: registry.slowStarted,
      operations: kinds.map((kind) => done[kind]!.operation), rows: kinds.map((kind) => done[kind]), shims, left });
    expect(claudeWhenOtherFinished, "Claude's install still ran when another finished").toBe("RUNNING");
    for (const kind of kinds) {
      expect(done[kind]!.operation, kind).toMatchObject({ kind: "UPDATE", state: "SUCCEEDED", error: null });
      expect(done[kind]!.installedVersion, kind).not.toBe(before[kind]!.installedVersion);
      expect(state[COMMAND[kind]!], kind).toEqual({ active: { source: "store", version: done[kind]!.installedVersion } });
      expect(shims[kind], kind).toContain(done[kind]!.installedVersion);
    }
    expect(left, "nothing left in .staging or the npm cache").toEqual([]);
  }, 20 * 60_000);

  it("NI-07: stable Update, Switch, agent tool and unified restart", async () => {
    await check();
    let stable = await grok.checked("stable");
    if (stable.updates.state === "UPDATE_AVAILABLE") {
      expect(await update(GROK)).toBeNull();
      expect((await settled([GROK], "stable update", 360000))[GROK]!.operation.state).toBe("SUCCEEDED");
      stable = await grok.checked("stable");
    }
    expect(stable.updates.state).toBe("UP_TO_DATE");
    expect(await grok.version()).toMatch(/\[alpha\]$/);
    expect(await grok.files()).toBe(home);
    const switched = await grok.switchTo(stable);
    // A turn might still be reading from the replaced folder. It only goes at restart.
    for (const version of [stable.installedVersion, switched.installedVersion]) {
      expect((await docker("exec", container, "ls", "-A", STORE + "/grok/" + version)).trim()).toBe("grok");
    }
    expect(await staging()).toEqual([]);
    expect(await grok.files()).toBe(home);
    const state = await storeState();
    expect(state.grok).toEqual({ active: { source: "store", version: switched.installedVersion } });
    await grok.agent(url, "unified");
    await docker("restart", "-t", "60", container);
    await healthy();
    await check();
    const restarted = await grok.checked("unified");
    expect(restarted.installedVersion).toBe(switched.installedVersion);
    expect((await storeState()).grok).toEqual(state.grok);
    await until(async () => (await docker("exec", container, "ls", "-A", STORE + "/grok")).trim()
      === switched.installedVersion, "only the unified version remains after restart");
    expect(await grok.files()).toBe(home);
    await record("NI-07", { stable, switched, restarted, state });
  }, 20 * 60_000);

  it("NI-04 (AC-005): Codex's newest version does not start: the node keeps the version it had and skips the broken one", async () => {
    const newest = await until(async () => {
      const row = (await rows())[CODEX]!;
      return row.updates.state === "UPDATE_AVAILABLE" ? row.updates.latestVersion as string : null;
    }, "Codex update available after restart");
    registry.breakNewest("@openai/codex", "bin/codex.js");
    expect(await update(CODEX)).toBeNull();
    const done = await settled([CODEX], "the Codex update", 10 * 60_000);
    const row = done[CODEX]!;
    const shim = await shimVersion(CODEX);
    const left = await staging();
    await until(async () => (await rows())[CODEX]!.updates.state !== "CHECKING", "Codex recheck");
    const refused = await update(CODEX);
    await record("NI-04", { newest, served: registry.served, row, shim, left, refused });
    expect(registry.served, "the broken copy was installed").toContain(`@openai/codex@${newest}`);
    expect(row.operation).toMatchObject({ kind: "UPDATE", state: "FAILED" });
    expect(row.operation.error).toContain("did not start");
    expect(row.installedVersion).toBe(image[CODEX]);
    expect(row.skippedVersion).toEqual({ version: newest });
    expect((await storeState()).codex).toEqual({
      active: { source: "image", version: image[CODEX] },
      skipped: { version: newest, reason: "failedCheck" },
    });
    expect(shim).toContain(image[CODEX]!);
    expect(left).toEqual([]);
    expect(refused?.code).toBe("AGENT_RUNTIME_VERSION_SKIPPED");
    expect(refused?.message).toContain("did not start");
  }, 15 * 60_000);

  it("NI-05 (T-1): automatic updates on: the next check installs dsh with the private Node; skipped versions stay out", async () => {
    await data("mutation { setAutomaticUpdates(kind: AGENT_RUNTIME, enabled: true) { automaticUpdates { agentRuntimes } } }");
    await check();
    const operations: Json[] = [];
    const installed = await until(async () => {
      const row = (await rows())[DSH]!;
      if (row.operation) operations.push(row.operation);
      return row.operation && row.operation.state !== "RUNNING" ? row : null;
    }, "dsh installed by the node", 15 * 60_000);
    const availability = await until(async () => {
      const value = (await data<{ runtimeAvailability: Json }>(`{ runtimeAvailability(runtimeKind: "${DSH}") { enabled reason } }`)).runtimeAvailability;
      return value.enabled ? value : null;
    }, "dsh available to the server", 120_000).catch(async () => (await data<{ runtimeAvailability: Json }>(`{ runtimeAvailability(runtimeKind: "${DSH}") { enabled reason } }`)).runtimeAvailability);
    await wait(ONE_PASS_MS);
    const after = await rows();
    const shim = await shimVersion(DSH);
    const store = (await docker("exec", container, "sh", "-c", `ls ${STORE}/dsh ${STORE}/node`)).split("\n").filter(Boolean);
    const notifications = (await data<{ updateNotifications: Json[] }>(
      "{ updateNotifications { kind sourceId installedRevision latestRevision state outcome outcomeReason } }")).updateNotifications
      .filter((entry) => entry.kind === "AGENT_RUNTIME");
    await record("NI-05", { operations: operations.slice(0, 2).concat(operations.slice(-1)), installed, availability, shim, store, after, notifications });
    expect(operations[0]?.kind).toBe("INSTALL");
    expect(installed.operation).toMatchObject({ kind: "INSTALL", state: "SUCCEEDED" });
    expect(installed.installedVersion).toBeTruthy();
    expect(shim).toContain(installed.installedVersion);
    expect(store).toContain("24.24.0");
    expect(availability.enabled, String(availability.reason)).toBe(true);
    expect(after[CODEX]!.installedVersion, "the failed version stays out").toBe(image[CODEX]);
  }, 20 * 60_000);

  it("NI-06 (UC-009, UC-008): a restart keeps the store, the active and skipped versions and the runtimes' home folders", async () => {
    const before = await rows();
    const stateBefore = await storeState();
    await docker("restart", "-t", "60", container);
    await healthy();
    const after = await until(async () => {
      const current = await rows();
      return Object.values(current).every((row) => row.installedVersion && row.updates.state !== "CHECKING") ? current : null;
    }, "rows after restart", 180_000);
    const markers = (await docker("exec", container, "sh", "-c", "cat /root/.codex/ab344-marker /root/.claude/ab344-marker /root/.gemini/ab344-marker /root/.grok/ab344-marker")).split("\n").filter(Boolean);
    const stateAfter = await storeState();
    await record("NI-06", { before, after, markers, stateBefore, stateAfter });
    for (const kind of [CODEX, CLAUDE, AGY, GROK, DSH]) {
      expect(after[kind]!.installedVersion, kind).toBe(before[kind]!.installedVersion);
      const skipped = before[kind]!.skippedVersion;
      expect(stateAfter[COMMAND[kind]!], kind).toEqual({
        active: { source: kind === CODEX ? "image" : "store", version: before[kind]!.installedVersion },
        ...(skipped ? { skipped: { version: skipped.version, reason: "failedCheck" } } : {}),
      });
      expect(after[kind]!.skippedVersion, kind).toEqual(before[kind]!.skippedVersion);
      expect(await shimVersion(kind), kind).toContain(before[kind]!.installedVersion);
    }
    expect(stateAfter).toEqual(stateBefore);
    expect(markers).toEqual(["ab344", "ab344", "ab344", "ab344"]);
  }, 10 * 60_000);
});
