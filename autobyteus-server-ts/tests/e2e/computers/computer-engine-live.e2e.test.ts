/**
 * The Computer Engine end to end (autobyteus-770): a test-owned BUILT node (this worktree's `dist/app.js`, its
 * own data root) installs the shipped Computer Engine package from a test-signed catalog, and agents' computers run in
 * the engine's virtual machine. Real tool calls (the scripted AGY evaluator sends `CALL_TOOL:`), the node's real
 * Extensions routes, the real Lima virtual machine and Docker inside it. The node's PATH starts with a recording `docker`
 * that answers as a host without Docker would: computers never call the host's Docker (REQ-006, AC-005).
 *
 * Cases:
 * - CEL-01 (AC-006, AC-005 Off, AC-008 platform; C-3), no virtual machine: the user's New computer
 *   (`POST /rest/computers`) is refused, with the code and text of C-3, when the list cannot be read, when the verified
 *   list does not offer the engine, when it is offered for another platform only, when it needs a newer AutoByteus, when
 *   it is not installed, when its install failed, and when it is installed and turned off; an agent that ticked it has no
 *   computer tool then (autobyteus-961); the recording `docker` is never called.
 * The cases below need the package (COMPUTER_ENGINE_LIVE_E2E_PACKAGE) and run on one node in this order, each starting
 * from the state the one before left: CEL-09 → 02 → 03 → 04 → 05 → 06 → 07 → 12 → 13 → 08 → 11 → 10 → QR-001.
 * - CEL-09 (UC-001, DS-001): the node quits during Install's "Creating the virtual machine" (SIGTERM), then crashes
 *   there (SIGKILL): no machine process is left, and at the next start the unfinished install is gone (the extension's
 *   folder and its machine folder) and the item is not installed.
 * - CEL-02 (AC-001 on a test node, QR-005, SR-007): Install: progress, then On and Ready with the status "Stopped: …";
 *   the machine is in `<data>/vm/<6 hex>`; nothing in the node's `~/.lima` or `~/Library/Caches/lima`.
 * - CEL-03 (AC-002 plain, AC-003, AC-005 On, QR-001; R-F): a plain computer using a test disk (Mac image under
 *   /Volumes or a Linux secondary disk), added as "Read" and asked for by name, is ready; the machine runs;
 *   it mounts exactly that folder read-only and AutoByteus-Shared and the computers folder writable (at /host/r|w<path>); the container mounts only its own folders; the shared file is visible; a file it writes is the node user's;
 *   `run_in_computer` stops at its limit; Chromium answers; the screen port answers RFB; through the node's screen
 *   route, View streams the screen and drops keys and Control types into Chromium; a second computer while the
 *   engine runs and its image is present is timed for QR-001.
 * - CEL-04 (AC-004, QR-004, QR-002; C-15): the last computer destroyed → the machine stops; `limactl stop --force` of
 *   the stopped machine succeeds (a stop that cancelled a start forces one); the next computer, with the engine stopped
 *   and the image present, is timed for QR-001.
 * - CEL-05 (AC-004 node stop, DS-006): the node stops with a computer → no machine process; at the next start its record
 *   is removed, and the next create removes its container.
 * - CEL-06 (AC-007 Off): Off with a computer → the record is gone, the machine stopped, create is refused "turned off";
 *   On → create works.
 * - CEL-07 (AC-007 Update; CRR-002 F-4): Update to 1.0.1 with the same pins, with a computer → the record is gone, the
 *   machine stops and is kept (not created again), 1.0.1 is installed, the next create works.
 * - CEL-12 (AC-007 Update; SR-009 AR-010): the last computer destroyed and, at once, Update to 1.0.2 while the machine
 *   still runs: the Update's stop joins the machine's stop; 1.0.2 is installed and ready, no failure, no record.
 * - CEL-13 (AC-007 Update; SR-008 FO-2, C-15): Update to 1.0.3 while the machine boots for an agent's create (its host
 *   agent running): the create ends `COMPUTER_REMOVED_WHILE_STARTING`, no record; no `limactl` or host agent is left
 *   (listed every 250 ms for 20 s), nor a virtual machine; 1.0.3 is installed; the next create starts it (timed for QR-001).
 * - CEL-08 (AC-007 Remove, SR-007): Remove with a computer → the record is gone, no machine process,
 *   `extensions/computer-engine` and `vm/<6 hex>` are gone, create is refused "install it".
 * - CEL-11 (AC-007 Off; DS-004 step 3, SR-008 FO-1): installed again (1.0.1, a fresh engine without the image), Off while
 *   a computer starts (its image downloading through the engine's API, its progress in the list; autobyteus-808 CR-1): no record is left when Off answers, the create ends
 *   `COMPUTER_REMOVED_WHILE_STARTING`, no record is left `removing`, no cleanup failure is logged; then On again.
 * - CEL-10 (AC-007 Remove; SR-008 FO-2, C-15): Remove while the machine boots for an agent's create (`limactl start c`
 *   running): Remove answers without errors within 10 s; the create ends `COMPUTER_REMOVED_WHILE_STARTING`; no record,
 *   no `limactl` or host agent (listed every 250 ms for 20 s), no virtual machine and neither folder is left; create is
 *   refused "install it". It ends the engine removed through the product.
 * - QR-001 (770 QR-001/002), last: the creates timed in CEL-03, CEL-04 and CEL-13 each took at most 30 s. It is judged
 *   at the end so that a slow start does not stop the cases that follow.
 *
 * A case that interrupts the engine on purpose marks that window in the evidence folder (`window-open-…`,
 * `window-closed-…`), for whoever supervises the run.
 *
 * Gate: RUN_COMPUTER_ENGINE_LIVE_E2E=1 and a built server (`pnpm -C autobyteus-server-ts build`). CEL-01 supports
 * Apple silicon Macs and Linux x86_64. CEL-02…13 also require a test disk (Linux: private TMPDIR on another disk),
 * COMPUTER_ENGINE_LIVE_E2E_PACKAGE (the extensions repository's `computer-engine` folder; the test
 * packs it as 1.0.0 and, for the Updates, as 1.0.1, 1.0.2 and 1.0.3) and optionally COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS (a folder of the
 * pinned files, named as the package's PINS; without it, Install downloads about 1 GB from upstream). The machine uses
 * all CPUs, half the memory and up to 100 GB of disk while it runs; the plain computer image (1.1 GB) is pulled inside it
 * once. The real data root must fit 65 bytes on Mac or 69 on Linux. Command (repository
 * root; about 30 minutes):
 *   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" RUN_COMPUTER_ENGINE_LIVE_E2E=1 \
 *     COMPUTER_ENGINE_LIVE_E2E_PACKAGE=<extensions>/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=<folder> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts --no-watch
 * COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR (optional) keeps one value-free JSON summary per case. Afterwards nothing of the
 * test is left: Remove deletes the machine, and the failsafe deletes it by its exact folder.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SUPPORTED_CONTRACT_VERSIONS } from "../../../src/extensions/domain/extension-description.js";
import { buildTestPackage, type TestDescription } from "../../fixtures/extension-packages.js";
import { disposeHarness } from "../applications/helpers/listing-harness.js";
import { removeOwnedTestRuntime } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  COMPUTER_ENGINE_ID,
  TestExtensionCatalog,
  extensionItem,
  extensionList,
  extensionMutation,
  setExtensionEnabled,
  settledExtension,
  standInEngineDescription,
  standInEnginePackage,
  type EngineEndpoint,
} from "./helpers/test-engine.js";
import { EngineTestNode, SHORT_HEX, engineOf, enginePackage as packedEngine, evidenceWriter, until, wait, type Json } from "./helpers/engine-test-node.js";
import { ENGINE_TEST_PLATFORM } from "./helpers/engine-test-platform.js";
import { linuxTestDisk } from "./helpers/engine-test-paths.js";
import { openRfb, typeAddress } from "./helpers/rfb-viewer.js";

const GATE = process.env.RUN_COMPUTER_ENGINE_LIVE_E2E === "1";
const PACKAGE = process.env.COMPUTER_ENGINE_LIVE_E2E_PACKAGE?.trim() ?? "";
const DOWNLOADS = process.env.COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS?.trim() ?? "";
const EVIDENCE_DIR = process.env.COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
const VM_READY = GATE && ENGINE_TEST_PLATFORM !== null && path.isAbsolute(PACKAGE)
  && fs.existsSync(path.join(PACKAGE, "extension.json"));
const VM_CASE = 1_800_000;
const TEXT = {
  notInstalled: "Computers need the Computer Engine: install it in Settings → Extensions.",
  off: "The Computer Engine is turned off: turn it on in Settings → Extensions.",
  cannotRead: "Computers need the Computer Engine, and the list of extensions cannot be read now: try again when this computer is online.",
  notOffered: "Computers are not available on this node: the list of extensions does not offer the Computer Engine.",
  newerAutoByteus: "Computers need a newer AutoByteus: this Computer Engine needs it.",
  platform: (platform: string) => `Computers are not available on this computer: the Computer Engine has no build for ${platform}.`,
  // autobyteus-808: the engine starts when a computer starts (a kept computer too), not only when an agent creates one.
  stopped: "Stopped: starts when a computer starts",
};
const evidence = evidenceWriter(EVIDENCE_DIR);
class TestNode extends EngineTestNode {
  constructor(name: string, catalog: TestExtensionCatalog, extra: Record<string, string> = {}) {
    super(name, catalog, extra, { evidenceDir: EVIDENCE_DIR });
  }
}
const enginePackage = (version: string) => packedEngine(PACKAGE, version);

describe.skipIf(!GATE || !ENGINE_TEST_PLATFORM)("the Computer Engine's refusals on a node without one (autobyteus-770 CEL-01)", () => {
  const catalog = new TestExtensionCatalog();
  let node: TestNode;

  beforeAll(async () => {
    await catalog.start();
    node = new TestNode("cel01", catalog);
    await node.start();
  }, 300_000);

  afterAll(async () => {
    if (node?.node) await node.halt().catch(() => undefined);
    await removeOwnedTestRuntime(node?.runtimeRoot).catch(() => undefined);
    node?.dispose();
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
  }, 120_000);

  it("CEL-01 (AC-006, AC-005 Off, AC-008; C-3): each state refuses with its code and text; the host's Docker is never called", async () => {
    const platform = (await extensionList(node.url)).platform;
    expect(platform).toBe(ENGINE_TEST_PLATFORM!.id);
    const steps: Json[] = [];
    const refusal = async (step: string, expected: { code: string; message: string | RegExp }, refresh = true) => {
      if (refresh) await extensionList(node.url, true);
      const created = await node.newComputerRefusal();
      steps.push({ step, ...created });
      expect(created.status, `${step}: ${JSON.stringify(created)}`).toBe(409);
      expect(created.code, step).toBe(expected.code);
      if (typeof expected.message === "string") expect(created.message, step).toBe(expected.message);
      else expect(created.message, step).toMatch(expected.message);
    };
    const offered = async (description: TestDescription, serverSource?: string) => {
      const built = await buildTestPackage({ description, ...(serverSource ? { serverSource } : {}) });
      catalog.publish([catalog.entry(description, built.bytes)]);
    };

    // Nothing is published: the catalog answers 404, so the list cannot be read (no refresh: the role fetches it).
    await refusal("the list cannot be read", { code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.cannotRead }, false);
    catalog.publish([]);
    await refusal("the verified list does not offer the engine", { code: "COMPUTER_PLATFORM_NOT_SUPPORTED", message: TEXT.notOffered }, false);
    const otherPlatform = "win32-x64";
    await offered(standInEngineDescription(otherPlatform));
    await refusal(`offered for ${otherPlatform} only`, { code: "COMPUTER_PLATFORM_NOT_SUPPORTED", message: TEXT.platform(platform) });
    await offered({ ...standInEngineDescription(platform), contractVersion: Math.max(...SUPPORTED_CONTRACT_VERSIONS) + 1 });
    await refusal("it needs a newer AutoByteus", { code: "COMPUTER_PLATFORM_NOT_SUPPORTED", message: TEXT.newerAutoByteus });
    await offered(standInEngineDescription(platform), "export default { async install() { throw new Error(\"the test's install fails on purpose\"); },"
      + " async start() {}, async status() { return { ready: false, message: \"never\" }; }, async stop() {}, actions: {} };\n");
    await refusal("offered, not installed", { code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.notInstalled });
    await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    const failed = await settledExtension(node.url, COMPUTER_ENGINE_ID, 60_000);
    expect(failed.state).toBe("failed");
    await refusal("its install failed", { code: "COMPUTER_ENGINE_UNAVAILABLE",
      message: /^The Computer Engine failed: .*the test's install fails on purpose.*\. Install it again in Settings → Extensions\.$/ }, false);
    // A provider that installs, turned off (its start would answer an engine that does not exist: it is never called).
    const nowhere: EngineEndpoint = { dockerCommand: path.join(node.fixtures, "no-engine", "docker"),
      dockerHost: `unix://${path.join(node.fixtures, "no-engine", "docker.sock")}`, dockerConfig: path.join(node.fixtures, "no-engine") };
    catalog.publish([catalog.entry(standInEngineDescription(platform), (await standInEnginePackage(nowhere, platform)).bytes)]);
    await extensionList(node.url, true);
    await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    const installed = await settledExtension(node.url, COMPUTER_ENGINE_ID, 60_000);
    expect(installed).toMatchObject({ state: "installed", enabled: true });
    const off = await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, false);
    expect(off.errors ?? []).toEqual([]);
    await refusal("installed and turned off", { code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.off }, false);

    // The evaluator ticked the engine; with no engine that is installed and on, it was given no computer tool.
    const agent = await node.callTool("create_computer", {});

    const hostDockerCalls = node.hostDockerCalls();
    evidence("CEL-01", { platform, steps, agent: { ok: agent.ok, code: agent.code, message: agent.message }, hostDockerCalls,
      records: node.records().length });
    expect(agent.ok, agent.text).toBe(false);
    expect(hostDockerCalls).toEqual([]);
    expect(node.records()).toEqual([]);
  }, 600_000);
});

describe.skipIf(!VM_READY)("the Computer Engine end to end on this host (autobyteus-770 CEL-02…CEL-13)", () => {
  const catalog = new TestExtensionCatalog();
  let node: TestNode;
  let volume = "";
  let volumeImage = "";
  let sharedOnVolume = "";
  let platform = "";
  /** Every computer this test created (the failsafe removes exactly these, while the machine runs). */
  const createdIds = new Set<string>();
  /** QR-001's timed creates, judged together by the last case. */
  const timings: { case: string; engine: "running" | "stopped"; startedAt: string; readyMs: number }[] = [];
  /**
   * Marks the window of a deliberate interruption in the evidence folder, so an outside supervisor can tell the case's
   * own forced stop from a fault. The returned function closes it. Without an evidence folder nothing is written.
   */
  const interrupting = (label: string) => {
    evidence(`window-open-${label}`, { at: new Date().toISOString() });
    return () => evidence(`window-closed-${label}`, { at: new Date().toISOString() });
  };

  // The node's engine (helpers/engine-test-node.ts): its own `docker` and `limactl`, its processes and its logs.
  const engine = () => engineOf(node, EVIDENCE_DIR);
  const docker = (...args: string[]) => engine().docker(...args);
  const limactl = (...args: string[]) => engine().limactl(...args);
  const machineProcesses = () => engine().machineProcesses();
  const virtualMachineCount = () => engine().virtualMachineCount();
  const keepMachineLogs = (label: string) => engine().keepMachineLogs(label);
  /** Waits until the node has no computer record; on a timeout keeps the record states and the node's output. */
  const recordsGone = async (label: string, ms: number) => {
    try {
      await until(() => node.records().length === 0, label, ms);
    } catch (error) {
      evidence(`${label.replace(/\W+/g, "-")}-timeout`, { records: node.recordStates(), machineProcesses: machineProcesses() });
      node.keepOutput();
      keepMachineLogs(label.replace(/\W+/g, "-"));
      throw error;
    }
  };
  const machineStopped = () => until(() => machineProcesses().length === 0, "no machine process left", 120_000);
  /**
   * Lists this node's engine processes every 250 ms for `ms` (C-15: Lima's host agent runs in its own session, so only
   * the forced stop through its pid file ends it): every line seen, when the listing first was empty, and the last one.
   */
  const watchProcesses = async (ms: number) => {
    const started = Date.now();
    const seen = new Set<string>();
    let emptyAfterMs: number | null = null;
    while (Date.now() - started < ms) {
      const listed = machineProcesses();
      listed.forEach((line) => seen.add(line));
      if (listed.length === 0 && emptyAfterMs === null) emptyAfterMs = Date.now() - started;
      if (listed.length > 0) emptyAfterMs = null;
      await wait(250);
    }
    return { seen: [...seen], emptyAfterMs, last: machineProcesses() };
  };
  const isLimactlStart = (line: string) => line.includes("/bin/limactl start c");
  const isHostAgent = (line: string) => line.includes(`/vm/${SHORT_HEX}/c/ha.pid`);
  const extensionLog = async (): Promise<string[]> => (await node.gql("query($id: String!) { extensionLog(id: $id) }", { id: COMPUTER_ENGINE_ID })).extensionLog;
  const create = async (args: Json = {}) => {
    const started = Date.now();
    const created = await node.callTool("create_computer", args);
    const readyMs = Date.now() - started;
    if (!created.ok) { node.keepOutput(); keepMachineLogs(`create-failed-${Date.now()}`); evidence(`create-failed-${Date.now()}`, { args, code: created.code, message: created.message, readyMs, records: node.recordStates() }); }
    expect(created.ok, `${created.code}: ${created.message ?? created.text}`).toBe(true);
    createdIds.add(created.result!.computerId);
    return { ...created.result!, readyMs, startedAt: new Date(started).toISOString() } as Json;
  };
  const destroy = async (computerId: string) => {
    const destroyed = await node.callTool("destroy_computer", { computerId });
    expect(destroyed.ok, `${destroyed.code}: ${destroyed.message ?? destroyed.text}`).toBe(true);
  };
  const publishEngine = async (versions: string[]) => {
    const entries: Json[] = [];
    for (const version of versions) { const { description, built } = await enginePackage(version); entries.push(catalog.entry(description, built.bytes)); }
    // The catalog lists each extension once: the last version given is the offered one.
    catalog.publish(entries.slice(-1));
    expect((await extensionList(node.url, true)).catalog).toBe("verified");
  };
  const nodeHomeLima = () => [".lima", ENGINE_TEST_PLATFORM!.limaCache].map((sub) => {
    const folder = path.join(node.home, sub);
    return [folder, fs.existsSync(folder)] as const;
  });

  beforeAll(async () => {
    await catalog.start();
    node = new TestNode("cel", catalog, {
      ...(DOWNLOADS ? { AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS: DOWNLOADS } : {}),
    });
    await node.start();
    platform = (await extensionList(node.url)).platform;
    expect(platform).toBe(ENGINE_TEST_PLATFORM!.id);
    await publishEngine(["1.0.0"]);
    if (platform === "darwin-arm64") {
      const name = `cel${randomUUID().slice(0, 6)}`;
      volumeImage = path.join(node.fixtures, `${name}.dmg`);
      execFileSync("hdiutil", ["create", "-quiet", "-size", "16m", "-fs", "HFS+", "-volname", name, volumeImage]);
      execFileSync("hdiutil", ["attach", "-quiet", "-nobrowse", volumeImage]);
      volume = path.join("/Volumes", name);
    } else {
      volume = path.join(node.fixtures, "disk with spaces");
      fs.mkdirSync(volume);
      evidence("CEL-disk", linuxTestDisk(volume));
    }
    sharedOnVolume = path.join(volume, "inputs");
    fs.mkdirSync(sharedOnVolume);
    fs.writeFileSync(path.join(sharedOnVolume, "input.txt"), "shared from a volume\n");
  }, 300_000);

  afterAll(async () => {
    // Failsafe, by exact names: this test's computers, then its machine and both of its folders.
    if (node?.node && machineProcesses().length > 0) {
      for (const id of createdIds) await docker("rm", "-f", "-v", `autobyteus-${id}`);
    }
    if (node?.node) await node.halt().catch(() => undefined);
    if (fs.existsSync(path.join(node.extensionFolder, "data", "lima", "bin", "limactl")) && fs.existsSync(node.shortDir)) {
      await limactl("stop", "--force", "c");
      await limactl("delete", "--force", "c");
    }
    if (volumeImage && volume && fs.existsSync(volume)) { try { execFileSync("hdiutil", ["detach", "-quiet", "-force", volume]); } catch { /* reported below */ } }
    if (volume && !volumeImage) fs.rmSync(volume, { recursive: true, force: true });
    evidence("CEL-cleanup", { machineProcesses: machineProcesses(), volumeLeft: Boolean(volume) && fs.existsSync(volume) });
    await removeOwnedTestRuntime(node?.runtimeRoot).catch(() => undefined);
    node?.dispose();
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
  }, 300_000);

  it("CEL-09 (UC-001, DS-001): quit, then crash, during Install's machine creation leaves nothing; the next start clears it", async () => {
    const rounds: Json[] = [];
    for (const signal of ["SIGTERM", "SIGKILL"] as const) {
      const seen: string[] = [];
      const started = await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
      expect(started.errors ?? []).toEqual([]);
      await until(async () => {
        const item = await extensionItem(node.url, COMPUTER_ENGINE_ID);
        if (item?.progress?.message && seen.at(-1) !== item.progress.message) seen.push(item.progress.message);
        return item?.progress?.message === "Creating the virtual machine";
      }, "Install reaches the machine's creation", 900_000);
      await wait(5_000);
      const during = machineProcesses();
      const over = interrupting(`CEL-09-${signal}`);
      const halted = await node.halt(signal);
      await wait(3_000);
      const afterHalt = machineProcesses();
      const folders = { extension: fs.existsSync(node.extensionFolder), machine: fs.existsSync(node.shortDir) };
      await node.start();
      await until(async () => (await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state === "notInstalled", "the item is not installed", 120_000);
      await wait(5_000);
      const after = { item: (await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state, extension: fs.existsSync(node.extensionFolder),
        machine: fs.existsSync(node.shortDir), machineProcesses: machineProcesses() };
      over();
      rounds.push({ signal, progress: seen, processesDuring: during.length, halted, processesAfterHalt: afterHalt, foldersAfterHalt: folders, nextStart: after });
      // A quit stops the Install's machine at once; a crash cannot, and the next start's sweep stops it (design: "Crash
      // during Install: next start: the sweep loads package.new/, its stop(ctx) stops the left VM, folder deleted").
      if (signal === "SIGTERM") expect(afterHalt, "SIGTERM: no machine process after the node stopped").toEqual([]);
      evidence("CEL-09", { rounds });
      expect(after, signal).toEqual({ item: "notInstalled", extension: false, machine: false, machineProcesses: [] });
    }
    evidence("CEL-09", { rounds, hostDockerCalls: node.hostDockerCalls() });
    expect(rounds.map((r) => r.processesDuring > 0), "a machine process ran while Install created it").toEqual([true, true]);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-02 (AC-001 on a test node, QR-005, SR-007): Install brings the engine: progress, On, Ready, its machine in the short folder", async () => {
    const card = await extensionItem(node.url, COMPUTER_ENGINE_ID);
    expect(card).toMatchObject({ state: "notInstalled", provides: "computer-engine" });
    expect(card!.description).toMatch(/about 1 GB.*about 4 GB of disk.*100 GB.*No administrator password/s);
    const seen: string[] = [];
    const started = Date.now();
    const begun = await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const item = await settledExtension(node.url, COMPUTER_ENGINE_ID, 1_500_000, seen);
    const installMs = Date.now() - started;
    const log = await extensionLog();
    const sizes = Object.fromEntries(["downloads", "lima"].map((sub) => [sub, Number(execFileSync("du", ["-sk", path.join(node.extensionFolder, "data", sub)], { encoding: "utf8" }).split("\t")[0])]));
    const machineKiB = Number(execFileSync("du", ["-sk", node.shortDir], { encoding: "utf8" }).split("\t")[0]);
    const listed = await limactl("list", "--json");
    const summary = { installMs, progress: seen, item: { state: item.state, enabled: item.enabled, ready: item.ready, message: item.message, installedVersion: item.installedVersion },
      log, sizesKiB: { ...sizes, machine: machineKiB }, shortDir: node.shortDir.replace(node.dataRoot, "<data>"), limaList: listed.stdout.trim(),
      machineProcesses: machineProcesses(), nodeHomeLima: nodeHomeLima().map(([p, e]) => ({ path: p.replace(node.home, "<home>"), exists: e })),
      hostDockerCalls: node.hostDockerCalls() };
    evidence("CEL-02", summary);
    expect(item).toMatchObject({ state: "installed", enabled: true, ready: true, message: TEXT.stopped, installedVersion: "1.0.0" });
    expect(seen).toEqual(expect.arrayContaining(["Creating the virtual machine", "Installing Docker in the virtual machine"]));
    // The pinned files, each from the developer's folder (a local copy is faster than the page's poll, so the log is read).
    const linux = platform === "linux-x64";
    const labels = ["Lima 2.3.1", "Ubuntu 26.04", ...(linux ? ["Docker 29.10.2"] : ["Docker Engine 29.10.2", "Docker CLI 29.10.2"])];
    expect(log.filter((line) => line.includes("install: downloading "))).toHaveLength(labels.length);
    for (const label of labels) {
      expect(log.some((line) => line.includes(`install: downloading ${label} from `)), label).toBe(true);
    }
    expect(installMs, "QR-005: Install to a ready engine in at most 5 minutes (downloads from a local folder)").toBeLessThanOrEqual(300_000);
    expect(Buffer.byteLength(node.dataRoot)).toBeLessThanOrEqual(linux ? 69 : 65);
    expect(fs.existsSync(path.join(node.shortDir, "c", "lima.yaml"))).toBe(true);
    expect(JSON.parse(listed.stdout.trim().split("\n")[0]!)).toMatchObject({ name: "c", status: "Stopped", vmType: linux ? "qemu" : "vz" });
    expect(summary.machineProcesses).toEqual([]);
    expect(summary.nodeHomeLima.map((e) => e.exists)).toEqual([false, false]);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  let first: Json | null = null;

  it("CEL-03 (AC-002 plain, AC-003, AC-005 On, QR-001; R-F): a plain computer in the machine, its folders, its screen", async () => {
    const vmsBefore = virtualMachineCount();
    // autobyteus-808: the folder on the test disk is added to the Shared folders list ("Read"), then asked for by name.
    const added = await node.rest("POST", "/shared-folders/added", { path: sharedOnVolume });
    expect(added.status, JSON.stringify(added.body)).toBe(201);
    expect(added.body).toMatchObject({ name: "inputs", path: sharedOnVolume, writable: false });
    first = await create({ sharedFolders: [{ name: "inputs" }] });
    const record = node.records().find((r) => r.computerId === first!.computerId)!;
    expect(record).toMatchObject({ state: "ready", node: null });
    const processes = machineProcesses();
    const vmsDuring = virtualMachineCount();
    const vmMounts = await engine().vmMounts();
    const computers = fs.realpathSync(path.join(node.runtimeRoot, "computers"));
    const container = `autobyteus-${first.computerId}`;
    const containerMounts = (JSON.parse((await docker("inspect", container, "--format", "{{json .Mounts}}")).stdout) as Json[])
      .map((m) => ({ type: m.Type, source: m.Source, destination: m.Destination, readOnly: !m.RW }))
      .sort((a, b) => a.destination.localeCompare(b.destination));
    const shared = await node.callTool("run_in_computer", { computerId: first.computerId, timeoutSeconds: 30,
      argv: ["sh", "-c", "cat /home/autobyteus/shared/inputs/input.txt; touch /home/autobyteus/shared/inputs/x; echo touch=$?; echo owned > /home/autobyteus/workspace/owned.txt; ls /Users /Volumes /private 2>&1 | head -3; echo ls=$?"] });
    const owned = path.join(first.workspaceFolder, "owned.txt");
    const ownedUid = fs.existsSync(owned) ? fs.statSync(owned).uid : null;
    const limit = Date.now();
    const limited = await node.callTool("run_in_computer", { computerId: first.computerId, timeoutSeconds: 2, argv: ["sleep", "30"] });
    const limitMs = Date.now() - limit;
    const chromium = await node.callTool("run_in_computer", { computerId: first.computerId, timeoutSeconds: 30,
      argv: ["curl", "-s", "-m", "5", "http://127.0.0.1:9222/json/version"] });
    const rfb = await new Promise<string>((resolve) => {
      const socket = net.connect(record.screenPort, "127.0.0.1");
      let got = "";
      socket.setTimeout(10_000, () => { socket.destroy(); resolve(got || "timeout"); });
      socket.on("data", (chunk) => { got += chunk.toString("latin1"); if (got.length >= 12) { socket.destroy(); resolve(got.slice(0, 12)); } });
      socket.on("error", (error) => resolve(`error: ${error.message}`));
    });
    // The node's screen route, as Studio's viewer uses it: View streams the screen and drops keys; Control types into Chromium.
    const streamUrl = (mode: "view" | "control") => `${node.url.replace("http", "ws")}/ws/computer-desktop?computerId=${encodeURIComponent(first!.computerId)}`
      + `&mode=${mode}&access_token=${encodeURIComponent(node.node!.ownerCredential)}`;
    const tabs = async () => (JSON.parse((await docker("exec", container, "curl", "-s", "-m", "5", "http://127.0.0.1:9222/json/list")).stdout) as Json[])
      .map((tab) => String(tab.url));
    const view = await openRfb(streamUrl("view"));
    await until(() => view.framebufferBytes() > 10_000, "a framebuffer update in View", 30_000);
    await typeAddress(view, "about:blank#cel03view");
    const afterView = await tabs();
    view.close();
    const control = await openRfb(streamUrl("control"));
    await until(() => control.framebufferBytes() > 10_000, "a framebuffer update in Control", 30_000);
    await typeAddress(control, "about:blank#cel03control");
    const afterControl = await tabs();
    control.close();
    const screen = { width: view.width, height: view.height, viewTyped: afterView.some((url) => url.includes("cel03view")),
      controlTyped: afterControl.some((url) => url.includes("cel03control")) };
    const second = await create();
    timings.push({ case: "CEL-03", engine: "running", startedAt: second.startedAt, readyMs: second.readyMs });
    await destroy(second.computerId);
    const summary = {
      firstReadyMs: first.readyMs, firstReadyIncludesImagePull: true, secondReadyMs: second.readyMs, result: { ...first, workspaceFolder: "<data>/computers/<id>/workspace" },
      machineProcesses: processes.length, virtualMachines: { before: vmsBefore, during: vmsDuring },
      vmMounts: vmMounts.map((m) => ({ ...m, target: m.target.replace(computers, "<data>/computers").replace(node.home, "<home>") })),
      containerMounts: containerMounts.map((m) => ({ ...m, source: m.source.replace(node.dataRoot, "<data>").replace(volume, "<volume>") })),
      shared: shared.result?.stdout ?? shared.text, ownedByNodeUser: ownedUid === process.getuid!(),
      limit: { limitMs, timedOut: limited.result?.timedOut, exitCode: limited.result?.exitCode },
      chromium: chromium.ok ? String(JSON.parse(chromium.result!.stdout).Browser) : chromium.text, rfb: rfb.replace(/\n/g, "\\n"),
      screen,
      hostDockerCalls: node.hostDockerCalls(),
    };
    evidence("CEL-03", summary);
    expect(processes.length, "the machine runs").toBeGreaterThan(0);
    // autobyteus-808 (AC-004, AC-005): exactly AutoByteus-Shared and the computers folder (writable) and the listed folder
    // with its access, each at /host/<r|w><its real path>; no /Users, /Volumes or /private root.
    const grant = (source: string, readOnly: boolean) => ({
      target: `/host/${readOnly ? "r" : "w"}${source}`, readOnly, ...(platform === "linux-x64" ? { source } : {}),
    });
    expect(vmMounts).toEqual([
      grant(path.join(node.home, "AutoByteus-Shared"), false),
      grant(sharedOnVolume, true),
      grant(computers, false),
    ].sort((a, b) => a.target.localeCompare(b.target)));
    expect(containerMounts.filter((m) => m.type === "bind").map(({ source, destination, readOnly }) => ({ source, destination, readOnly }))).toEqual([
      { source: `/host/r${sharedOnVolume}`, destination: "/home/autobyteus/shared/inputs", readOnly: true },
      { source: `/host/w${first.workspaceFolder}`, destination: "/home/autobyteus/workspace", readOnly: false },
    ]);
    expect(String(shared.result?.stdout)).toMatch(/shared from a volume\ntouch=1\n/);
    expect(String(shared.result?.stdout)).not.toMatch(/ls=0[\s\S]*Users/);
    expect(fs.existsSync(path.join(sharedOnVolume, "x"))).toBe(false);
    expect(summary.ownedByNodeUser).toBe(true);
    // The tool result leaves out empty fields: a command stopped at its limit has no exit code.
    expect(summary.limit).toEqual({ limitMs: expect.any(Number), timedOut: true, exitCode: undefined });
    expect(limitMs).toBeLessThan(20_000);
    expect(summary.chromium).toMatch(/Chrome|Chromium/);
    expect(rfb).toMatch(/^RFB 003\.00\d\n$/);
    expect(screen.width).toBeGreaterThan(0);
    expect(screen.viewTyped, "View drops keys").toBe(false);
    expect(screen.controlTyped, "Control types into Chromium").toBe(true);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-04 (AC-004, QR-004, QR-002): the last computer destroyed stops the machine; the next starts it again", async () => {
    expect(first, "CEL-03 created a computer").not.toBeNull();
    const before = machineProcesses().length;
    await destroy(first!.computerId);
    const destroyedAt = Date.now();
    await machineStopped();
    const stopMs = Date.now() - destroyedAt;
    const item = await extensionItem(node.url, COMPUTER_ENGINE_ID);
    const listed = JSON.parse((await limactl("list", "--json")).stdout.trim().split("\n")[0]!);
    // C-15 (CRR-004): a stop that cancelled a start stops the machine by force even when it is listed stopped, so a
    // forced stop of a stopped machine must succeed, or Remove would refuse with EXTENSION_STOP_FAILED.
    const forcedOnStopped = await limactl("stop", "--force", "c");
    const next = await create();
    first = next;
    timings.push({ case: "CEL-04", engine: "stopped", startedAt: next.startedAt, readyMs: next.readyMs });
    evidence("CEL-04", { processesBefore: before, stopMs, status: item?.message, limaStatus: listed.status,
      forcedStopOfStopped: { code: forcedOnStopped.code, stderr: forcedOnStopped.stderr.trim().split("\n").slice(-3) }, nextReadyMs: next.readyMs,
      records: node.records().length, hostDockerCalls: node.hostDockerCalls() });
    expect(before).toBeGreaterThan(0);
    expect(listed.status).toBe("Stopped");
    expect(forcedOnStopped.code, "`limactl stop --force` of a stopped machine succeeds").toBe(0);
    expect(item?.message).toBe(TEXT.stopped);
  }, VM_CASE);

  it("CEL-05 (AC-004 node stop, DS-006): the node stops with a computer: no machine left; the next start and create clear it", async () => {
    const left = first!.computerId as string;
    expect(machineProcesses().length).toBeGreaterThan(0);
    const over = interrupting("CEL-05");
    const halted = await node.halt("SIGTERM");
    await machineStopped();
    await node.start();
    await until(() => node.records().length === 0, "the start sweep removes the record", 60_000);
    over();
    const next = await create();
    first = next;
    const oldContainer = await docker("container", "inspect", "--format", "{{.Name}}", `autobyteus-${left}`);
    evidence("CEL-05", { halted, recordsAfterStart: 0, nextReadyMs: next.readyMs, oldContainerLeft: oldContainer.code === 0,
      folderKept: fs.existsSync(path.join(node.runtimeRoot, "computers", left, "workspace")), hostDockerCalls: node.hostDockerCalls() });
    expect(halted.exitCode).toBe(0);
    expect(oldContainer.code, "the engine's start removed the container the stopped node left").not.toBe(0);
    expect(node.records().map((r) => r.computerId)).toEqual([next.computerId]);
  }, VM_CASE);

  it("CEL-06 (AC-007 Off): Off removes the computers and stops the machine; create is refused; On, create works", async () => {
    expect(node.records().length).toBe(1);
    const over = interrupting("CEL-06");
    const off = await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, false);
    expect(off.errors ?? []).toEqual([]);
    await recordsGone("Off removes the record", 120_000);
    await machineStopped();
    over();
    const refused = await node.newComputerRefusal();
    const agent = await node.callTool("create_computer", {});
    const on = await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, true);
    expect(on.errors ?? []).toEqual([]);
    await settledExtension(node.url, COMPUTER_ENGINE_ID, 120_000);
    const next = await create();
    first = next;
    evidence("CEL-06", { records: node.recordStates(), refused, agent: { ok: agent.ok, message: agent.message }, nextReadyMs: next.readyMs,
      hostDockerCalls: node.hostDockerCalls() });
    expect(refused).toEqual({ status: 409, code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.off });
    expect(agent.ok, "Off takes the tool from the running agent").toBe(false);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-07 (AC-007 Update; CRR-002 F-4): Update with the same pins removes the computers, stops and keeps the machine", async () => {
    expect(node.records().length).toBe(1);
    const logBefore = (await extensionLog()).length;
    await publishEngine(["1.0.1"]);
    expect(await extensionItem(node.url, COMPUTER_ENGINE_ID)).toMatchObject({ update: "available" });
    const over = interrupting("CEL-07");
    const begun = await extensionMutation(node.url, "updateExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const item = await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000);
    await recordsGone("Update removes the record", 120_000);
    await machineStopped();
    over();
    const log = (await extensionLog()).slice(logBefore);
    const next = await create();
    first = next;
    evidence("CEL-07", { item: { state: item.state, installedVersion: item.installedVersion, ready: item.ready, message: item.message },
      log, nextReadyMs: next.readyMs, hostDockerCalls: node.hostDockerCalls() });
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.1", enabled: true, ready: true });
    expect(log.some((line) => /the virtual machine is kept/.test(line))).toBe(true);
    expect(log.some((line) => /creating the virtual machine/.test(line))).toBe(false);
  }, VM_CASE);

  it("CEL-12 (AC-007 Update; SR-009 AR-010): Update right after the last computer went joins the machine's stop: no EXTENSION_STOP_FAILED", async () => {
    expect(node.records().length).toBe(1);
    await publishEngine(["1.0.2"]);
    expect(await extensionItem(node.url, COMPUTER_ENGINE_ID)).toMatchObject({ update: "available" });
    const logBefore = (await extensionLog()).length;
    // The last computer's destroy stops the machine (the package's `stop` action); Update follows at once, as the owner's
    // click can, so its lifecycle stop meets that stop action in flight.
    const over = interrupting("CEL-12");
    await destroy(first!.computerId);
    first = null;
    const atUpdate = machineProcesses();
    const begun = await extensionMutation(node.url, "updateExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const item = await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000);
    await machineStopped();
    over();
    const log = (await extensionLog()).slice(logBefore);
    evidence("CEL-12", { processesAtUpdate: atUpdate, item: { state: item.state, installedVersion: item.installedVersion, ready: item.ready,
      message: item.message, failureMessage: item.failureMessage }, log, records: node.recordStates(), hostDockerCalls: node.hostDockerCalls() });
    expect(atUpdate.length, "the machine still ran when Update began").toBeGreaterThan(0);
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.2", enabled: true, ready: true });
    expect(item.failureMessage ?? null).toBeNull();
    expect(log.filter((line) => /could not be stopped|failed/.test(line))).toEqual([]);
    expect(node.records()).toEqual([]);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-13 (AC-007 Update; SR-008 FO-2, C-15): Update while the machine boots for a computer cancels the start; the new version installs and starts at the next create", async () => {
    expect(node.records()).toEqual([]);
    await machineStopped();
    const machinesBefore = virtualMachineCount();
    await publishEngine(["1.0.3"]);
    const logBefore = (await extensionLog()).length;
    const creating = node.callTool("create_computer", {});
    // The boot: `limactl start c` has launched the host agent, which runs the machine.
    await until(() => machineProcesses().some(isHostAgent), "the machine boots: its host agent runs", 120_000);
    const atUpdate = { processes: machineProcesses(), records: node.recordStates() };
    const began = Date.now();
    const over = interrupting("CEL-13");
    const begun = await extensionMutation(node.url, "updateExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const refused = await creating;
    const refusedMs = Date.now() - began;
    const recordsAfterRefusal = node.recordStates();
    const watched = await watchProcesses(20_000);
    const item = await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000);
    const machinesAfter = virtualMachineCount();
    const log = (await extensionLog()).slice(logBefore);
    over();
    const next = await create();
    first = next;
    timings.push({ case: "CEL-13", engine: "stopped", startedAt: next.startedAt, readyMs: next.readyMs });
    evidence("CEL-13", { atUpdate, createResult: { ok: refused.ok, code: refused.code, message: refused.message }, refusedMs, recordsAfterRefusal,
      processesAfterUpdate: watched, virtualMachines: { before: machinesBefore, after: machinesAfter },
      item: { state: item.state, installedVersion: item.installedVersion, ready: item.ready, message: item.message, failureMessage: item.failureMessage },
      log, nextReadyMs: next.readyMs, hostDockerCalls: node.hostDockerCalls() });
    expect(atUpdate.processes.some(isHostAgent)).toBe(true);
    expect(refused).toMatchObject({ ok: false, code: "COMPUTER_REMOVED_WHILE_STARTING" });
    expect(recordsAfterRefusal, "no computer record is left, none `removing`").toEqual([]);
    expect(watched.last, "no limactl or host agent is left after the cancelled boot").toEqual([]);
    expect(machinesAfter, "no virtual machine of this node is left").toBe(machinesBefore);
    expect(item).toMatchObject({ state: "installed", installedVersion: "1.0.3", enabled: true, ready: true });
    expect(item.failureMessage ?? null).toBeNull();
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-08 (AC-007 Remove, SR-007): Remove with a computer leaves no computer, no machine and no extension file", async () => {
    expect(node.records().length).toBe(1);
    const over = interrupting("CEL-08");
    const begun = await extensionMutation(node.url, "removeExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    await until(async () => (await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state === "notInstalled", "Remove finishes", 300_000);
    await recordsGone("Remove removes the record", 120_000);
    await machineStopped();
    over();
    const refused = await node.newComputerRefusal();
    const agent = await node.callTool("create_computer", {});
    const left = { extension: fs.existsSync(node.extensionFolder), machine: fs.existsSync(node.shortDir), machineProcesses: machineProcesses() };
    evidence("CEL-08", { left, refused, agent: { ok: agent.ok, message: agent.message },
      nodeHomeLima: nodeHomeLima().map(([, e]) => e), hostDockerCalls: node.hostDockerCalls() });
    expect(left).toEqual({ extension: false, machine: false, machineProcesses: [] });
    expect(refused).toEqual({ status: 409, code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.notInstalled });
    expect(agent.ok, "Remove takes the tool from the running agent").toBe(false);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("CEL-11 (AC-007 Off; DS-004 step 3, SR-008 FO-1): Off while a computer starts (its image downloading) removes it at once: no record left, none `removing`", async () => {
    // A fresh engine has no image: the first computer's start downloads it (minutes), the window this case needs.
    await publishEngine(["1.0.1"]);
    const begun = await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    expect(await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000)).toMatchObject({ state: "installed", ready: true });
    const creating = node.callTool("create_computer", {});
    // autobyteus-808 CR-1: the image is pulled through the engine's API before `docker run`, and the list shows its
    // progress: Off comes while that download runs (by `docker run` the image is there and the computer is ready in seconds).
    let progressAtOff: Json | null = null;
    await until(async () => {
      const listed = await node.rest("GET", "/computers");
      const starting = (listed.body?.computers as Json[] | undefined)?.find((c) => c.state === "starting" && c.progress && c.progress.doneBytes > 0);
      progressAtOff = starting ? { what: starting.progress.what, doneBytes: starting.progress.doneBytes, totalBytes: starting.progress.totalBytes } : null;
      return Boolean(starting);
    }, "a computer is starting: the list shows its image downloading", 300_000, 250);
    const recordsAtOff = node.recordStates();
    const began = Date.now();
    const over = interrupting("CEL-11");
    const off = await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, false);
    const offMs = Date.now() - began;
    try {
      expect(off.errors ?? []).toEqual([]);
      // DS-004 step 3: `engineStopping` released the engine and removed the starting record (no Docker call) before the
      // machine stopped, so the record is gone when Off answers, and the create ends as removed while it started.
      const recordsWhenOffAnswered = node.recordStates();
      const refused = await creating;
      const refusedMs = Date.now() - began;
      const recordsAfterRefusal = node.recordStates();
      await machineStopped();
      over();
      const cleanupFailures = node.outputMatching(/could not be cleaned up|not removed as the Computer Engine stopped/);
      evidence("CEL-11", { recordsAtOff, progressAtOff, offMs, recordsWhenOffAnswered, createResult: { ok: refused.ok, code: refused.code, message: refused.message }, refusedMs,
        recordsAfterRefusal, cleanupFailures, machineProcesses: machineProcesses(), hostDockerCalls: node.hostDockerCalls() });
      if (recordsAfterRefusal.length > 0 || cleanupFailures.length > 0) node.keepOutput();
      expect(recordsAtOff.some((r) => r.endsWith(":starting"))).toBe(true);
      expect(recordsWhenOffAnswered, "the starting record is removed before Off answers").toEqual([]);
      expect(refused).toMatchObject({ ok: false, code: "COMPUTER_REMOVED_WHILE_STARTING" });
      expect(recordsAfterRefusal, "no computer record is left, none `removing`").toEqual([]);
      expect(cleanupFailures).toEqual([]);
      expect(node.hostDockerCalls()).toEqual([]);
    } finally {
      // The engine is turned on again for CEL-10, which ends it removed through the product (DEC-012). Not asserted here,
      // so a failure of this step cannot hide the case's own failure: CEL-10's create fails when the engine is not on.
      await setExtensionEnabled(node.url, COMPUTER_ENGINE_ID, true).catch(() => undefined);
      await settledExtension(node.url, COMPUTER_ENGINE_ID, 120_000).catch(() => undefined);
    }
  }, VM_CASE);

  it("CEL-10 (AC-007 Remove; SR-008 FO-2, C-15): Remove while the machine boots for a computer answers within seconds and leaves no process, folder or computer", async () => {
    let removed = false;
    try {
      await machineStopped();
      expect(node.records()).toEqual([]);
      const machinesBefore = virtualMachineCount();
      const creating = node.callTool("create_computer", {});
      // As early in the boot as the owner can click: `limactl start c` runs; its host agent may not have its pid file yet.
      await until(() => machineProcesses().some(isLimactlStart), "the machine boots: `limactl start c` runs", 120_000);
      const atRemove = { processes: machineProcesses(), records: node.recordStates() };
      const began = Date.now();
      const over = interrupting("CEL-10");
      const answer = await extensionMutation(node.url, "removeExtension", COMPUTER_ENGINE_ID);
      const removeMs = Date.now() - began;
      removed = !(answer.errors?.length);
      const refused = await creating;
      const recordsAfterRefusal = node.recordStates();
      const watched = await watchProcesses(20_000);
      const item = await extensionItem(node.url, COMPUTER_ENGINE_ID);
      const left = { extension: fs.existsSync(node.extensionFolder), machine: fs.existsSync(node.shortDir) };
      const machinesAfter = virtualMachineCount();
      over();
      const refusedAfter = await node.newComputerRefusal();
      evidence("CEL-10", { atRemove, removeMs, answer: { errors: answer.errors ?? [], state: answer.data?.removeExtension?.state ?? null },
        createResult: { ok: refused.ok, code: refused.code, message: refused.message }, recordsAfterRefusal, processesAfterRemove: watched,
        item: item?.state, left, virtualMachines: { before: machinesBefore, after: machinesAfter },
        refusedAfter,
        nodeHomeLima: nodeHomeLima().map(([, e]) => e), hostDockerCalls: node.hostDockerCalls() });
      expect(atRemove.processes.some(isLimactlStart)).toBe(true);
      expect(answer.errors ?? [], "Remove is not refused with EXTENSION_STOP_FAILED").toEqual([]);
      expect(removeMs, "Remove answers within the part's 5 s stop bound and the folders' deletion").toBeLessThanOrEqual(10_000);
      expect(refused).toMatchObject({ ok: false, code: "COMPUTER_REMOVED_WHILE_STARTING" });
      expect(recordsAfterRefusal, "no computer record is left, none `removing`").toEqual([]);
      expect(watched.last, "no limactl or host agent is left (C-15)").toEqual([]);
      expect(machinesAfter, "no virtual machine of this node is left").toBe(machinesBefore);
      expect(item?.state).toBe("notInstalled");
      expect(left).toEqual({ extension: false, machine: false });
      expect(refusedAfter).toEqual({ status: 409, code: "COMPUTER_ENGINE_UNAVAILABLE", message: TEXT.notInstalled });
      expect(node.hostDockerCalls()).toEqual([]);
    } finally {
      // Whatever happened, the test's engine ends removed through the product (DEC-012).
      for (let attempt = 0; !removed && attempt < 3; attempt += 1) {
        if ((await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state === "notInstalled") break;
        removed = !((await extensionMutation(node.url, "removeExtension", COMPUTER_ENGINE_ID)).errors?.length);
        if (!removed) await wait(5_000);
      }
    }
  }, VM_CASE);

  it("QR-001 (770 QR-001/002): a plain computer is ready in at most 30 s, with the engine running and from a stopped engine", () => {
    evidence("CEL-QR-001", { limitMs: 30_000, timings });
    expect(timings.map((timing) => timing.case)).toEqual(["CEL-03", "CEL-04", "CEL-13"]);
    for (const timing of timings) expect.soft(timing.readyMs, `QR-001: ${timing.case}, engine ${timing.engine}`).toBeLessThanOrEqual(30_000);
  });
});
