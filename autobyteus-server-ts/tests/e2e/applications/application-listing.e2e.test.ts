/**
 * Install, update and remove an application from the signed application listing, and install one from a file, through
 * the BUILT Studio server (autobyteus-46, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-012, AC-015).
 *
 * Purpose: the whole feature through its real entry points. A loopback HTTPS "publisher" serves a listing signed with a
 * test key and real package files (`.tar.gz` of the configuration fixture application); the node reads that listing
 * through the developer override (`AUTOBYTEUS_APPLICATIONS_LISTING_URL` / `_PUBLIC_KEY`) and trusts the publisher's
 * self-signed certificate through `NODE_EXTRA_CA_CERTS`. The journey:
 * - `applicationListing(refresh)` verifies and lists the entry; an install downloads, checks the SHA-256, unpacks and
 *   registers the application, which then lists, has its setup and takes a configuration with a secret (the vault holds
 *   one `app-config.*` entry);
 * - a listing with a higher version offers the update; Update keeps the application's identity, its saved value and
 *   its secret, and shows the new version's field; an update whose bytes do not match is refused, naming the checksum,
 *   leaving the previous version installed and working;
 * - Remove takes the application and its vault entry away, and the installed folder with it;
 * - a listing signed with another key is `UNVERIFIED` and installs nothing; an unreachable listing is `UNREACHABLE`;
 *   an entry that `requires` an unknown contract is refused as needing a newer AutoByteus;
 * - Install from a file: the same package file installs; the same application's file is refused until `replace=true`;
 *   a replace keeps the configuration; a file holding two applications and a file with a link are refused, nothing
 *   installed; Remove clears the vault entry;
 * The owner gate of the upload route and of the listing's GraphQL (a phone credential is refused, AC-008) is proved with the
 * real gate in `tests/unit/api/rest/application-package-files-route.test.ts` and the resolver tests.
 *
 * Boundary: the built server (`dist/app.js`, a child process) on a test-owned runtime root and its own database vault; no
 * model, no account, no real key, no internet (the "publisher" is loopback). Values are dummy only.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-listing.e2e.test.ts --no-watch
 */
import { createHash, generateKeyPairSync, randomBytes, sign, type KeyObject } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { DatabaseSync } from "node:sqlite";
import { create } from "tar";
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

type Json = Record<string, any>;
type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;

const APP_ID = CONFIGURATION_PROBE_APPLICATION_ID;
const LISTING_ID = `acme/${APP_ID}`;
const SECRET = `dummy-listing-${randomBytes(8).toString("hex")}-unique`;
const BASE_FIELDS = [
  { key: "greeting", label: "Greeting", kind: "text", default: "hello" },
  { key: "apiKey", label: "API key", kind: "secret" },
];
const V11_FIELDS = [...BASE_FIELDS, { key: "closing", label: "Closing line", kind: "text", default: "bye" }];

const tempFolders: string[] = [];
const tempFolder = (label: string): string => {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `app-listing-${label}-`)));
  tempFolders.push(folder);
  return folder;
};
const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

/** A released package file of the fixture application: `applications/<id>/…` as one `.tar.gz`. */
const packFixture = async (fields: unknown[], applicationId = APP_ID): Promise<Buffer> => {
  const root = path.join(tempFolder("pkg"), "package");
  buildConfigurationProbePackage({ destination: root, applicationId, fields });
  const archive = path.join(tempFolder("archive"), "package.tar.gz");
  await create({ gzip: true, file: archive, cwd: root, portable: true }, ["applications"]);
  return fs.readFileSync(archive);
};

/** The publisher: HTTPS on loopback (self-signed), serving the signed listing and the package files it names. */
class Publisher {
  readonly files = new Map<string, Buffer>();
  readonly keys = generateKeyPairSync("ed25519");
  unreachable = false;
  readonly certFile: string;
  private server!: https.Server;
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
      const body = this.unreachable ? undefined : this.files.get(request.url ?? "");
      if (!body) { response.writeHead(this.unreachable ? 503 : 404).end(); return; }
      response.writeHead(200, { "content-length": body.length }).end(body);
    });
    await new Promise<void>((resolve) => this.server.listen(0, "127.0.0.1", () => resolve()));
    this.port = (this.server.address() as AddressInfo).port;
  }

  async stop(): Promise<void> { await new Promise<void>((resolve) => this.server?.close(() => resolve())); }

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
}

const owned: Array<{ runtimeRoot: string; database: ReturnType<typeof resolveTestDatabaseLocation> }> = [];
const servers = new Set<RunningServer>();

class Studio {
  constructor(readonly server: RunningServer, readonly runtime: (typeof owned)[number]) {}

  async graphql(query: string, variables: Record<string, unknown> = {}): Promise<{ data?: Json; errors?: Array<{ message: string; extensions?: Json }> }> {
    const response = await fetch(`${this.server.serverUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    return await response.json() as { data?: Json; errors?: Array<{ message: string; extensions?: Json }> };
  }

  async rest(method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> {
    const response = await fetch(`${this.server.serverUrl}/rest${route}`, {
      method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  async uploadFile(bytes: Buffer, fileName: string, replace = false): Promise<{ status: number; body: any }> {
    const response = await fetch(`${this.server.serverUrl}/rest/application-package-files?fileName=${encodeURIComponent(fileName)}&replace=${replace}`, {
      method: "POST", headers: { "content-type": "application/octet-stream" }, body: new Uint8Array(bytes),
    });
    return { status: response.status, body: await response.json() as any };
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

  vaultEntryIds(): string[] {
    const database = new DatabaseSync(this.runtime.database.databasePath, { readOnly: true });
    try {
      return (database.prepare("SELECT secret_id FROM secret_entries WHERE secret_id LIKE 'app-config.%' ORDER BY secret_id").all() as Array<{ secret_id: string }>).map((row) => row.secret_id);
    } finally { database.close(); }
  }

  get packagesFolder(): string { return path.join(this.runtime.runtimeRoot, "application-packages"); }
  async stop(): Promise<void> { await this.server.stop(); servers.delete(this.server); }
}

afterAll(async () => {
  for (const server of servers) if (server.child.exitCode === null) server.child.kill("SIGKILL");
  for (const target of owned) await removeOwnedTestRuntime(target.runtimeRoot, target.database);
  for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
}, 60_000);

describe("application listing and file install through the built Studio server", () => {
  const suffix = `${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`;
  const runtime = { runtimeRoot: path.join(testRuntimeRoot, `app-listing-${suffix}`), database: resolveTestDatabaseLocation(`file:./db/app-listing-${suffix}.db`) };
  owned.push(runtime);
  const publisher = new Publisher();
  let studio: Studio;
  let v10: Buffer;
  let v11: Buffer;
  let installedApplicationId = "";

  beforeAll(async () => {
    await publisher.start();
    v10 = await packFixture(BASE_FIELDS);
    v11 = await packFixture(V11_FIELDS);
    publisher.publishListing([publisher.publish(v10, "1.0.0")]);
    const port = await reserveLoopbackPort();
    const server = await startBuiltTestServer({
      runtimeRoot: runtime.runtimeRoot, databaseUrlOverride: runtime.database.databaseUrl, port, timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: tempFolder("home"), OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        AUTOBYTEUS_APPLICATIONS_LISTING_URL: publisher.listingUrl,
        AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: publisher.publicKeyPem,
        NODE_EXTRA_CA_CERTS: publisher.certFile,
      }),
    });
    servers.add(server);
    studio = new Studio(server, runtime);
  }, 300_000);

  afterAll(async () => {
    await studio?.stop().catch(() => undefined);
    await publisher.stop();
  }, 60_000);

  it("API-46-01 lists the verified entry, installs it and runs it with a configuration and a secret (AC-001, AC-002, AC-012)", async () => {
    const view = await studio.view();
    expect(view.status).toBe("VERIFIED");
    expect(studio.itemOf(view)).toMatchObject({ name: "Configuration Probe", publisher: "Acme", version: "1.0.0", installedPackageId: null, updateAvailable: false, needsNewerAutoByteus: false });

    const installed = await studio.install();
    expect(installed.errors).toBeUndefined();
    expect(studio.itemOf(installed.data!.installListedApplication)).toMatchObject({ installedVersion: "1.0.0" });
    installedApplicationId = (await studio.applicationId())!;
    expect(installedApplicationId).toBeTruthy();
    expect((await studio.packages()).filter((entry) => entry.sourceKind === "LISTING")).toHaveLength(1);

    const fields = (await studio.configuration(installedApplicationId)).body.fields.map((entry: Json) => entry.field.key);
    expect(fields).toEqual(["greeting", "apiKey"]);
    expect((await studio.save(installedApplicationId, [
      { key: "greeting", action: "SET_VALUE", value: "hola" }, { key: "apiKey", action: "SET_SECRET", secret: SECRET },
    ])).status).toBe(200);
    expect(studio.vaultEntryIds()).toHaveLength(1);
  }, 120_000);

  it("API-46-02 offers the update of a higher version and keeps identity, value and secret (AC-004)", async () => {
    publisher.publishListing([publisher.publish(v11, "1.1.0")]);
    const view = await studio.view();
    expect(studio.itemOf(view)).toMatchObject({ version: "1.1.0", installedVersion: "1.0.0", updateAvailable: true });

    const updated = await studio.update();
    expect(updated.errors).toBeUndefined();
    expect(studio.itemOf(updated.data!.updateListedApplication)).toMatchObject({ installedVersion: "1.1.0", updateAvailable: false });
    expect(await studio.applicationId()).toBe(installedApplicationId);

    const configuration = await studio.configuration(installedApplicationId);
    const states = Object.fromEntries(configuration.body.fields.map((entry: Json) => [entry.field.key, entry.state]));
    expect(Object.keys(states)).toEqual(["greeting", "apiKey", "closing"]);
    expect(states.greeting).toMatchObject({ source: "SAVED", value: "hola" });
    expect(states.apiKey).toEqual({ kind: "SECRET", secretState: "SET" });
    expect(studio.vaultEntryIds()).toHaveLength(1);
    expect(fs.readdirSync(studio.packagesFolder).some((name) => name.endsWith(".old") || name.endsWith(".new"))).toBe(false);
  }, 120_000);

  it("API-46-03 refuses an update whose bytes do not match the listing, leaving the installed version working (AC-004 alternate, AC-003)", async () => {
    const entry = publisher.publish(v11, "1.2.0");
    publisher.publishListing([{ ...entry, sha256: "0".repeat(64) }]);
    const refused = await studio.update();
    expect(refused.errors?.[0]?.message).toContain("does not match the application listing (SHA-256). Nothing was installed.");
    expect(refused.errors?.[0]?.extensions?.code).toBe("APPLICATION_PACKAGE_REFUSED");
    const view = await studio.view(false);
    expect(studio.itemOf(view)).toMatchObject({ installedVersion: "1.1.0" });
    expect(await studio.applicationId()).toBe(installedApplicationId);
    expect((await studio.configuration(installedApplicationId)).body.fields).toHaveLength(3);
    expect(studio.vaultEntryIds()).toHaveLength(1);
  }, 120_000);

  it("API-46-04 refuses a package that holds two applications, leaving the installed version working (AC-003)", async () => {
    const root = path.join(tempFolder("two"), "package");
    buildConfigurationProbePackage({ destination: root, applicationId: APP_ID, fields: V11_FIELDS });
    buildConfigurationProbePackage({ destination: root, applicationId: "second-app", fields: BASE_FIELDS });
    const archive = path.join(tempFolder("two-archive"), "two.tar.gz");
    await create({ gzip: true, file: archive, cwd: root, portable: true }, ["applications"]);
    publisher.publishListing([publisher.publish(fs.readFileSync(archive), "1.3.0")]);
    const refused = await studio.update();
    expect(refused.errors?.[0]?.message).toContain("exactly one application folder");
    expect(studio.itemOf(await studio.view(false))).toMatchObject({ installedVersion: "1.1.0" });
    expect(await studio.applicationId("second-app")).toBeUndefined();
  }, 120_000);

  it("API-46-05 Remove takes the application, its vault entry and its folder away; the card is back to Install (AC-005)", async () => {
    publisher.publishListing([publisher.publish(v11, "1.1.0")]);
    const removed = await studio.removePackage("application-listing:" + LISTING_ID);
    expect(removed.errors).toBeUndefined();
    expect(await studio.applicationId()).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);
    expect(studio.itemOf(await studio.view())).toMatchObject({ installedPackageId: null, installedVersion: null, version: "1.1.0" });
    const left = fs.existsSync(studio.packagesFolder) ? fs.readdirSync(studio.packagesFolder, { recursive: true }).map(String).filter((name) => name.includes(APP_ID)) : [];
    expect(left).toEqual([]);
  }, 120_000);

  it("API-46-06 uses nothing from a listing signed with another key, or an unreachable one, and installed applications stay (AC-006)", async () => {
    publisher.publishListing([publisher.publish(v10, "1.0.0")]);
    expect((await studio.install()).errors).toBeUndefined();
    const stranger = generateKeyPairSync("ed25519");
    publisher.publishListing([publisher.publish(v11, "1.1.0")], stranger.privateKey);
    const unverified = await studio.view();
    expect(unverified).toMatchObject({ status: "UNVERIFIED" });
    expect(studio.itemOf(unverified)).toMatchObject({ version: null, installedVersion: "1.0.0", updateAvailable: false });
    expect((await studio.update()).errors?.[0]?.extensions?.code).toBe("APPLICATION_LISTING_NOT_VERIFIED");

    publisher.publishListing([publisher.publish(v11, "1.1.0")]);
    publisher.unreachable = true;
    const offline = await studio.view();
    expect(offline.status).toBe("UNREACHABLE");
    expect(studio.itemOf(offline)).toMatchObject({ installedVersion: "1.0.0" });
    expect((await studio.install()).errors?.[0]?.extensions?.code).toBe("APPLICATION_LISTING_NOT_VERIFIED");
    publisher.unreachable = false;
    expect(await studio.applicationId()).toBeTruthy();
    expect((await studio.removePackage("application-listing:" + LISTING_ID)).errors).toBeUndefined();
  }, 120_000);

  it("API-46-07 shows an entry that needs an unknown contract as needing a newer AutoByteus, and refuses a direct request (AC-007)", async () => {
    publisher.publishListing([publisher.publish(v10, "1.0.0", { requires: { manifestVersion: "99" } })]);
    expect(studio.itemOf(await studio.view())).toMatchObject({ needsNewerAutoByteus: true, installedPackageId: null });
    const refused = await studio.install();
    expect(refused.errors?.[0]?.extensions?.code).toBe("APPLICATION_NEEDS_NEWER_AUTOBYTEUS");
    expect(await studio.applicationId()).toBeUndefined();
    publisher.publishListing([publisher.publish(v10, "1.0.0", { requires: { somethingNew: "1" } })]);
    expect(studio.itemOf(await studio.view())).toMatchObject({ needsNewerAutoByteus: true });
  }, 120_000);

  it("API-46-08 installs from a file, asks for replace, keeps the configuration on replace, and Remove clears the vault (AC-015, AC-005)", async () => {
    const installed = await studio.uploadFile(v10, "configuration-probe-1.0.0.tar.gz");
    expect(installed.status).toBe(200);
    expect(installed.body).toMatchObject({ packageId: `application-file:${APP_ID}`, replaced: false });
    const applicationId = (await studio.applicationId())!;
    expect(applicationId).toBeTruthy();
    expect((await studio.packages()).find((entry) => entry.sourceKind === "FILE")).toMatchObject({ fileName: "configuration-probe-1.0.0.tar.gz" });
    expect((await studio.save(applicationId, [{ key: "greeting", action: "SET_VALUE", value: "ciao" }, { key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);

    const again = await studio.uploadFile(v11, "configuration-probe-1.1.0.tar.gz");
    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ code: "APPLICATION_ALREADY_INSTALLED", applicationName: expect.any(String) });
    expect((await studio.configuration(applicationId)).body.fields).toHaveLength(2);

    const replaced = await studio.uploadFile(v11, "configuration-probe-1.1.0.tar.gz", true);
    expect(replaced.status).toBe(200);
    expect(replaced.body).toMatchObject({ replaced: true });
    expect(await studio.applicationId()).toBe(applicationId);
    const states = Object.fromEntries((await studio.configuration(applicationId)).body.fields.map((entry: Json) => [entry.field.key, entry.state]));
    expect(Object.keys(states)).toEqual(["greeting", "apiKey", "closing"]);
    expect(states.greeting).toMatchObject({ value: "ciao" });
    expect(states.apiKey).toEqual({ kind: "SECRET", secretState: "SET" });
    expect((await studio.packages()).find((entry) => entry.sourceKind === "FILE")).toMatchObject({ fileName: "configuration-probe-1.1.0.tar.gz" });

    expect((await studio.removePackage(`application-file:${APP_ID}`)).errors).toBeUndefined();
    expect(await studio.applicationId()).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);
  }, 120_000);

  it("API-46-09 refuses a file that holds a link, or is not an archive, installing nothing (AC-003, AC-015 alternate)", async () => {
    const root = tempFolder("link");
    const source = path.join(root, "source");
    fs.mkdirSync(path.join(source, "applications", APP_ID), { recursive: true });
    fs.writeFileSync(path.join(source, "applications", APP_ID, "application.json"), "{}");
    fs.symlinkSync("/etc/passwd", path.join(source, "applications", APP_ID, "passwd"));
    const archive = path.join(root, "link.tar.gz");
    await create({ gzip: true, file: archive, cwd: source, portable: true }, ["applications"]);
    const withLink = await studio.uploadFile(fs.readFileSync(archive), "link.tar.gz");
    expect(withLink.status).toBe(400);
    expect(withLink.body.code).toBe("APPLICATION_PACKAGE_REFUSED");
    expect(withLink.body.message).toMatch(/may not have|link/i);

    const notArchive = await studio.uploadFile(Buffer.from("not an archive"), "x.tar.gz");
    expect(notArchive.status).toBe(400);
    expect(await studio.applicationId()).toBeUndefined();
    expect((await studio.packages()).filter((entry) => entry.sourceKind === "FILE")).toEqual([]);
    const staging = path.join(studio.packagesFolder, ".staging");
    expect(fs.existsSync(staging) ? fs.readdirSync(staging) : []).toEqual([]);
  }, 120_000);
});
