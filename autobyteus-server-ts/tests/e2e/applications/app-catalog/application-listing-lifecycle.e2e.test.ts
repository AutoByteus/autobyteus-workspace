/**
 * The application listing's owner gate, data, restart, busy, refusal, offline and limit behavior on a real node
 * (autobyteus-46, AC-003, AC-004, AC-005, AC-006, AC-008, AC-009, AC-013, QR-001, QR-002, QR-003, QR-004; REQ-006,
 * REQ-007, REQ-010, REQ-011, REQ-014, DEC-010).
 *
 * Purpose: `application-listing.e2e.test.ts` runs the journey; this file proves what the journey does not reach, each case
 * on its own built node (`dist/app.js`, a child process, own runtime root and database) with the loopback HTTPS
 * publisher of `helpers/listing-harness.ts`:
 * - API-46-10 a paired phone's credential and a made-up one are refused on every listing and package operation, a file
 *   install by its path included, nothing changes, and the owner's Update then works (AC-008, NAS-60/NAS-61);
 * - API-46-11 an Update keeps the application's data, configuration value and secret; Remove clears the vault and keeps
 *   the data; Install again finds the data (AC-004, AC-005, REQ-007);
 * - API-46-12 a node restart keeps a list install and a file install, and Update and Remove work after it; the
 *   registry holds only the contract fields (REQ-006);
 * - API-46-13 a running install holds the application: the view says busy, every other action is refused with
 *   `APPLICATION_BUSY`; the install, update, remove decisions (AC-013, REQ-014);
 * - API-46-14 a first install that fails a check leaves nothing: wrong checksum, another application's id, an invalid
 *   manifest, `..` and absolute entry paths (AC-003, QR-001);
 * - API-46-15 a folder install keeps its folder on Remove, clears the vault, can be reloaded, and the GitHub link is
 *   not an option of the API any more (AC-009, AC-005);
 * - API-46-16 a node that cannot reach the list, or whose list never answers, still shows and opens installed
 *   applications and installs from a folder and from a file (AC-006, QR-002, QR-003);
 * - API-46-17 a package file over 100 MiB at a path is refused with the reason, installing nothing (QR-004);
 * - API-46-18 the same application installed from the list and from a file are two installs (DEC-010);
 * - API-46-19 a registry as the released version wrote it: the folder install, its configuration, secret and data are
 *   used as they are; a GitHub-era row is not read, named in the log, and dropped by the next write (persisted data:
 *   `Directly Usable — No Migration`).
 *
 * - ALL-162-01 a folder installed again asks and changes nothing, also after a restart; Replace takes what the folder
 *   holds now and keeps setting, secret and data; a broken folder is refused and the installed application stays;
 * - ALL-162-02 Reload of a folder that was moved names it and changes nothing; Reload works again when it is back.
 *
 * Boundary: the built server on test-owned roots, loopback only; no model, no account, no real key. Values are dummy.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-catalog/application-listing-lifecycle.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  APP_ID,
  BASE_FIELDS,
  buildFixtureRoot,
  disposeHarness,
  FILE_PACKAGE_ID,
  LISTING_ID,
  LISTING_PACKAGE_ID,
  packFixture,
  packFolder,
  Publisher,
  rawArchive,
  Studio,
  V11_FIELDS,
  type Json,
} from "../helpers/listing-harness.js";

const SECRET = `dummy-lifecycle-${randomBytes(8).toString("hex")}-unique`;
const MADE_UP_CREDENTIAL = "own_made_up_credential_for_api_46_not_issued_by_any_node";
const OWNER_ONLY = "NODE_ROUTE_NOT_PERMITTED";
const PACKAGE_LIMIT_BYTES = 100 * 1024 * 1024;

afterAll(disposeHarness, 60_000);

describe("application listing: owner gate, data, restart, busy, refusals, offline and limits on a real node", () => {
  const publisher = new Publisher();
  const nodes: Studio[] = [];
  let notes10: Buffer;
  let notes11: Buffer;

  const start = async (label: string): Promise<Studio> => {
    const studio = await Studio.start({ label, publisher });
    nodes.push(studio);
    return studio;
  };

  /** The files `application-packages/` holds apart from the registry, the built-in platform package and staging. */
  const packagesLeft = (studio: Studio): string[] => {
    if (!fs.existsSync(studio.packagesFolder)) return [];
    return fs.readdirSync(studio.packagesFolder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.relative(studio.packagesFolder, path.join(entry.parentPath, entry.name)))
      .filter((name) => name !== "registry.json" && !name.startsWith(`platform${path.sep}`) && !name.startsWith(`.staging${path.sep}`));
  };
  const stagingLeft = (studio: Studio): string[] => {
    const staging = path.join(studio.packagesFolder, ".staging");
    return fs.existsSync(staging) ? fs.readdirSync(staging) : [];
  };
  const filesNamed = (root: string, prefix: string): string[] =>
    fs.readdirSync(root, { recursive: true }).map(String).filter((name) => path.basename(name).startsWith(prefix));

  beforeAll(async () => {
    await publisher.start();
    notes10 = await packFixture(BASE_FIELDS, APP_ID, true);
    notes11 = await packFixture(V11_FIELDS, APP_ID, true);
  }, 120_000);

  beforeEach(() => { publisher.reset(); });

  afterEach(async () => {
    for (const node of nodes.splice(0)) await node.stop().catch(() => undefined);
  }, 60_000);

  afterAll(async () => { await publisher.stop(); }, 60_000);

  it("API-46-10 refuses a paired phone's credential and a made-up one on every listing and package operation, a file install by path included, and changes nothing (AC-008)", async () => {
    publisher.publishListing([publisher.publish(notes10, "1.0.0")]);
    const studio = await start("gate");
    expect((await studio.install()).errors).toBeUndefined();
    publisher.publishListing([publisher.publish(notes11, "1.1.0")]);
    const folder = buildFixtureRoot(BASE_FIELDS, "folder-app", false);
    const before = { packages: await studio.packages(), registry: fs.readFileSync(studio.registryFile, "utf8"), left: fs.readdirSync(studio.packagesFolder, { recursive: true }).map(String).sort() };
    const phone = await studio.pairPhone();
    const file = studio.saveFile(notes11, "phone.tar.gz");
    const importPackage = "mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }";
    const operations: Array<[string, string, Record<string, unknown>?]> = [
      ["applicationListing", "query { applicationListing(refresh: true) { status } }"],
      ["installListedApplication", "mutation { installListedApplication(listingId: \"acme/other\") { status } }"],
      ["updateListedApplication", `mutation { updateListedApplication(listingId: "${LISTING_ID}") { status } }`],
      ["reinstallListedApplication", `mutation { reinstallListedApplication(listingId: "${LISTING_ID}") { status } }`],
      ["applicationPackages", "query { applicationPackages { packageId } }"],
      ["applicationPackageDetails", `query { applicationPackageDetails(packageId: "${LISTING_PACKAGE_ID}") { packageId } }`],
      ["importApplicationPackage", importPackage, { input: { sourceKind: "LOCAL_PATH", source: folder } }],
      ["importApplicationPackage", importPackage, { input: { sourceKind: "LOCAL_PATH", source: file, acceptUncheckedFile: true } }],
      ["importApplicationPackage", importPackage, { input: { sourceKind: "LOCAL_PATH", source: file, acceptUncheckedFile: true, replace: true } }],
      ["reloadApplicationPackage", `mutation { reloadApplicationPackage(packageId: "${LISTING_PACKAGE_ID}") { packageId } }`],
      ["removeApplicationPackage", `mutation { removeApplicationPackage(packageId: "${LISTING_PACKAGE_ID}") { packageId } }`],
    ];
    for (const [name, query, variables] of operations) {
      const refused = await studio.graphqlRaw(query, variables, { authorization: `Bearer ${phone}` });
      expect({ name, status: refused.status, code: refused.body.errors?.[0]?.extensions?.code, data: refused.body.data?.[name] ?? null })
        .toEqual({ name, status: 200, code: OWNER_ONLY, data: null });
      const stranger = await studio.graphqlRaw(query, variables, { authorization: `Bearer ${MADE_UP_CREDENTIAL}` });
      expect({ name, status: stranger.status, code: stranger.body.code }).toEqual({ name, status: 401, code: "NODE_CREDENTIAL_INVALID" });
    }

    expect(await studio.packages()).toEqual(before.packages);
    expect(fs.readFileSync(studio.registryFile, "utf8")).toBe(before.registry);
    expect(fs.readdirSync(studio.packagesFolder, { recursive: true }).map(String).sort()).toEqual(before.left);
    expect(studio.itemOf(await studio.view())).toMatchObject({ installedVersion: "1.0.0", updateAvailable: true });
    expect(await studio.applicationId("folder-app")).toBeUndefined();

    // The owner's credential then does what the phone's could not: the refusal was the gate, not a broken operation.
    const updated = await studio.update();
    expect(updated.errors).toBeUndefined();
    expect(studio.itemOf(updated.data!.updateListedApplication)).toMatchObject({ installedVersion: "1.1.0" });
  }, 180_000);

  it("API-46-11 Update keeps data, value and secret; Remove clears the vault and keeps the data; Install again finds the data (AC-004, AC-005, REQ-007)", async () => {
    publisher.publishListing([publisher.publish(notes10, "1.0.0")]);
    const studio = await start("data");
    expect((await studio.install()).errors).toBeUndefined();
    const applicationId = (await studio.applicationId())!;
    expect((await studio.save(applicationId, [
      { key: "greeting", action: "SET_VALUE", value: "hola" }, { key: "apiKey", action: "SET_SECRET", secret: SECRET },
    ])).status).toBe(200);
    expect((await studio.query(applicationId, "writeNote", { text: "before the update" })).status).toBe(200);

    publisher.publishListing([publisher.publish(notes11, "1.1.0")]);
    expect((await studio.update()).errors).toBeUndefined();
    expect(await studio.applicationId()).toBe(applicationId);
    // The application was running, so the Update stopped it first (autobyteus-87): it stays stopped until it is entered.
    expect((await studio.query(applicationId, "readNotes")).body).toMatchObject({ code: "APPLICATION_STOPPED" });
    expect((await studio.rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`)).body.state).toBe("ready");
    expect((await studio.query(applicationId, "readNotes")).body).toMatchObject({ result: { notes: ["before the update"] } });
    const states = Object.fromEntries((await studio.configuration(applicationId)).body.fields.map((entry: Json) => [entry.field.key, entry.state]));
    expect(states.greeting).toMatchObject({ source: "SAVED", value: "hola" });
    expect(states.apiKey).toEqual({ kind: "SECRET", secretState: "SET" });
    expect(studio.vaultEntryIds()).toHaveLength(1);
    expect((await studio.query(applicationId, "writeNote", { text: "after the update" })).status).toBe(200);

    expect((await studio.removePackage(LISTING_PACKAGE_ID)).errors).toBeUndefined();
    expect(await studio.applicationId()).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);
    expect(packagesLeft(studio)).toEqual([]);
    const databases = filesNamed(path.join(studio.runtime.runtimeRoot, "applications"), "app.sqlite").filter((name) => name.endsWith("app.sqlite"));
    expect(databases).toHaveLength(1);
    const kept = new DatabaseSync(path.join(studio.runtime.runtimeRoot, "applications", databases[0]!), { readOnly: true });
    try {
      expect((kept.prepare("SELECT text FROM probe_notes ORDER BY id").all() as Array<{ text: string }>).map((row) => row.text)).toEqual(["before the update", "after the update"]);
    } finally { kept.close(); }

    expect((await studio.install()).errors).toBeUndefined();
    const reinstalled = (await studio.applicationId())!;
    expect(reinstalled).toBe(applicationId);
    expect((await studio.query(reinstalled, "readNotes")).body).toMatchObject({ result: { notes: ["before the update", "after the update"] } });
    const again = Object.fromEntries((await studio.configuration(reinstalled)).body.fields.map((entry: Json) => [entry.field.key, entry.state]));
    expect(again.apiKey.secretState).not.toBe("SET");
    expect(again.greeting).toMatchObject({ source: "SAVED", value: "hola" });
    expect(studio.vaultEntryIds()).toEqual([]);
  }, 240_000);

  it("API-46-12 keeps a list install and a file install across a node restart, and Update and Remove work after it (REQ-006)", async () => {
    publisher.publishListing([publisher.publish(notes10, "1.0.0")]);
    const studio = await start("restart");
    expect((await studio.install()).errors).toBeUndefined();
    const fileBytes = await packFixture(BASE_FIELDS, "file-app", true);
    expect((await studio.installFile(fileBytes, "file-app-1.0.0.tar.gz")).body.errors).toBeUndefined();
    const listed = (await studio.applicationId())!;
    const filed = (await studio.applicationId("file-app"))!;
    expect((await studio.query(listed, "writeNote", { text: "listed note" })).status).toBe(200);

    await studio.restart();
    expect(await studio.applicationId()).toBe(listed);
    expect(await studio.applicationId("file-app")).toBe(filed);
    expect((await studio.packages()).map((entry) => [entry.packageId, entry.sourceKind]).sort()).toEqual([
      [FILE_PACKAGE_ID.replace(APP_ID, "file-app"), "FILE"], [LISTING_PACKAGE_ID, "LISTING"],
    ].sort());
    const rows = JSON.parse(fs.readFileSync(studio.registryFile, "utf8")) as Json[];
    expect(rows.map((row) => Object.keys(row).sort())).toEqual(expect.arrayContaining([
      ["createdAt", "fileName", "packageId", "rootPath", "sourceKind", "updatedAt"],
      ["createdAt", "listingId", "name", "packageId", "rootPath", "sourceKind", "updatedAt", "version"],
    ]));
    expect(rows).toHaveLength(2);
    expect((await studio.query(listed, "readNotes")).body).toMatchObject({ result: { notes: ["listed note"] } });
    expect(studio.itemOf(await studio.view())).toMatchObject({ installedVersion: "1.0.0", busy: false });

    publisher.publishListing([publisher.publish(notes11, "1.1.0")]);
    expect((await studio.update()).errors).toBeUndefined();
    expect(studio.itemOf(await studio.view(false))).toMatchObject({ installedVersion: "1.1.0" });
    expect((await studio.removePackage(LISTING_PACKAGE_ID)).errors).toBeUndefined();
    expect((await studio.removePackage(FILE_PACKAGE_ID.replace(APP_ID, "file-app"))).errors).toBeUndefined();
    expect(await studio.applicationId()).toBeUndefined();
    expect(await studio.applicationId("file-app")).toBeUndefined();
    expect(packagesLeft(studio)).toEqual([]);
  }, 300_000);

  it("API-46-13 refuses every other action on an application while its install or update runs, and decides the repeated ones (AC-013, REQ-014)", async () => {
    publisher.publishListing([publisher.publish(notes10, "1.0.0")]);
    const studio = await start("busy");
    const refusedAsBusy = async (during: string) => {
      for (const [name, attempt] of [
        ["install", () => studio.install()], ["update", () => studio.update()], ["remove", () => studio.removePackage(LISTING_PACKAGE_ID)],
      ] as const) {
        const refused = await attempt();
        expect({ during, name, refused: refused.errors?.length ?? 0 }).toEqual({ during, name, refused: 1 });
        // Install and Update decide under the lock; Remove of a package that is not there yet is refused before it.
        if (name !== "remove" || during === "an update") expect({ during, name, code: refused.errors?.[0]?.extensions?.code }).toEqual({ during, name, code: "APPLICATION_BUSY" });
      }
    };

    const firstDownload = publisher.holdDownloads();
    const installing = studio.install();
    await firstDownload.arrived;
    expect(studio.itemOf(await studio.view())).toMatchObject({ busy: true, installedPackageId: null });
    await refusedAsBusy("an install");
    expect(await studio.applicationId()).toBeUndefined();
    firstDownload.release();
    expect((await installing).errors).toBeUndefined();
    expect(studio.itemOf(await studio.view())).toMatchObject({ busy: false, installedVersion: "1.0.0" });

    publisher.publishListing([publisher.publish(notes11, "1.1.0")]);
    const secondDownload = publisher.holdDownloads();
    const updating = studio.update();
    await secondDownload.arrived;
    expect(studio.itemOf(await studio.view())).toMatchObject({ busy: true, installedVersion: "1.0.0" });
    await refusedAsBusy("an update");
    expect(await studio.applicationId()).toBeTruthy();
    secondDownload.release();
    expect((await updating).errors).toBeUndefined();
    expect(studio.itemOf(await studio.view())).toMatchObject({ busy: false, installedVersion: "1.1.0" });

    expect((await studio.install()).errors?.[0]?.extensions?.code).toBe("APPLICATION_ALREADY_INSTALLED");
    const upToDate = await studio.update();
    expect(upToDate.errors?.[0]?.extensions?.code).toBe("APPLICATION_PACKAGE_REFUSED");
    expect(upToDate.errors?.[0]?.message).toContain("is already up to date");
    const ghost = await studio.graphql("mutation { installListedApplication(listingId: \"acme/ghost\") { status } }");
    expect(ghost.errors?.[0]?.extensions?.code).toBe("APPLICATION_NOT_LISTED");
    expect((await studio.removePackage(LISTING_PACKAGE_ID)).errors).toBeUndefined();
    expect((await studio.update()).errors?.[0]?.extensions?.code).toBe("APPLICATION_NOT_INSTALLED");
    expect((await studio.removePackage(LISTING_PACKAGE_ID)).errors).toBeDefined();
  }, 180_000);

  it("API-46-14 leaves nothing behind when a first install fails a check (AC-003, QR-001)", async () => {
    const studio = await start("refusals");
    const sentinel = `api46-escape-${randomBytes(4).toString("hex")}`;
    const wrongId = await packFixture(BASE_FIELDS, "other-app", true);
    const invalidRoot = buildFixtureRoot(BASE_FIELDS, APP_ID, true);
    const manifestPath = path.join(invalidRoot, "applications", APP_ID, "application.json");
    fs.writeFileSync(manifestPath, JSON.stringify({ ...JSON.parse(fs.readFileSync(manifestPath, "utf8")), surprise: "an unknown key" }));
    const invalid = await packFolder(invalidRoot);
    const cases: Array<[string, Json, string | RegExp]> = [
      ["checksum", { ...publisher.publish(notes10, "1.0.0"), sha256: "0".repeat(64) }, "does not match the application listing (SHA-256). Nothing was installed."],
      ["another application's id", publisher.publish(wrongId, "1.0.1"), "holds the application 'other-app', not 'configuration-probe'"],
      ["an invalid manifest", publisher.publish(invalid, "1.0.2"), /./],
      ["a .. entry", publisher.publish(rawArchive([
        { name: `applications/${APP_ID}/application.json`, content: "{}" }, { name: `applications/${APP_ID}/../../../${sentinel}.txt`, content: "escaped" },
      ]), "1.0.3"), /may not have/],
      ["an absolute entry", publisher.publish(rawArchive([
        { name: `applications/${APP_ID}/application.json`, content: "{}" }, { name: path.join(os.tmpdir(), `${sentinel}-absolute.txt`), content: "escaped" },
      ]), "1.0.4"), /may not have/],
    ];
    for (const [label, entry, reason] of cases) {
      publisher.publishListing([entry]);
      const refused = await studio.install();
      expect({ label, code: refused.errors?.[0]?.extensions?.code }).toEqual({ label, code: "APPLICATION_PACKAGE_REFUSED" });
      expect({ label, message: refused.errors?.[0]?.message }).toEqual({ label, message: typeof reason === "string" ? expect.stringContaining(reason) : expect.stringMatching(reason) });
      expect(await studio.applicationId()).toBeUndefined();
      expect((await studio.packages()).filter((item) => item.sourceKind === "LISTING")).toEqual([]);
      expect({ label, left: packagesLeft(studio), staging: stagingLeft(studio) }).toEqual({ label, left: [], staging: [] });
      expect(studio.itemOf(await studio.view())).toMatchObject({ installedPackageId: null, busy: false });
    }
    expect(filesNamed(studio.runtime.runtimeRoot, sentinel)).toEqual([]);
    expect(fs.existsSync(path.join(os.tmpdir(), `${sentinel}-absolute.txt`))).toBe(false);
    expect(fs.existsSync(studio.registryFile) ? JSON.parse(fs.readFileSync(studio.registryFile, "utf8")) : []).toEqual([]);
  }, 240_000);

  it("API-46-15 installs from a folder in place, reloads it, and Remove clears the vault and leaves the folder; no GitHub link remains (AC-009, AC-005)", async () => {
    const studio = await start("folder");
    const folder = buildFixtureRoot(BASE_FIELDS, "folder-app", true);
    const imported = await studio.graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId sourceKind applicationCount } }",
      { input: { sourceKind: "LOCAL_PATH", source: folder } });
    expect(imported.errors).toBeUndefined();
    const record = (imported.data!.importApplicationPackage as Json[]).find((entry) => entry.applicationCount > 0)!;
    expect(record).toMatchObject({ sourceKind: "LOCAL_PATH" });
    const applicationId = (await studio.applicationId("folder-app"))!;
    expect(applicationId).toBeTruthy();
    expect(packagesLeft(studio)).toEqual([]);
    expect((await studio.save(applicationId, [{ key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);
    expect(studio.vaultEntryIds()).toHaveLength(1);

    const manifestPath = path.join(folder, "applications", "folder-app", "application.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    fs.writeFileSync(manifestPath, JSON.stringify({ ...manifest, configurationFields: [...BASE_FIELDS, { key: "extra", label: "Extra", kind: "text", default: "x" }] }));
    expect((await studio.graphql("mutation($id: String!) { reloadApplicationPackage(packageId: $id) { packageId } }", { id: record.packageId })).errors).toBeUndefined();
    expect((await studio.configuration(applicationId)).body.fields.map((entry: Json) => entry.field.key)).toEqual(["greeting", "apiKey", "extra"]);

    expect((await studio.removePackage(record.packageId)).errors).toBeUndefined();
    expect(await studio.applicationId("folder-app")).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);
    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(path.join(folder, "applications", "folder-app", "backend", "dist", "entry.mjs"))).toBe(true);

    const schema = await studio.graphql("{ source: __type(name: \"ApplicationPackageImportSourceKind\") { enumValues { name } } kinds: __type(name: \"ApplicationPackageSourceKind\") { enumValues { name } } input: __type(name: \"ImportApplicationPackageInput\") { inputFields { name } } }");
    expect(schema.data!.source.enumValues.map((value: Json) => value.name)).toEqual(["LOCAL_PATH"]);
    expect(schema.data!.kinds.enumValues.map((value: Json) => value.name).sort()).toEqual(["BUILT_IN", "FILE", "LISTING", "LOCAL_PATH"]);
    expect(schema.data!.input.inputFields.map((field: Json) => field.name).sort()).toEqual(["acceptUncheckedFile", "replace", "source", "sourceKind"]);
    const github = await studio.graphql("mutation { importApplicationPackage(input: { sourceKind: GITHUB_REPOSITORY, source: \"https://github.com/acme/app\" }) { packageId } }");
    expect(github.errors?.[0]?.message).toMatch(/GITHUB_REPOSITORY/);
    expect(studio.output).not.toContain("github.com/acme/app");
  }, 180_000);

  /** A folder install with a saved text, a secret and a note; `kept` checks that it starts and still has all three. */
  const installedFolder = async (label: string) => {
    const studio = await start(label);
    const folder = buildFixtureRoot(BASE_FIELDS, "folder-app", true);
    expect((await studio.installPath(folder)).body.errors).toBeUndefined();
    const applicationId = (await studio.applicationId("folder-app"))!;
    expect((await studio.save(applicationId, [
      { key: "greeting", action: "SET_VALUE", value: "hola" }, { key: "apiKey", action: "SET_SECRET", secret: SECRET },
    ])).status).toBe(200);
    expect((await studio.query(applicationId, "writeNote", { text: "a note" })).status).toBe(200);
    const kept = async (fields: string[]) => {
      expect(await studio.applicationId("folder-app")).toBe(applicationId);
      const entries = (await studio.configuration(applicationId)).body.fields as Json[];
      expect(entries.map((entry) => entry.field.key)).toEqual(fields);
      expect(entries[0].state).toMatchObject({ source: "SAVED", value: "hola" });
      expect(entries[1].state).toEqual({ kind: "SECRET", secretState: "SET" });
      // Replacing a running application stops it; it starts when it is entered.
      expect((await studio.rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`)).status).toBe(200);
      expect((await studio.query(applicationId, "readNotes")).body.result).toEqual({ notes: ["a note"] });
    };
    const manifestPath = path.join(folder, "applications", "folder-app", "application.json");
    return { studio, folder, packageId: `application-local:${encodeURIComponent(folder)}`, manifestPath, kept };
  };

  it("ALL-162-01 asks before a folder installed again is replaced, keeps the installed application until then and after a restart, and never loses it to a broken folder", async () => {
    const { studio, folder, packageId, manifestPath, kept } = await installedFolder("folder-again");
    const again = await studio.installPath(folder);
    expect(again.body.errors?.[0]).toMatchObject({
      message: "package is already installed.",
      extensions: { code: "APPLICATION_ALREADY_INSTALLED", application: { packageId, name: "package" } },
    });
    await kept(["greeting", "apiKey"]);
    await studio.restart();
    await kept(["greeting", "apiKey"]);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    fs.writeFileSync(manifestPath, "{ broken");
    expect((await studio.installPath(folder, { replace: true })).body.errors?.[0]?.extensions?.code).toBe("APPLICATION_PACKAGE_REFUSED");
    await kept(["greeting", "apiKey"]);

    fs.writeFileSync(manifestPath, JSON.stringify({ ...manifest, configurationFields: V11_FIELDS }));
    const replaced = await studio.installPath(folder, { replace: true });
    expect(replaced.body.errors).toBeUndefined();
    expect((replaced.body.data.importApplicationPackage as Json[]).filter((entry) => entry.sourceKind === "LOCAL_PATH")).toHaveLength(1);
    await kept(["greeting", "apiKey", "closing"]);
    await studio.restart();
    await kept(["greeting", "apiKey", "closing"]);
  }, 300_000);

  it("ALL-162-02 names the folder when Reload finds it gone, and keeps the application, its setting, secret and data", async () => {
    const { studio, folder, packageId, kept } = await installedFolder("folder-moved");
    const reload = () => studio.graphql("mutation($id: String!) { reloadApplicationPackage(packageId: $id) { packageId } }", { id: packageId });
    fs.renameSync(folder, `${folder}-moved`);
    const refused = await reload();
    expect(refused.errors?.[0]).toMatchObject({
      message: `There is no file or folder at ${folder} on this node.`, extensions: { code: "APPLICATION_PACKAGE_REFUSED" },
    });
    expect(studio.vaultEntryIds()).toHaveLength(1);
    fs.renameSync(`${folder}-moved`, folder);
    await kept(["greeting", "apiKey"]);
    expect((await reload()).errors).toBeUndefined();
    await kept(["greeting", "apiKey"]);

    // Without `applications/`, the single-application reload answers as for a missing folder.
    const applicationId = (await studio.applicationId("folder-app"))!;
    const applications = path.join(folder, "applications");
    fs.renameSync(applications, `${applications}-moved`);
    expect(await studio.rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/reload`)).toMatchObject({
      status: 409, body: { code: "APPLICATION_PACKAGE_REFUSED", detail: `${folder} is not an application package: it has no 'applications' folder.` },
    });
    fs.renameSync(`${applications}-moved`, applications);
    await kept(["greeting", "apiKey"]);

    // The node starts without the folder, so the application is not in its catalog; Remove still takes the secret.
    fs.renameSync(folder, `${folder}-moved`);
    await studio.restart();
    expect((await reload()).errors?.[0]?.message).toBe(`There is no file or folder at ${folder} on this node.`);
    expect(studio.vaultEntryIds()).toHaveLength(1);
    expect((await studio.removePackage(packageId)).errors).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);
  }, 300_000);

  it("API-46-16 shows and opens installed applications and installs from a folder and a file when the list cannot be reached or never answers (AC-006, QR-002, QR-003)", async () => {
    publisher.publishListing([publisher.publish(notes10, "1.0.0")]);
    const studio = await start("offline");
    expect((await studio.install()).errors).toBeUndefined();
    const listed = (await studio.applicationId())!;
    expect((await studio.query(listed, "writeNote", { text: "listed note" })).status).toBe(200);

    publisher.unreachable = true;
    const offline = await studio.view();
    expect(offline.status).toBe("UNREACHABLE");
    expect(studio.itemOf(offline)).toMatchObject({ installedVersion: "1.0.0", version: null });
    expect(studio.output).toContain("APPLICATIONS_LISTING_UNREACHABLE");

    publisher.unreachable = false;
    publisher.hangListing = true;
    const started = Date.now();
    const hanging = await studio.view();
    const seconds = (Date.now() - started) / 1000;
    expect(hanging.status).toBe("UNREACHABLE");
    expect(seconds, `a list that never answers took ${seconds}s`).toBeLessThan(10 + 15);
    expect(studio.itemOf(hanging)).toMatchObject({ installedVersion: "1.0.0" });

    const folder = buildFixtureRoot(BASE_FIELDS, "folder-app", true);
    expect((await studio.graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: folder } })).errors).toBeUndefined();
    const filed = await studio.installFile(await packFixture(BASE_FIELDS, "file-app", true), "file-app-1.0.0.tar.gz");
    expect(filed.body.errors).toBeUndefined();
    for (const localId of [APP_ID, "folder-app", "file-app"]) {
      const applicationId = (await studio.applicationId(localId))!;
      expect({ localId, opens: (await studio.pagePath(applicationId)).startsWith("/") }).toEqual({ localId, opens: true });
      expect({ localId, status: (await studio.query(applicationId, "readNotes")).status }).toEqual({ localId, status: 200 });
    }
    expect((await studio.query(listed, "readNotes")).body).toMatchObject({ result: { notes: ["listed note"] } });
    expect((await studio.install()).errors?.[0]?.extensions?.code).toBe("APPLICATION_LISTING_NOT_VERIFIED");
    expect((await studio.removePackage(LISTING_PACKAGE_ID)).errors).toBeUndefined();
    expect(await studio.applicationId()).toBeUndefined();
  }, 240_000);

  it("API-46-17 refuses a package file over 100 MiB at a path with its reason, installing nothing, and the node keeps answering (QR-004)", async () => {
    const studio = await start("limit");
    const tooBig = await studio.installFile(Buffer.alloc(PACKAGE_LIMIT_BYTES + 1, 1), "huge.tar.gz");
    expect(tooBig.body.errors?.[0]).toMatchObject({ message: "huge.tar.gz is larger than 100 MiB.", extensions: { code: "APPLICATION_PACKAGE_REFUSED" } });
    expect((await studio.packages()).filter((item) => item.sourceKind === "FILE")).toEqual([]);
    expect(packagesLeft(studio)).toEqual([]);
    expect(stagingLeft(studio)).toEqual([]);
    expect((await studio.rest("GET", "/health")).status).toBe(200);
    expect((await studio.installFile(await packFixture(BASE_FIELDS, APP_ID, true), "small.tar.gz")).body.errors).toBeUndefined();
  }, 180_000);

  it("API-46-18 keeps the same application installed from the list and from a file as two installs, each with its own configuration (DEC-010)", async () => {
    publisher.publishListing([publisher.publish(notes10, "1.0.0")]);
    const studio = await start("twice");
    expect((await studio.install()).errors).toBeUndefined();
    expect((await studio.installFile(notes10, "configuration-probe-1.0.0.tar.gz")).body.errors).toBeUndefined();
    const installs = async () => ((await studio.graphql("{ listApplications { id localApplicationId packageId } }")).data!.listApplications as Json[]).filter((app) => app.localApplicationId === APP_ID);
    const apps = await installs();
    expect(apps.map((app) => app.packageId).sort()).toEqual([FILE_PACKAGE_ID, LISTING_PACKAGE_ID]);
    const first = apps.find((app) => app.packageId === LISTING_PACKAGE_ID)!.id as string;
    const second = apps.find((app) => app.packageId === FILE_PACKAGE_ID)!.id as string;
    expect(first).not.toBe(second);
    expect((await studio.save(first, [{ key: "greeting", action: "SET_VALUE", value: "one" }, { key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);
    expect((await studio.save(second, [{ key: "greeting", action: "SET_VALUE", value: "two" }])).status).toBe(200);
    const valueOf = async (applicationId: string) => ((await studio.configuration(applicationId)).body.fields as Json[]).find((entry) => entry.field.key === "greeting")!.state.value;
    expect([await valueOf(first), await valueOf(second)]).toEqual(["one", "two"]);
    expect(studio.itemOf(await studio.view())).toMatchObject({ installedPackageId: LISTING_PACKAGE_ID });

    expect((await studio.removePackage(FILE_PACKAGE_ID)).errors).toBeUndefined();
    expect((await installs()).map((app) => app.packageId)).toEqual([LISTING_PACKAGE_ID]);
    expect(studio.vaultEntryIds()).toHaveLength(1);
    expect(studio.itemOf(await studio.view())).toMatchObject({ installedVersion: "1.0.0" });
  }, 240_000);

  it("API-46-19 uses a registry the released version wrote: the folder install as it is, a GitHub-era row not read and dropped by the next write", async () => {
    const studio = await start("released");
    const folder = buildFixtureRoot(BASE_FIELDS, "folder-app", true);
    expect((await studio.graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: folder } })).errors).toBeUndefined();
    const applicationId = (await studio.applicationId("folder-app"))!;
    expect((await studio.save(applicationId, [{ key: "greeting", action: "SET_VALUE", value: "hola" }, { key: "apiKey", action: "SET_SECRET", secret: SECRET }])).status).toBe(200);
    expect((await studio.query(applicationId, "writeNote", { text: "from the released version" })).status).toBe(200);

    const githubPackageId = "application-github:acme/old-app";
    const githubRoot = path.join(studio.packagesFolder, "github", "acme-old-app");
    await studio.restart(() => {
      // Rows as the released version wrote them: the linked folder with its extra fields, and one GitHub install.
      fs.cpSync(buildFixtureRoot(BASE_FIELDS, "old-app", false), githubRoot, { recursive: true });
      const rows: Json[] = (JSON.parse(fs.readFileSync(studio.registryFile, "utf8")) as Json[]).map((row) => ({
        ...row, source: row.rootPath, normalizedSource: row.rootPath, managedInstallPath: null,
      }));
      rows.push({
        packageId: githubPackageId, rootPath: githubRoot, sourceKind: "GITHUB_REPOSITORY", source: "https://github.com/acme/old-app",
        normalizedSource: "acme/old-app", managedInstallPath: githubRoot, createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-01T00:00:00.000Z",
      });
      fs.writeFileSync(studio.registryFile, JSON.stringify(rows, null, 2));
    });

    expect(await studio.applicationId("folder-app")).toBe(applicationId);
    expect(await studio.applicationId("old-app")).toBeUndefined();
    const states = Object.fromEntries((await studio.configuration(applicationId)).body.fields.map((entry: Json) => [entry.field.key, entry.state]));
    expect(states.greeting).toMatchObject({ source: "SAVED", value: "hola" });
    expect(states.apiKey).toEqual({ kind: "SECRET", secretState: "SET" });
    expect((await studio.query(applicationId, "readNotes")).body).toMatchObject({ result: { notes: ["from the released version"] } });
    const packages = await studio.packages();
    expect(packages.some((entry) => entry.packageId === githubPackageId)).toBe(false);
    expect(packages.filter((entry) => entry.sourceKind === "LOCAL_PATH")).toHaveLength(1);
    expect(studio.output).toContain(`APPLICATION_PACKAGE_RECORD_NOT_READ: ${githubPackageId}`);
    expect(fs.existsSync(path.join(githubRoot, "applications", "old-app", "application.json"))).toBe(true);

    // The next write drops what this version does not read and writes only its own fields; the folder install still works.
    expect((await studio.installFile(await packFixture(BASE_FIELDS, "file-app", true), "file-app-1.0.0.tar.gz")).body.errors).toBeUndefined();
    const rows = JSON.parse(fs.readFileSync(studio.registryFile, "utf8")) as Json[];
    expect(rows.map((row) => row.sourceKind).sort()).toEqual(["FILE", "LOCAL_PATH"]);
    for (const row of rows) for (const dropped of ["source", "normalizedSource", "managedInstallPath"]) expect(row).not.toHaveProperty(dropped);
    const folderPackage = packages.find((entry) => entry.sourceKind === "LOCAL_PATH")!;
    expect((await studio.removePackage(folderPackage.packageId)).errors).toBeUndefined();
    expect(studio.vaultEntryIds()).toEqual([]);
    expect(fs.existsSync(path.join(folder, "applications", "folder-app", "application.json"))).toBe(true);
  }, 240_000);
});
