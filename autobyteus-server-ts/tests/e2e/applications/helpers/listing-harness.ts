/**
 * Shared harness of the application-listing end-to-end suites (autobyteus-46): a loopback HTTPS "publisher" that serves
 * a listing signed with a test key and real package files, and a built Studio server (`dist/app.js`, a child process)
 * that reads that listing through the developer override. `application-listing.e2e.test.ts` (the journey) and
 * `application-listing-lifecycle.e2e.test.ts` (owner gate, data, restart, busy, refusals, offline, limits) use it.
 *
 * Boundary: a test-owned runtime root and database per node, loopback only, no model, no account, no real key, no
 * internet. Values are dummy only.
 */
import { createHash, generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { DatabaseSync } from "node:sqlite";
import { gzipSync } from "node:zlib";
import { create } from "tar";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeDatabase,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../../fixtures/application-configuration/build-package.mjs";

export type Json = Record<string, any>;
export type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
/** No request of a case waits longer than this: a node that never answers fails the case where it hangs. */
const REQUEST_TIMEOUT_MS = 90_000;
type GraphqlResult = { data?: Json; errors?: Array<{ message: string; extensions?: Json }> };

export const APP_ID = CONFIGURATION_PROBE_APPLICATION_ID;
export const LISTING_ID = `acme/${APP_ID}`;
export const LISTING_PACKAGE_ID = `application-listing:${LISTING_ID}`;
export const FILE_PACKAGE_ID = `application-file:${APP_ID}`;
export const BASE_FIELDS = [
  { key: "greeting", label: "Greeting", kind: "text", default: "hello" },
  { key: "apiKey", label: "API key", kind: "secret" },
];
export const V11_FIELDS = [...BASE_FIELDS, { key: "closing", label: "Closing line", kind: "text", default: "bye" }];

const tempFolders: string[] = [];
export const tempFolder = (label: string): string => {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `app-listing-${label}-`)));
  tempFolders.push(folder);
  return folder;
};
export const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

/** The backend of the fixture application with two more queries that keep a note in the application's own database. */
const NOTES_ENTRY = `import base from "./entry-base.mjs";
import { DatabaseSync } from "node:sqlite";

const withDatabase = (context, work) => {
  const database = new DatabaseSync(context.storage.appDatabasePath);
  try {
    database.exec("CREATE TABLE IF NOT EXISTS probe_notes (id INTEGER PRIMARY KEY, text TEXT NOT NULL)");
    return work(database);
  } finally { database.close(); }
};

export default {
  ...base,
  queries: {
    ...base.queries,
    writeNote: async (input, context) => withDatabase(context, (database) => { database.prepare("INSERT INTO probe_notes (text) VALUES (?)").run(String(input.text)); return { ok: true }; }),
    readNotes: async (_input, context) => withDatabase(context, (database) => ({ notes: database.prepare("SELECT text FROM probe_notes ORDER BY id").all().map((row) => row.text) })),
  },
};
`;

/** Builds the fixture application's package folder; `withNotes` adds the two note queries. */
export const buildFixtureRoot = (fields: unknown[], applicationId: string, withNotes: boolean): string => {
  const root = path.join(tempFolder("pkg"), "package");
  const built = buildConfigurationProbePackage({ destination: root, applicationId, fields });
  if (withNotes) {
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "entry-base.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), NOTES_ENTRY);
  }
  return root;
};

/** A package folder as one released package file: `applications/<id>/…` as a `.tar.gz`. */
export const packFolder = async (root: string): Promise<Buffer> => {
  const archive = path.join(tempFolder("archive"), "package.tar.gz");
  await create({ gzip: true, file: archive, cwd: root, portable: true }, ["applications"]);
  return fs.readFileSync(archive);
};

/** A released package file of the fixture application. */
export const packFixture = async (fields: unknown[], applicationId = APP_ID, withNotes = false): Promise<Buffer> =>
  packFolder(buildFixtureRoot(fields, applicationId, withNotes));

/** A gzipped tar made by hand, so it can hold the entry names a tar tool refuses to write. */
export const rawArchive = (entries: Array<{ name: string; content: string }>): Buffer => {
  const blocks: Buffer[] = [];
  for (const entry of entries) {
    const content = Buffer.from(entry.content);
    const header = Buffer.alloc(512);
    header.write(entry.name, 0, 100, "utf8");
    header.write("0000644\0", 100);
    header.write("0000000\0", 108);
    header.write("0000000\0", 116);
    header.write(`${content.length.toString(8).padStart(11, "0")}\0`, 124);
    header.write("00000000000\0", 136);
    header.write("        ", 148);
    header.write("0", 156);
    header.write("ustar\0", 257);
    header.write("00", 263);
    const checksum = [...header].reduce((sum, byte) => sum + byte, 0);
    header.write(`${checksum.toString(8).padStart(6, "0")}\0 `, 148);
    blocks.push(header, content, Buffer.alloc((512 - (content.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(blocks));
};

/** The publisher: HTTPS on loopback (self-signed), serving the signed listing and the package files it names. */
export class Publisher {
  readonly files = new Map<string, Buffer>();
  readonly keys = generateKeyPairSync("ed25519");
  /** Answers 503 to everything. */
  unreachable = false;
  /** Accepts a listing request and never answers it. */
  hangListing = false;
  /** Requests of the listing (the JSON), in order. */
  listingRequests = 0;
  readonly certFile: string;
  private server!: https.Server;
  private held: { released: Promise<void>; letGo: () => void; arrived: () => void } | null = null;
  port = 0;

  constructor() {
    const folder = tempFolder("tls");
    this.certFile = path.join(folder, "cert.pem");
    execFileSync("openssl", ["req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-days", "2",
      "-keyout", path.join(folder, "key.pem"), "-out", this.certFile, "-subj", "/CN=127.0.0.1", "-addext", "subjectAltName=IP:127.0.0.1,DNS:localhost"],
      { stdio: "ignore" });
  }

  async start(): Promise<void> {
    const folder = path.dirname(this.certFile);
    this.server = https.createServer({ key: fs.readFileSync(path.join(folder, "key.pem")), cert: fs.readFileSync(this.certFile) }, (request, response) => {
      const url = request.url ?? "";
      if (url === "/applications-listing.json") this.listingRequests += 1;
      if (this.hangListing && url.startsWith("/applications-listing.json")) return;
      const body = this.unreachable ? undefined : this.files.get(url);
      if (!body) { response.writeHead(this.unreachable ? 503 : 404).end(); return; }
      const respond = () => response.writeHead(200, { "content-length": body.length }).end(body);
      if (this.held && url.endsWith(".tar.gz")) {
        this.held.arrived();
        void this.held.released.then(respond);
        return;
      }
      respond();
    });
    await new Promise<void>((resolve) => this.server.listen(0, "127.0.0.1", () => resolve()));
    this.port = (this.server.address() as AddressInfo).port;
  }

  async stop(): Promise<void> {
    this.held = null;
    this.server?.closeAllConnections();
    await new Promise<void>((resolve) => this.server?.close(() => resolve()));
  }

  get url(): string { return `https://127.0.0.1:${this.port}`; }
  get listingUrl(): string { return `${this.url}/applications-listing.json`; }
  get publicKeyPem(): string { return this.keys.publicKey.export({ type: "spki", format: "pem" }).toString(); }

  /** Publishes the package file and returns the listing entry that names it. */
  publish(bytes: Buffer, version: string, extra: Json = {}): Json {
    const name = `${APP_ID}-${version}.tar.gz`;
    this.files.set(`/${name}`, bytes);
    return {
      id: LISTING_ID, name: "Configuration Probe", description: "Takes a text and a secret.", publisher: "Acme", version,
      icon: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      requires: {}, packageUrl: `${this.url}/${name}`, sha256: sha256(bytes), ...extra,
    };
  }

  publishListing(entries: Json[], signWith: KeyObject = this.keys.privateKey): void {
    const bytes = Buffer.from(JSON.stringify({ applications: entries }));
    this.files.set("/applications-listing.json", bytes);
    this.files.set("/applications-listing.json.sig", Buffer.from(sign(null, bytes, signWith).toString("base64")));
  }

  /** Back to a clean publisher between cases: no files, reachable, not hanging, and a held download is answered. */
  reset(): void {
    this.held?.letGo();
    this.held = null;
    this.files.clear();
    this.unreachable = false;
    this.hangListing = false;
    this.listingRequests = 0;
  }

  /**
   * From now on a package download is accepted and not answered until `release()` is called: a download that takes
   * time. `arrived` resolves when the node's request is in.
   */
  holdDownloads(): { arrived: Promise<void>; release: () => void } {
    let letGo!: () => void;
    let arrived!: () => void;
    const released = new Promise<void>((resolve) => { letGo = resolve; });
    const arrival = new Promise<void>((resolve) => { arrived = resolve; });
    this.held = { released, letGo, arrived };
    return { arrived: arrival, release: () => { this.held = null; letGo(); } };
  }
}

const owned: Array<{ runtimeRoot: string; database: ReturnType<typeof testRuntimeDatabase> }> = [];
const servers = new Set<RunningServer>();

export type StudioOptions = { label: string; publisher: Publisher; extraEnvironment?: Record<string, string> };

/** A built Studio server on its own runtime root, reading `publisher`'s listing; `restart()` starts it again on the same root. */
export class Studio {
  private constructor(
    public server: RunningServer,
    readonly runtime: (typeof owned)[number],
    private readonly options: StudioOptions,
    private readonly homeFolder: string,
  ) {}

  static async start(options: StudioOptions): Promise<Studio> {
    const suffix = `${options.label}-${process.pid}-${Date.now()}`;
    const runtimeRoot = path.join(testRuntimeRoot, `app-listing-${suffix}`);
    const runtime = { runtimeRoot, database: testRuntimeDatabase(runtimeRoot) };
    owned.push(runtime);
    const homeFolder = tempFolder("home");
    const studio = new Studio(await Studio.spawn(runtime, options, homeFolder, await reserveLoopbackPort()), runtime, options, homeFolder);
    return studio;
  }

  private static async spawn(runtime: (typeof owned)[number], options: StudioOptions, homeFolder: string, port: number): Promise<RunningServer> {
    const server = await startBuiltTestServer({
      runtimeRoot: runtime.runtimeRoot, port, timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: homeFolder, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        AUTOBYTEUS_APPLICATIONS_LISTING_URL: options.publisher.listingUrl,
        AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: options.publisher.publicKeyPem,
        NODE_EXTRA_CA_CERTS: options.publisher.certFile,
        ...options.extraEnvironment,
      }),
    });
    servers.add(server);
    return server;
  }

  /**
   * Stops the node and starts it again on the same data root and port (an application restart). `whileStopped` runs
   * between the two, with the data root untouched by any process: where a test writes data as an earlier version did.
   */
  async restart(whileStopped?: () => void | Promise<void>): Promise<void> {
    const port = this.server.port;
    await this.stop();
    await whileStopped?.();
    this.server = await Studio.spawn(this.runtime, this.options, this.homeFolder, port);
  }

  /** A GraphQL request with its HTTP status; `headers.authorization` replaces the owner credential the test setup attaches. */
  async graphqlRaw(query: string, variables: Record<string, unknown> = {}, headers: Record<string, string> = {}): Promise<{ status: number; body: any }> {
    const response = await fetch(`${this.server.serverUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    return { status: response.status, body: await response.json() };
  }

  async graphql(query: string, variables: Record<string, unknown> = {}, headers: Record<string, string> = {}): Promise<GraphqlResult> {
    return (await this.graphqlRaw(query, variables, headers)).body as GraphqlResult;
  }

  /** Any request of the node's REST surface. `headers.authorization` replaces the owner credential the test setup attaches. */
  async rest(method: string, route: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: any }> {
    const response = await fetch(`${this.server.serverUrl}/rest${route}`, {
      method, headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  /** Writes a package file where a person saved it on the node, and returns its absolute path. */
  saveFile(bytes: Buffer | Uint8Array, fileName: string): string {
    const file = path.join(tempFolder("file"), fileName);
    fs.writeFileSync(file, bytes);
    return file;
  }

  /** Installs the file or folder at `source`, an absolute path on the node, as the dialog does; `answers` reply to the node's questions. */
  installPath(source: string, answers: { acceptUncheckedFile?: boolean; replace?: boolean } = {}, headers: Record<string, string> = {}) {
    return this.graphqlRaw(
      "mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId sourceKind fileName } }",
      { input: { sourceKind: "LOCAL_PATH", source, ...answers } },
      headers,
    );
  }

  /** Saves a package file on the node and installs it by its path, with "install a file AutoByteus has not checked" already answered. */
  installFile(bytes: Buffer | Uint8Array, fileName: string, answers: { replace?: boolean } = {}) {
    return this.installPath(this.saveFile(bytes, fileName), { acceptUncheckedFile: true, ...answers });
  }

  /** A paired phone's credential, obtained the way a person gets one: phone access on, a pairing code, an exchange. */
  async pairPhone(deviceName = "API Phone"): Promise<string> {
    expectOk((await this.rest("PUT", "/remote-access/settings", { phoneAccessEnabled: true })).status, "phone access on");
    const session = await this.rest("POST", "/remote-access/pairing-sessions", {
      connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "API Node",
    });
    expectOk(session.status, "pairing session");
    const exchange = await this.rest("POST", "/remote-access/pairing-exchanges", {
      pairingCode: session.body.payload.pairingCode, serverBaseUrl: String(session.body.mobileUrl).split("?", 1)[0], deviceName,
    });
    expectOk(exchange.status, "pairing exchange");
    return exchange.body.credential as string;
  }

  async view(refresh = true): Promise<Json> {
    const result = await this.graphql("query($refresh: Boolean!) { applicationListing(refresh: $refresh) { status items { listingId name version publisher needsNewerAutoByteus installedPackageId installedVersion updateAvailable busy } } }", { refresh });
    if (result.errors?.length) throw new Error(result.errors.map((entry) => entry.message).join(" | "));
    return result.data!.applicationListing;
  }

  itemOf(view: Json): Json | undefined { return (view.items as Json[]).find((item) => item.listingId === LISTING_ID); }
  install() { return this.graphql("mutation($id: String!) { installListedApplication(listingId: $id) { status items { listingId installedVersion } } }", { id: LISTING_ID }); }
  update() { return this.graphql("mutation($id: String!) { updateListedApplication(listingId: $id) { status items { listingId installedVersion updateAvailable } } }", { id: LISTING_ID }); }
  removePackage(packageId: string) { return this.graphql("mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }", { id: packageId }); }
  packages(): Promise<Json[]> { return this.graphql("{ applicationPackages { packageId sourceKind fileName displayName } }").then((result) => result.data!.applicationPackages); }

  async applicationId(localId = APP_ID): Promise<string | undefined> {
    const apps = await this.graphql("{ listApplications { id localApplicationId } }");
    return (apps.data?.listApplications as Json[] | undefined)?.find((app) => app.localApplicationId === localId)?.id;
  }

  configuration(applicationId: string) { return this.rest("GET", `/applications/${encodeURIComponent(applicationId)}/configuration`); }
  save(applicationId: string, changes: unknown[]) { return this.rest("PUT", `/applications/${encodeURIComponent(applicationId)}/configuration`, { changes }); }

  /** The application's page path, as the application's own page uses it. */
  async pagePath(applicationId: string): Promise<string> {
    const page = await this.rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`);
    if (page.status !== 200) throw new Error(`The page of ${applicationId} is not available: ${page.status}`);
    return page.body.pagePath as string;
  }

  /** A backend query of the application, under its page path. */
  async query(applicationId: string, name: string, input: unknown = {}): Promise<{ status: number; body: any }> {
    return this.rest("POST", `${await this.pagePath(applicationId)}/backend/queries/${name}`, { input });
  }

  vaultEntryIds(): string[] {
    const database = new DatabaseSync(this.runtime.database.databasePath, { readOnly: true });
    try {
      return (database.prepare("SELECT secret_id FROM secret_entries WHERE secret_id LIKE 'app-config.%' ORDER BY secret_id").all() as Array<{ secret_id: string }>).map((row) => row.secret_id);
    } finally { database.close(); }
  }

  get packagesFolder(): string { return path.join(this.runtime.runtimeRoot, "application-packages"); }
  get registryFile(): string { return path.join(this.packagesFolder, "registry.json"); }
  get output(): string { return this.server.output(); }
  async stop(): Promise<void> { await this.server.stop(); servers.delete(this.server); }
}

const expectOk = (status: number, what: string): void => {
  if (status < 200 || status >= 300) throw new Error(`${what} failed with ${status}`);
};

/** Stops every node the suite started that is still running, and removes the runtime roots and temporary folders it owns. */
export const disposeHarness = async (): Promise<void> => {
  for (const server of servers) if (server.child.exitCode === null) server.child.kill("SIGKILL");
  for (const target of owned) await removeOwnedTestRuntime(target.runtimeRoot);
  for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
};
