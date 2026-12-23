// AutoByteus's own secrets outside the data folder stay closed to a paired phone on Linux (autobyteus-782, node access
// model NA-7, NAS-98): the system's process information, and the server packages folder of a Docker or WSL node. Two
// test-owned containers from the server image, bound to 127.0.0.1 on a free port, run this worktree's server package
// mounted read-only over `/opt/autobyteus/server-package` (TESTING.md, Docker server nodes):
// - a node started as the desktop app starts its node on Linux: `node dist/app.js` with a made-up launch owner
//   credential in its environment (AC-011);
// - an ordinary Docker node, started by the image itself (AC-012).
//
// Gate: RUN_PHONE_SYSTEM_FILES_DOCKER_E2E=1, Docker, and PHONE_SYSTEM_FILES_DOCKER_SERVER_PACKAGE: this worktree's
// server package for the image's platform, built with
//   docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package \
//     --platform linux/<arch> --output type=local,dest=<new folder> .
// PHONE_SYSTEM_FILES_DOCKER_IMAGE names the image (default `autobyteus/autobyteus-server:beta`).
// Command (repository root):
//   RUN_PHONE_SYSTEM_FILES_DOCKER_E2E=1 PHONE_SYSTEM_FILES_DOCKER_SERVER_PACKAGE=<folder> \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/node-access/phone-closed-system-files-docker.e2e.test.ts --no-watch
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { createTestOwnerCredential } from "../../../../test-support/node-access/owner-credential-attachment.mjs";
import { readAccessCode } from "../../../src/node-access/domain/access-code.js";
import { dockerNodeSystemLevel } from "../../support/docker-node-system-level.js";

const execFileAsync = promisify(execFile);
const GATE = process.env["RUN_PHONE_SYSTEM_FILES_DOCKER_E2E"] === "1";
const PACKAGE_DIR = process.env["PHONE_SYSTEM_FILES_DOCKER_SERVER_PACKAGE"] ?? "";
const IMAGE = process.env["PHONE_SYSTEM_FILES_DOCKER_IMAGE"] ?? "autobyteus/autobyteus-server:beta";
const READY = GATE && fs.existsSync(path.join(PACKAGE_DIR, "dist", "app.js"));

const CLOSED_FILE = "NODE_FILE_CLOSED_TO_PHONE";
const CLOSED_MESSAGE = "This file belongs to AutoByteus itself and cannot be opened on a phone.";
const SERVER_PACKAGES = "/home/autobyteus/server-packages";
const OUTSIDE = "/tmp/outside-782";

type Caller = "owner" | "phone";
type TestNode = { name: string; url: string; owner: string; phone: string };
type GraphqlAnswer = { data?: Record<string, any> | null; errors?: Array<{ message: string; extensions?: { code?: string } }> };

const level = dockerNodeSystemLevel();
const containers: string[] = [];

const freePort = () => new Promise<number>((resolve, reject) => {
  const server = net.createServer();
  server.once("error", reject);
  server.listen(0, "127.0.0.1", () => { const port = (server.address() as net.AddressInfo).port; server.close(() => resolve(port)); });
});

const untilHealthy = async (url: string, container: string) => {
  const deadline = Date.now() + 300_000;
  while (Date.now() < deadline) {
    if (await fetch(`${url}/rest/health`).then((response) => response.ok).catch(() => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  const log = await execFileAsync("docker", ["logs", "--tail", "40", container]).catch(() => ({ stdout: "", stderr: "" }));
  throw new Error(`The node did not become healthy.\n${log.stdout}${log.stderr}`);
};

/** Starts a test-owned container on a free loopback port and waits for its node. */
const startContainer = async (kind: string, options: (url: string) => string[], command: string[] = []) => {
  const name = `autobyteus-782-test-${kind}-${randomBytes(4).toString("hex")}`;
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  containers.push(name);
  await execFileAsync("docker", ["run", "-d", "--name", name, "-p", `127.0.0.1:${port}:8000`,
    "-v", `${path.resolve(PACKAGE_DIR)}:/opt/autobyteus/server-package:ro`, ...options(url), IMAGE, ...command]);
  await untilHealthy(url, name);
  return { name, url };
};

const inside = async (node: TestNode, script: string): Promise<string> =>
  (await execFileAsync("docker", ["exec", node.name, "sh", "-c", script])).stdout;

const request = async (node: TestNode, as: Caller, method: string, route: string, body?: unknown) => {
  const response = await fetch(`${node.url}${route}`, {
    method,
    headers: {
      authorization: `Bearer ${as === "owner" ? node.owner : node.phone}`,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { json = null; }
  return { status: response.status, text, json };
};

const graphql = async (node: TestNode, as: Caller, query: string, variables: Record<string, unknown> = {}): Promise<GraphqlAnswer> =>
  (await request(node, as, "POST", "/graphql", { query, variables })).json as GraphqlAnswer;

const ok = async (node: TestNode, as: Caller, query: string, variables: Record<string, unknown> = {}) => {
  const answer = await graphql(node, as, query, variables);
  expect(answer.errors, query).toBeUndefined();
  return answer.data!;
};

/** Pairs one phone with the node, as the owner does from Phone Access. */
const pairPhone = async (node: TestNode): Promise<string> => {
  expect((await request(node, "owner", "PUT", "/rest/remote-access/settings", { phoneAccessEnabled: true })).status).toBe(200);
  const session = await request(node, "owner", "POST", "/rest/remote-access/pairing-sessions",
    { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "782 Linux node" });
  expect(session.status).toBe(201);
  const exchange = await request(node, "owner", "POST", "/rest/remote-access/pairing-exchanges", {
    pairingCode: session.json.payload.pairingCode,
    serverBaseUrl: String(session.json.mobileUrl).split("?", 1)[0],
    deviceName: "782 Phone",
  });
  expect(exchange.status).toBe(201);
  return exchange.json.credential as string;
};

const createWorkspace = async (node: TestNode, rootPath: string): Promise<string> =>
  (await ok(node, "phone", "mutation($input: CreateWorkspaceInput!) { createWorkspace(input: $input) { workspaceId } }",
    { input: { rootPath } })).createWorkspace.workspaceId as string;

const nodeFile = (filePath: string) => `/rest/node-files/content?path=${encodeURIComponent(filePath)}`;
const workspaceRoutes = (workspaceId: string, file: string) => [
  `/rest/workspaces/${workspaceId}/content?path=${encodeURIComponent(file)}`,
  `/rest/workspaces/${workspaceId}/static/${file}`,
];
const FILE_CONTENT = "query($w: String!, $p: String!) { fileContent(workspaceId: $w, filePath: $p) }";

/**
 * What the owner gets from a file route. A process pseudo-file reports size 0, so the REST file routes answer it with an
 * empty body to anyone; `fileContent` reads it to its end.
 */
type OwnerReply = "the content" | "an empty file";

/**
 * A route that refuses a phone the file and still serves the owner. `marker` is text only the file holds: it is in no
 * reply to the phone. Compared as booleans, so a failure prints no file content.
 */
const expectRouteClosed = async (node: TestNode, route: string, marker: string, ownerReply: OwnerReply = "the content") => {
  const phone = await request(node, "phone", "GET", route);
  expect({ route, status: phone.status, code: phone.json?.code, leaked: phone.text.includes(marker) })
    .toEqual({ route, status: 403, code: CLOSED_FILE, leaked: false });
  const owner = await request(node, "owner", "GET", route);
  expect({ route, status: owner.status, read: owner.text.includes(marker) })
    .toEqual({ route, status: 200, read: ownerReply === "the content" });
};

/** `fileContent` and the two workspace routes, for one file of a workspace. */
const expectWorkspaceFileClosed = async (
  node: TestNode, root: string, file: string, marker: string, restOwnerReply: OwnerReply = "the content",
) => {
  const workspaceId = await createWorkspace(node, root);
  const variables = { w: workspaceId, p: file };
  const phone = await graphql(node, "phone", FILE_CONTENT, variables);
  expect({ root, file, codes: phone.errors?.map((error) => error.extensions?.code), leaked: JSON.stringify(phone).includes(marker) })
    .toEqual({ root, file, codes: [CLOSED_FILE], leaked: false });
  const owner = await ok(node, "owner", FILE_CONTENT, variables);
  expect({ root, file, read: String(owner.fileContent).includes(marker) }).toEqual({ root, file, read: true });
  for (const route of workspaceRoutes(workspaceId, file)) await expectRouteClosed(node, route, marker, restOwnerReply);
  return workspaceId;
};

/** A workspace whose own folder is closed: no listing and no live view of it. */
const expectFolderClosed = async (node: TestNode, root: string) => {
  const workspaceId = await createWorkspace(node, root);
  const children = (await ok(node, "phone", "query($w: String!) { folderChildren(workspaceId: $w, folderPath: \"\") }",
    { w: workspaceId })).folderChildren as string;
  expect({ root, children: JSON.parse(children) }).toEqual({ root, children: { error: CLOSED_MESSAGE } });

  const liveViewUrl = new URL(`/ws/file-explorer/${workspaceId}`, node.url);
  liveViewUrl.protocol = "ws:";
  const outcome = await new Promise<{ closed: number | null; messages: number }>((resolve) => {
    const socket = new WebSocket(liveViewUrl, { headers: { authorization: `Bearer ${node.phone}` } });
    let messages = 0;
    const timer = setTimeout(() => { socket.close(); resolve({ closed: null, messages }); }, 30_000);
    socket.on("message", () => { messages += 1; });
    socket.on("close", (code) => { clearTimeout(timer); resolve({ closed: code, messages }); });
    socket.on("error", () => undefined);
  });
  expect({ root, outcome }).toEqual({ root, outcome: { closed: 4004, messages: 0 } });
};

/** A closed folder's files are in no search result of a phone's, though the same search finds them for the owner. */
const expectSearchClosed = async (node: TestNode, root: string, fileName: string) => {
  const workspaceId = await createWorkspace(node, root);
  const found = async (as: Caller) => ((await ok(node, as, "query($w: String!, $q: String!) { searchFiles(workspaceId: $w, query: $q) }",
    { w: workspaceId, q: fileName })).searchFiles as string[]).includes(fileName);
  expect({ root, owner: await found("owner"), phone: await found("phone") }).toEqual({ root, owner: true, phone: false });
};

/** A file of the user's outside every closed place: the phone opens it as before (NAS-39). */
const expectOrdinaryFileOpen = async (node: TestNode) => {
  await inside(node, `mkdir -p ${OUTSIDE} && printf 'ordinary-782\\n' > ${OUTSIDE}/report.md`);
  const workspaceId = await createWorkspace(node, OUTSIDE);
  for (const route of [nodeFile(`${OUTSIDE}/report.md`), ...workspaceRoutes(workspaceId, "report.md")]) {
    const answer = await request(node, "phone", "GET", route);
    expect({ route, status: answer.status, text: answer.text }).toEqual({ route, status: 200, text: "ordinary-782\n" });
  }
  expect((await ok(node, "phone", FILE_CONTENT, { w: workspaceId, p: "report.md" })).fileContent).toBe("ordinary-782\n");
};

describe.skipIf(!READY)("A paired phone on a Linux node reads none of AutoByteus's own secrets outside the data folder (autobyteus-782)", () => {
  afterAll(async () => {
    for (const name of containers) await execFileAsync("docker", ["rm", "-f", "-v", name]).catch(() => undefined);
    level.dispose();
  }, 120_000);

  describe("a node started as the desktop app starts it, with a launch credential in its environment", () => {
    const launchCredential = createTestOwnerCredential();
    let node: TestNode;

    beforeAll(async () => {
      const started = await startContainer("desktop-node", (url) => [
        "-e", `AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=${launchCredential}`, "-e", `AUTOBYTEUS_SERVER_HOST=${url}`,
        "--entrypoint", "sh",
      ], ["-c", "mkdir -p /tmp/node-data && printf 'APP_ENV=test\\nLOG_LEVEL=WARN\\n' > /tmp/node-data/.env && "
        + "exec node /opt/autobyteus/server-package/dist/app.js --host 0.0.0.0 --port 8000 --data-dir /tmp/node-data"]);
      node = { ...started, owner: launchCredential, phone: "" };
      node.phone = await pairPhone(node);
    }, 360_000);

    it("NAS-98 the process information is closed by its own path, a process ID and a link; an ordinary file still opens", async () => {
      // The premise: the server deletes the variable, but the environment it started with still holds the credential.
      expect((await inside(node, "cat /proc/1/environ")).includes(launchCredential), "/proc/1/environ holds the credential").toBe(true);
      await inside(node, `mkdir -p ${OUTSIDE} && ln -sf /proc/1/environ ${OUTSIDE}/link-to-environ`);
      for (const filePath of ["/proc/self/environ", "/proc/1/environ", `${OUTSIDE}/link-to-environ`]) {
        await expectRouteClosed(node, nodeFile(filePath), launchCredential, "an empty file");
      }
      await expectOrdinaryFileOpen(node);
    }, 180_000);

    it("NAS-98 the process information is closed through a workspace on it: content, static, fileContent, listing, search, live view", async () => {
      await expectWorkspaceFileClosed(node, "/proc/self", "environ", launchCredential, "an empty file");
      await expectFolderClosed(node, "/proc/self");
      // A search of `/proc/self` answers nobody: the tree walk follows `/proc/self/root` into the whole file system.
      // `attr` is a folder of it whose search ends.
      await expectSearchClosed(node, "/proc/self/attr", "current");
    }, 300_000);

    it("NAS-98 a deleted file that a program still holds open is closed through the process information", async () => {
      await inside(node, `mkdir -p ${OUTSIDE} && printf 'held-open-782\\n' > ${OUTSIDE}/held`);
      await execFileAsync("docker", ["exec", "-d", node.name, "sh", "-c", `exec 9<${OUTSIDE}/held; rm ${OUTSIDE}/held; exec sleep 900`]);
      let holder = "";
      for (let attempt = 0; attempt < 50 && !holder; attempt += 1) {
        holder = (await inside(node, `for p in /proc/[0-9]*; do [ "$(readlink $p/fd/9 2>/dev/null)" = "${OUTSIDE}/held (deleted)" ] && echo \${p#/proc/}; done; true`)).trim();
        if (!holder) await new Promise((resolve) => setTimeout(resolve, 200));
      }
      expect(holder, "a program holds the deleted file open").toMatch(/^\d+$/);
      await expectWorkspaceFileClosed(node, `/proc/${holder}`, "fd/9", "held-open-782");
    }, 300_000);
  });

  describe("an ordinary Docker node", () => {
    let node: TestNode;

    beforeAll(async () => {
      const started = await startContainer("docker-node", (url) => ["--cap-add", "SYS_ADMIN", "--security-opt", "seccomp=unconfined",
        "-e", `AUTOBYTEUS_SERVER_HOST=${url}`, "-v", "/home/autobyteus/data", "-v", "/root", "-v", SERVER_PACKAGES,
        "-v", "/app/autobyteus-server-ts/workspace", "-v", "/home/vncuser/.config/chromium", ...level.mount()]);
      // As the desktop app connects: a setup code from the node, exchanged for an owner credential.
      const printed = (await execFileAsync("docker", ["exec", started.name, "node", "/opt/autobyteus/server-package/dist/node-access-cli.js",
        "access-code", "--data-dir", "/home/autobyteus/data", "--address", new URL(started.url).host])).stdout;
      const setupCode = readAccessCode(/Access code: (\S+)/.exec(printed)?.[1] ?? "")?.setupCode;
      expect(Boolean(setupCode), "the node printed a setup code").toBe(true);
      const exchange = await fetch(`${started.url}/rest/node-access/setup-exchanges`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ setupCode, desktopName: "782 test" }),
      });
      expect(exchange.status).toBe(201);
      node = { ...started, owner: ((await exchange.json()) as { credential: string }).credential, phone: "" };
      node.phone = await pairPhone(node);
    }, 360_000);

    it("NAS-98 the server packages folder, where an update keeps a copy of the data folder, is closed; an ordinary file still opens", async () => {
      const copy = `${SERVER_PACKAGES}/data-copy`;
      await inside(node, `mkdir -p ${copy} && printf 'data-copy-782\\n' > ${copy}/vault-copy.txt`);
      await expectRouteClosed(node, nodeFile(`${copy}/vault-copy.txt`), "data-copy-782");
      for (const [root, file] of [
        [copy, "vault-copy.txt"],
        [SERVER_PACKAGES, "data-copy/vault-copy.txt"],
        [path.posix.dirname(SERVER_PACKAGES), "server-packages/data-copy/vault-copy.txt"],
      ] as const) {
        await expectWorkspaceFileClosed(node, root, file, "data-copy-782");
      }
      await expectFolderClosed(node, copy);
      await expectSearchClosed(node, copy, "vault-copy.txt");
      await expectOrdinaryFileOpen(node);
    }, 300_000);
  });
});
