/**
 * Shared folders and kept computers in the real Computer Engine on this Mac (autobyteus-808): a test-owned BUILT node
 * (this worktree's `dist/app.js`, its own data root and a test HOME without `AutoByteus-Shared`) installs the Computer
 * Engine from a test-signed catalog, first a package with older pins (Lima 2.3.0, Docker 29.10.1), at the end updated
 * to the current ones. Real routes (`/rest/shared-folders`, `/rest/computers`, `/rest/computer-engine/restart`), real
 * agent tool calls (the scripted AGY evaluator sends `CALL_TOOL:`), the real virtual machine and Docker inside it. The
 * node's PATH starts with the recording `docker`: computers never call the host's Docker. Value-free: no credential,
 * setup code or access code is printed or kept.
 *
 * Cases, on one node in this order, each starting from the state the one before left:
 * - SKL-01 (AC-018, AC-002, AC-008, AC-009, AC-016, AC-017, QR-001 on the route): AutoByteus-Shared is made in a home
 *   without it and kept with its file; each refused place (by its path, a link, `..`, a second name, disk copy, 20 levels deep) is refused with its
 *   reason; a folder in the home, on a test disk and outside the home are added "Read"; "Read, write" is refused outside
 *   the home and other disks, in `~/.local` and `~/Applications`, and allowed on the disk; nesting and a taken name are
 *   refused; the 11th folder is refused; Remove keeps the files; a folder deleted on disk is shown missing.
 * - SKL-02 (AC-027 before; AC-018): Install of the older-pins package; AutoByteus-Shared deleted while the engine is stopped.
 * - SKL-03 (AC-001 home, disk and outside the home, AC-003, AC-004, AC-005, AC-010, AC-018, CR-1 pull with progress):
 *   two computers with different folders; the first one's image download shows progress in the list; the VM mounts
 *   exactly the listed folders, AutoByteus-Shared (made again) and the computers folder, each at /host/<r|w><path>; its
 *   root cannot write a "Read" folder, also after `remount,rw`; nothing else of the Mac is visible in it; each container
 *   mounts only its workspace and its own folders; a file a computer writes in a "Read, write" folder is the Mac user's;
 *   a file added and one changed on the Mac are visible inside within 5 s.
 * - SKL-04 (AC-011 on the real VM, AC-015): `{path, name}` inside a listed folder works; an unlisted path and an unknown
 *   name give NOT_LISTED naming the folder and telling the agent to ask the user; a name in two places is AMBIGUOUS; a
 *   listed folder replaced by a link to ~/.ssh is INVALID; folders made in AutoByteus-Shared, set to "Read, write", are
 *   in a new computer at once and writable, while the running computers stay as they are and nothing waits.
 * - SKL-05 (AC-006, AC-014, QR-003): a folder added while computers run waits ("add") and an agent gets PENDING; when the
 *   last computer closes the next computer has it, without a question; "Read, write" waits ("access") until Restart now,
 *   which closes the running computer and stops the engine within the bound; the next computer creates, changes and
 *   deletes a file there; back to "Read" and applied, the next computer cannot write.
 * - SKL-06 (AC-019, AC-024, AC-020 first part): a kept plain computer "Research" with one folder and an agent's
 *   temporary computer are listed with kind, owner, folders and state; Close removes the temporary one; a login to a
 *   test site and a file in its home; Stop, then Start uses `docker start` (the same container, its system layer kept).
 * - SKL-07 (AC-020, AC-025): Restart now with Research running stops it, kept; a file written just before AutoByteus
 *   quits (SIGTERM, within the bound); at the next start Research is listed stopped and starts with the file and the login.
 * - SKL-08 (AC-021): Research's folders change (one more; one switched to "Read, write") → at its next start it is
 *   rebuilt with the new folders and access, its home (login, files) kept, its system layer not.
 * - SKL-09 (AC-023): the agent lists Research, runs a command in it by name (a stopped one starts), and is refused
 *   destroying it (COMPUTER_NOT_YOURS).
 * - SKL-10 (AC-026, REQ-025, CR-1 unknown tag): a kept computer With AutoByteus from node image 1, paired, its access code
 *   exchanged at 127.0.0.1:<port> for a credential that reads its node; a release changed to node image 2 → listed with
 *   the new release, rebuilt at its next start, its node runs it, its data and the same credential still work; a node
 *   image that does not exist refuses COMPUTER_IMAGE_UNKNOWN.
 * - SKL-11 (AC-027): Update to the current pins: the same virtual machine (its disk file), Lima and Docker report the new
 *   versions, Research starts with its login and files.
 * - SKL-12 (DS-011, DS-016b): Delete removes a kept computer's container and its named volumes; Remove of the engine
 *   forgets the kept computers, leaves no machine process and no machine folder.
 *
 * A computer an agent creates with a name (autobyteus-910), its own node and engine in this file's second suite. It
 * needs only the gate and COMPUTER_ENGINE_LIVE_E2E_PACKAGE (no older pins, no node images; about 10 minutes; run it
 * alone with `-t MKC`). COMPUTER_ENGINE_LIVE_E2E_RELEASE_IMAGE (optional), a released server image such as
 * `autobyteus/autobyteus-server:<release>`, adds MKC-07; the machine pulls it (about 2.6 GB).
 * Cases in order, each starting from the state the one before left:
 * - MKC-01 (910 AC-001, AC-005 either writing): a run creates "Marketing computer" with the listed folder `Tax 2025`
 *   asked for as `tax-2025`; ready and the user's on return; files in its commands' home, the desktop user's home and
 *   the workspace; a sign-in on the test page; `stop_computer` right after it, as an agent does.
 * - MKC-02 (AC-001, AC-002): another run uses it by name: same files, still signed in; stop by ID; a stopped one
 *   stops again with success, by ID and by name; the next command starts it.
 * - MKC-03 (AC-003): while one run's command runs, another run's stop is refused COMPUTER_IN_USE and the command ends
 *   normally; then the stop succeeds; the user's own Stop is not refused during a command.
 * - MKC-04 (AC-001 after a restart): the node restarts; listed stopped; a run uses it by name: same files, still signed
 *   in. It also records (without asserting) what is left of the commands' home after a rebuild.
 * - MKC-05 (AC-001, DEC-017): a new sign-in followed at once by the user's Stop, and another by his Restart, are kept; it
 *   records (without asserting) which pages are open again after the Stop and Start.
 * - MKC-06 (DEC-017): with the browser frozen (from the machine), `stop_computer` still stops the computer after the
 *   browser's 10 s limit, with a warning, and it starts again with a working browser.
 * - MKC-07 (AC-001, DEC-017; needs the release image): the user creates a computer With AutoByteus that stays; a sign-in
 *   in its browser followed at once by the user's Stop, and another by `stop_computer`, are kept.
 *
 * Gate: RUN_COMPUTER_ENGINE_LIVE_E2E=1 on an Apple silicon Mac with a built server, COMPUTER_ENGINE_LIVE_E2E_PACKAGE (the
 * extensions repository's `computer-engine` folder), COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS (a folder with the pinned files
 * and the older ones: `lima-2.3.0-Darwin-arm64.tar.gz` with Lima's `lima-2.3.0-SHA256SUMS`, `docker-29.10.1-linux-aarch64.tgz`
 * and `docker-29.10.1-darwin-aarch64.tgz`; `tickets/.../probes/p2/fetch.sh` downloads them), and
 * COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGES: a `docker save` archive holding the two node images named by
 * COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_1 and _2 (each this worktree's server package over a release image, TESTING.md
 * Computers, with `dist/release-identity.json` naming its tag's release). The plain computer image (1.1 GB) is pulled
 * in the machine. The data root's real path must be at most 65 bytes (a clone under /private/tmp). Command (repository
 * root; about 60 minutes):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" RUN_COMPUTER_ENGINE_LIVE_E2E=1 \
 *     COMPUTER_ENGINE_LIVE_E2E_PACKAGE=<extensions>/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=<folder> \
 *     COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGES=<archive> COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_1=<tag> COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_2=<tag> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts --no-watch
 * COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR (optional) keeps one value-free JSON summary per case. Afterwards nothing of the
 * test is left: Remove deletes the machine, the failsafe deletes it by its exact folder, the test disk is detached.
 */
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { disposeHarness } from "../applications/helpers/listing-harness.js";
import { removeOwnedTestRuntime } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { COMPUTER_ENGINE_ID, TestExtensionCatalog, extensionItem, extensionList, extensionMutation, settledExtension } from "./helpers/test-engine.js";
import { EngineTestNode, engineOf, enginePackage, evidenceWriter, until, wait, type Json, type ToolOutcome } from "./helpers/engine-test-node.js";
import { ENGINE_TEST_PLATFORM } from "./helpers/engine-test-platform.js";

import { olderFiles, olderPins } from "./helpers/engine-older-pins.js";
import { linuxTestDisk } from "./helpers/engine-test-paths.js";

const GATE = process.env.RUN_COMPUTER_ENGINE_LIVE_E2E === "1";
const PACKAGE = process.env.COMPUTER_ENGINE_LIVE_E2E_PACKAGE?.trim() ?? "";
const DOWNLOADS = process.env.COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS?.trim() ?? "";
const NODE_IMAGES = process.env.COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGES?.trim() ?? "";
const NODE_IMAGE_1 = process.env.COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_1?.trim() ?? "";
const NODE_IMAGE_2 = process.env.COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_2?.trim() ?? "";
const RELEASE_IMAGE = process.env.COMPUTER_ENGINE_LIVE_E2E_RELEASE_IMAGE?.trim() ?? "";
const EVIDENCE_DIR = process.env.COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
const LINUX = ENGINE_TEST_PLATFORM?.id === "linux-x64";
const READY = GATE && ENGINE_TEST_PLATFORM !== null && path.isAbsolute(PACKAGE)
  && fs.existsSync(path.join(PACKAGE, "extension.json")) && path.isAbsolute(DOWNLOADS)
  && olderFiles.every((file) => fs.existsSync(path.join(DOWNLOADS, file)))
  && path.isAbsolute(NODE_IMAGES) && fs.existsSync(NODE_IMAGES) && Boolean(NODE_IMAGE_1) && Boolean(NODE_IMAGE_2);
const VM_CASE = 1_800_000;
const UNKNOWN_IMAGE = "autobyteus/autobyteus-server:0.0.0-autobyteus-808-no-such-release";
const TOOLS = ["create_computer", "run_in_computer", "stop_computer", "destroy_computer", "list_computers"];
const IN = "/home/autobyteus/shared";
/** The desktop image's user, whose home (`/home/vncuser`) is a kept computer's home volume (REQ-020); `docker exec` alone runs as root. */
const DESKTOP_USER = "vncuser";
const evidence = evidenceWriter(EVIDENCE_DIR);

/**
 * A test site: /login sets a lasting cookie, /check records in `checks` whether the browser sent it. `/login/<name>` and
 * `/check/<name>` are a sign-in of their own, so a check cannot pass on an earlier one that was already saved.
 */
const loginSite = async (checks: boolean[]): Promise<{ server: http.Server; port: number }> => {
  const loginToken = randomUUID();
  const server = http.createServer((request, response) => {
    const [, page, name] = (request.url ?? "").split("?")[0]!.split("/");
    const cookie = `skl${name ? `-${name}` : ""}=${loginToken}`;
    if (page === "login") {
      response.writeHead(200, { "set-cookie": `${cookie}; Max-Age=86400; Path=/`, "content-type": "text/html" });
      response.end("<html><body>signed in</body></html>");
      return;
    }
    if (page === "check") checks.push(String(request.headers.cookie ?? "").includes(cookie));
    response.writeHead(200, { "content-type": "text/html" });
    response.end("<html><body>ok</body></html>");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, port: (server.address() as { port: number }).port };
};

describe.skipIf(!READY)("shared folders and kept computers in the real Computer Engine (autobyteus-808 SKL-01…SKL-12)", () => {
  const catalog = new TestExtensionCatalog();
  let node: EngineTestNode;
  const engine = () => engineOf(node, EVIDENCE_DIR);
  const docker = (...args: string[]) => engine().docker(...args);
  const limactl = (...args: string[]) => engine().limactl(...args);
  const machineProcesses = () => engine().machineProcesses();
  /** Every computer this test created (the failsafe removes exactly these, and their kept volumes, while the machine runs). */
  const createdIds = new Set<string>();
  let volume = "";
  let volumeImage = "";
  const place: Record<string, string> = {};
  let site: http.Server | null = null;
  let sitePort = 0;
  /** The test site's /check requests and whether each carried the login cookie. */
  const checks: boolean[] = [];
  let research = "";
  let lab = "";

  const sharedRoot = () => path.join(node.home, "AutoByteus-Shared");
  /** The node's computers folder (made by the first computer; `dataRoot` is already a real path). */
  const computers = () => path.join(node.dataRoot, "computers");
  const shown = (value: string) => value.replace(computers(), "<data>/computers").replace(node.dataRoot, "<data>")
    .replace(volume || "\u0000", "<disk>").replace(node.home, "<home>").replace(place.outside ? path.dirname(place.outside) : "\u0000", "<outside>");
  const rest = (method: string, route: string, body?: Json) => node.rest(method, route, body);
  const list = async (): Promise<Json[]> => {
    const listed = await rest("GET", "/computers");
    expect(listed.status, JSON.stringify(listed.body)).toBe(200);
    return listed.body.computers;
  };
  const item = async (computerId: string) => (await list()).find((entry) => entry.computerId === computerId) ?? null;
  const stateOf = async (computerId: string) => (await item(computerId))?.state ?? null;
  const call = (name: string, args: Json) => node.callTool(name, args);
  const create = async (args: Json = {}): Promise<Json> => {
    const started = Date.now();
    const created = await call("create_computer", args);
    const readyMs = Date.now() - started;
    if (!created.ok) { node.keepOutput(); evidence(`create-failed-${Date.now()}`, { args, code: created.code, message: created.message, readyMs }); }
    expect(created.ok, `${created.code}: ${created.message ?? created.text}`).toBe(true);
    createdIds.add(created.result!.computerId);
    return { ...created.result!, readyMs };
  };
  const destroy = async (computerId: string) => {
    const destroyed = await call("destroy_computer", { computerId });
    expect(destroyed.ok, `${destroyed.code}: ${destroyed.message ?? destroyed.text}`).toBe(true);
  };
  const run = async (target: Json, script: string, timeoutSeconds = 60): Promise<ToolOutcome & { stdout: string }> => {
    const outcome = await call("run_in_computer", { ...target, timeoutSeconds, argv: ["sh", "-c", script] });
    return { ...outcome, stdout: String(outcome.result?.stdout ?? "") };
  };
  const binds = async (computerId: string) => (JSON.parse((await docker("inspect", `autobyteus-${computerId}`, "--format", "{{json .Mounts}}")).stdout) as Json[])
    .map((m) => ({ type: m.Type as string, name: (m.Name ?? null) as string | null, source: m.Source as string, destination: m.Destination as string, readOnly: !m.RW }))
    .sort((a, b) => a.destination.localeCompare(b.destination));
  const containerId = async (computerId: string) => (await docker("inspect", `autobyteus-${computerId}`, "--format", "{{.Id}}")).stdout.trim();
  const vm = async (script: string) => limactl("shell", "--workdir", "/", "c", "sh", "-c", script);
  /** When a start fails: the machine's logs, the engine's log, its listing and its configuration (paths only, no value). */
  const diagnose = async (label: string) => {
    const tag = label.replace(/\W+/g, "-");
    engine().keepMachineLogs(`diagnose-${tag}`);
    const engineLog = await node.gql("query($id: String!) { extensionLog(id: $id) }", { id: COMPUTER_ENGINE_ID })
      .then((data) => (data.extensionLog as string[]).slice(-80)).catch((error: Error) => [error.message.slice(0, 300)]);
    const listed = await limactl("list", "--json").then((r) => r.stdout.trim()).catch(() => "");
    const yaml = path.join(node.shortDir, "c", "lima.yaml");
    if (EVIDENCE_DIR && fs.existsSync(yaml)) fs.copyFileSync(yaml, path.join(EVIDENCE_DIR, `diagnose-${tag}-lima.yaml`));
    evidence(`diagnose-${tag}`, { engineLog, listed, machineProcesses: machineProcesses(), records: node.recordStates() });
  };
  const keptReady = async (computerId: string, label: string, ms = 600_000) => {
    const progress: Json[] = [];
    let failed: string | null = null;
    await until(async () => {
      const entry = await item(computerId);
      if (entry?.progress) progress.push(entry.progress);
      if (entry?.note?.code === "startFailed") failed = String(entry.note.message);
      return failed !== null || entry?.state === "ready";
    }, label, ms, 500);
    if (failed) {
      await diagnose(label);
      throw new Error(`${label}: ${failed}`);
    }
    return progress;
  };
  const keptStopped = (computerId: string, label: string) => until(async () => (await stateOf(computerId)) === "stopped", label, 120_000, 500);
  /** Opens a tab in the computer's Chromium (its DevTools port inside the computer). */
  const openTab = (computerId: string, url: string) => docker("exec", `autobyteus-${computerId}`, "curl", "-s", "-m", "10", "-X", "PUT", `http://127.0.0.1:9222/json/new?${url}`);
  const loggedIn = async (computerId: string): Promise<boolean> => {
    const before = checks.length;
    await openTab(computerId, `http://host.docker.internal:${sitePort}/check`);
    await until(() => checks.length > before, "the computer's browser asks the test site", 60_000, 500);
    return checks.at(-1)!;
  };
  const engineStopped = () => until(() => machineProcesses().length === 0, "no machine process left", 120_000, 500);
  const addFolder = async (folder: string, name?: string) => rest("POST", "/shared-folders/added", { path: folder, ...(name ? { name } : {}) });
  const access = (name: string, writable: boolean) => rest("PATCH", `/shared-folders/added/${encodeURIComponent(name)}`, { writable });
  const folderView = async () => (await rest("GET", "/shared-folders")).body as Json;
  const waitingOf = async (name: string) => ((await folderView()).added as Json[]).find((entry) => entry.name === name)?.waiting ?? null;
  const mkdir = (folder: string, file?: [string, string]) => {
    fs.mkdirSync(folder, { recursive: true });
    if (file) fs.writeFileSync(path.join(folder, file[0]), file[1]);
    return fs.realpathSync(folder);
  };
  const publish = async (version: string, older: boolean) => {
    const { description, built } = await enginePackage(PACKAGE, version, older ? (source) => olderPins(DOWNLOADS, source) : undefined);
    catalog.publish([catalog.entry(description, built.bytes)]);
    expect((await extensionList(node.url, true)).catalog).toBe("verified");
  };
  const versions = async () => {
    const lima = await limactl("--version");
    const server = await docker("version", "--format", "{{.Server.Version}}");
    const client = await docker("version", "--format", "{{.Client.Version}}");
    return { lima: lima.stdout.trim(), dockerServer: server.stdout.trim(), dockerClient: client.stdout.trim() };
  };
  const keptIdentity = async (id: string) => {
    const image = await docker("inspect", `autobyteus-${id}`, "--format", "{{.Image}}");
    expect(image.code).toBe(0);
    const volumes = (await binds(id)).filter((m) => m.type === "volume").map((m) => m.name).sort();
    const record = node.records().find((r) => r.computerId === id);
    expect(image.stdout.trim()).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(volumes).toContain(`autobyteus-${id}-home`);
    return { image: image.stdout.trim(), volumes, nodeId: record?.node?.nodeId ?? null };
  };
  const installedStamp = () => JSON.parse(fs.readFileSync(path.join(node.extensionFolder, "data", "engine.json"), "utf8")) as Json;

  beforeAll(async () => {
    await catalog.start();
    node = new EngineTestNode("skl", catalog, { AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS: DOWNLOADS, AUTOBYTEUS_COMPUTER_NODE_IMAGE: NODE_IMAGE_1 },
      { evidenceDir: EVIDENCE_DIR, toolNames: TOOLS });
    await node.start();
    expect((await extensionList(node.url)).platform).toBe(ENGINE_TEST_PLATFORM!.id);
    if (LINUX) {
      // The write fixture must be under the synthetic HOME, not a Linux path policy exception.
      volume = mkdir(path.join(node.home, "test disk"));
      evidence("SKL-disk", linuxTestDisk(volume));
    } else {
      // A test disk under /Volumes (AC-001 "on another disk").
      const name = `skl${randomUUID().slice(0, 6)}`;
      volumeImage = path.join(node.fixtures, `${name}.dmg`);
      execFileSync("hdiutil", ["create", "-quiet", "-size", "16m", "-fs", "HFS+", "-volname", name, volumeImage]);
      execFileSync("hdiutil", ["attach", "-quiet", "-nobrowse", volumeImage]);
      volume = path.join("/Volumes", name);
    }
    ({ server: site, port: sitePort } = await loginSite(checks));
  }, 300_000);

  afterAll(async () => {
    // Failsafe, by exact names: this test's computers and their kept volumes, then its machine and both of its folders.
    if (node?.node && machineProcesses().length > 0) {
      for (const id of createdIds) {
        await docker("rm", "-f", "-v", `autobyteus-${id}`);
        for (const part of ["home", "data", "root", "server-packages"]) await docker("volume", "rm", `autobyteus-${id}-${part}`);
      }
    }
    if (node?.node) await node.halt().catch(() => undefined);
    if (node && fs.existsSync(path.join(node.extensionFolder, "data", "lima", "bin", "limactl")) && fs.existsSync(node.shortDir)) {
      await limactl("stop", "--force", "c");
      await limactl("delete", "--force", "c");
    }
    site?.close();
    if (volumeImage && volume && fs.existsSync(volume)) { try { execFileSync("hdiutil", ["detach", "-quiet", "-force", volume]); } catch { /* reported below */ } }
    if (LINUX && volume) fs.rmSync(volume, { recursive: true, force: true });
    if (node) evidence("SKL-cleanup", { machineProcesses: machineProcesses(), volumeLeft: Boolean(volume) && fs.existsSync(volume) });
    if (place.outsideRoot) fs.rmSync(place.outsideRoot, { recursive: true, force: true });
    await removeOwnedTestRuntime(node?.runtimeRoot).catch(() => undefined);
    node?.dispose();
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
  }, 300_000);

  it("SKL-01 (AC-018, AC-002, AC-008, AC-009, AC-016, AC-017, QR-001): the list, AutoByteus-Shared, each refusal and each access rule", async () => {
    expect(fs.existsSync(sharedRoot()), "the test home starts without AutoByteus-Shared").toBe(false);
    const first = await folderView();
    expect(first).toEqual({ sharedRoot: { path: sharedRoot(), writable: false, canBeWritable: true }, added: [], maxAdded: 10 });
    expect(fs.statSync(sharedRoot()).isDirectory()).toBe(true);
    fs.writeFileSync(path.join(sharedRoot(), "kept.txt"), "kept\n");
    await folderView();
    const keptWithFile = fs.readFileSync(path.join(sharedRoot(), "kept.txt"), "utf8") === "kept\n";

    // Places a computer may never see (REQ-002, REQ-004): by path, a link, `..`, a second name, nesting.
    const home = node.home;
    mkdir(path.join(home, ".ssh"), ["id_test", "not a key\n"]);
    fs.symlinkSync(path.join(home, ".ssh"), path.join(home, "keys-link"));
    mkdir(path.join(home, "Library", "Application Support", "x"));
    mkdir(path.join(sharedRoot(), "inside"));
    const secondName = home.startsWith("/private/") ? home.slice("/private".length) : home;
    const refusals: Json[] = [];
    const refused = async (label: string, folder: string, reason: string) => {
      const started = performance.now();
      const answer = await addFolder(folder);
      const ms = Math.round(performance.now() - started);
      refusals.push({ label, status: answer.status, code: answer.body?.code, reason: answer.body?.reason, ms });
      expect(answer.status, `${label}: ${JSON.stringify(answer.body)}`).toBe(400);
      expect(answer.body, label).toMatchObject({ code: "SHARED_FOLDER_REFUSED", reason });
    };
    await refused("the home", home, "home");
    await refused("the home's second name", secondName, "home");
    await refused("~/.ssh", path.join(home, ".ssh"), "credentials");
    await refused("a link to ~/.ssh", path.join(home, "keys-link"), "credentials");
    await refused("~/.ssh by ..", home + "/Library/../.ssh", "credentials");
    await refused(".ssh on the test disk", mkdir(path.join(volume, "copy", ".ssh")), "credentials");
    await refused("20 levels deep", mkdir(path.join(home, ...Array(19).fill("level"), ".ssh")), "credentials");
    await refused("~/.ssh by its second name", path.join(secondName, ".ssh"), "credentials");
    if (!LINUX) await refused("~/.ssh through /System/Volumes/Data", path.join("/System/Volumes/Data", home, ".ssh"), "credentials");
    await refused("in ~/Library", path.join(home, "Library", "Application Support", "x"), "library");
    await refused("the node's data", node.dataRoot, "appData");
    await refused("a folder containing the home", path.dirname(home), "containsHome");
    await refused("/", "/", "containsHome");
    if (!LINUX) {
      // REQ-004's macOS never-list: /System, /dev, /cores, /home, /net and hidden top-level folders (not /private/etc).
      await refused("/System/Library", "/System/Library", "system");
      await refused("/cores", "/cores", "system");
      await refused("/dev", "/dev", "system");
    }
    await refused("in AutoByteus-Shared", path.join(sharedRoot(), "inside"), "insideShared");
    await refused("not there", path.join(home, "missing"), "notAFolder");

    // Folders a user adds: in the home, on another disk, outside the home and other disks (AC-001's /opt is the final Mac run).
    place.alpha = mkdir(path.join(home, "Projects", "alpha"), ["input.txt", "alpha input\n"]);
    mkdir(path.join(place.alpha, "sub"), ["deep.txt", "deep\n"]);
    place.inputs = mkdir(path.join(volume, "inputs"), ["input.txt", "shared from a disk\n"]);
    place.outsideRoot = LINUX ? mkdir(path.join(node.fixtures, "outside-root")) : fs.realpathSync(fs.mkdtempSync("/private/tmp/skl-outside-"));
    place.outside = mkdir(path.join(place.outsideRoot, "outside"), ["input.txt", "outside input\n"]);
    const added: Json = {};
    for (const [name, folder] of [["alpha", place.alpha], ["inputs", place.inputs], ["outside", place.outside]] as const) {
      const answer = await addFolder(folder);
      added[name] = { status: answer.status, body: { ...answer.body, path: shown(String(answer.body?.path)) } };
      expect(answer.status, JSON.stringify(answer.body)).toBe(201);
      expect(answer.body).toMatchObject({ name, path: folder, writable: false, missing: false, waiting: null });
    }
    // "Read, write" (REQ-014): refused outside the home and other disks, in ~/.local and ~/Applications; allowed on a disk.
    const accessRules: Json = {};
    const writableRefused = async (label: string, folder: string) => {
      const answer = await addFolder(folder);
      const set = answer.status === 201 ? await access(answer.body.name, true) : null;
      accessRules[label] = { added: answer.status, canBeWritable: answer.body?.canBeWritable ?? null, setWritable: set?.status ?? null, code: set?.body?.code ?? answer.body?.code ?? null };
      if (answer.status === 201) await rest("DELETE", `/shared-folders/added/${encodeURIComponent(answer.body.name)}`);
      return set;
    };
    const outsideWritable = await access("outside", true);
    accessRules.outside = { status: outsideWritable.status, code: outsideWritable.body?.code };
    await writableRefused("~/.local/t", mkdir(path.join(home, ".local", "t")));
    await writableRefused("~/Applications/t", mkdir(path.join(home, "Applications", "t")));
    const diskWritable = await access("inputs", true);
    accessRules.disk = { status: diskWritable.status, writable: diskWritable.body?.writable };
    // Nesting, a taken name, the limit (REQ-016).
    const nested = { containsAdded: await addFolder(path.join(home, "Projects")), insideAdded: await addFolder(path.join(place.alpha, "sub")),
      nameTaken: await addFolder(mkdir(path.join(home, "Other", "x")), "alpha") };
    const extras: string[] = [];
    for (let i = 0; extras.length + 3 < 10; i += 1) {
      const answer = await addFolder(mkdir(path.join(home, "More", `m${i}`)));
      expect(answer.status, JSON.stringify(answer.body)).toBe(201);
      extras.push(answer.body.name);
    }
    const eleventh = await addFolder(mkdir(path.join(home, "More", "eleventh")));
    // Remove keeps the files (AC-008); a folder deleted on disk is shown missing.
    for (const name of extras) expect((await rest("DELETE", `/shared-folders/added/${encodeURIComponent(name)}`)).status).toBe(204);
    const filesKept = fs.existsSync(path.join(home, "More", "m0"));
    fs.renameSync(place.alpha, `${place.alpha}-away`);
    const missing = ((await folderView()).added as Json[]).find((entry) => entry.name === "alpha")?.missing;
    fs.renameSync(`${place.alpha}-away`, place.alpha);
    const view = await folderView();

    const summary = { sharedRootMade: first.sharedRoot.path === sharedRoot(), keptWithFile, refusals, added, accessRules,
      nested: Object.fromEntries(Object.entries(nested).map(([k, v]) => [k, { status: v.status, code: v.body?.code, reason: v.body?.reason ?? null }])),
      eleventh: { status: eleventh.status, code: eleventh.body?.code, message: eleventh.body?.message }, filesKept, missing,
      list: { sharedRoot: { ...view.sharedRoot, path: shown(view.sharedRoot.path) }, added: (view.added as Json[]).map((e) => ({ ...e, path: shown(e.path) })) } };
    evidence("SKL-01", summary);
    expect(keptWithFile).toBe(true);
    expect(Math.max(...refusals.map((r) => r.ms)), "QR-001 on the route: each refusal answered in under 200 ms").toBeLessThan(200);
    expect(accessRules.outside).toEqual({ status: 400, code: "SHARED_FOLDER_NOT_WRITABLE_HERE" });
    for (const label of ["~/.local/t", "~/Applications/t"]) {
      const rule = accessRules[label];
      // Either refused when added, or added "Read" with "Read, write" refused.
      expect(rule.added === 400 || (rule.canBeWritable === false && rule.setWritable === 400 && rule.code === "SHARED_FOLDER_NOT_WRITABLE_HERE"), `${label}: ${JSON.stringify(rule)}`).toBe(true);
    }
    expect(accessRules.disk).toEqual({ status: 200, writable: true });
    expect(summary.nested.containsAdded).toEqual({ status: 400, code: "SHARED_FOLDER_REFUSED", reason: "containsAdded" });
    expect(summary.nested.insideAdded).toEqual({ status: 400, code: "SHARED_FOLDER_REFUSED", reason: "insideAdded" });
    expect(summary.nested.nameTaken).toMatchObject({ status: 409, code: "SHARED_FOLDER_NAME_TAKEN" });
    expect(summary.eleventh).toMatchObject({ status: 409, code: "SHARED_FOLDER_LIMIT" });
    expect(summary.eleventh.message).toMatch(/10 folders/);
    expect(filesKept).toBe(true);
    expect(missing).toBe(true);
    expect((view.added as Json[]).map((e) => [e.name, e.writable, e.missing])).toEqual([["alpha", false, false], ["inputs", true, false], ["outside", false, false]]);
    expect(node.hostDockerCalls()).toEqual([]);
  }, 300_000);

  it("SKL-02 (AC-027 before, AC-018): Install of the older pins; AutoByteus-Shared deleted while the engine is stopped", async () => {
    await publish("1.0.0", true);
    const seen: string[] = [];
    const begun = await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const installed = await settledExtension(node.url, COMPUTER_ENGINE_ID, 1_500_000, seen);
    const before = await versions().catch(() => null);
    fs.rmSync(sharedRoot(), { recursive: true, force: true });
    evidence("SKL-02", { item: { state: installed.state, ready: installed.ready, message: installed.message, installedVersion: installed.installedVersion },
      progress: seen, limactl: before?.lima, sharedRootDeleted: !fs.existsSync(sharedRoot()), machineProcesses: machineProcesses() });
    expect(installed).toMatchObject({ state: "installed", enabled: true, ready: true, installedVersion: "1.0.0" });
    expect(before?.lima).toMatch(/2\.3\.0/);
    expect(machineProcesses()).toEqual([]);
  }, VM_CASE);

  let first: Json = {};
  let second: Json = {};

  it("SKL-03 (AC-001, AC-003, AC-004, AC-005, AC-010, AC-018; CR-1 pull with progress): two computers, the VM's mounts, access, live files", async () => {
    // The first computer downloads the desktop image: the list shows its progress meanwhile.
    const progress: Json[] = [];
    let watching = true;
    const watcher = (async () => {
      while (watching) {
        const entries = await list().catch(() => [] as Json[]);
        for (const entry of entries) if (entry.progress) progress.push({ ...entry.progress, state: entry.state });
        await wait(500);
      }
    })();
    try {
      first = await create({ sharedFolders: [{ name: "alpha" }, { name: "inputs" }] });
    } finally {
      watching = false;
      await watcher;
    }
    second = await create({ sharedFolders: [{ name: "outside" }, { name: "autobyteus-shared" }] });
    const sharedRootBack = fs.existsSync(sharedRoot()) && fs.existsSync(path.join(sharedRoot(), "kept.txt")) === false;

    const vmMounts = await engine().vmMounts();
    const expectedMounts = [
      { target: `/host/w${sharedRoot()}`, readOnly: false },
      { target: `/host/r${place.alpha}`, readOnly: true },
      { target: `/host/w${place.inputs}`, readOnly: false },
      { target: `/host/r${place.outside}`, readOnly: true },
      { target: `/host/w${computers()}`, readOnly: false },
    ].sort((a, b) => a.target.localeCompare(b.target));
    // The VM's root cannot write a "Read" folder, also after remount,rw (AC-004); nothing else of the Mac is in it (AC-005).
    const rootWrite = await vm(`sudo touch /host/r${place.alpha}/vm-root.txt; echo touch=$?; sudo mount -o remount,rw /host/r${place.alpha}; echo remount=$?; `
      + `sudo touch /host/r${place.alpha}/vm-root.txt; echo touch-after=$?`);
    const visible = await vm(`for p in /Users /Volumes /private /host/r${node.home} /host/r${path.dirname(place.alpha)} /host/w${node.dataRoot} /host/w${path.dirname(node.home)}; do echo "$p: $(ls -A $p 2>&1 | tr '\\n' ' ')"; done`);
    const homeFile = path.join(node.home, "secret-in-home.txt");
    fs.writeFileSync(homeFile, "not shared\n");
    const homeFileSeen = await vm(`find /host -name secret-in-home.txt 2>/dev/null | wc -l`);

    const firstBinds = await binds(first.computerId);
    const secondBinds = await binds(second.computerId);
    const written = await run({ computerId: first.computerId }, `cat ${IN}/alpha/input.txt; touch ${IN}/alpha/x; echo touch=$?; `
      + `echo from-computer > ${IN}/inputs/written.txt; echo write=$?; ls ${IN}`);
    const writtenFile = path.join(place.inputs, "written.txt");
    const ownedByNodeUser = fs.existsSync(writtenFile) && fs.statSync(writtenFile).uid === process.getuid!();
    const secondSees = await run({ computerId: second.computerId }, `cat ${IN}/outside/input.txt; ls ${IN}; touch ${IN}/autobyteus-shared/y; echo touch=$?`);

    // AC-010: a file added and one changed on the Mac, seen inside within 5 s.
    const changedAt = Date.now();
    fs.writeFileSync(path.join(place.alpha, "added-live.txt"), "added live\n");
    fs.writeFileSync(path.join(place.alpha, "input.txt"), "alpha changed\n");
    let liveMs: number | null = null;
    while (Date.now() - changedAt < 15_000) {
      const seen = await docker("exec", `autobyteus-${first.computerId}`, "sh", "-c", `cat ${IN}/alpha/added-live.txt ${IN}/alpha/input.txt 2>/dev/null`);
      if (seen.stdout.includes("added live") && seen.stdout.includes("alpha changed")) { liveMs = Date.now() - changedAt; break; }
      await wait(250);
    }
    fs.rmSync(homeFile);

    const bindsShown = (entries: Json[]) => entries.filter((m) => m.type === "bind").map((m) => ({ source: shown(m.source), destination: m.destination, readOnly: m.readOnly }));
    const summary = { firstReadyMs: first.readyMs, secondReadyMs: second.readyMs, results: [first, second].map((c) => c.sharedFolders),
      progress: progress.filter((p, i) => i === 0 || JSON.stringify(p) !== JSON.stringify(progress[i - 1])).slice(0, 40),
      sharedRootMadeAgain: sharedRootBack, vmMounts: vmMounts.map((m) => ({ ...m, target: shown(m.target) })),
      rootWrite: rootWrite.stdout.trim(), rootFileOnMac: fs.existsSync(path.join(place.alpha, "vm-root.txt")),
      visible: shown(visible.stdout.trim()), homeFileSeenInVm: homeFileSeen.stdout.trim(),
      firstBinds: bindsShown(firstBinds), secondBinds: bindsShown(secondBinds), written: written.stdout, ownedByNodeUser,
      secondSees: secondSees.stdout, liveMs, hostDockerCalls: node.hostDockerCalls() };
    evidence("SKL-03", summary);
    expect(progress.length, "the list showed the image download's progress").toBeGreaterThan(0);
    expect(progress.some((p) => p.what === "desktop" && p.totalBytes > 0 && p.doneBytes > 0)).toBe(true);
    expect(sharedRootBack, "AutoByteus-Shared is made again at the engine's start").toBe(true);
    expect(vmMounts).toEqual(LINUX ? expectedMounts.map((m) => ({ ...m, source: m.target.slice("/host/r".length) })) : expectedMounts);
    expect(rootWrite.stdout).toMatch(/touch=1/);
    expect(rootWrite.stdout).toMatch(/touch-after=1/);
    expect(summary.rootFileOnMac).toBe(false);
    expect(visible.stdout).toMatch(/\/Users: ls: cannot access/);
    expect(visible.stdout).toMatch(/\/Volumes: ls: cannot access/);
    expect(visible.stdout).toMatch(/\/private: ls: cannot access/);
    expect(visible.stdout).toContain(`/host/r${node.home}: Projects \n`);
    expect(visible.stdout).toContain(`/host/r${path.dirname(place.alpha)}: alpha \n`);
    expect(visible.stdout).toContain(`/host/w${node.dataRoot}: computers \n`);
    expect(homeFileSeen.stdout.trim()).toBe("0");
    expect(bindsShown(firstBinds)).toEqual([
      { source: `/host/r<home>/Projects/alpha`, destination: `${IN}/alpha`, readOnly: true },
      { source: `/host/w<disk>/inputs`, destination: `${IN}/inputs`, readOnly: false },
      { source: `/host/w<data>/computers/${first.computerId}/workspace`, destination: "/home/autobyteus/workspace", readOnly: false },
    ]);
    expect(bindsShown(secondBinds)).toEqual([
      { source: `/host/w<home>/AutoByteus-Shared`, destination: `${IN}/autobyteus-shared`, readOnly: true },
      { source: `/host/r<outside>/outside`, destination: `${IN}/outside`, readOnly: true },
      { source: `/host/w<data>/computers/${second.computerId}/workspace`, destination: "/home/autobyteus/workspace", readOnly: false },
    ]);
    expect(written.stdout).toMatch(/alpha input\ntouch=1\nwrite=0\nalpha\ninputs\n/);
    expect(ownedByNodeUser).toBe(true);
    expect(secondSees.stdout).toMatch(/outside input\nautobyteus-shared\noutside\ntouch=1/);
    expect(liveMs, "AC-010: visible within 5 s").not.toBeNull();
    expect(liveMs!).toBeLessThanOrEqual(5_000);
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("SKL-04 (AC-011 on the real VM, AC-015): names and paths, the refusals an agent gets, folders made in AutoByteus-Shared", async () => {
    const steps: Json = {};
    const sub = await create({ sharedFolders: [{ path: path.join(place.alpha, "sub"), name: "sub" }] });
    steps.pathInside = { ok: true, sharedFolders: sub.sharedFolders, sees: (await run({ computerId: sub.computerId }, `cat ${IN}/sub/deep.txt`)).stdout };
    await destroy(sub.computerId);
    const refusal = async (label: string, args: Json) => {
      const outcome = await call("create_computer", args);
      steps[label] = { ok: outcome.ok, code: outcome.code, message: outcome.message && shown(outcome.message) };
      if (outcome.ok) createdIds.add(outcome.result!.computerId);
      return outcome;
    };
    const unlisted = mkdir(path.join(node.home, "Unlisted"));
    await refusal("pathOutsideList", { sharedFolders: [{ path: unlisted, name: "unlisted" }] });
    await refusal("unknownName", { sharedFolders: [{ name: "invoices" }] });
    mkdir(path.join(sharedRoot(), "alpha"));
    await refusal("ambiguous", { sharedFolders: [{ name: "alpha" }] });
    fs.rmSync(path.join(sharedRoot(), "alpha"), { recursive: true });
    const beta = mkdir(path.join(node.home, "beta"));
    const betaAdded = await addFolder(beta);
    fs.rmSync(beta, { recursive: true });
    fs.symlinkSync(path.join(node.home, ".ssh"), beta);
    await refusal("listedReplacedByLink", { sharedFolders: [{ name: "beta" }] });
    fs.rmSync(beta);
    expect((await rest("DELETE", "/shared-folders/added/beta")).status).toBe(204);

    // AC-015: folders made in AutoByteus-Shared ("Read, write") are in a new computer at once; nothing else changes.
    const before = { first: await containerId(first.computerId), second: await containerId(second.computerId), secondBinds: await binds(second.computerId) };
    mkdir(path.join(sharedRoot(), "Invoices"), ["march.txt", "invoice\n"]);
    mkdir(path.join(sharedRoot(), "Other"));
    const rootWritable = await rest("PUT", "/shared-folders/autobyteus-shared", { writable: true });
    const third = await create({ sharedFolders: [{ name: "Invoices" }, { name: "Other" }] });
    const thirdWrites = await run({ computerId: third.computerId }, `cat ${IN}/invoices/march.txt; echo new > ${IN}/invoices/april.txt; echo w1=$?; echo o > ${IN}/other/o.txt; echo w2=$?`);
    const after = { first: await containerId(first.computerId), second: await containerId(second.computerId), secondBinds: await binds(second.computerId) };
    const view = await folderView();
    await destroy(third.computerId);
    expect((await rest("PUT", "/shared-folders/autobyteus-shared", { writable: false })).status).toBe(200);
    const waitingAny = (view.added as Json[]).some((entry) => entry.waiting !== null);
    evidence("SKL-04", { steps, betaAdded: betaAdded.status, rootWritable: rootWritable.body, third: { readyMs: third.readyMs, sharedFolders: third.sharedFolders },
      thirdWrites: thirdWrites.stdout, macFiles: ["invoices", "other"].map((n) => fs.readdirSync(path.join(sharedRoot(), n === "invoices" ? "Invoices" : "Other")).sort()),
      runningUnchanged: before.first === after.first && before.second === after.second && JSON.stringify(before.secondBinds) === JSON.stringify(after.secondBinds),
      waitingAny, recordStates: node.recordStates() });
    expect(steps.pathInside.sees).toBe("deep\n");
    expect(steps.pathInside.sharedFolders).toEqual([{ name: "sub", pathInComputer: `${IN}/sub`, access: "read" }]);
    for (const label of ["pathOutsideList", "unknownName"]) {
      expect(steps[label].code, label).toBe("COMPUTER_SHARED_FOLDER_NOT_LISTED");
      expect(steps[label].message, label).toMatch(/Ask the user to add it in Settings → Extensions → Computer Engine → Shared folders/);
    }
    expect(steps.pathOutsideList.message).toContain("<home>/Unlisted");
    expect(steps.unknownName.message).toContain("'invoices'");
    expect(steps.ambiguous.code).toBe("COMPUTER_SHARED_FOLDER_AMBIGUOUS");
    expect(steps.listedReplacedByLink.code).toBe("COMPUTER_SHARED_FOLDER_INVALID");
    expect(betaAdded.status).toBe(201);
    expect(rootWritable.body).toMatchObject({ writable: true });
    expect(third.sharedFolders).toEqual([{ name: "invoices", pathInComputer: `${IN}/invoices`, access: "read, write" },
      { name: "other", pathInComputer: `${IN}/other`, access: "read, write" }]);
    expect(thirdWrites.stdout).toBe("invoice\nw1=0\nw2=0\n");
    expect(fs.readFileSync(path.join(sharedRoot(), "Invoices", "april.txt"), "utf8")).toBe("new\n");
    expect(before).toEqual(after);
    expect(waitingAny).toBe(false);
  }, VM_CASE);

  it("SKL-05 (AC-006, AC-014, QR-003): a folder added while computers run waits; the last close or Restart now applies it", async () => {
    const steps: Json = {};
    place.late = mkdir(path.join(node.home, "Docs", "late"), ["late.txt", "late\n"]);
    expect((await addFolder(place.late)).status).toBe(201);
    steps.waitingWhileRunning = await waitingOf("late");
    const pending = await call("create_computer", { sharedFolders: [{ name: "late" }] });
    steps.pending = { code: pending.code, message: pending.message };
    // "Later": the agent gets PENDING until the last computer closes; then it works, without a question.
    await destroy(second.computerId);
    steps.pendingWithOneLeft = (await call("create_computer", { sharedFolders: [{ name: "late" }] })).code;
    await destroy(first.computerId);
    await engineStopped();
    steps.waitingWhenStopped = await waitingOf("late");
    const fourth = await create({ sharedFolders: [{ name: "late" }] });
    steps.afterLastClose = { readyMs: fourth.readyMs, sees: (await run({ computerId: fourth.computerId }, `cat ${IN}/late/late.txt`)).stdout };

    // "Read, write" waits for the restart; Restart now closes the running computer and stops the engine.
    expect((await access("late", true)).status).toBe(200);
    steps.waitingAccess = await waitingOf("late");
    steps.pendingAccess = (await call("create_computer", { sharedFolders: [{ name: "late" }] })).code;
    const restartAt = Date.now();
    const restarted = await rest("POST", "/computer-engine/restart");
    const restartAnsweredMs = Date.now() - restartAt;
    await engineStopped();
    const restartMs = Date.now() - restartAt;
    steps.restart = { status: restarted.status, answeredMs: restartAnsweredMs, engineStoppedMs: restartMs, records: node.records().length };
    createdIds.delete(fourth.computerId);
    const fifth = await create({ sharedFolders: [{ name: "late" }] });
    const writes = await run({ computerId: fifth.computerId }, `cd ${IN}/late && echo one > rw.txt && echo two >> rw.txt && cat rw.txt && rm rw.txt && echo deleted=$? && echo made > made.txt`);
    steps.readWrite = { readyMs: fifth.readyMs, writes: writes.stdout, onHost: fs.readdirSync(place.late).sort() };
    // Back to "Read", applied: the next computer cannot write.
    expect((await access("late", false)).status).toBe(200);
    expect((await rest("POST", "/computer-engine/restart")).status).toBe(204);
    await engineStopped();
    createdIds.delete(fifth.computerId);
    const sixth = await create({ sharedFolders: [{ name: "late" }] });
    steps.backToRead = (await run({ computerId: sixth.computerId }, `touch ${IN}/late/no.txt; echo touch=$?`)).stdout;
    await destroy(sixth.computerId);
    await engineStopped();
    evidence("SKL-05", steps);
    expect(steps.waitingWhileRunning).toBe("add");
    expect(steps.pending.code).toBe("COMPUTER_SHARED_FOLDER_PENDING");
    expect(steps.pending.message).toMatch(/usable after the Computer Engine restarts/);
    expect(steps.pendingWithOneLeft).toBe("COMPUTER_SHARED_FOLDER_PENDING");
    expect(steps.waitingWhenStopped).toBeNull();
    expect(steps.afterLastClose.sees).toBe("late\n");
    expect(steps.waitingAccess).toBe("access");
    expect(steps.pendingAccess).toBe("COMPUTER_SHARED_FOLDER_PENDING");
    expect(steps.restart).toMatchObject({ status: 204, records: 0 });
    expect(restartMs, "QR-003: Restart now within the engine's stop (≈ 12 s) plus 10 s").toBeLessThanOrEqual(22_000);
    expect(steps.readWrite.writes).toBe("one\ntwo\ndeleted=0\n");
    expect(steps.readWrite.onHost).toEqual(["late.txt", "made.txt"]);
    expect(steps.backToRead).toBe("touch=1\n");
    expect(fs.existsSync(path.join(place.late, "no.txt"))).toBe(false);
  }, VM_CASE);

  it("SKL-06 (AC-019, AC-024, AC-020): a kept computer and a temporary one in the list; Close; a login and a file; Stop and Start", async () => {
    const created = await rest("POST", "/computers", { name: "Research", kind: "plain", folders: ["alpha"] });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    research = created.body.computerId;
    createdIds.add(research);
    await keptReady(research, "Research starts");
    const temporary = await create({ sharedFolders: [{ name: "outside" }] });
    const listed = await list();
    const view = (entry: Json) => ({ kind: entry.kind, owner: entry.owner.kind === "user" ? entry.owner : { kind: entry.owner.kind, runId: entry.owner.runId === node.evaluator },
      folders: entry.folders, appliedFolders: entry.appliedFolders, state: entry.state });
    const listedViews = listed.map(view);
    const closed = await rest("POST", `/computers/${temporary.computerId}/close`);
    await until(async () => (await item(temporary.computerId)) === null, "the temporary computer is removed", 60_000, 500);
    createdIds.delete(temporary.computerId);
    // A login on the test site and a file in its home; its system layer gets a marker (kept by `docker start`).
    await openTab(research, `http://host.docker.internal:${sitePort}/login`);
    const home = await docker("exec", "-u", DESKTOP_USER, `autobyteus-${research}`, "sh", "-c", "echo kept-file > \"$HOME/notes.txt\"; echo $HOME");
    await docker("exec", "-u", "0", `autobyteus-${research}`, "sh", "-c", "echo system > /etc/skl-system-marker");
    await wait(35_000); // Chromium writes its cookies to disk about 30 s after they change
    const loggedBefore = await loggedIn(research);
    const idBefore = await containerId(research);
    const stopped = await rest("POST", `/computers/${research}/stop`);
    const stateAfterStop = await stateOf(research);
    const startedAt = Date.now();
    const startAnswer = await rest("POST", `/computers/${research}/start`);
    await keptReady(research, "Research starts again");
    const startMs = Date.now() - startedAt;
    const after = {
      sameContainer: (await containerId(research)) === idBefore,
      systemMarker: (await docker("exec", `autobyteus-${research}`, "cat", "/etc/skl-system-marker")).stdout,
      file: (await docker("exec", "-u", DESKTOP_USER, `autobyteus-${research}`, "sh", "-c", "cat \"$HOME/notes.txt\"")).stdout,
      loggedIn: await loggedIn(research),
    };
    const mounts = await binds(research);
    evidence("SKL-06", { listed: listedViews, closed: closed.status, home: home.stdout.trim(), loggedBefore, stopped: stopped.status, stateAfterStop,
      startAnswer: { status: startAnswer.status, state: startAnswer.body?.state }, startMs, after,
      mounts: mounts.map((m) => ({ type: m.type, name: m.name, source: shown(m.source), destination: m.destination, readOnly: m.readOnly })) });
    expect(listedViews).toEqual([
      { kind: "plain", owner: { kind: "user", name: "Research" }, folders: ["alpha"], appliedFolders: ["alpha"], state: "ready" },
      { kind: "plain", owner: { kind: "run", runId: true }, folders: ["outside"], appliedFolders: ["outside"], state: "ready" },
    ]);
    expect(closed.status).toBe(204);
    expect(home.stdout.trim()).toBe("/home/vncuser");
    expect(loggedBefore).toBe(true);
    expect(stopped.status).toBe(200);
    expect(stateAfterStop).toBe("stopped");
    expect(startAnswer.body?.state).toBe("starting");
    expect(after).toEqual({ sameContainer: true, systemMarker: "system\n", file: "kept-file\n", loggedIn: true });
    expect(mounts.filter((m) => m.type === "volume").map((m) => [m.name, m.destination])).toEqual([[`autobyteus-${research}-home`, "/home/vncuser"]]);
  }, VM_CASE);

  it("SKL-07 (AC-020, AC-025): Restart now keeps Research; a file written just before AutoByteus quits; it starts again with both", async () => {
    const restarted = await rest("POST", "/computer-engine/restart");
    await engineStopped();
    const afterRestart = await stateOf(research);
    await rest("POST", `/computers/${research}/start`);
    await keptReady(research, "Research starts after the engine's restart");
    const idBefore = await containerId(research);
    await docker("exec", "-u", DESKTOP_USER, `autobyteus-${research}`, "sh", "-c", "echo just-written > \"$HOME/just-written.txt\"");
    const halted = await node.halt("SIGTERM");
    const processesAfterQuit = machineProcesses();
    await node.start();
    const listedAtStart = await stateOf(research);
    await rest("POST", `/computers/${research}/start`);
    await keptReady(research, "Research starts after AutoByteus starts");
    const after = {
      sameContainer: (await containerId(research)) === idBefore,
      files: (await docker("exec", "-u", DESKTOP_USER, `autobyteus-${research}`, "sh", "-c", "cat \"$HOME/notes.txt\" \"$HOME/just-written.txt\"")).stdout,
      loggedIn: await loggedIn(research),
    };
    evidence("SKL-07", { restart: restarted.status, afterRestart, halted, processesAfterQuit, listedAtStart, after });
    expect(restarted.status).toBe(204);
    expect(afterRestart).toBe("stopped");
    expect(halted).toMatchObject({ signal: "SIGTERM", exitCode: 0 });
    expect(halted.tookMs, "AC-025: AutoByteus quits within its bound").toBeLessThanOrEqual(15_000);
    expect(processesAfterQuit).toEqual([]);
    expect(listedAtStart).toBe("stopped");
    expect(after).toEqual({ sameContainer: true, files: "kept-file\njust-written\n", loggedIn: true });
  }, VM_CASE);

  it("SKL-08 (AC-021): Research's folders change; at its next start it is rebuilt with them, its home kept, its system layer not", async () => {
    const idBefore = await containerId(research);
    const edited = await rest("PATCH", `/computers/${research}`, { folders: ["alpha", "inputs"] });
    const alphaWritable = await access("alpha", true);
    const stillRunning = await stateOf(research);
    expect((await rest("POST", "/computer-engine/restart")).status).toBe(204);
    await engineStopped();
    await rest("POST", `/computers/${research}/start`);
    await keptReady(research, "Research starts with its new folders");
    const entry = await item(research);
    const mounts = await binds(research);
    const after = {
      rebuilt: (await containerId(research)) !== idBefore,
      systemMarker: (await docker("exec", `autobyteus-${research}`, "sh", "-c", "cat /etc/skl-system-marker 2>/dev/null || echo gone")).stdout,
      files: (await docker("exec", "-u", DESKTOP_USER, `autobyteus-${research}`, "sh", "-c", "cat \"$HOME/notes.txt\" \"$HOME/just-written.txt\"")).stdout,
      loggedIn: await loggedIn(research),
      writesAlpha: (await docker("exec", `autobyteus-${research}`, "sh", "-c", `echo r > ${IN}/alpha/from-research.txt; echo w=$?`)).stdout,
    };
    evidence("SKL-08", { edited: { status: edited.status, folders: edited.body?.folders }, alphaWritable: alphaWritable.status, stillRunning,
      listed: { folders: entry?.folders, appliedFolders: entry?.appliedFolders }, after,
      mounts: mounts.map((m) => ({ type: m.type, name: m.name, source: shown(m.source), destination: m.destination, readOnly: m.readOnly })) });
    expect(edited.status).toBe(200);
    expect(stillRunning).toBe("ready");
    expect(entry).toMatchObject({ folders: ["alpha", "inputs"], appliedFolders: ["alpha", "inputs"] });
    expect(mounts.filter((m) => m.type === "bind").map((m) => [shown(m.source), m.destination, m.readOnly])).toEqual([
      ["/host/w<home>/Projects/alpha", `${IN}/alpha`, false],
      ["/host/w<disk>/inputs", `${IN}/inputs`, false],
      [`/host/w<data>/computers/${research}/workspace`, "/home/autobyteus/workspace", false],
    ]);
    expect(after).toEqual({ rebuilt: true, systemMarker: "gone\n", files: "kept-file\njust-written\n", loggedIn: true, writesAlpha: "w=0\n" });
    expect(fs.readFileSync(path.join(place.alpha, "from-research.txt"), "utf8")).toBe("r\n");
  }, VM_CASE);

  it("SKL-09 (AC-023): the agent lists Research, runs a command in it by name (it starts), and cannot destroy it", async () => {
    expect((await rest("POST", `/computers/${research}/stop`)).status).toBe(200);
    const listed = await call("list_computers", {});
    const ranAt = Date.now();
    const ran = await run({ computerName: "Research" }, "cat /home/vncuser/notes.txt", 120);
    const ranMs = Date.now() - ranAt;
    const destroyed = await call("destroy_computer", { computerId: research });
    evidence("SKL-09", { listed: listed.result, ran: { ok: ran.ok, stdout: ran.stdout, code: ran.code, ms: ranMs }, state: await stateOf(research),
      destroyed: { code: destroyed.code, message: destroyed.message } });
    expect(listed.ok, listed.text).toBe(true);
    expect(listed.result!.computers).toEqual([{ computerId: research, name: "Research", kind: "plain", state: "stopped", temporary: false, folders: ["alpha", "inputs"] }]);
    expect(ran.stdout).toBe("kept-file\n");
    expect(await stateOf(research)).toBe("ready");
    expect(destroyed.code).toBe("COMPUTER_NOT_YOURS");
  }, VM_CASE);

  it("SKL-10 (AC-026, REQ-025, CR-1): a kept computer With AutoByteus, its access code, a new release, an unknown image", async () => {
    // The two node images, loaded into the engine (`docker save` archive), then a kept computer from the first.
    const load = await new Promise<{ code: number | null; out: string }>((resolve) => {
      const { dockerCommand, dockerHost, dockerConfig } = engine().endpoint();
      const child = spawn(dockerCommand, ["load", "-q", "-i", NODE_IMAGES], { env: { PATH: process.env.PATH ?? "/usr/bin:/bin", DOCKER_HOST: dockerHost, DOCKER_CONFIG: dockerConfig } });
      let out = "";
      child.stdout.on("data", (c) => { out += c; });
      child.stderr.on("data", (c) => { out += c; });
      child.on("close", (code) => resolve({ code, out }));
    });
    expect(load.code, load.out).toBe(0);
    const created = await rest("POST", "/computers", { name: "Lab", kind: "autobyteus", folders: [] });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    lab = created.body.computerId;
    createdIds.add(lab);
    await keptReady(lab, "Lab starts", 900_000);
    const labEntry = await item(lab);
    // The access code: its node at 127.0.0.1:<port>, exchanged once for a credential that reads that node.
    const code = await rest("POST", `/computers/${lab}/access-code`);
    const fields = JSON.parse(Buffer.from(String(code.body?.accessCode).slice("abps_".length), "base64url").toString("utf8")) as Json;
    const exchange = (setupCode: string) => fetch(`http://${fields.address}/rest/node-access/setup-exchanges`, { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ setupCode, desktopName: "autobyteus-808 test" }) });
    const exchanged = await exchange(fields.setupCode);
    const issued = await exchanged.json() as Json;
    const secondExchange = (await exchange(fields.setupCode)).status;
    const credential = String(issued.credential ?? "");
    fields.setupCode = "";
    const labGql = async (query: string, variables: Json = {}) => (await (await fetch(`http://${fields.address}/graphql`, { method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${credential}` }, body: JSON.stringify({ query, variables }) })).json()) as Json;
    const agentName = `lab-agent-${randomUUID().slice(0, 6)}`;
    const defined = await labGql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }", {
      input: { name: agentName, role: "assistant", description: "kept in the computer", instructions: "Answer briefly.", category: "test", toolNames: [], skillNames: [] } });
    await docker("exec", `autobyteus-${lab}`, "sh", "-c", "echo lab-data > \"$HOME/lab.txt\"");
    const release1 = (await docker("exec", `autobyteus-${lab}`, "cat", "/opt/autobyteus/server-package/dist/release-identity.json")).stdout;
    const idBefore = await containerId(lab);

    // The node's release changes: Lab is listed with it, and rebuilt at its next start.
    await node.halt("SIGTERM");
    await node.start({ AUTOBYTEUS_COMPUTER_NODE_IMAGE: NODE_IMAGE_2 });
    const listedNew = await item(lab);
    await rest("POST", `/computers/${lab}/start`);
    const progress = await keptReady(lab, "Lab starts on the new release", 900_000);
    const after = await item(lab);
    // DS-008: a rebuilt, already paired node is `ready` once its desktop answers; its node may still be starting.
    const readyAt = Date.now();
    await until(async () => { try { return Boolean((await labGql("{ __typename }")).data); } catch { return false; } },
      "Lab's node answers after its rebuild", 300_000, 500);
    const nodeAnsweredMsAfterReady = Date.now() - readyAt;
    const release2 = (await docker("exec", `autobyteus-${lab}`, "cat", "/opt/autobyteus/server-package/dist/release-identity.json")).stdout;
    const definitions = await labGql("{ agentDefinitions { name } }");
    const afterRebuild = {
      rebuilt: (await containerId(lab)) !== idBefore,
      image: (await docker("inspect", `autobyteus-${lab}`, "--format", "{{.Config.Image}}")).stdout.trim(),
      data: (await docker("exec", `autobyteus-${lab}`, "sh", "-c", "cat \"$HOME/lab.txt\" 2>/dev/null || echo none")).stdout,
      agentKept: Boolean((definitions.data?.agentDefinitions as Json[] | undefined)?.some((d) => d.name === agentName)),
      sameNodeId: after?.nodeId === labEntry?.nodeId, sameAddress: after?.nodeAddress === labEntry?.nodeAddress,
    };
    // A node image that does not exist: an agent's computer With AutoByteus is refused with COMPUTER_IMAGE_UNKNOWN.
    await node.halt("SIGTERM");
    await node.start({ AUTOBYTEUS_COMPUTER_NODE_IMAGE: UNKNOWN_IMAGE });
    // An agent package (a folder with one agent), as an agent gives it; the image is refused at its download.
    const packageDir = path.join(node.fixtures, "lab-package");
    const agentDir = path.join(packageDir, "agents", "lab-worker");
    fs.mkdirSync(agentDir, { recursive: true });
    fs.writeFileSync(path.join(agentDir, "agent.md"), "---\nname: Lab Worker\ndescription: Does one small task.\ncategory: test\nrole: worker\n---\n\nDo the task.\n");
    fs.writeFileSync(path.join(agentDir, "agent-config.json"), JSON.stringify({ toolNames: [], skillNames: [], defaultLaunchConfig: null }));
    const unknown = await call("create_computer", { autobyteus: { agentPackages: [packageDir] } });
    const recordsAfterUnknown = node.records().filter((r) => r.owner?.kind === "run").length;
    await node.halt("SIGTERM");
    await node.start({ AUTOBYTEUS_COMPUTER_NODE_IMAGE: NODE_IMAGE_2 });
    evidence("SKL-10", { loaded: load.out.trim().split("\n"), kind: labEntry?.kind, nodeId: Boolean(labEntry?.nodeId), nodeAddress: labEntry?.nodeAddress,
      accessCode: { status: code.status, prefix: String(code.body?.accessCode).slice(0, 5), address: fields.address, nodeIdMatches: fields.nodeId === labEntry?.nodeId },
      exchange: { status: exchanged.status, credentialIssued: credential.length > 0, secondExchange }, agentDefined: Boolean(defined.data?.createAgentDefinition?.id),
      release1, listedNewRelease: listedNew?.newRelease, progress: progress.slice(0, 20), nodeAnsweredMsAfterReady, release2, afterRebuild,
      unknown: { ok: unknown.ok, code: unknown.code, message: unknown.message }, recordsAfterUnknown });
    expect(labEntry).toMatchObject({ kind: "autobyteus", state: "ready", nodeAddress: expect.stringMatching(/^127\.0\.0\.1:\d+$/) });
    expect(labEntry?.nodeId).toMatch(/^srv_/);
    expect(code.status).toBe(200);
    expect(String(code.body?.accessCode)).toMatch(/^abps_/);
    expect(fields.address).toBe(labEntry?.nodeAddress);
    expect(fields.nodeId).toBe(labEntry?.nodeId);
    expect(exchanged.status).toBe(201);
    expect(credential.length).toBeGreaterThan(0);
    expect(secondExchange).toBeGreaterThanOrEqual(400);
    expect(defined.data?.createAgentDefinition?.id).toBeTruthy();
    expect(JSON.parse(release1).version).toBe(NODE_IMAGE_1.split(":").at(-1));
    expect(listedNew?.newRelease).toBe(NODE_IMAGE_2.split(":").at(-1));
    expect(JSON.parse(release2).version).toBe(NODE_IMAGE_2.split(":").at(-1));
    expect(afterRebuild).toEqual({ rebuilt: true, image: NODE_IMAGE_2, data: "lab-data\n", agentKept: true, sameNodeId: true, sameAddress: true });
    expect(unknown.code).toBe("COMPUTER_IMAGE_UNKNOWN");
    expect(recordsAfterUnknown).toBe(0);
  }, VM_CASE);

  it("SKL-11 (AC-027): Update to the current pins keeps the machine; Lima and Docker report the new versions; Research comes back", async () => {
    // The machine's disk: the largest file in its folder (Lima names it by version); its inode and birth time must stay.
    const machineFolder = path.join(node.shortDir, "c");
    const machineFiles = fs.readdirSync(machineFolder).filter((name) => fs.statSync(path.join(machineFolder, name)).isFile())
      .map((name) => ({ name, size: fs.statSync(path.join(machineFolder, name)).size })).sort((a, b) => b.size - a.size);
    const disk = path.join(machineFolder, machineFiles[0]!.name);
    // Research running: the engine answers its versions, and the Update stops a running kept computer and keeps it.
    await rest("POST", `/computers/${research}/start`);
    await keptReady(research, "Research runs before the Update");
    const before = { versions: await versions(), disk: machineFiles[0], diskInode: fs.statSync(disk).ino, diskBirth: fs.statSync(disk).birthtimeMs,
      plain: await keptIdentity(research), paired: await keptIdentity(lab), stamp: installedStamp(),
      researchBefore: await stateOf(research) };
    expect(before.versions).toMatchObject({ dockerClient: "29.10.1", dockerServer: "29.10.1" });
    expect(before.paired.nodeId).toMatch(/^srv_/);
    await publish("1.0.1", false);
    const offered = await extensionItem(node.url, COMPUTER_ENGINE_ID);
    const seen: string[] = [];
    const begun = await extensionMutation(node.url, "updateExtension", COMPUTER_ENGINE_ID);
    expect(begun.errors ?? []).toEqual([]);
    const updated = await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000, seen);
    const log = (await node.gql("query($id: String!) { extensionLog(id: $id) }", { id: COMPUTER_ENGINE_ID })).extensionLog as string[];
    const states = { research: await stateOf(research), lab: await stateOf(lab) };
    await rest("POST", `/computers/${research}/start`);
    await keptReady(research, "Research starts after the Update");
    await rest("POST", `/computers/${lab}/start`);
    await keptReady(lab, "Lab starts after the Update");
    const after = { versions: await versions(), diskInode: fs.statSync(disk).ino, diskBirth: fs.statSync(disk).birthtimeMs,
      plain: await keptIdentity(research), paired: await keptIdentity(lab), stamp: installedStamp() };
    const back = {
      lab: (await docker("exec", `autobyteus-${lab}`, "sh", "-c", 'cat "$HOME/lab.txt"')).stdout,
      files: (await docker("exec", "-u", DESKTOP_USER, `autobyteus-${research}`, "sh", "-c", "cat \"$HOME/notes.txt\" \"$HOME/just-written.txt\"")).stdout,
      loggedIn: await loggedIn(research),
    };
    evidence("SKL-11", { offered: { update: offered?.update, catalogVersion: offered?.catalogVersion }, progress: seen,
      item: { state: updated.state, installedVersion: updated.installedVersion, ready: updated.ready, message: updated.message },
      log: log.filter((line) => /update|kept|Lima|Docker/i.test(line)).slice(-20), states, before, after, back });
    expect(updated).toMatchObject({ state: "installed", installedVersion: "1.0.1", ready: true });
    expect(states).toEqual({ research: "stopped", lab: "stopped" });
    expect(before.versions.lima).toMatch(/2\.3\.0/);
    expect(before.versions.dockerServer).toBe("29.10.1");
    expect(after.versions.lima).toMatch(/2\.3\.1/);
    expect(after.versions).toMatchObject({ dockerServer: "29.10.2", dockerClient: "29.10.2" });
    expect(after.stamp.image).toEqual(before.stamp.image);
    for (const role of ["lima", "cli", "engine"]) {
      expect(after.stamp.pins[role]).toMatch(/^[a-f0-9]{64}$/);
      expect(after.stamp.pins[role]).not.toBe(before.stamp.pins[role]);
    }
    expect(after.plain).toEqual(before.plain);
    expect(after.paired).toEqual(before.paired);
    expect({ inode: after.diskInode, birth: after.diskBirth }).toEqual({ inode: before.diskInode, birth: before.diskBirth });
    expect(back).toEqual({ files: "kept-file\njust-written\n", lab: "lab-data\n", loggedIn: true });
  }, VM_CASE);

  it("SKL-12 (DS-011, DS-016b): Delete removes a kept computer and its volumes; Remove of the engine forgets the kept computers", async () => {
    const volumesOf = async (computerId: string) => (await docker("volume", "ls", "--format", "{{.Name}}")).stdout.split("\n").filter((name) => name.startsWith(`autobyteus-${computerId}-`)).sort();
    const labVolumes = await volumesOf(lab);
    const deleted = await rest("DELETE", `/computers/${lab}`);
    const labLeft = { container: (await docker("inspect", `autobyteus-${lab}`)).code === 0, volumes: await volumesOf(lab), listed: (await item(lab)) !== null };
    createdIds.delete(lab);
    const removed = await extensionMutation(node.url, "removeExtension", COMPUTER_ENGINE_ID);
    await until(async () => (await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state === "notInstalled", "the engine is removed", 300_000);
    await engineStopped();
    // DS-016b: the node forgets the kept computers once Remove has succeeded, without holding Remove's answer for it.
    const waitedFrom = Date.now();
    await until(() => node.recordStates().length === 0, "the kept computers are forgotten after Remove", 30_000, 50).catch(() => undefined);
    const forgottenWaitMs = Date.now() - waitedFrom;
    const left = { records: node.recordStates(), listed: (await list()).length, machineFolder: fs.existsSync(node.shortDir), extensionFolder: fs.existsSync(node.extensionFolder),
      workspaceKept: fs.existsSync(path.join(node.dataRoot, "computers", research, "workspace")) };
    createdIds.delete(research);
    evidence("SKL-12", { labVolumes, deleted: deleted.status, labLeft, removed: { errors: removed.errors ?? [] }, left, forgottenWaitMs, hostDockerCalls: node.hostDockerCalls() });
    expect(labVolumes).toEqual([`autobyteus-${lab}-data`, `autobyteus-${lab}-home`, `autobyteus-${lab}-root`, `autobyteus-${lab}-server-packages`]);
    expect(deleted.status).toBe(204);
    expect(labLeft).toEqual({ container: false, volumes: [], listed: false });
    expect(removed.errors ?? []).toEqual([]);
    expect(left).toEqual({ records: [], listed: 0, machineFolder: false, extensionFolder: false, workspaceKept: true });
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);
});

const AGENT_KEPT_READY = GATE && ENGINE_TEST_PLATFORM !== null && path.isAbsolute(PACKAGE) && fs.existsSync(path.join(PACKAGE, "extension.json"));

describe.skipIf(!AGENT_KEPT_READY)("a computer an agent creates with a name stays (autobyteus-910 MKC-01…MKC-07)", () => {
  const NAME = "Marketing computer";
  const catalog = new TestExtensionCatalog();
  let node: EngineTestNode;
  let site: http.Server | null = null;
  let sitePort = 0;
  const checks: boolean[] = [];
  let marketing = "";
  let workspaceFolder = "";
  let sharedPath = "";
  const engine = () => engineOf(node, EVIDENCE_DIR);
  const rest = (method: string, route: string, body?: Json) => node.rest(method, route, body);
  const item = async (): Promise<Json | null> => ((await rest("GET", "/computers")).body.computers as Json[])
    .find((entry) => entry.computerId === marketing) ?? null;
  /** A tool call as `runId`. `callTool` reads `evaluator` when it is called, so two runs can have a call in flight. */
  const callAs = (runId: string, name: string, args: Json) => {
    node.evaluator = runId;
    return node.callTool(name, args);
  };
  const ok = (outcome: ToolOutcome): Json => {
    expect(outcome.ok, `${outcome.code}: ${outcome.message ?? outcome.text}`).toBe(true);
    return outcome.result!;
  };
  const runAs = (runId: string, target: Json, script: string, timeoutSeconds = 60) =>
    callAs(runId, "run_in_computer", { ...target, timeoutSeconds, argv: ["sh", "-c", script] });
  const listedFor = async (runId: string): Promise<Json | null> => (ok(await callAs(runId, "list_computers", {})).computers as Json[])
    .find((entry) => entry.computerId === marketing) ?? null;
  /** Opens a page in the computer's browser the way an agent does: a command in the computer. */
  const openAs = async (runId: string, page: string, computerName = NAME) => ok(await runAs(runId, { computerName },
    `curl -s -m 10 -o /dev/null -X PUT "http://127.0.0.1:9222/json/new?http://host.docker.internal:${sitePort}/${page}"`));
  const signedIn = async (runId: string, signIn?: string, computerName = NAME): Promise<boolean> => {
    const before = checks.length;
    await openAs(runId, signIn ? `check/${signIn}` : "check", computerName);
    await until(() => checks.length > before, "the computer's browser asks the test site", 60_000, 500);
    return checks.at(-1)!;
  };
  /** The three files MKC-01 wrote and the shared folder's file. */
  const filesAs = async (runId: string): Promise<string> => String(ok(await runAs(runId, { computerName: NAME },
    `cat "$HOME/agent-home.txt" /home/vncuser/desktop-home.txt workspace.txt "${sharedPath}/return.txt"`)).stdout);
  const FILES = "agent home\ndesktop home\nworkspace\ntax\n";

  beforeAll(async () => {
    await catalog.start();
    node = new EngineTestNode("mkc", catalog,
      { ...(DOWNLOADS ? { AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS: DOWNLOADS } : {}),
        ...(RELEASE_IMAGE ? { AUTOBYTEUS_COMPUTER_NODE_IMAGE: RELEASE_IMAGE } : {}) },
      { evidenceDir: EVIDENCE_DIR, toolNames: TOOLS });
    await node.start();
    ({ server: site, port: sitePort } = await loginSite(checks));
  }, 300_000);

  afterAll(async () => {
    // By exact paths: this node's machine (its containers and volumes go with it), its data root, HOME and fixtures.
    if (node?.node) await node.halt().catch(() => undefined);
    if (node && fs.existsSync(path.join(node.extensionFolder, "data", "lima", "bin", "limactl")) && fs.existsSync(node.shortDir)) {
      await engine().limactl("stop", "--force", "c");
      await engine().limactl("delete", "--force", "c");
    }
    site?.close();
    if (node) evidence("MKC-cleanup", { machineProcesses: engine().machineProcesses(), hostDockerCalls: node.hostDockerCalls().length });
    await removeOwnedTestRuntime(node?.runtimeRoot).catch(() => undefined);
    node?.dispose();
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
  }, 300_000);

  it("MKC-01 (AC-001): a run creates Marketing computer, writes files, signs in and stops it", async () => {
    const shared = path.join(node.home, "Documents", "Tax 2025");
    fs.mkdirSync(shared, { recursive: true });
    fs.writeFileSync(path.join(shared, "return.txt"), "tax\n");
    expect((await rest("POST", "/shared-folders/added", { path: fs.realpathSync(shared), name: "Tax 2025" })).status).toBe(201);
    const { description, built } = await enginePackage(PACKAGE, "1.0.0");
    catalog.publish([catalog.entry(description, built.bytes)]);
    expect((await extensionList(node.url, true)).catalog).toBe("verified");
    const seen: string[] = [];
    expect((await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID)).errors ?? []).toEqual([]);
    const installed = await settledExtension(node.url, COMPUTER_ENGINE_ID, 1_500_000, seen);
    expect(installed, String(installed.message)).toMatchObject({ state: "installed", ready: true });

    const runA = node.evaluator;
    const createStarted = Date.now();
    const answer = await callAs(runA, "create_computer", { name: NAME, sharedFolders: [{ name: "tax-2025" }] });
    const createMs = Date.now() - createStarted;
    if (!answer.ok) { node.keepOutput(); engine().keepMachineLogs("MKC-01-create"); }
    const created = ok(answer);
    marketing = created.computerId;
    workspaceFolder = created.workspaceFolder;
    sharedPath = created.sharedFolders?.[0]?.pathInComputer;
    const onReturn = await item();
    const forAgent = await listedFor(runA);

    const written = ok(await runAs(runA, { computerName: NAME }, 'echo "$HOME"; echo "agent home" > "$HOME/agent-home.txt"; '
      + 'echo "desktop home" > /home/vncuser/desktop-home.txt; echo workspace > workspace.txt'));
    await openAs(runA, "login");
    const signedInBefore = await signedIn(runA);
    const signedAt = Date.now();
    const stopped = ok(await callAs(runA, "stop_computer", { computerName: NAME }));
    const stopMs = Date.now() - signedAt;
    const userSees = await item();
    const agentSees = await listedFor(runA);
    evidence("MKC-01", { installProgress: seen.slice(-5), createMs, created: { name: created.name, node: created.node, sharedFolders: created.sharedFolders },
      onReturn: { state: onReturn?.state, owner: onReturn?.owner, folders: onReturn?.folders }, forAgent, commandHome: String(written.stdout).trim(),
      signedInBefore, stopMs, stopped, userSees: userSees?.state, agentSees: agentSees?.state });
    expect(created.name).toBe(NAME);
    expect(created.node ?? null, "a plain computer: the agent's result carries no node").toBeNull();
    expect(created.sharedFolders).toHaveLength(1);
    expect(created.sharedFolders[0]).toMatchObject({ access: "read" });
    expect(onReturn, "ready and the user's when the call returns").toMatchObject({ state: "ready", owner: { kind: "user", name: NAME } });
    expect(forAgent).toMatchObject({ name: NAME, temporary: false, state: "running" });
    expect(signedInBefore).toBe(true);
    expect(stopped).toMatchObject({ computerId: marketing, name: NAME, state: "stopped" });
    expect(userSees?.state).toBe("stopped");
    expect(agentSees?.state).toBe("stopped");
  }, VM_CASE);

  it("MKC-02 (AC-001, AC-002): another run uses it by name; stop by ID; an already stopped one succeeds", async () => {
    const runB = await node.newRun();
    const files = await filesAs(runB);
    const stillSignedIn = await signedIn(runB);
    const running = await listedFor(runB);
    const byId = ok(await callAs(runB, "stop_computer", { computerId: marketing }));
    const afterById = (await item())?.state;
    const againById = await callAs(runB, "stop_computer", { computerId: marketing });
    const againByName = await callAs(runB, "stop_computer", { computerName: NAME });
    const next = ok(await runAs(runB, { computerId: marketing }, "echo up"));
    const afterNext = (await item())?.state;
    const stopped = ok(await callAs(runB, "stop_computer", { computerName: NAME }));
    evidence("MKC-02", { files, stillSignedIn, running: running?.state, byId: byId.state, afterById,
      againById: { ok: againById.ok, state: againById.result?.state, code: againById.code },
      againByName: { ok: againByName.ok, state: againByName.result?.state, code: againByName.code },
      next: next.stdout, afterNext, stopped: stopped.state });
    expect(files).toBe(FILES);
    // Soft: a lost sign-in fails the case and the stop checks below still run.
    expect.soft(stillSignedIn, "signed in after a stop right after the sign-in").toBe(true);
    expect(running?.state).toBe("running");
    expect(byId.state).toBe("stopped");
    expect(afterById).toBe("stopped");
    expect(ok(againById).state).toBe("stopped");
    expect(ok(againByName).state).toBe("stopped");
    expect(next.stdout).toBe("up\n");
    expect(afterNext).toBe("ready");
    expect(stopped.state).toBe("stopped");
  }, VM_CASE);

  it("MKC-03 (AC-003): another run's stop is refused while a command runs; the user's Stop is not", async () => {
    const runA = await node.newRun();
    const runB = await node.newRun();
    const began = (file: string) => until(() => fs.existsSync(path.join(workspaceFolder, file)), `the command began (${file})`, 300_000, 200);
    const command = runAs(runB, { computerName: NAME }, "echo begun > begun-1.txt; sleep 30; echo finished", 120);
    await began("begun-1.txt");
    const refused = await callAs(runA, "stop_computer", { computerName: NAME });
    const duringState = (await item())?.state;
    const finished = ok(await command);
    const after = ok(await callAs(runA, "stop_computer", { computerName: NAME }));

    const second = runAs(runB, { computerName: NAME }, "echo begun > begun-2.txt; sleep 30; echo finished", 120);
    await began("begun-2.txt");
    const userStop = await rest("POST", `/computers/${marketing}/stop`);
    const cut = await second;
    const afterUserStop = (await item())?.state;
    evidence("MKC-03", { refused: { ok: refused.ok, code: refused.code, message: refused.message }, duringState,
      finished: { exitCode: finished.exitCode, stdout: finished.stdout }, after: after.state,
      userStop: userStop.status, cutCommand: { ok: cut.ok, code: cut.code, message: cut.message, exitCode: cut.result?.exitCode, stdout: cut.result?.stdout },
      afterUserStop });
    expect(refused.code).toBe("COMPUTER_IN_USE");
    expect(refused.message).toContain("A command is running");
    expect(duringState).toBe("ready");
    expect(finished).toMatchObject({ exitCode: 0, stdout: "finished\n" });
    expect(after.state).toBe("stopped");
    expect(userStop.status).toBe(200);
    expect(String(cut.result?.stdout ?? "")).not.toContain("finished");
    expect(afterUserStop).toBe("stopped");
  }, VM_CASE);

  it("MKC-04 (AC-001): after the node restarts, a run uses it by name and finds the files and the sign-in", async () => {
    const halted = await node.halt("SIGTERM");
    const processesAfterQuit = engine().machineProcesses();
    await node.start();
    const runC = node.evaluator;
    const listedAtStart = await item();
    const forAgent = await listedFor(runC);
    const files = await filesAs(runC);
    const stillSignedIn = await signedIn(runC);
    const stopped = ok(await callAs(runC, "stop_computer", { computerName: NAME }));

    // A rebuild (here: its folder is taken away) keeps the named volume and the workspace; what is left of the commands'
    // own home is recorded, not asserted.
    const edited = await rest("PATCH", `/computers/${marketing}`, { folders: [] });
    const rebuilt = ok(await runAs(runC, { computerName: NAME }, 'for f in "$HOME/agent-home.txt" /home/vncuser/desktop-home.txt workspace.txt; do '
      + '[ -f "$f" ] && echo "kept $f" || echo "gone $f"; done'));
    const signedInAfterRebuild = await signedIn(runC);
    const lastStop = ok(await callAs(runC, "stop_computer", { computerName: NAME }));
    evidence("MKC-04", { halted, processesAfterQuit, listedAtStart: { state: listedAtStart?.state, owner: listedAtStart?.owner }, forAgent,
      files, stillSignedIn, stopped: stopped.state, rebuild: { edited: edited.status, left: rebuilt.stdout, signedIn: signedInAfterRebuild },
      lastStop: lastStop.state, hostDockerCalls: node.hostDockerCalls() });
    expect(halted).toMatchObject({ signal: "SIGTERM", exitCode: 0 });
    expect(processesAfterQuit).toEqual([]);
    expect(listedAtStart).toMatchObject({ state: "stopped", owner: { kind: "user", name: NAME } });
    expect(forAgent).toMatchObject({ name: NAME, temporary: false, state: "stopped" });
    expect(files).toBe(FILES);
    expect.soft(stillSignedIn, "signed in after the restart").toBe(true);
    expect(stopped.state).toBe("stopped");
    expect(rebuilt.stdout).toContain("kept /home/vncuser/desktop-home.txt");
    expect(rebuilt.stdout).toContain("kept workspace.txt");
    expect(signedInAfterRebuild, "the rebuild leaves the sign-in as it was").toBe(stillSignedIn);
    expect(lastStop.state).toBe("stopped");
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);

  it("MKC-05 (AC-001, DEC-017): a sign-in followed at once by the user's Stop, or by his Restart, is kept", async () => {
    const runD = await node.newRun();
    const inComputer = async (script: string) => String(ok(await runAs(runD, { computerName: NAME }, script)).stdout);
    /** The pages open in the computer's browser, the test site's port left out. */
    const openPages = async (): Promise<string[]> => (JSON.parse(await inComputer("curl -s -m 10 http://127.0.0.1:9222/json/list")) as Json[])
      .filter((target) => target.type === "page").map((target) => String(target.url).replace(`:${sitePort}`, ":<site>"));
    const ready = () => until(async () => (await item())?.state === "ready", "the computer is ready", 300_000, 500);
    const signIn = async (name: string): Promise<number> => {
      await openAs(runD, `login/${name}`);
      expect(await signedIn(runD, name), `signed in as ${name}`).toBe(true);
      return Date.now();
    };
    await inComputer("true");

    const signedForStop = await signIn("stop");
    const pagesBeforeStop = await openPages();
    const stopStarted = Date.now();
    const userStop = await rest("POST", `/computers/${marketing}/stop`);
    const stopMs = Date.now() - stopStarted;
    const afterStop = (await item())?.state;
    const started = await rest("POST", `/computers/${marketing}/start`);
    await ready();
    const pagesAfterStart = await openPages();
    const keptAfterStop = await signedIn(runD, "stop");

    const signedForRestart = await signIn("restart");
    const restartStarted = Date.now();
    const restarted = await rest("POST", `/computers/${marketing}/restart`);
    await ready();
    const restartMs = Date.now() - restartStarted;
    const keptAfterRestart = await signedIn(runD, "restart");

    evidence("MKC-05", {
      userStop: { status: userStop.status, signInToStopMs: stopStarted - signedForStop, stopMs, state: afterStop, start: started.status, keptAfterStop },
      restart: { status: restarted.status, signInToRestartMs: restartStarted - signedForRestart, restartMs, keptAfterRestart },
      // An observation only: nothing promises that open pages come back.
      pages: { beforeStop: pagesBeforeStop, afterStart: pagesAfterStart },
      notClosedWarnings: node.outputMatching(/was not closed before its stop/).length,
    });
    expect(userStop.status).toBe(200);
    expect(afterStop).toBe("stopped");
    expect(keptAfterStop, "signed in after the user's Stop right after the sign-in").toBe(true);
    expect(restarted.status).toBe(200);
    expect(keptAfterRestart, "signed in after Restart right after the sign-in").toBe(true);
  }, VM_CASE);

  it("MKC-06 (DEC-017): a browser that does not answer does not keep the computer from stopping", async () => {
    const runE = await node.newRun();
    ok(await runAs(runE, { computerName: NAME }, "true"));
    const container = `autobyteus-${marketing}`;
    /** The browser's own process, with the machine's process ID (its helpers carry `--type=`). */
    const browsers = async () => (await engine().docker("top", container, "-eo", "pid,stat,args")).stdout.split("\n")
      .map((line) => line.trim().split(/\s+/)).filter(([, , command, ...options]) => /\/chromium$/.test(command ?? "") && !options.some((option) => option.startsWith("--type=")));
    const before = await browsers();
    expect(before, "one browser process").toHaveLength(1);
    // Frozen from the machine (test-owned): from inside the container the kernel refuses signals to Chromium.
    const froze = await engine().limactl("shell", "--workdir", "/", "c", "sudo", "kill", "-STOP", before[0]![0]!);
    const frozenState = (await browsers())[0]?.[1];
    const warned = node.outputMatching(/was not closed before its stop/).length;
    const stopStarted = Date.now();
    const stopped = ok(await callAs(runE, "stop_computer", { computerName: NAME }));
    const stopMs = Date.now() - stopStarted;
    const warnings = node.outputMatching(/was not closed before its stop/).slice(warned);
    const next = ok(await runAs(runE, { computerName: NAME }, "curl -s -m 30 -o /dev/null http://127.0.0.1:9222/json/version && echo browser up"));
    const last = ok(await callAs(runE, "stop_computer", { computerName: NAME }));
    evidence("MKC-06", { froze: froze.code, frozenState, stopMs, state: stopped.state, warnings: warnings.map((line) => line.slice(line.indexOf("The browser"))),
      next: next.stdout, lastStop: last.state });
    expect(froze.code, froze.stderr).toBe(0);
    expect(frozenState, "the browser is stopped by the signal").toMatch(/^T/);
    expect(stopped.state).toBe("stopped");
    expect(stopMs, "the stop waited for the browser's 10 s limit").toBeGreaterThanOrEqual(10_000);
    expect(stopMs).toBeLessThan(45_000);
    expect(warnings).toHaveLength(1);
    expect(next.stdout).toBe("browser up\n");
    expect(last.state).toBe("stopped");
  }, VM_CASE);

  it.skipIf(!RELEASE_IMAGE)("MKC-07 (AC-001, DEC-017): a computer With AutoByteus that stays keeps a sign-in through both stops", async () => {
    const LAB = "Lab computer";
    const createStarted = Date.now();
    const created = await rest("POST", "/computers", { name: LAB, kind: "autobyteus", folders: [] });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const lab = String(created.body.computerId);
    const labItem = async (): Promise<Json | null> => ((await rest("GET", "/computers")).body.computers as Json[])
      .find((entry) => entry.computerId === lab) ?? null;
    const ready = () => until(async () => (await labItem())?.state === "ready", "Lab computer is ready", 1_200_000, 2_000);
    await ready();
    const createMs = Date.now() - createStarted;
    const runF = await node.newRun();
    const signIn = async (name: string): Promise<number> => {
      await openAs(runF, `login/${name}`, LAB);
      expect(await signedIn(runF, name, LAB), `signed in as ${name}`).toBe(true);
      return Date.now();
    };
    const warned = node.outputMatching(/was not closed before its stop/).length;

    const signedForUser = await signIn("lab-user");
    const userStopStarted = Date.now();
    const userStop = await rest("POST", `/computers/${lab}/stop`);
    const userStopMs = Date.now() - userStopStarted;
    const afterUserStop = (await labItem())?.state;
    const started = await rest("POST", `/computers/${lab}/start`);
    await ready();
    const keptAfterUserStop = await signedIn(runF, "lab-user", LAB);

    const signedForAgent = await signIn("lab-agent");
    const agentStopStarted = Date.now();
    const agentStop = ok(await callAs(runF, "stop_computer", { computerName: LAB }));
    const agentStopMs = Date.now() - agentStopStarted;
    const keptAfterAgentStop = await signedIn(runF, "lab-agent", LAB); // the command starts it again
    const last = ok(await callAs(runF, "stop_computer", { computerName: LAB }));

    const notClosed = node.outputMatching(/was not closed before its stop/).slice(warned);
    evidence("MKC-07", { image: RELEASE_IMAGE, createMs,
      userStop: { status: userStop.status, signInToStopMs: userStopStarted - signedForUser, stopMs: userStopMs, state: afterUserStop, start: started.status, kept: keptAfterUserStop },
      agentStop: { signInToStopMs: agentStopStarted - signedForAgent, stopMs: agentStopMs, state: agentStop.state, kept: keptAfterAgentStop },
      notClosedWarnings: notClosed.length, lastStop: last.state });
    expect(userStop.status).toBe(200);
    expect(afterUserStop).toBe("stopped");
    expect(keptAfterUserStop, "signed in after the user's Stop right after the sign-in").toBe(true);
    expect(agentStop.state).toBe("stopped");
    expect(keptAfterAgentStop, "signed in after the agent's stop right after the sign-in").toBe(true);
    expect(notClosed, "the browser of this image is closed, not abandoned").toEqual([]);
    expect(last.state).toBe("stopped");
  }, VM_CASE);
});
