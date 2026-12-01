/**
 * Application page isolation through the BUILT Studio server (autobyteus-39 Round A, AC-001, AC-003, AC-004, AC-007, QR-001).
 *
 * Purpose: the node itself, not the browser, is the barrier. A page runs in an opaque origin, so its requests carry
 * `Origin: null` and the desktop attaches the owner credential to them. This suite sends exactly those requests, over
 * real sockets, to the built server (`dist/app.js`, a child process) with real worker processes:
 * - the page's own routes (`/application-pages/<id>/<token>`): assets with the sandbox policy, a CORS preflight, the
 *   backend query, and the three WebSockets (notifications, the application's own route, agent communication) are admitted;
 * - `/graphql`, Studio REST (the configuration route), an owner action, Studio WebSockets, the page descriptor route and
 *   the old unscoped application routes are refused `403 REMOTE_ACCESS_ORIGIN_REFUSED`, and a preflight to them gets no grant;
 * - another application's page path, a guessed token and a token of another application give `404 APPLICATION_PAGE_NOT_FOUND`
 *   (REST and WebSocket upgrade) and run no handler; this is what a previewed HTML file or an extension page, which
 *   also send `Origin: null` with the owner credential, can reach;
 * - the owner credential is still required on a page route; the gate answers before the token is checked;
 * - the page token never reaches the server output;
 * - a node restart makes new tokens (the old one gives 404, the descriptor gives a working new one), and removing the
 *   package makes the descriptor 404 and the page routes refuse.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-page-isolation.e2e.test.ts --no-watch
 * Optional: APP_PAGE_E2E_EVIDENCE_DIR=<folder> writes a value-free receipt (tokens redacted).
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  resolveTestDatabaseLocation,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../fixtures/application-configuration/build-package.mjs";

type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type Database = ReturnType<typeof resolveTestDatabaseLocation>;
type Json = Record<string, any>;

const SANDBOX_POLICY = "sandbox allow-scripts allow-forms allow-modals";
const SECOND_APPLICATION_ID = "second-probe";
const GUESSED_TOKEN = "A".repeat(43);

const owned: Array<{ runtimeRoot: string; database: Database }> = [];
const servers = new Set<RunningServer>();
const tempFolders: string[] = [];
const receipt: Record<string, unknown> = {};
const tokensSeen = new Set<string>();

const redactTokens = (text: string): string => text.replace(/(\/application-pages\/[^/?#\s"]+\/)[^/?#\s"]+/g, "$1<token>");
const writeReceipt = (): void => {
  const directory = process.env["APP_PAGE_E2E_EVIDENCE_DIR"];
  if (!directory) return;
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "application-page-isolation-e2e-receipt.json"),
    redactTokens(JSON.stringify({ at: new Date().toISOString(), ...receipt }, null, 2)));
};

const tempFolder = (label: string): string => {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `app-page-${label}-`)));
  tempFolders.push(folder);
  return folder;
};

/** What the node answered. `headers` are lower-cased. */
type Answer = { status: number; headers: http.IncomingHttpHeaders; body: any; text: string };

/** A raw HTTP request (the shared test setup attaches the launch credential unless the request carries an Authorization header). */
const rawRequest = (url: string, options: { method?: string; headers?: Record<string, string>; body?: string } = {}): Promise<Answer> =>
  new Promise((resolve, reject) => {
    const request = http.request(url, { method: options.method ?? "GET", headers: options.headers }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        let body: any = text;
        try { body = text ? JSON.parse(text) : null; } catch { /* not JSON (an asset) */ }
        resolve({ status: response.statusCode ?? 0, headers: response.headers, body, text });
      });
    });
    request.on("error", reject);
    if (options.body !== undefined) request.write(options.body);
    request.end();
  });

type UpgradeOutcome = { opened: boolean; status?: number; frames: string[]; closeCode?: number };

/** Opens a WebSocket with the given headers and reports whether it opened, its first frames, or how it was refused. */
const upgrade = (url: string, headers: Record<string, string>, waitMs = 1500): Promise<UpgradeOutcome> =>
  new Promise((resolve) => {
    const socket = new WebSocket(url, { headers });
    const frames: string[] = [];
    let opened = false;
    let settled = false;
    const finish = (outcome: UpgradeOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { socket.terminate(); } catch { /* already closed */ }
      resolve(outcome);
    };
    const timer = setTimeout(() => finish({ opened, frames }), waitMs);
    socket.on("error", () => undefined);
    socket.once("unexpected-response", (request, response) => {
      response.resume();
      request.destroy();
      finish({ opened: false, status: response.statusCode, frames });
    });
    socket.once("open", () => { opened = true; });
    socket.on("message", (data) => { frames.push(String(data)); });
    socket.once("close", (code) => finish({ opened, closeCode: code, frames }));
  });

class Studio {
  constructor(readonly server: RunningServer, readonly runtime: { runtimeRoot: string; database: Database }) {}

  get url(): string { return this.server.serverUrl; }
  get wsUrl(): string { return this.server.serverUrl.replace("http", "ws"); }
  get ownerHeaders(): Record<string, string> { return { authorization: `Bearer ${this.server.ownerCredential}` }; }

  async graphql(query: string, variables: Record<string, unknown> = {}): Promise<{ data?: Json; errors?: Array<{ message: string }> }> {
    const response = await fetch(`${this.url}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    return await response.json() as { data?: Json; errors?: Array<{ message: string }> };
  }

  /** An owner call with no Origin, as Studio's own renderer or the devkit makes it. */
  owner(route: string, options: { method?: string; body?: unknown } = {}): Promise<Answer> {
    return rawRequest(`${this.url}${route}`, {
      method: options.method,
      headers: { ...this.ownerHeaders, ...(options.body === undefined ? {} : { "content-type": "application/json" }) },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  }

  /** A request from an application page, or other content in an opaque origin: `Origin: null` and the owner credential. */
  asNullOrigin(route: string, options: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<Answer> {
    return rawRequest(`${this.url}${route}`, {
      method: options.method,
      headers: {
        ...this.ownerHeaders, origin: "null",
        ...(options.body === undefined ? {} : { "content-type": "application/json" }), ...options.headers,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  }

  async importPackage(source: string): Promise<string> {
    const result = await this.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source } });
    if (result.errors?.length) throw new Error(result.errors.map((entry) => entry.message).join(" | "));
    return (result.data!.importApplicationPackage as Json[]).filter((entry) => entry.applicationCount > 0).at(-1)!.packageId as string;
  }

  async applicationIdOf(localId: string): Promise<string> {
    const apps = await this.graphql("{ listApplications { id localApplicationId } }");
    const found = (apps.data?.listApplications as Json[] | undefined)?.find((app) => app.localApplicationId === localId)?.id as string | undefined;
    if (!found) throw new Error(`Application ${localId} is not listed.`);
    return found;
  }

  /** The page descriptor, as Studio fetches it before it loads the page; the token is recorded to search the logs for it. */
  async descriptor(applicationId: string): Promise<{ pagePath: string; entryAssetPath: string; token: string }> {
    const answer = await this.owner(`/rest/applications/${encodeURIComponent(applicationId)}/page`);
    expect(answer.status, answer.text).toBe(200);
    const token = (answer.body.pagePath as string).split("/").at(-1)!;
    tokensSeen.add(token);
    return { ...answer.body, token };
  }

  async stop(): Promise<void> {
    await this.server.stop();
    servers.delete(this.server);
  }
}

const startStudio = async (runtime: { runtimeRoot: string; database: Database }, port?: number): Promise<Studio> => {
  const server = await startBuiltTestServer({
    runtimeRoot: runtime.runtimeRoot,
    databaseUrlOverride: runtime.database.databaseUrl,
    port: port ?? await reserveLoopbackPort(),
    timeoutMs: 240_000, // a start on a shared host takes minutes under load, not seconds
    environment: createSanitizedTestEnvironment({
      HOME: tempFolder("home"),
      OLLAMA_HOSTS: "http://127.0.0.1:9",
      LMSTUDIO_HOSTS: "http://127.0.0.1:9",
    }),
  });
  servers.add(server);
  return new Studio(server, runtime);
};

afterAll(async () => {
  writeReceipt();
  for (const server of servers) if (server.child.exitCode === null) server.child.kill("SIGKILL");
  for (const target of owned) await removeOwnedTestRuntime(target.runtimeRoot, target.database);
  for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
}, 60_000);

describe("application page isolation through the built Studio server", () => {
  const suffix = `${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`;
  const runtime = {
    runtimeRoot: path.join(testRuntimeRoot, `app-page-${suffix}`),
    database: resolveTestDatabaseLocation(`file:./db/app-page-${suffix}.db`),
  };
  owned.push(runtime);
  let studio: Studio;
  let port: number;
  let firstPackageId = "";
  let appA = "";
  let appB = "";

  beforeAll(async () => {
    const first = path.join(tempFolder("pkg-a"), "package");
    const second = path.join(tempFolder("pkg-b"), "package");
    buildConfigurationProbePackage({ destination: first });
    buildConfigurationProbePackage({ destination: second, applicationId: SECOND_APPLICATION_ID });
    port = await reserveLoopbackPort();
    studio = await startStudio(runtime, port);
    firstPackageId = await studio.importPackage(first);
    await studio.importPackage(second);
    appA = await studio.applicationIdOf(CONFIGURATION_PROBE_APPLICATION_ID);
    appB = await studio.applicationIdOf(SECOND_APPLICATION_ID);
    // the fixture's WebSocket route reads the secret when it opens: a dummy value, never a real key
    const saved = await studio.owner(`/rest/applications/${encodeURIComponent(appA)}/configuration`, {
      method: "PUT", body: { changes: [{ key: "apiKey", action: "SET_SECRET", secret: `dummy-page-${randomBytes(6).toString("hex")}` }] },
    });
    expect(saved.status, saved.text).toBe(200);
  }, 600_000);

  it("API-10a gives Studio the page descriptor, serves the page and its icon under the sandbox policy wherever the URL is opened, and refuses the descriptor to Origin null", async () => {
    const page = await studio.descriptor(appA);
    expect(page.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(page.pagePath).toBe(`/application-pages/${encodeURIComponent(appA)}/${page.token}`);
    expect(page.entryAssetPath).toBe(`${page.pagePath}/assets/ui/index.html`);
    expect(page.token).not.toBe((await studio.descriptor(appB)).token);
    expect((await studio.descriptor(appA)).token, "the same token for the same application in one process").toBe(page.token);

    // opened by a sandboxed iframe (the module and the document are fetched with Origin null) and opened top-level (no Origin)
    for (const headers of [{ origin: "null" }, {}] as Array<Record<string, string>>) {
      const asset = await rawRequest(`${studio.url}/rest${page.entryAssetPath}`, { headers: { ...studio.ownerHeaders, ...headers } });
      expect(asset.status, JSON.stringify(headers)).toBe(200);
      expect(asset.headers["content-security-policy"], JSON.stringify(headers)).toBe(SANDBOX_POLICY);
      expect(asset.text).toContain("Configuration Probe");
    }
    const icon = await studio.owner(`/rest/application-bundles/${encodeURIComponent(appA)}/assets/ui/index.html`);
    expect(icon.status).toBe(200);
    expect(icon.headers["content-security-policy"]).toBe(SANDBOX_POLICY);

    // Studio's descriptor route is Studio's, not the page's
    const refused = await studio.asNullOrigin(`/rest/applications/${encodeURIComponent(appA)}/page`);
    expect({ status: refused.status, code: refused.body.code }).toEqual({ status: 403, code: "REMOTE_ACCESS_ORIGIN_REFUSED" });
    receipt["API-10a"] = { pagePathShape: redactTokens(page.pagePath), tokenLength: page.token.length, assetCsp: SANDBOX_POLICY };
  });

  it("API-10b admits Origin null on the page's own routes: preflight with a grant, backend query, and the notifications, backend-route and agent-communication WebSockets (AC-002 node side)", async () => {
    const page = await studio.descriptor(appA);
    const preflight = await rawRequest(`${studio.url}/rest${page.pagePath}/backend/queries/readConfiguration`, {
      method: "OPTIONS",
      headers: { origin: "null", "access-control-request-method": "POST", "access-control-request-headers": "content-type" },
    });
    expect(preflight.status, preflight.text).toBeLessThan(300);
    expect(preflight.headers["access-control-allow-origin"]).toBe("null");

    const query = await studio.asNullOrigin(`${"/rest"}${page.pagePath}/backend/queries/readConfiguration`, { method: "POST", body: { input: {} } });
    expect(query.status, query.text).toBe(200);
    expect(query.headers["access-control-allow-origin"]).toBe("null");
    expect(query.body.result.secrets).toEqual({ apiKey: "SET" });

    const asNull = { ...studio.ownerHeaders, origin: "null" };
    const notifications = await upgrade(`${studio.wsUrl}/ws${page.pagePath}/backend/notifications`, asNull);
    expect(notifications.opened, JSON.stringify(notifications)).toBe(true);
    const routeSocket = await upgrade(`${studio.wsUrl}/ws${page.pagePath}/backend/routes/probe`, asNull);
    expect(routeSocket.opened, JSON.stringify(routeSocket)).toBe(true);
    expect(routeSocket.frames.join(" ")).toContain("opened");
    // agent communication to an invalid target is answered by its own handler, which proves the upgrade was admitted
    const agents = await upgrade(`${studio.wsUrl}/ws${page.pagePath}/agent-communication/not-a-target`, asNull);
    expect(agents.opened, JSON.stringify(agents)).toBe(true);
    expect(agents.frames.join(" ")).toContain("INVALID_TARGET");
    receipt["API-10b"] = {
      preflight: { status: preflight.status, allowOrigin: preflight.headers["access-control-allow-origin"] },
      query: { status: query.status, allowOrigin: query.headers["access-control-allow-origin"] },
      sockets: { notifications: notifications.opened, backendRoute: routeSocket.opened, agentCommunication: agents.opened },
    };
  });

  it("API-10c refuses Origin null with the owner credential on /graphql, Studio REST, an owner action, Studio WebSockets and the old unscoped application routes, and no handler runs (AC-001, QR-001)", async () => {
    const before = await studio.owner(`/rest/applications/${encodeURIComponent(appA)}/configuration`);
    expect(before.status).toBe(200);
    const page = await studio.descriptor(appA);
    const calls: Array<{ label: string; route: string; method?: string; body?: unknown }> = [
      { label: "graphql", route: "/graphql", method: "POST", body: { query: "{ __typename }" } },
      { label: "studio-rest-read", route: `/rest/applications/${encodeURIComponent(appA)}/configuration` },
      { label: "studio-rest-write", route: `/rest/applications/${encodeURIComponent(appA)}/configuration`, method: "PUT", body: { changes: [{ key: "greeting", action: "SET_VALUE", value: "from-an-attacker" }] } },
      { label: "owner-action", route: "/rest/node-access/owner-credentials" },
      { label: "old-backend-route", route: `/rest/applications/${encodeURIComponent(appA)}/backend/queries/readConfiguration`, method: "POST", body: { input: {} } },
      { label: "page-prefix-without-route", route: `/rest${page.pagePath}/no-such-route` },
      { label: "page-prefix-too-short", route: "/rest/application-pages/x" },
    ];
    const outcomes: Record<string, unknown> = {};
    for (const call of calls) {
      const answer = await studio.asNullOrigin(call.route, { method: call.method, body: call.body });
      expect({ status: answer.status, code: answer.body?.code }, call.label).toEqual({ status: 403, code: "REMOTE_ACCESS_ORIGIN_REFUSED" });
      expect(answer.headers["access-control-allow-origin"], call.label).toBeUndefined();
      outcomes[call.label] = answer.status;
    }
    const preflight = await rawRequest(`${studio.url}/graphql`, { method: "OPTIONS", headers: { origin: "null", "access-control-request-method": "POST" } });
    expect(preflight.headers["access-control-allow-origin"]).toBeUndefined();
    outcomes["graphql-preflight"] = { status: preflight.status, grant: preflight.headers["access-control-allow-origin"] ?? null };

    const asNull = { ...studio.ownerHeaders, origin: "null" };
    const sockets: Record<string, UpgradeOutcome> = {};
    for (const route of ["/ws/projects", "/ws/agent-package-definitions", `/ws/applications/${encodeURIComponent(appA)}/backend/notifications`]) {
      sockets[route] = await upgrade(`${studio.wsUrl}${route}`, asNull);
      expect(sockets[route]!.opened, route).toBe(false);
      expect(sockets[route]!.status, route).toBe(403);
    }
    outcomes["sockets"] = Object.fromEntries(Object.entries(sockets).map(([route, outcome]) => [route, outcome.status]));

    const after = await studio.owner(`/rest/applications/${encodeURIComponent(appA)}/configuration`);
    expect(after.body, "the refused write changed nothing").toEqual(before.body);
    expect(JSON.stringify(after.body)).not.toContain("from-an-attacker");
    receipt["API-10c"] = outcomes;
  });

  it("API-10d refuses another application's page path, a guessed token and another application's token with 404 and runs no handler; the credential is checked first (AC-003, AC-004)", async () => {
    const pageA = await studio.descriptor(appA);
    const pageB = await studio.descriptor(appB);
    const crossed = `/application-pages/${encodeURIComponent(appB)}/${pageA.token}`;
    const guessed = `/application-pages/${encodeURIComponent(appA)}/${GUESSED_TOKEN}`;
    const outcomes: Record<string, unknown> = {};
    for (const [label, base] of [["crossed", crossed], ["guessed", guessed]] as const) {
      for (const route of ["/backend/queries/readConfiguration", "/backend/graphql", "/backend/commands/anything"]) {
        const answer = await studio.asNullOrigin(`/rest${base}${route}`, { method: "POST", body: { input: {} } });
        expect({ status: answer.status, code: answer.body?.code }, `${label} ${route}`).toEqual({ status: 404, code: "APPLICATION_PAGE_NOT_FOUND" });
        expect(answer.headers["access-control-allow-origin"], `${label} ${route}`).toBe("null");
      }
      const asset = await studio.asNullOrigin(`/rest${base}/assets/ui/index.html`);
      expect(asset.status, `${label} asset`).toBe(404);
      for (const route of ["/backend/notifications", "/backend/routes/probe", "/agent-communication/not-a-target"]) {
        const outcome = await upgrade(`${studio.wsUrl}/ws${base}${route}`, { ...studio.ownerHeaders, origin: "null" });
        expect(outcome, `${label} ${route}`).toMatchObject({ opened: false, status: 404 });
      }
      outcomes[label] = "404 on the REST families, the assets and the three WebSockets";
    }
    // B's own token on B's path works; with no Origin (a program with the owner credential) the token is required all the same
    const own = await studio.asNullOrigin(`/rest${pageB.pagePath}/backend/queries/readConfiguration`, { method: "POST", body: { input: {} } });
    expect(own.status, own.text).toBe(200);
    const noOrigin = await studio.owner(`/rest${guessed}/backend/queries/readConfiguration`, { method: "POST", body: { input: {} } });
    expect(noOrigin.status).toBe(404);

    // the credential comes first: without a valid one a guessed token learns nothing about token validity (401, not 404).
    // (The shared test setup attaches the launch credential to this process's requests unless they carry an Authorization
    // header, so "no credential" is a made-up one: the node refuses it 401 exactly as it refuses none.)
    const madeUp = { authorization: `Bearer own_${randomBytes(32).toString("base64url")}` };
    const withoutCredential = await rawRequest(`${studio.url}/rest${guessed}/backend/queries/readConfiguration`, {
      method: "POST", headers: { origin: "null", "content-type": "application/json", ...madeUp }, body: "{}",
    });
    const rightTokenWithoutCredential = await rawRequest(`${studio.url}/rest${pageA.pagePath}/backend/queries/readConfiguration`, {
      method: "POST", headers: { origin: "null", "content-type": "application/json", ...madeUp }, body: "{}",
    });
    expect(withoutCredential.status).toBe(401);
    expect(rightTokenWithoutCredential.status).toBe(401);
    expect(await upgrade(`${studio.wsUrl}/ws${guessed}/backend/notifications`, { origin: "null", ...madeUp })).toMatchObject({ closeCode: 4401 });
    expect(await upgrade(`${studio.wsUrl}/ws${pageA.pagePath}/backend/notifications`, { origin: "null", ...madeUp })).toMatchObject({ closeCode: 4401 });
    receipt["API-10d"] = outcomes;
  });

  it("API-10e removed the old routes and the old GraphQL field (clean cut)", async () => {
    const oldQuery = await studio.owner(`/rest/applications/${encodeURIComponent(appA)}/backend/queries/readConfiguration`, { method: "POST", body: { input: {} } });
    expect(oldQuery.status, "no origin, owner credential: the old route no longer exists").toBe(404);
    const field = await studio.graphql("{ listApplications { id entryHtmlAssetPath } }");
    expect(field.errors?.map((error) => error.message).join(" ")).toContain("entryHtmlAssetPath");
    const oldSocket = await upgrade(`${studio.wsUrl}/ws/applications/${encodeURIComponent(appA)}/backend/notifications`, studio.ownerHeaders);
    expect(oldSocket.opened).toBe(false);
    receipt["API-10e"] = { oldRestStatus: oldQuery.status, oldGraphqlField: "refused", oldSocketOpened: oldSocket.opened };
  });

  it("API-10f keeps every page token out of the server output, and refusal lines name the page path with the token redacted (NA-8)", async () => {
    // the refusals above (wrong token, no credential) were logged by the node: read them as the operator would
    const output = studio.server.output();
    expect(tokensSeen.size).toBeGreaterThan(1);
    for (const token of [...tokensSeen, GUESSED_TOKEN]) expect(output.includes(token), "a page token in the server output").toBe(false);
    const lines = output.split("\n").filter((line) => line.includes("/application-pages/") && line.includes("[REDACTED]"));
    expect(lines.length).toBeGreaterThan(0);
    receipt["API-10f"] = { tokensSearched: tokensSeen.size + 1, occurrencesInServerOutput: 0, redactedRefusalLines: lines.length, sample: lines.slice(0, 2).map((line) => line.slice(0, 200)) };
  });

  it("API-10g rotates the tokens on a node restart (the old one gives 404, the descriptor gives a working new one) and keeps the page working on re-entry (AC-007)", async () => {
    const before = await studio.descriptor(appA);
    await studio.stop();
    studio = await startStudio(runtime, port);
    const stale = await studio.asNullOrigin(`/rest${before.pagePath}/backend/queries/readConfiguration`, { method: "POST", body: { input: {} } });
    expect({ status: stale.status, code: stale.body?.code }).toEqual({ status: 404, code: "APPLICATION_PAGE_NOT_FOUND" });
    expect(await upgrade(`${studio.wsUrl}/ws${before.pagePath}/backend/notifications`, { ...studio.ownerHeaders, origin: "null" })).toMatchObject({ opened: false, status: 404 });
    const after = await studio.descriptor(appA);
    expect(after.token).not.toBe(before.token);
    const query = await studio.asNullOrigin(`/rest${after.pagePath}/backend/queries/readConfiguration`, { method: "POST", body: { input: {} } });
    expect(query.status, query.text).toBe(200);
    receipt["API-10g"] = { staleStatus: stale.status, newTokenDiffers: after.token !== before.token, queryAfterReentry: query.status };
  }, 600_000);

  it("API-10h makes the descriptor 404 and the page routes refuse once the application's package is removed, and the other application keeps working (AC-007)", async () => {
    const page = await studio.descriptor(appA);
    const other = await studio.descriptor(appB);
    const removed = await studio.graphql(`mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }`, { id: firstPackageId });
    expect(removed.errors, JSON.stringify(removed.errors)).toBeUndefined();
    const descriptor = await studio.owner(`/rest/applications/${encodeURIComponent(appA)}/page`);
    expect(descriptor.status).toBe(404);
    const query = await studio.asNullOrigin(`/rest${page.pagePath}/backend/queries/readConfiguration`, { method: "POST", body: { input: {} } });
    expect(query.status, "the removed application's query no longer runs").not.toBe(200);
    const asset = await studio.asNullOrigin(`/rest${page.entryAssetPath.replace("/rest", "")}`);
    expect(asset.status).not.toBe(200);
    const stillThere = await studio.asNullOrigin(`/rest${other.pagePath}/backend/queries/readConfiguration`, { method: "POST", body: { input: {} } });
    expect(stillThere.status, stillThere.text).toBe(200);
    receipt["API-10h"] = { descriptorStatus: descriptor.status, removedQueryStatus: query.status, removedAssetStatus: asset.status, otherApplicationStatus: stillThere.status };
  }, 600_000);
});
