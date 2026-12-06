import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type net from "node:net";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { Node, until, type Json } from "../helpers/private-network-test-network.js";
import { thisPlatform } from "../../../src/extensions/domain/extension-description.js";

/**
 * API/E2E TEMPORARY PROBE (autobyteus-737 round 2; design §2 checklist item 9, AC-012, AC-016; not committed).
 *
 * A node data folder in the released shape: Tailscale 1.0.0 installed under its released id `private-network`, on,
 * joined. Its `package/` is the released 1.0.0 package (packed by the extensions repository's own `pack.mjs` at its
 * 1.0.0 commit), extracted; its `data/` is written by that package's own server part (install → start → useAuthKey →
 * stop) against a scripted network program; `state.json` is the released `{"private-network":{"enabled":true}}`.
 * The scripted program speaks the program's protocol and keeps its membership inside `--state-dir` (so "still joined"
 * proves `state/` was kept). Then the new server starts on that folder (its first start: the migrations run), with a
 * catalog signed here that offers `private-network-tailscale` 1.1.0, and the extension is updated to 1.1.0.
 * Env: API737_EXT_REPO (the extensions worktree), API737_EVIDENCE (a folder for the summary).
 */
const EXT_REPO = process.env.API737_EXT_REPO ?? "";
const EVIDENCE = process.env.API737_EVIDENCE ?? "";
const enabled = Boolean(EXT_REPO) && fs.existsSync(EXT_REPO);
const platform = thisPlatform();
const evidence: Json = {};
const log = (label: string, value: unknown) => { evidence[label] = value; console.log(`API737-R2 ${label} ${JSON.stringify(value)}`); };
const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const treeHash = (dir: string): string => {
  const entries: string[] = [];
  const walk = (d: string) => { for (const name of fs.readdirSync(d).sort()) { const p = path.join(d, name); const st = fs.statSync(p);
    if (st.isDirectory()) walk(p); else entries.push(`${path.relative(dir, p)}:${sha(fs.readFileSync(p))}`); } };
  walk(dir);
  return sha(Buffer.from(entries.join("\n")));
};

/** The scripted program (protocol of the AutoByteus Tailscale program's README): membership in `<state-dir>/membership`. */
const program = (version: string) => `#!/usr/bin/env node
const fs = require('node:fs'); const path = require('node:path'); const readline = require('node:readline');
const arg = (name) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : null; };
const stateDir = arg('--state-dir'); fs.mkdirSync(stateDir, { recursive: true });
const membership = path.join(stateDir, 'membership');
fs.appendFileSync(process.env.FAKE_PROGRAM_LOG, JSON.stringify({ version: '${version}', binary: process.argv[1], args: process.argv.slice(2) }) + '\\n');
const me = { name: 'home-mac', ip: '100.88.10.10', id: 'nMe', account: 'alex@example.com' };
const joined = () => { try { return fs.readFileSync(membership, 'utf8').startsWith('joined') } catch { return false } };
const send = (m) => process.stdout.write(JSON.stringify(m) + '\\n');
setTimeout(() => send({ event: 'ready', result: { version: '${version}' } }), 30);
readline.createInterface({ input: process.stdin }).on('line', (line) => {
  const { id, action, input } = JSON.parse(line);
  const ok = (result) => send({ id, ok: true, result });
  if (action === 'status') return ok(joined() ? { state: 'joined', machine: me, message: 'joined' } : { state: 'notJoined', message: 'not joined' });
  if (action === 'machines') return ok([]);
  if (action === 'relay') return ok({ port: 41234, credential: 'made-up-relay-credential' });
  if (action === 'useAuthKey') { fs.writeFileSync(membership, 'joined ' + input.key + '\\n'); return ok({ state: 'joined', machine: me, message: 'joined' }); }
  send({ id, ok: false, error: { code: 'UNKNOWN_ACTION', message: action } });
});
`;

describe.runIf(enabled)("autobyteus-737: a released-shape node data folder through the new server's start and the 1.1.0 update", () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "a737-")));
  const files = new Map<string, Buffer>();
  let server: http.Server | null = null;
  let node: Node | null = null;
  afterAll(async () => {
    if (node) { fs.writeFileSync(path.join(root, "server.log"), node.logs.join("\n")); await node.stop(); }
    await new Promise<void>((r) => (server ? server.close(() => r()) : r()));
    if (EVIDENCE) { fs.mkdirSync(EVIDENCE, { recursive: true }); fs.writeFileSync(path.join(EVIDENCE, "released-shape-probe.json"), JSON.stringify(evidence, null, 2));
      if (fs.existsSync(path.join(root, "server.log"))) fs.copyFileSync(path.join(root, "server.log"), path.join(EVIDENCE, "released-shape-server.log")); }
    fs.rmSync(root, { recursive: true, force: true });
  }, 60_000);

  it("migrates to private-network-tailscale on start (installed, on, joined, update offered), and stays joined through the 1.1.0 update", async () => {
    // 1. The two packages, packed by the extensions repository's own pack.mjs at their commits.
    const pack = (commit: string, id: string) => {
      const dir = path.join(root, `ext-${commit}`);
      fs.mkdirSync(dir);
      execFileSync("/bin/sh", ["-c", `git -C '${EXT_REPO}' archive ${commit} | tar -x -C '${dir}'`]);
      execFileSync(process.execPath, ["scripts/pack.mjs", id], { cwd: dir });
      const tarball = fs.readdirSync(path.join(dir, "dist")).find((f) => f.endsWith(".tar.gz"))!;
      return { bytes: fs.readFileSync(path.join(dir, "dist", tarball)), description: JSON.parse(fs.readFileSync(path.join(dir, id, "extension.json"), "utf8")), dir, tarball };
    };
    const v100 = pack("0f3077a", "private-network");
    const v110 = pack("390eb8d", "private-network-tailscale");
    expect([v100.description.id, v100.description.version, v110.description.id, v110.description.version]).toEqual(["private-network", "1.0.0", "private-network-tailscale", "1.1.0"]);
    // 2. The scripted programs, as the two releases name them, with SHA256SUMS (the developer override's folder layout).
    const { packTarGz } = await import(pathToFileURL(path.join(v110.dir, "scripts", "lib", "tar-gz.mjs")).href);
    const archive = (name: string, binary: string, version: string) => {
      const bytes: Buffer = packTarGz([{ name: binary, data: Buffer.from(program(version)), mode: 0o755 }, { name: "README.md", data: Buffer.from("readme") }]);
      return { name, bytes };
    };
    for (const [folder, item] of [["old", archive(`autobyteus-network-0.1.0-${platform}.tar.gz`, "autobyteus-network", "0.1.0")],
      ["new", archive(`autobyteus-tailscale-0.2.0-${platform}.tar.gz`, "autobyteus-tailscale", "0.2.0")]] as const) {
      files.set(`${folder}/${item.name}`, item.bytes);
      files.set(`${folder}/SHA256SUMS`, Buffer.from(`${sha(item.bytes)}  ${item.name}\n`));
    }
    files.set("private-network-tailscale-1.1.0.tar.gz", v110.bytes);
    server = http.createServer((request, response) => {
      const body = files.get(new URL(request.url ?? "/", "http://x").pathname.slice(1));
      response.statusCode = body ? 200 : 404;
      response.end(body ?? "");
    });
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${(server.address() as net.AddressInfo).port}`;
    const keys = generateKeyPairSync("ed25519");
    const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...v110.description, packageUrl: `${base}/private-network-tailscale-1.1.0.tar.gz`, sha256: sha(v110.bytes) }] }));
    files.set("extensions-catalog.json", catalog);
    files.set("extensions-catalog.json.sig", Buffer.from(sign(null, catalog, keys.privateKey).toString("base64")));
    const programLog = path.join(root, "program.log");
    process.env.FAKE_PROGRAM_LOG = programLog;
    process.env.AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL = `${base}/old`;

    // 3. The released-shape data folder: package/ extracted; data/ written by the 1.0.0 server part itself; state.json.
    node = new Node("a", root, { AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${base}/extensions-catalog.json`,
      AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
      AUTOBYTEUS_TAILSCALE_PROGRAM_URL: `${base}/new`, FAKE_PROGRAM_LOG: programLog });
    const extensionsDir = path.join(node.dataDir, "extensions");
    const oldFolder = path.join(extensionsDir, "private-network");
    fs.mkdirSync(path.join(oldFolder, "package"), { recursive: true });
    execFileSync("tar", ["-xzf", path.join(v100.dir, "dist", v100.tarball), "-C", path.join(oldFolder, "package")]);
    const partCtx = { dir: path.join(oldFolder, "data"), platform, log: () => undefined, progress: () => undefined,
      privateNetwork: { callerSocketPath: path.join(root, "made-up-caller.sock"), nodePort: 29695 } };
    fs.mkdirSync(partCtx.dir, { recursive: true });
    const part = ((await import(pathToFileURL(path.join(oldFolder, "package", "server", "index.mjs")).href)) as { default: Json }).default;
    await part.install(partCtx);
    await part.start(partCtx);
    await part.actions.useAuthKey(partCtx, { json: { key: "tskey-auth-made-up" } });
    expect((await part.actions.status(partCtx))?.state).toBe("joined");
    await part.stop(partCtx);
    delete process.env.AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL;
    fs.writeFileSync(path.join(extensionsDir, "state.json"), `${JSON.stringify({ "private-network": { enabled: true } })}\n`);
    const before = { stateHash: treeHash(path.join(oldFolder, "data", "state")), installation: JSON.parse(fs.readFileSync(path.join(oldFolder, "data", "installation.json"), "utf8")),
      packageId: JSON.parse(fs.readFileSync(path.join(oldFolder, "package", "extension.json"), "utf8")).id, dataFiles: fs.readdirSync(path.join(oldFolder, "data")).sort() };
    log("released shape", before);

    // 4. The new server's first start on that folder.
    await node.start();
    const migrations = (await node.gql("query{ getAppDataMigrations{ migrationId status attempts } }")).getAppDataMigrations as Json[];
    log("migrations", migrations.filter((m) => /tailscale|provider/i.test(m.migrationId)));
    const newFolder = path.join(extensionsDir, "private-network-tailscale");
    const afterStart = { oldFolderGone: !fs.existsSync(oldFolder), newFolder: fs.existsSync(newFolder),
      packageId: JSON.parse(fs.readFileSync(path.join(newFolder, "package", "extension.json"), "utf8")).id,
      packageVersion: JSON.parse(fs.readFileSync(path.join(newFolder, "package", "extension.json"), "utf8")).version,
      stateJson: JSON.parse(fs.readFileSync(path.join(extensionsDir, "state.json"), "utf8")),
      stateHashUnchanged: treeHash(path.join(newFolder, "data", "state")) === before.stateHash };
    log("after start", afterStart);
    expect(afterStart).toEqual({ oldFolderGone: true, newFolder: true, packageId: "private-network-tailscale", packageVersion: "1.0.0",
      stateJson: { "private-network-tailscale": { enabled: true } }, stateHashUnchanged: true });
    const FIELDS = "id name state installedVersion catalogVersion update enabled ready message provides";
    const listed = async () => ((await node!.gql(`query{ extensions(refreshCatalog: true){ extensions{ ${FIELDS} } } }`)).extensions.extensions as Json[]);
    const item = await until("listed, on and ready", async () => { const found = (await listed()).find((e) => e.id === "private-network-tailscale"); return found?.ready === true && found; }, 90_000);
    log("listed after start", item);
    expect(item).toMatchObject({ id: "private-network-tailscale", state: "installed", installedVersion: "1.0.0", catalogVersion: "1.1.0", enabled: true, ready: true, provides: "private-network" });
    expect(item.update, "the update to 1.1.0 is offered").toBeTruthy();
    expect((await listed()).some((e) => e.id === "private-network")).toBe(false);
    const network = async () => (await node!.gql("query{ foundNodes{ privateNetwork{ state message } } }")).foundNodes.privateNetwork as Json;
    const joinedAtStart = await until("joined through the migrated extension", async () => { const n = await network(); return n.state === "joined" && n; }, 60_000);
    log("network after start", joinedAtStart);
    const launches = () => fs.readFileSync(programLog, "utf8").trim().split("\n").map((l) => JSON.parse(l) as Json);
    const lastLaunch = launches().at(-1)!;
    log("program launched after start", { version: lastLaunch.version, stateDir: lastLaunch.args[lastLaunch.args.indexOf("--state-dir") + 1] });
    expect(lastLaunch.args[lastLaunch.args.indexOf("--state-dir") + 1]).toBe(path.join(newFolder, "data", "state"));

    // 5. The 1.1.0 update: the renamed program is downloaded; state/ kept; still joined.
    await node.gql("mutation{ updateExtension(id: \"private-network-tailscale\"){ id state } }");
    const updated = await until("updated to 1.1.0, on and ready", async () => { const found = (await listed()).find((e) => e.id === "private-network-tailscale");
      return found?.installedVersion === "1.1.0" && found.ready === true && found; }, 120_000);
    log("listed after update", updated);
    expect(updated).toMatchObject({ state: "installed", installedVersion: "1.1.0", enabled: true, ready: true, name: "Tailscale" });
    const installation = JSON.parse(fs.readFileSync(path.join(newFolder, "data", "installation.json"), "utf8"));
    const afterUpdate = { installation, stateHashUnchanged: treeHash(path.join(newFolder, "data", "state")) === before.stateHash,
      lastLaunch: (({ version, binary }) => ({ version, binary: path.basename(String(binary)) }))(launches().at(-1)!) };
    log("after update", afterUpdate);
    expect(installation.programVersion).toBe("0.2.0");
    expect(afterUpdate.stateHashUnchanged).toBe(true);
    expect(afterUpdate.lastLaunch).toEqual({ version: "0.2.0", binary: "autobyteus-tailscale" });
    const joinedAfterUpdate = await until("still joined after the update", async () => { const n = await network(); return n.state === "joined" && n; }, 60_000);
    log("network after update", joinedAfterUpdate);

    // 6. A second start changes nothing.
    await node.stop();
    const beforeSecond = { tree: treeHash(newFolder), stateJson: fs.readFileSync(path.join(extensionsDir, "state.json"), "utf8") };
    await node.start();
    const again = await until("listed after the second start", async () => { const found = (await listed()).find((e) => e.id === "private-network-tailscale"); return found?.ready === true && found; }, 90_000);
    const second = { stateJsonUnchanged: fs.readFileSync(path.join(extensionsDir, "state.json"), "utf8") === beforeSecond.stateJson,
      stateUnchanged: treeHash(path.join(newFolder, "data", "state")) === before.stateHash, oldFolderStillGone: !fs.existsSync(oldFolder), installedVersion: again.installedVersion };
    log("second start", second);
    expect(second).toEqual({ stateJsonUnchanged: true, stateUnchanged: true, oldFolderStillGone: true, installedVersion: "1.1.0" });
  }, 600_000);
});
