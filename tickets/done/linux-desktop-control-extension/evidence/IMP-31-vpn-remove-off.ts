/**
 * IR-005 implementation check (autobyteus-60), temporary: Remove of the real AutoByteus VPN part while it is Off, on
 * the built server of the merged code. The package is the one packed from autobyteus-extensions; the VPN program it
 * downloads at Install is a stand-in served by the test, which answers on its pipes and opens no network.
 */
import { execFileSync } from "node:child_process";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { disposeHarness, Publisher, Studio, type Json } from "../applications/helpers/listing-harness.js";

const ID = "private-network-autobyteus";
const PACKAGE = process.env.IR005_VPN_PACKAGE!;
const EXTENSION_JSON = process.env.IR005_VPN_DESCRIPTION!;
const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
/** Says it is ready, answers every request with an empty result, ends when its input ends. Plain ESM and CommonJS alike. */
const STAND_IN = `#!/usr/bin/env node
process.stdout.write('{"event":"ready","result":{"version":"0.1.0"}}\\n');
let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  let newline;
  while ((newline = buffer.indexOf('\\n')) >= 0) {
    const line = buffer.slice(0, newline);
    buffer = buffer.slice(newline + 1);
    if (!line.trim()) continue;
    const { id, action } = JSON.parse(line);
    process.stdout.write(JSON.stringify({ id, ok: true, result: action === 'page' ? { state: 'new' } : {} }) + '\\n');
  }
});
process.stdin.on('end', () => process.exit(0));
`;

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
/** Processes of the stand-in that still run, found by the program's path under this test's node. */
const running = (root: string): string[] => execFileSync("ps", ["-ww", "-A", "-o", "command="], { encoding: "utf8" })
  .split("\n").filter((line) => line.includes(root) && line.includes("autobyteus-vpn"));

describe("IR-005: Remove the real AutoByteus VPN while it is Off", () => {
  const publisher = new Publisher();
  const keys = generateKeyPairSync("ed25519");
  let studio: Studio;
  let folder = "";

  const gql = async (query: string, variables: Record<string, unknown> = {}): Promise<Json> => {
    const result = await studio.graphql(query, variables);
    if (result.errors?.length) throw new Error(result.errors.map((entry) => entry.message).join(" | "));
    return result.data!;
  };
  const item = async (): Promise<Json> => (await gql("{ extensions(refreshCatalog: false) { extensions { id state enabled ready message starting } } }"))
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
    folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ir005-vpn-")));
    await publisher.start();
    const bytes = fs.readFileSync(PACKAGE);
    const description = JSON.parse(fs.readFileSync(EXTENSION_JSON, "utf8")) as Json;
    fs.writeFileSync(path.join(folder, "autobyteus-vpn"), STAND_IN, { mode: 0o755 });
    execFileSync("tar", ["--format=ustar", "-czf", path.join(folder, "program.tar.gz"), "-C", folder, "autobyteus-vpn"]);
    const program = fs.readFileSync(path.join(folder, "program.tar.gz"));
    const archive = `autobyteus-vpn-0.1.0-${process.platform}-${process.arch}.tar.gz`;
    publisher.files.set(`/vpn/${archive}`, program);
    publisher.files.set("/vpn/SHA256SUMS", Buffer.from(`${sha(program)}  ${archive}\n`));
    publisher.files.set("/vpn.tar.gz", bytes);
    const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${publisher.url}/vpn.tar.gz`, sha256: sha(bytes) }] }));
    publisher.files.set("/extensions-catalog.json", catalog);
    publisher.files.set("/extensions-catalog.json.sig", Buffer.from(sign(null, catalog, keys.privateKey).toString("base64")));
    studio = await Studio.start({
      label: "v",
      publisher,
      extraEnvironment: {
        AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${publisher.url}/extensions-catalog.json`,
        AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
        AUTOBYTEUS_VPN_PROGRAM_URL: `${publisher.url}/vpn`,
      },
    });
    console.log(`package sha256 ${sha(bytes)}, contractVersion ${description.contractVersion}, ownerRun ${description.ownerRun}`);
  }, 300_000);

  afterAll(async () => {
    await disposeHarness();
    await publisher.stop();
    if (folder) fs.rmSync(folder, { recursive: true, force: true });
  }, 120_000);

  it.each([
    { name: "turned Off in this run, after its program ran", restart: false },
    { name: "Off after a restart, so its part was never loaded", restart: true },
  ])("$name: Remove succeeds and the folder is gone", async ({ restart }) => {
    await gql("{ extensions(refreshCatalog: true) { catalog } }");
    await gql("mutation($id:String!){ installExtension(id:$id){ id } }", { id: ID });
    const on = await until((entry) => entry.state === "installed" && entry.enabled === true && !entry.starting, "installed, on and started");
    const logFile = find(studio.runtime.runtimeRoot, path.join(ID, "extension.log"))!;
    const extensionFolder = path.dirname(logFile);
    const whileOn = running(studio.runtime.runtimeRoot).length;
    console.log(`on: ${JSON.stringify({ ready: on.ready, message: on.message })}; program processes: ${whileOn}`);
    expect(on.message ?? "").not.toContain("connection socket");
    expect(whileOn).toBeGreaterThan(0);

    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:false){ id } }", { id: ID });
    await until((entry) => entry.state === "installed" && entry.enabled === false, "off");
    if (restart) await studio.restart();
    const off = await item();
    expect(off).toMatchObject({ state: "installed", enabled: false });
    expect(running(studio.runtime.runtimeRoot)).toEqual([]);
    // The same disk as the log: a hard link keeps its lines after Remove deleted the folder.
    const kept = path.join(studio.runtime.runtimeRoot, `ir005-kept-${Date.now()}.log`);
    fs.linkSync(logFile, kept);
    const before = fs.readFileSync(kept, "utf8").length;

    await gql("mutation($id:String!){ removeExtension(id:$id){ id } }", { id: ID });

    expect((await item()).state).not.toBe("installed");
    expect(fs.existsSync(extensionFolder)).toBe(false);
    expect(running(studio.runtime.runtimeRoot)).toEqual([]);
    const added = fs.readFileSync(kept, "utf8").slice(before);
    console.log(`off: ${JSON.stringify(off.message)}; log lines added by Remove: ${JSON.stringify(added.trim().split("\n").filter(Boolean).map((line) => line.replace(/^\S+ /, "")))}`);
    expect(added).not.toContain("stop failed");
  }, 300_000);
});
