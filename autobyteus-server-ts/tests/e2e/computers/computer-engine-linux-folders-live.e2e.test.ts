/**
 * Linux SKL companion (autobyteus-27 DEC-013 / 808 AC-012). Real signed catalog, current package,
 * no node-image archive. Same opt-in, package and downloads as CEL plus COMPUTER_ENGINE_LIVE_E2E_FIXTURES,
 * an owned secondary-disk parent without a pre-existing fx. Successive boots on the same machine: the paired
 * C-2 starts (SKL-L2), the list's refusals, waiting folders and access changes (SKL-L4), then capacity and Remove (SKL-L3).
 * Run this file alone, with an isolated HOME, TMPDIR, short checkout and a supervisor per the run's limits.
 */
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { removeOwnedTestRuntime } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { disposeHarness } from "../applications/helpers/listing-harness.js";
import { ENGINE_TEST_PLATFORM } from "./helpers/engine-test-platform.js";
import { linuxTestDisk, ownedDirectory } from "./helpers/engine-test-paths.js";
import { EngineTestNode, engineOf, enginePackage, evidenceWriter, until, wait, type Json } from "./helpers/engine-test-node.js";
import { COMPUTER_ENGINE_ID, extensionList, extensionMutation, settledExtension, TestExtensionCatalog } from "./helpers/test-engine.js";

const pkg = process.env.COMPUTER_ENGINE_LIVE_E2E_PACKAGE ?? "";
const files = process.env.COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS ?? "";
const scratch = process.env.COMPUTER_ENGINE_LIVE_E2E_FIXTURES ?? "";
const dir = process.env.COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR ?? "";
const ready = process.env.RUN_COMPUTER_ENGINE_LIVE_E2E === "1" && ENGINE_TEST_PLATFORM?.id === "linux-x64"
  && [pkg, files, scratch].every((p) => path.isAbsolute(p)) && fs.existsSync(path.join(pkg, "extension.json"));
const evidence = evidenceWriter(dir);
const IN = "/home/autobyteus/shared";
const format = (source: string, readOnly: boolean) => ({ source, target: `/host/${readOnly ? "r" : "w"}${source}`, readOnly });
const sorted = (entries: ReturnType<typeof format>[]) => entries.sort((a, b) => a.target.localeCompare(b.target));
const newFile = (name: string, content: string) => fs.writeFileSync(name, content, { flag: "wx" });
/** A folder an agent asks for: a listed name, or a path inside a listed folder with its name in the computer. */
type Grant = string | { path: string; name: string };
const request = (grant: Grant) => (typeof grant === "string" ? { name: grant } : grant);

describe.skipIf(!ready)("SKL Linux: final C-2 on the same QEMU disk", () => {
  const catalog = new TestExtensionCatalog();
  let node: EngineTestNode;
  let fx = "";
  let ro = "";
  let projects = "";
  const hidden = new Map<string, string>();
  const engine = () => engineOf(node, dir);
  const added = "/shared-folders/added";
  const rest = async (method: string, route: string, status: number, body?: Json) => {
    const response = await node.rest(method, route, body);
    expect(response.status, `${method} ${route}: ${response.body?.code}`).toBe(status);
    return response.body;
  };
  const create = async (...grants: Grant[]) => {
    const started = performance.now();
    const result = await node.callTool("create_computer", { sharedFolders: grants.map(request) });
    const readyMs = performance.now() - started;
    if (!result.ok) {
      evidence("SKL-L-start-failure", { readyMs, code: result.code, message: result.message });
      throw new Error(`${result.code}: ${result.message}`);
    }
    const computerId: string = result.result!.computerId;
    expect(node.records().find((item) => item.computerId === computerId)).toMatchObject({ state: "ready", node: null });
    return { computerId, container: `autobyteus-${computerId}`, readyMs };
  };
  type Computer = Awaited<ReturnType<typeof create>>;
  const destroy = async (...computers: Computer[]) => {
    for (const { computerId } of computers) {
      const result = await node.callTool("destroy_computer", { computerId });
      expect(result.ok, result.message ?? "destroy").toBe(true);
    }
  };
  const engineStopped = async (label: string) => {
    await until(() => engine().machineProcesses().length === 0, label, 120_000, 250);
    expect(node.records()).toEqual([]);
  };
  const close = async (...computers: Computer[]) => {
    await destroy(...computers);
    await engineStopped("last close stops this machine");
  };
  const guest = async (...args: string[]) => {
    const result = await engine().limactl("shell", "--workdir", "/", "c", ...args);
    expect(result.code, result.stderr).toBe(0);
    return result.stdout.trim();
  };
  const exec = async (computer: Computer, script: string) => {
    const result = await engine().docker("exec", computer.container, "sh", "-ec", script);
    expect(result.code, result.stderr).toBe(0);
    return result.stdout.trim();
  };
  const inventory = async (extra: ReturnType<typeof format>[]) => {
    const mounts = await engine().vmMounts();
    expect(mounts).toEqual(sorted([
      format(path.join(node.home, "AutoByteus-Shared"), false),
      format(path.join(node.dataRoot, "computers"), false),
      ...extra,
    ]));
    expect(engine().virtualMachineCount()).toBe(1);
    return mounts;
  };
  const bindings = async (computer: Computer, name: string, folder: string, readOnly: boolean) => {
    const inspect = await engine().docker("inspect", computer.container, "--format", "{{json .Mounts}}");
    expect(inspect.code).toBe(0);
    const binds = (JSON.parse(inspect.stdout) as Json[]).filter((m) => m.Type === "bind")
      .map((m) => ({ source: m.Source, target: m.Destination, readOnly: !m.RW }));
    expect(sorted(binds)).toEqual([
      { source: format(folder, readOnly).target, target: `${IN}/${name}`, readOnly },
      { source: `/host/w${node.dataRoot}/computers/${computer.computerId}/workspace`, target: "/home/autobyteus/workspace", readOnly: false },
    ]);
    return binds;
  };
  const verifyPrivate = async (removed: boolean) => {
    const forbidden = [...hidden.keys(), ...(removed ? [path.join(projects, "input")] : [])];
    for (const [file, value] of hidden) expect(fs.readFileSync(file, "utf8")).toBe(value);
    const candidates = forbidden.flatMap((file) => [`/host/r${file}`, `/host/w${file}`]);
    const text = await guest("sh", "-c", 'for f do if test -r "$f"; then exit 1; fi; done; echo "$#"', "check", ...candidates);
    expect(Number(text)).toBe(candidates.length);
    return { unreadable: candidates, unchanged: hidden.size };
  };
  const visible = async (computer: Computer, name: string, value: string) => {
    const started = performance.now();
    fs.writeFileSync(path.join(ro, name), value, { flag: name === "added" ? "wx" : "w" });
    for (;;) {
      const seen = await exec(computer, `if test -f ${IN}/ro/${name}; then cat ${IN}/ro/${name}; fi`);
      const ms = performance.now() - started;
      expect(ms).toBeLessThanOrEqual(5000);
      if (seen === value) return { seen, ms };
      await wait(100);
    }
  };

  beforeAll(async () => {
    ownedDirectory(files);
    ownedDirectory(scratch);
    const parent = path.join(scratch, "fx");
    fs.mkdirSync(parent, { mode: 0o700 });
    fx = ownedDirectory(parent);
    await catalog.start();
    node = new EngineTestNode("folders", catalog, { AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS: files },
      { evidenceDir: dir, fixtureParent: fx });
    ro = path.join(fx, "ro");
    projects = path.join(node.home, "projects");
    for (const folder of [ro, projects]) fs.mkdirSync(folder);
    evidence("SKL-L-device", { read: linuxTestDisk(ro), write: linuxTestDisk(projects), uid: process.getuid!() });
    newFile(path.join(ro, "input"), "ro-sentinel");
    newFile(path.join(projects, "input"), "projects-sentinel");
    await node.start();
    for (const file of [path.join(node.home, "sibling"), ...["db", "settings", "logs", "keys"].map((p) => path.join(node.dataRoot, p, "test-hidden"))]) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      ownedDirectory(path.dirname(file));
      newFile(file, "not-shared");
      hidden.set(file, "not-shared");
    }
    const { description, built } = await enginePackage(pkg, "1.0.0");
    const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
    evidence("SKL-L-package", {
      id: description.id, version: description.version, contractVersion: description.contractVersion,
      signedInput: hash(built.bytes), server: hash(fs.readFileSync(path.join(pkg, "server", "index.mjs"))),
      testManifest: hash(Buffer.from(JSON.stringify(description, null, 2))),
      page: hash(fs.readFileSync(path.join(pkg, "ui", "index.html"))),
    });
    catalog.publish([catalog.entry(description, built.bytes)]);
    const { platform, catalog: state } = await extensionList(node.url, true);
    expect({ platform, state }).toEqual({ platform: "linux-x64", state: "verified" });
  }, 300_000);

  afterAll(async () => {
    if (node?.node) await node.halt();
    if (node) {
      expect(engine().machineProcesses()).toEqual([]);
      await removeOwnedTestRuntime(node.runtimeRoot);
      node.dispose();
    }
    await catalog.stop();
    await disposeHarness();
    if (fx) fs.rmSync(ownedDirectory(fx), { recursive: true });
    evidence("SKL-L-cleanup", { dataLeft: node && fs.existsSync(node.runtimeRoot), fixtureLeft: Boolean(fx && fs.existsSync(fx)) });
  }, 300_000);

  it("SKL-L1: install the current Linux build on the isolated node", async () => {
    const progress: string[] = [];
    const start = performance.now();
    const install = await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    expect(install.errors ?? []).toEqual([]);
    const item = await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000, progress);
    const installMs = performance.now() - start;
    evidence("SKL-L1", { state: item.state, message: item.message, failureMessage: item.failureMessage, ready: item.ready, progress, installMs,
      processes: engine().machineProcesses().length, hostDockerCalls: node.hostDockerCalls() });
    expect(item).toMatchObject({ state: "installed", enabled: true, ready: true, message: "Stopped: starts when a computer starts" });
    expect(engine().machineProcesses()).toEqual([]);
    expect(installMs).toBeLessThanOrEqual(300_000);
  }, 1_200_000);

  it("SKL-L2: 808 AC-001,003,004,010 then AC-005 on the very next start", async () => {
    for (const folder of [ro, projects]) expect(await rest("POST", added, 201, { path: folder })).toMatchObject({ path: folder, writable: false });
    expect(await rest("PATCH", added + "/projects", 200, { writable: true })).toMatchObject({ writable: true });
    const a = await create("ro");
    const lima = await engine().limactl("--version");
    const docker = await engine().docker("version", "--format", "{{.Client.Version}} {{.Server.Version}}");
    evidence("SKL-L-versions", {
      lima: lima.stdout.trim(), cliAndDaemon: docker.stdout.trim(), firstComputerMs: a.readyMs,
    });
    expect([lima.code, docker.code]).toEqual([0, 0]);
    expect(lima.stdout).toMatch(/\b2\.3\.1\b/);
    expect(docker.stdout.trim()).toBe("29.10.2 29.10.2");
    const b = await create("projects");
    const boot = await guest("cat", "/proc/sys/kernel/random/boot_id");
    const machine = await guest("cat", "/etc/machine-id");
    const four = await inventory([format(ro, true), format(projects, false)]);
    const readBinds = await bindings(a, "ro", ro, true);
    const writeBinds = await bindings(b, "projects", projects, false);
    const read = await exec(a, `test ! -r ${IN}/projects/input; cat ${IN}/ro/input; if touch ${IN}/ro/forbidden; then exit 1; fi`);
    const write = await exec(b, `test ! -r ${IN}/ro/input; cat ${IN}/projects/input; echo written > ${IN}/projects/out`);
    expect([read, write]).toEqual(["ro-sentinel", "projects-sentinel"]);
    const output = path.join(projects, "out");
    expect(fs.readFileSync(output, "utf8")).toBe("written\n");
    const uid = fs.statSync(output).uid;
    expect(uid).toBe(process.getuid!());
    const denied = await guest("sudo", "-n", "sh", "-c",
      'id -u; touch "$1/first"; echo before=$?; mount -o remount,rw "$1"; echo remount=$?; touch "$1/second"; echo after=$?', "check", `/host/r${ro}`);
    expect(denied).toMatch(/^0\nbefore=1\nremount=\d+\nafter=1$/);
    expect(fs.readdirSync(ro)).toEqual(["input"]);
    const hiddenFirst = await verifyPrivate(false);
    const add = await visible(a, "added", "new-content");
    const change = await visible(a, "input", "updated-content");
    evidence("SKL-L2-four", { four, readBinds, writeBinds, read, write, crossRead: false, uid, denied, hiddenFirst, add, change });
    await close(a, b);

    await rest("DELETE", added + "/projects", 204);
    const next = await create("ro");
    const three = await inventory([format(ro, true)]);
    expect(await guest("cat", "/proc/sys/kernel/random/boot_id")).not.toBe(boot);
    expect(await guest("cat", "/etc/machine-id")).toBe(machine);
    const remaining = await bindings(next, "ro", ro, true);
    const content = await exec(next, `test ! -r ${IN}/projects/input; cat ${IN}/ro/input`);
    expect(content).toBe("updated-content");
    const hiddenNext = await verifyPrivate(true);
    expect(fs.readFileSync(path.join(projects, "input"), "utf8")).toBe("projects-sentinel");
    expect(fs.readFileSync(output, "utf8")).toBe("written\n");
    expect(node.hostDockerCalls()).toEqual([]);
    evidence("SKL-L2-three", { three, remaining, content, hiddenNext, sameMachine: true, newBoot: true, hostDockerCalls: node.hostDockerCalls() });
    await close(next);
  }, 1_800_000);

  it("SKL-L4: refusals and aliases; unlisted, missing and pending never bind; Later, Restart now and access changes", async () => {
    const home = node.home;
    const shared = path.join(home, "AutoByteus-Shared");
    const docs = path.join(home, "docs");
    const refusals: Json[] = [];
    const folder = (...parts: string[]) => {
      const made = path.join(...parts);
      fs.mkdirSync(made, { recursive: true });
      return made;
    };
    const listed = async () => ((await rest("GET", "/shared-folders", 200)).added as Json[])
      .map((entry) => [entry.name, entry.writable, entry.missing, entry.waiting]);
    const refusedAdd = async (given: string, reason: string) => {
      expect(await rest("POST", added, 400, { path: given }), given).toMatchObject({ code: "SHARED_FOLDER_REFUSED", reason });
      refusals.push({ add: given, reason });
    };
    const refusedCreate = async (grant: Grant, code: string, text?: RegExp) => {
      const result = await node.callTool("create_computer", { sharedFolders: [request(grant)] });
      expect([result.ok, result.code], result.message ?? "created").toEqual([false, code]);
      if (text) expect(result.message).toMatch(text);
      refusals.push({ create: grant, code, message: result.message });
    };
    const bind = (source: string, name: string, readOnly: boolean) => ({ source: format(source, readOnly).target, target: `${IN}/${name}`, readOnly });
    const shares = async (computer: Computer) => {
      const inspect = await engine().docker("inspect", computer.container, "--format", "{{json .Mounts}}");
      expect(inspect.code).toBe(0);
      return sorted((JSON.parse(inspect.stdout) as Json[]).filter((m) => m.Type === "bind" && String(m.Destination).startsWith(`${IN}/`))
        .map((m) => ({ source: m.Source, target: m.Destination, readOnly: !m.RW })));
    };
    const unreadable = async (...candidates: string[]) => {
      const text = await guest("sh", "-c", 'for f do if test -r "$f"; then exit 1; fi; done; echo "$#"', "check", ...candidates);
      expect(Number(text)).toBe(candidates.length);
    };
    const bootId = () => guest("cat", "/proc/sys/kernel/random/boot_id");
    const restartNow = async () => {
      await rest("POST", "/computer-engine/restart", 204);
      await engineStopped("Restart now stops this machine");
    };
    const ownedWrite = (file: string, content: string) => {
      expect([fs.readFileSync(file, "utf8"), fs.statSync(file).uid]).toEqual([content, process.getuid!()]);
    };

    // The list as SKL-L2 left it.
    expect(await listed()).toEqual([["ro", false, false, null]]);
    folder(docs, "sub");
    newFile(path.join(docs, "input"), "docs-sentinel");
    newFile(path.join(docs, "sub", "deep"), "deep-sentinel");
    const ssh = folder(home, ".ssh");
    newFile(path.join(ssh, "id_test"), "not a key");
    fs.symlinkSync(ssh, path.join(home, "keys-link"));
    fs.symlinkSync(ro, path.join(home, "ro-link"));
    fs.symlinkSync(path.join(docs, "sub"), path.join(home, "sub-link"));

    // Refused when added, under every name a folder has (REQ-004).
    await refusedAdd(home, "home");
    await refusedAdd(`${docs}/..`, "home");
    await refusedAdd(fx, "containsHome");
    await refusedAdd("/", "containsHome");
    await refusedAdd(ssh, "credentials");
    await refusedAdd(path.join(home, "keys-link"), "credentials");
    await refusedAdd(folder(fx, "copy", ".ssh"), "credentials");
    await refusedAdd(node.dataRoot, "appData");
    await refusedAdd(folder(home, ".autobyteus-check"), "appData");
    // Linux system folders: the server only looks them up.
    for (const system of ["/proc", "/sys", "/dev", "/run", "/boot", "/root"]) await refusedAdd(system, "system");
    await refusedAdd(path.join(home, "missing"), "notAFolder");
    await refusedAdd(path.join(docs, "input"), "notAFolder");
    await refusedAdd("docs", "notAFolder");
    await refusedAdd(shared, "insideShared");
    await refusedAdd(folder(shared, "inside"), "insideShared");
    await refusedAdd(path.join(home, "ro-link"), "listed");
    await refusedAdd(`${home}/../ro`, "listed");
    expect(await rest("POST", added, 201, { path: docs })).toMatchObject({ name: "docs", path: docs, writable: false, canBeWritable: true });
    await refusedAdd(path.join(docs, "sub"), "insideAdded");
    await refusedAdd(path.join(home, "sub-link"), "insideAdded");
    await rest("POST", added, 201, { path: folder(home, "outer", "inner") });
    await refusedAdd(path.join(home, "outer"), "containsAdded");
    await rest("DELETE", added + "/inner", 204);
    const other = folder(home, "other", "docs");
    expect(await rest("POST", added, 409, { path: other })).toMatchObject({ code: "SHARED_FOLDER_NAME_TAKEN", suggestedName: "docs 2" });
    expect(await rest("POST", added, 409, { path: other, name: "AutoByteus-Shared" })).toMatchObject({ code: "SHARED_FOLDER_NAME_TAKEN" });
    expect(await rest("POST", added, 400, { path: other, name: "bad/name" })).toMatchObject({ code: "SHARED_FOLDER_NAME_INVALID" });
    // "Read, write" only inside the home or on another disk; never hidden or in ~/Applications.
    const readOnlyPlace = async (name: string) => expect(await rest("PATCH", `${added}/${encodeURIComponent(name)}`, 400, { writable: true }))
      .toMatchObject({ code: "SHARED_FOLDER_NOT_WRITABLE_HERE" });
    await readOnlyPlace("ro");
    for (const [name, at] of [["tools", folder(home, ".tools")], ["app tools", folder(home, "Applications", "tool")]] as const) {
      expect(await rest("POST", added, 201, { path: at, name })).toMatchObject({ canBeWritable: false });
      await readOnlyPlace(name);
      await rest("DELETE", `${added}/${encodeURIComponent(name)}`, 204);
    }
    expect(await listed()).toEqual([["ro", false, false, null], ["docs", false, false, null]]);

    // Refused for a computer, without starting the engine: ambiguous, unlisted, missing, or now a link to a credential folder.
    folder(shared, "docs");
    await refusedCreate("docs", "COMPUTER_SHARED_FOLDER_AMBIGUOUS");
    fs.rmdirSync(path.join(shared, "docs"));
    await refusedCreate("projects", "COMPUTER_SHARED_FOLDER_NOT_LISTED");
    await refusedCreate({ path: projects, name: "projects" }, "COMPUTER_SHARED_FOLDER_NOT_LISTED");
    await refusedCreate({ path: other, name: "other" }, "COMPUTER_SHARED_FOLDER_NOT_LISTED");
    const away = `${docs}-away`;
    fs.renameSync(docs, away);
    await refusedCreate("docs", "COMPUTER_SHARED_FOLDER_INVALID", /does not exist/);
    fs.symlinkSync(ssh, docs);
    await refusedCreate("docs", "COMPUTER_SHARED_FOLDER_INVALID", /sign-in keys/);
    expect(await listed()).toEqual([["ro", false, false, null], ["docs", false, true, null]]);
    expect(node.records()).toEqual([]);
    expect(engine().machineProcesses()).toEqual([]);

    // The refused folder is left out of the machine; restored while the machine runs, it waits. Later: the last close applies it.
    const a = await create("ro");
    const leftOut = await inventory([format(ro, true)]);
    await refusedCreate("docs", "COMPUTER_SHARED_FOLDER_INVALID", /sign-in keys/);
    fs.unlinkSync(docs);
    fs.renameSync(away, docs);
    expect(await listed()).toEqual([["ro", false, false, null], ["docs", false, false, "add"]]);
    await refusedCreate("docs", "COMPUTER_SHARED_FOLDER_PENDING", /after the Computer Engine restarts/);
    await close(a);
    expect(await listed()).toEqual([["ro", false, false, null], ["docs", false, false, null]]);

    const b = await create("docs", { path: path.join(docs, "sub"), name: "part" });
    const boot = await bootId();
    const read = await inventory([format(ro, true), format(docs, true)]);
    expect(await shares(b)).toEqual([bind(docs, "docs", true), bind(path.join(docs, "sub"), "part", true)]);
    expect(await exec(b, `cat ${IN}/docs/input ${IN}/part/deep; test ! -r ${IN}/ro/input; if touch ${IN}/docs/forbidden; then exit 1; fi`))
      .toBe("docs-sentineldeep-sentinel");

    // Changed and changed back while running: the machine matches the list again, so nothing is interrupted.
    await rest("PATCH", added + "/docs", 200, { writable: true });
    expect(await listed()).toContainEqual(["docs", true, false, "access"]);
    await refusedCreate("docs", "COMPUTER_SHARED_FOLDER_PENDING");
    await rest("PATCH", added + "/docs", 200, { writable: false });
    const c = await create("docs");
    expect(await bootId()).toBe(boot);
    expect(await exec(c, `cat ${IN}/docs/input`)).toBe("docs-sentinel");
    await destroy(c);

    // AutoByteus-Shared: new contents and a new access reach new computers without an interruption.
    newFile(path.join(folder(shared, "team"), "note"), "team-note");
    await rest("PUT", "/shared-folders/autobyteus-shared", 200, { writable: true });
    const d = await create("team", "autobyteus-shared");
    expect(await exec(d, `cat ${IN}/team/note; echo made > ${IN}/autobyteus-shared/team/made`)).toBe("team-note");
    ownedWrite(path.join(shared, "team", "made"), "made\n");
    await destroy(d);
    await rest("PUT", "/shared-folders/autobyteus-shared", 200, { writable: false });
    const e = await create("autobyteus-shared");
    expect(await exec(e, `cat ${IN}/autobyteus-shared/team/note; if touch ${IN}/autobyteus-shared/no; then exit 1; fi`)).toBe("team-note");
    expect(fs.existsSync(path.join(shared, "no"))).toBe(false);
    expect(await bootId()).toBe(boot);
    await destroy(e);

    // Read → Read, write by Restart now: the running computer goes with the machine.
    await rest("PATCH", added + "/docs", 200, { writable: true });
    await restartNow();
    expect(await listed()).toContainEqual(["docs", true, false, null]);
    const f = await create("docs");
    expect(await bootId()).not.toBe(boot);
    const write = await inventory([format(ro, true), format(docs, false)]);
    expect(await shares(f)).toEqual([bind(docs, "docs", false)]);
    await exec(f, `echo written > ${IN}/docs/out`);
    ownedWrite(path.join(docs, "out"), "written\n");

    // Removal blocks new grants at once. Added again as "Read", it waits while the machine still has it "Read, write".
    await rest("DELETE", added + "/docs", 204);
    await refusedCreate("docs", "COMPUTER_SHARED_FOLDER_NOT_LISTED");
    await refusedCreate({ path: docs, name: "docs" }, "COMPUTER_SHARED_FOLDER_NOT_LISTED");
    expect(await exec(f, `cat ${IN}/docs/input`)).toBe("docs-sentinel");
    await rest("POST", added, 201, { path: docs });
    expect(await listed()).toContainEqual(["docs", false, false, "access"]);
    await refusedCreate("docs", "COMPUTER_SHARED_FOLDER_PENDING");
    await restartNow();
    const g = await create("docs");
    const readAgain = await inventory([format(ro, true), format(docs, true)]);
    expect(await shares(g)).toEqual([bind(docs, "docs", true)]);
    expect(await exec(g, `cat ${IN}/docs/input; if touch ${IN}/docs/forbidden; then exit 1; fi`)).toBe("docs-sentinel");
    await unreadable(`/host/w${docs}/input`);

    // Removed, then closed: the next start no longer has it.
    await rest("DELETE", added + "/docs", 204);
    await close(g);
    const h = await create("ro");
    const removed = await inventory([format(ro, true)]);
    await unreadable(`/host/r${docs}/input`, `/host/w${docs}/input`);
    expect(await exec(h, `cat ${IN}/ro/input`)).toBe("updated-content");
    await close(h);
    expect(fs.readdirSync(docs).sort()).toEqual(["input", "out", "sub"]);
    expect(fs.readFileSync(path.join(docs, "input"), "utf8")).toBe("docs-sentinel");
    expect(fs.readFileSync(path.join(ssh, "id_test"), "utf8")).toBe("not a key");
    expect(node.hostDockerCalls()).toEqual([]);
    evidence("SKL-L4", { refusals, leftOut, read, write, readAgain, removed, hostDockerCalls: node.hostDockerCalls() });
  }, 1_800_000);

  it("SKL-L3: comparable warm starts with two and twelve grants, then Remove", async () => {
    await rest("DELETE", added + "/ro", 204);
    const baseline = await create();
    const two = await inventory([]);
    await close(baseline);
    const extra = [];
    for (let i = 0; i < 10; i++) {
      const source = path.join(node.home, `folder ${i}`);
      fs.mkdirSync(source);
      await rest("POST", added, 201, { path: source });
      extra.push(format(source, true));
    }
    const last = path.join(node.home, "one more");
    fs.mkdirSync(last);
    expect(await rest("POST", added, 409, { path: last })).toMatchObject({ code: "SHARED_FOLDER_LIMIT" });
    const maximum = await create();
    const twelve = await inventory(extra);
    const deltaMs = maximum.readyMs - baseline.readyMs;
    evidence("SKL-L3", { two, twelve, baselineMs: baseline.readyMs, maximumMs: maximum.readyMs, deltaMs });
    expect(deltaMs).toBeLessThanOrEqual(5000);
    await close(maximum);
    const removed = await extensionMutation(node.url, "removeExtension", COMPUTER_ENGINE_ID);
    expect(removed.errors ?? []).toEqual([]);
    const current = await settledExtension(node.url, COMPUTER_ENGINE_ID, 120_000);
    expect(current.state).toBe("notInstalled");
    expect(fs.existsSync(node.shortDir)).toBe(false);
    expect(fs.existsSync(node.extensionFolder)).toBe(false);
    expect(fs.readFileSync(path.join(projects, "out"), "utf8")).toBe("written\n");
    expect(node.hostDockerCalls()).toEqual([]);
  }, 900_000);
});
