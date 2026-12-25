/**
 * IR-004 implementation check (autobyteus-60), temporary: Remove of the real Shared File System part while it is Off,
 * on the built server of the merged code. The package is the one packed from autobyteus-extensions; the file server it
 * downloads at Install is a stand-in served by the test. The part is never turned on once a share record exists.
 */
import { execFileSync } from "node:child_process";
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { disposeHarness, Publisher, Studio, type Json } from "../applications/helpers/listing-harness.js";

const ID = "shared-file-system";
const PACKAGE = process.env.IR004_SFS_PACKAGE!;
const EXTENSION_JSON = process.env.IR004_SFS_DESCRIPTION!;
const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

const find = (root: string, suffix: string): string | null => {
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const file = path.join(root, entry.name);
    if (file.endsWith(suffix)) return file;
    if (entry.isDirectory() && entry.name !== "node_modules") {
      const inner = find(file, suffix);
      if (inner) return inner;
    }
  }
  return null;
};

describe("IR-004: Remove the real Shared File System while it is Off", () => {
  const publisher = new Publisher();
  const keys = generateKeyPairSync("ed25519");
  let studio: Studio;
  let folder = "";

  const gql = async (query: string, variables: Record<string, unknown> = {}): Promise<Json> => {
    const result = await studio.graphql(query, variables);
    if (result.errors?.length) throw new Error(result.errors.map((entry) => entry.message).join(" | "));
    return result.data!;
  };
  const item = async (): Promise<Json> => (await gql("{ extensions(refreshCatalog: false) { extensions { id state enabled ready message } } }"))
    .extensions.extensions.find((entry: Json) => entry.id === ID);
  const until = async (test: (entry: Json) => boolean, label: string): Promise<Json> => {
    const end = Date.now() + 90_000;
    for (;;) {
      const entry = await item();
      if (test(entry)) return entry;
      if (Date.now() > end) throw new Error(`timed out: ${label}: ${JSON.stringify(entry)}`);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  };

  beforeAll(async () => {
    folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ir004-sfs-")));
    await publisher.start();
    const bytes = fs.readFileSync(PACKAGE);
    const description = JSON.parse(fs.readFileSync(EXTENSION_JSON, "utf8")) as Json;
    fs.writeFileSync(path.join(folder, "autobyteus-file-server"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
    execFileSync("tar", ["--format=ustar", "-czf", path.join(folder, "program.tar.gz"), "-C", folder, "autobyteus-file-server"]);
    const program = fs.readFileSync(path.join(folder, "program.tar.gz"));
    const platform = `${process.platform}-${process.arch}`;
    const archive = `autobyteus-file-server-0.3.0-${platform}.tar.gz`;
    publisher.files.set(`/fs/${archive}`, program);
    publisher.files.set("/fs/SHA256SUMS", Buffer.from(`${sha(program)}  ${archive}\n`));
    publisher.files.set("/sfs.tar.gz", bytes);
    const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${publisher.url}/sfs.tar.gz`, sha256: sha(bytes) }] }));
    publisher.files.set("/extensions-catalog.json", catalog);
    publisher.files.set("/extensions-catalog.json.sig", Buffer.from(sign(null, catalog, keys.privateKey).toString("base64")));
    studio = await Studio.start({
      label: "ir004-sfs",
      publisher,
      extraEnvironment: {
        AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${publisher.url}/extensions-catalog.json`,
        AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
        AUTOBYTEUS_FILE_SERVER_PROGRAM_URL: `${publisher.url}/fs`,
      },
    });
    console.log(`package sha256 ${sha(bytes)}, contractVersion ${description.contractVersion}, provides ${description.provides}`);
  }, 300_000);

  afterAll(async () => {
    await disposeHarness();
    await publisher.stop();
    if (folder) fs.rmSync(folder, { recursive: true, force: true });
  }, 120_000);

  const cases: Array<{ name: string; record: string | null; restart: boolean }> = [
    { name: "turned Off in this run, no share record", record: null, restart: false },
    { name: "Off after a restart, with a share record", record: "valid", restart: true },
    { name: "Off after a restart, with an unreadable share record (its log line shows that stop ran)", record: "broken", restart: true },
  ];

  it.each(cases)("$name: Remove succeeds and the folder is gone", async ({ record, restart }) => {
    await gql("{ extensions(refreshCatalog: true) { catalog } }");
    await gql("mutation($id:String!){ installExtension(id:$id){ id } }", { id: ID });
    await until((entry) => entry.state === "installed" && entry.enabled === true, "installed and on");
    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:false){ id } }", { id: ID });
    await until((entry) => entry.state === "installed" && entry.enabled === false, "off");

    const logFile = find(studio.runtime.runtimeRoot, path.join(ID, "extension.log"))!;
    const extensionFolder = path.dirname(logFile);
    if (record) {
      fs.mkdirSync(path.join(extensionFolder, "data"), { recursive: true });
      fs.writeFileSync(path.join(extensionFolder, "data", "share.json"), record === "broken" ? "{"
        : `${JSON.stringify({ name: "ir004-none", folder, disk: null, secret: randomBytes(24).toString("hex") })}\n`);
    }
    if (restart) await studio.restart();
    // An unreadable record makes the part's own status reject, so the card then reads "failed"; Remove must still work.
    expect(await item()).toMatchObject({ state: record === "broken" ? "failed" : "installed", enabled: false });
    // The same disk as the log: a hard link keeps its lines after Remove deleted the folder.
    const kept = path.join(studio.runtime.runtimeRoot, `ir004-kept-${Date.now()}.log`);
    fs.linkSync(logFile, kept);
    const before = fs.readFileSync(kept, "utf8").length;

    await gql("mutation($id:String!){ removeExtension(id:$id){ id } }", { id: ID });

    expect((await item()).state).not.toBe("installed");
    expect(fs.existsSync(extensionFolder)).toBe(false);
    const added = fs.readFileSync(kept, "utf8").slice(before);
    console.log(`log lines added by Remove: ${JSON.stringify(added.trim().split("\n").filter(Boolean).map((line) => line.replace(/^\S+ /, "")))}`);
    expect(added).not.toContain("stop failed");
    if (record === "broken") expect(added).toContain("The records could not be read");
  }, 300_000);
});
