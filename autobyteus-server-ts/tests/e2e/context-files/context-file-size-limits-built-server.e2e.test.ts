// Context-file uploads on the built production server with no size limit (autobyteus-673 SR-004): the real `dist/app.js`,
// its real multipart registration, node-access gate and settings storage, over real HTTP. The in-process integration test
// (`tests/integration/api/rest/context-files/context-file-size-limits.integration.test.ts`) covers the routes with a hand-built Fastify
// app; this file covers what only the production composition shows.
//
// Cases (a node started with both old size keys set to 1 in its environment):
//   BS-01 the old keys change nothing: a 40 MiB document and a 9 MiB video are accepted and stored whole (AC-002)
//   BS-02 `GET /rest/context-files/size-limits` is gone (404 for the owner; 403 for a paired phone, which reaches only
//         what the phone list names); the phone
//         credential uploads; a forged credential is refused (AC-003, QR-004)
//   BS-03 a value saved for an old key through GraphQL is an ordinary custom setting (deletable) and changes nothing: a
//         40 MiB document is still accepted (AC-002)
//   BS-05 any type is accepted (autobyteus-101); a connection dropped mid-body leaves no file and the node still serves
//         (AC-008, QR-002)
//   BS-06 a large draft is read back whole, with the sent SHA-256, at its locator (finalize and the agent's path are
//         proven by the phone journey MSP-53, which sends the message)
//   BS-07 `/upload-file` still refuses above 25 MiB (AC-013)
// A node with the default settings:
//   BS-08 a 40 MiB `.pptx`-typed file is accepted and stored whole (the real composition's multipart registration: an
//         omitted route limit would stop it at 1 MiB, AR-001)
//   BS-12 the Project Task context upload (`/rest/projects/:id/task-context-drafts/:draft/context-files`): a 40 MiB `.pptx`
//         is accepted and stored whole in the draft (its own route limit, AR-001; autobyteus-673 API/E2E: AC-001 on the
//         second upload route)
// Gated: RUN_LARGE_CONTEXT_FILE_E2E=1 adds
//   BS-10 under the default settings a 600 MiB `.pptx`-typed file and a 3 GiB video stream through; the server's RSS
//         stays bounded (sampled every 50 ms) and each stored file has the sent size and SHA-256 (autobyteus-673
//         AC-001). Checks for 4 GiB of free disk under `tests/.tmp` first and removes each file after; a few minutes.
// Gated: RUN_DISK_FULL_CONTEXT_FILE_E2E=1 on macOS adds
//   BS-11 the node's data folder on a 64 MiB disk image (hdiutil): a 100 MiB document answers 507
//         `CONTEXT_FILE_DISK_FULL`, nothing is left, and the node then accepts a small file (autobyteus-673 AC-005).
//   BS-13 the same volume, a Project Task context draft: a 100 MiB document answers 507 in the route's
//         `{error:{code,message}}` envelope, the draft keeps no part of it, and a small file is then accepted
//         (autobyteus-673 API/E2E: AC-005 on the second upload route).
// Run (clean environment, built server current):
//   pnpm -C autobyteus-server-ts build
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/context-files/context-file-size-limits-built-server.e2e.test.ts --no-watch
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  executeGraphql,
  removeOwnedTestRuntime,
  testRuntimeDatabase,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";

const MiB = 1024 * 1024;
const VIDEO_KEY = "AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB";
const OTHER_KEY = "AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB";
const boundary = "----built-limits-boundary";
const run = promisify(execFile);

type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type Outcome = { status: number | null; body: string; json: Record<string, any> | null };
type Target = { runtimeRoot: string; database: ReturnType<typeof testRuntimeDatabase> };

const owned = new Set<Target>();
const makeTarget = (label: string): Target & { isolatedHome: string } => {
  const suffix = `${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const runtimeRoot = path.join(testRuntimeRoot, `${label}-${suffix}`);
  const database = testRuntimeDatabase(runtimeRoot);
  const isolatedHome = path.join(runtimeRoot, "isolated-home");
  fs.mkdirSync(isolatedHome, { recursive: true, mode: 0o700 });
  const target = { runtimeRoot, database };
  owned.add(target);
  return { ...target, isolatedHome };
};

const start = async (label: string, environment: Record<string, string>) => {
  const target = makeTarget(label);
  const server = await startBuiltTestServer({
    runtimeRoot: target.runtimeRoot,
    environment: createSanitizedTestEnvironment({ HOME: target.isolatedHome, ...environment }),
  });
  return { server, target };
};

const draftFiles = (runtimeRoot: string): string[] => {
  const root = path.join(runtimeRoot, "draft_context_files");
  const found: string[] = [];
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    // A folder may disappear while it is read (the server removes an emptied draft folder).
    let entries: fs.Dirent[] = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full); else found.push(full);
    }
  };
  walk(root);
  return found;
};

const head = (owner: string, filename: string, type: string) => Buffer.from(
  `--${boundary}\r\nContent-Disposition: form-data; name="owner"\r\n\r\n${owner}\r\n` +
  `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${type}\r\n\r\n`);
const tail = Buffer.from(`\r\n--${boundary}--\r\n`);

/** Streams a multipart body of `bytes` file bytes over real HTTP; `abortAfter` destroys the socket mid-body. */
const streamUpload = (port: number, opts: {
  urlPath?: string; bytes: number; filename?: string; type?: string; owner?: object; headers?: Record<string, string>;
  abortAfter?: number; hash?: boolean; fieldName?: string;
}) => new Promise<Outcome & { sha256: string | null }>((resolve) => {
  const h = head(JSON.stringify(opts.owner ?? { kind: "agent_draft", draftRunId: "bs-run" }), opts.filename ?? "clip.mp4", opts.type ?? "video/mp4");
  const hasher = opts.hash ? createHash("sha256") : null;
  const req = http.request({
    port, host: "127.0.0.1", path: opts.urlPath ?? "/rest/context-files/upload", method: "POST",
    headers: { "content-type": `multipart/form-data; boundary=${boundary}`, "content-length": h.length + opts.bytes + tail.length, ...opts.headers },
  }, (res) => {
    let body = ""; res.on("data", (c) => { body += c; });
    res.on("end", () => resolve({ status: res.statusCode ?? null, body, json: body.startsWith("{") ? JSON.parse(body) : null, sha256: hasher ? hasher.digest("hex") : null }));
  });
  req.on("error", () => resolve({ status: null, body: "", json: null, sha256: null }));
  // The file bytes follow a fixed pattern, so a hash of what was sent needs no file on disk.
  const chunk = Buffer.alloc(MiB); for (let i = 0; i < MiB; i += 1) chunk[i] = (i * 31 + 7) & 0xff;
  let sent = 0;
  const pump = () => {
    if (sent === 0) req.write(h);
    while (sent < opts.bytes) {
      if (opts.abortAfter !== undefined && sent >= opts.abortAfter) { req.destroy(); return; }
      const n = Math.min(MiB, opts.bytes - sent); sent += n;
      const part = n === MiB ? chunk : chunk.subarray(0, n);
      hasher?.update(part);
      if (!req.write(part)) { req.once("drain", pump); return; }
    }
    req.end(tail);
  };
  pump();
});

const getJson = async (url: string, headers: Record<string, string> = {}) => {
  const response = await fetch(url, { headers });
  const text = await response.text();
  let json: any = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: response.status, json };
};

const setSetting = async (url: string, key: string, value: string) =>
  (await executeGraphql<{ updateServerSetting: string }>(url,
    `mutation($key:String!,$value:String!){ updateServerSetting(key:$key,value:$value) }`, { key, value })).updateServerSetting;
const PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
/** Every file under `dir`, recursively, with its size (a missing folder is empty). */
const filesUnder = (dir: string): Array<{ file: string; size: number }> => {
  const found: Array<{ file: string; size: number }> = [];
  const walk = (d: string) => {
    let entries: fs.Dirent[] = [];
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full); else found.push({ file: path.relative(dir, full), size: fs.statSync(full).size });
    }
  };
  walk(dir);
  return found;
};
/** A Project and a Task context draft on `url`: the upload path and the draft's folder under the data root. */
const projectDraft = async (url: string, runtimeRoot: string, name: string) => {
  const projectId = (await executeGraphql<{ createProject: { projectId: string } }>(url,
    `mutation($i:CreateProjectInput!){ createProject(input:$i){ projectId } }`, { i: { name } })).createProject.projectId;
  const begun = await fetch(`${url}/rest/projects/${encodeURIComponent(projectId)}/task-context-drafts`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
  expect(begun.status).toBe(200);
  const { draftId } = await begun.json() as { draftId: string };
  expect(typeof draftId).toBe("string");
  return {
    projectId, draftId,
    uploadPath: `/rest/projects/${encodeURIComponent(projectId)}/task-context-drafts/${encodeURIComponent(draftId)}/context-files`,
    draftDir: path.join(runtimeRoot, "projects", projectId, "drafts", draftId),
  };
};
/** The draft's stored context files (not its manifest). */
const draftContextFiles = (draftDir: string) => filesUnder(draftDir).filter((f) => !/(^|\/)manifest\.json$/.test(f.file));
/** Free bytes on the volume holding `dir`. */
const freeBytes = (dir: string): number => { const stat = fs.statfsSync(dir); return stat.bavail * stat.bsize; };

const pairPhone = async (server: RunningServer): Promise<string> => {
  const base = `http://127.0.0.1:${server.port}`;
  const json = { "content-type": "application/json" };
  const enabled = await fetch(`${base}/rest/remote-access/settings`, { method: "PUT", headers: json, body: JSON.stringify({ phoneAccessEnabled: true }) });
  expect(enabled.status).toBe(200);
  const serverBaseUrl = `http://192.168.77.10:${server.port}`;
  const session = await (await fetch(`${base}/rest/remote-access/pairing-sessions`, { method: "POST", headers: json,
    body: JSON.stringify({ connectionWay: "local_network", serverBaseUrl, trustedPrivateHttpAcknowledged: true }) })).json() as any;
  const exchange = await (await fetch(`${base}/rest/remote-access/pairing-exchanges`, { method: "POST", headers: json,
    body: JSON.stringify({ pairingCode: session.payload?.pairingCode, deviceName: "size-limit phone", serverBaseUrl }) })).json() as any;
  const credential = exchange.credential ?? exchange.accessToken ?? exchange.token;
  expect(typeof credential).toBe("string");
  return credential as string;
};

describe("context-file uploads on the built server (old size keys set; no size limit)", () => {
  let server: RunningServer;
  let target: Target;
  let url: string;

  beforeAll(async () => {
    ({ server, target } = await start("ctx-limits", { [VIDEO_KEY]: "1", [OTHER_KEY]: "1" }));
    url = `http://127.0.0.1:${server.port}`;
  }, 180_000);

  afterAll(async () => {
    await server?.stop();
    for (const t of owned) await removeOwnedTestRuntime(t.runtimeRoot);
    owned.clear();
  }, 60_000);

  it("BS-01: the old size keys in the environment change nothing: a 40 MiB document and a 9 MiB video are stored whole", async () => {
    const pdf = await streamUpload(server.port, { bytes: 40 * MiB, filename: "spec.pdf", type: "application/pdf" });
    expect(pdf.status).toBe(200);
    const video = await streamUpload(server.port, { bytes: 9 * MiB });
    expect(video.status).toBe(200);
    expect(video.json).toMatchObject({ phase: "draft", displayName: "clip.mp4" });
    expect(draftFiles(target.runtimeRoot).map((f) => fs.statSync(f).size).sort((a, b) => a - b)).toEqual([9 * MiB, 40 * MiB]);
    for (const file of draftFiles(target.runtimeRoot)) fs.rmSync(file);
  }, 120_000);

  it("BS-02: size-limits is gone (owner 404, phone 403); the phone uploads; a forged credential is refused", async () => {
    expect((await getJson(`${url}/rest/context-files/size-limits`)).status).toBe(404);
    const phone = await pairPhone(server);
    const phoneHeaders = { authorization: `Bearer ${phone}` };
    // A path that matches no route is not on the phone list (autobyteus-782).
    expect((await getJson(`${url}/rest/context-files/size-limits`, phoneHeaders)).status).toBe(403);
    const upload = await streamUpload(server.port, { bytes: 12 * MiB, headers: phoneHeaders });
    expect(upload.status).toBe(200);
    const forged = await streamUpload(server.port, { bytes: MiB, headers: { authorization: `Bearer ${phone.slice(0, -4)}xxxx` } });
    expect([401, 403]).toContain(forged.status);
    for (const file of draftFiles(target.runtimeRoot)) fs.rmSync(file);
  }, 60_000);

  it("BS-03: a value saved for an old key is an ordinary deletable setting and changes nothing", async () => {
    expect(await setSetting(url, OTHER_KEY, "1")).toMatch(/updated|saved|success/i);
    const settings = (await executeGraphql<{ getServerSettings: Array<{ key: string; value: string; isDeletable: boolean }> }>(url,
      "query { getServerSettings { key value isDeletable } }")).getServerSettings;
    expect(settings.find((setting) => setting.key === OTHER_KEY)).toMatchObject({ value: "1", isDeletable: true });
    expect((await streamUpload(server.port, { bytes: 40 * MiB, filename: "after.pdf", type: "application/pdf" })).status).toBe(200);
    for (const file of draftFiles(target.runtimeRoot)) fs.rmSync(file);
  }, 60_000);

  it("BS-05: any type is accepted; a dropped connection leaves no file and the node keeps serving", async () => {
    const anyType = await streamUpload(server.port, { bytes: 1024, filename: "tool.exe", type: "application/x-msdownload" });
    expect(anyType.status).toBe(200);
    expect(anyType.json).toMatchObject({ storedFilename: expect.stringMatching(/__tool\.exe$/) });
    for (const file of draftFiles(target.runtimeRoot)) fs.rmSync(file);
    const dropped = await streamUpload(server.port, { bytes: 8 * MiB, abortAfter: 3 * MiB });
    expect(dropped.status).toBeNull();
    // The server notices the closed socket asynchronously.
    const deadline = Date.now() + 10_000;
    while (draftFiles(target.runtimeRoot).length > 0 && Date.now() < deadline) await new Promise((r) => setTimeout(r, 200));
    expect(draftFiles(target.runtimeRoot)).toEqual([]);
    expect((await getJson(`${url}/rest/health`)).status).toBe(200);
  }, 60_000);

  it("BS-06: a large draft is read back whole at its locator", async () => {
    const upload = await streamUpload(server.port, { bytes: 6 * MiB, filename: "final.mp4", hash: true });
    expect(upload.status).toBe(200);
    const read = await fetch(`${url}${upload.json!.locator}`);
    expect(read.status).toBe(200);
    const bytes = Buffer.from(await read.arrayBuffer());
    expect(bytes.length).toBe(6 * MiB);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(upload.sha256);
    for (const file of draftFiles(target.runtimeRoot)) fs.rmSync(file);
  }, 60_000);

  it("BS-07: /upload-file still refuses above 25 MiB", async () => {
    const over = await streamUpload(server.port, { urlPath: "/rest/upload-file", bytes: 26 * MiB, filename: "avatar.png", type: "image/png" });
    expect(over.status).toBe(413);
    const ok = await streamUpload(server.port, { urlPath: "/rest/upload-file", bytes: 1 * MiB, filename: "avatar.png", type: "image/png" });
    expect(ok.status).toBe(200);
  }, 60_000);
});

describe("context-file uploads on the built server (default settings; autobyteus-673)", () => {
  let server: RunningServer;
  let target: Target;
  let url: string;

  beforeAll(async () => {
    ({ server, target } = await start("ctx-default", {}));
    url = `http://127.0.0.1:${server.port}`;
  }, 180_000);

  afterAll(async () => {
    await server?.stop();
    for (const t of owned) await removeOwnedTestRuntime(t.runtimeRoot);
    owned.clear();
  }, 120_000);

  it("BS-08: a 40 MiB .pptx is accepted and stored whole", async () => {
    const deck = await streamUpload(server.port, { bytes: 40 * MiB, filename: "deck.pptx", type: PPTX, hash: true });
    expect(deck.status).toBe(200);
    const stored = draftFiles(target.runtimeRoot);
    expect(stored.map((f) => fs.statSync(f).size)).toEqual([40 * MiB]);
    for (const file of stored) fs.rmSync(file);
  }, 120_000);

  it("BS-12: the Project Task context upload has no limit (40 MiB stored whole)", async () => {
    const draft = await projectDraft(url, target.runtimeRoot, "BS-12 Project");
    const deck = await streamUpload(server.port, { urlPath: draft.uploadPath, bytes: 40 * MiB, filename: "deck.pptx", type: PPTX, hash: true });
    expect(deck.status, deck.body.slice(0, 300)).toBe(200);
    const stored = draftContextFiles(draft.draftDir);
    expect(stored.map((f) => f.size)).toEqual([40 * MiB]);
    const storedHash = createHash("sha256").update(fs.readFileSync(path.join(draft.draftDir, stored[0]!.file))).digest("hex");
    expect(storedHash).toBe(deck.sha256);
    const discarded = await fetch(`${url}${draft.uploadPath.replace(/\/context-files$/, "")}`, { method: "DELETE" });
    expect(discarded.status).toBe(204);
    expect(draftContextFiles(draft.draftDir)).toEqual([]);
  }, 240_000);

  const sampleRss = (pid: number) => {
    const samples: number[] = [];
    const timer = setInterval(() => {
      run("ps", ["-o", "rss=", "-p", String(pid)]).then(({ stdout }) => { const kb = Number(stdout.trim()); if (kb > 0) samples.push(kb * 1024); }, () => undefined);
    }, 50);
    return { samples, stop: () => clearInterval(timer) };
  };

  it.skipIf(!process.env.RUN_LARGE_CONTEXT_FILE_E2E)("BS-10: a 600 MiB .pptx and a 3 GiB video stream through within bounded memory and are stored whole", async () => {
    const free = freeBytes(target.runtimeRoot);
    expect(free, "free disk under tests/.tmp").toBeGreaterThan(4096 * MiB);
    const pid = server.child.pid!;
    const baseline = Number((await run("ps", ["-o", "rss=", "-p", String(pid)])).stdout.trim()) * 1024;
    for (const [bytes, filename, type] of [[600 * MiB, "deck.pptx", PPTX], [3072 * MiB, "film.mp4", "video/mp4"]] as const) {
      const rss = sampleRss(pid);
      const started = Date.now();
      const accepted = await streamUpload(server.port, { bytes, filename, type, hash: true });
      rss.stop();
      expect(accepted.status, filename).toBe(200);
      const stored = draftFiles(target.runtimeRoot);
      try {
        expect(stored.map((f) => fs.statSync(f).size)).toEqual([bytes]);
        const storedHash = createHash("sha256");
        await new Promise<void>((resolve, reject) => fs.createReadStream(stored[0]!).on("data", (d) => storedHash.update(d)).on("end", () => resolve()).on("error", reject));
        expect(storedHash.digest("hex")).toBe(accepted.sha256);
      } finally { for (const file of stored) fs.rmSync(file, { force: true }); }
      const peak = Math.max(...rss.samples, baseline);
      console.info(`BS-10 ${filename} ${(bytes / MiB).toFixed(0)} MiB accepted in ${((Date.now() - started) / 1000).toFixed(0)} s: server RSS baseline ${(baseline / MiB).toFixed(0)} MiB, peak ${(peak / MiB).toFixed(0)} MiB over ${rss.samples.length} samples`);
      expect(rss.samples.length).toBeGreaterThan(3);
      expect(peak - baseline).toBeLessThan(400 * MiB);
    }
    expect(draftFiles(target.runtimeRoot)).toEqual([]);
    expect((await getJson(`${url}/rest/health`)).status).toBe(200);
  }, 1_800_000);
});

describe.skipIf(process.platform !== "darwin" || !process.env.RUN_DISK_FULL_CONTEXT_FILE_E2E)("context-file uploads on a full disk (built server; autobyteus-673)", () => {
  let server: RunningServer | undefined;
  let target: (Target & { isolatedHome: string }) | undefined;
  let image = "";
  let mountPoint = "";

  afterAll(async () => {
    await server?.stop();
    if (mountPoint) await run("hdiutil", ["detach", mountPoint, "-force"]).catch(() => undefined);
    if (image) fs.rmSync(path.dirname(image), { recursive: true, force: true });
    for (const t of owned) await removeOwnedTestRuntime(t.runtimeRoot).catch(() => undefined);
    owned.clear();
  }, 120_000);

  it("BS-11: a 100 MiB document on a 64 MiB data volume answers 507 CONTEXT_FILE_DISK_FULL, leaves nothing, and the node keeps serving", async () => {
    target = makeTarget("ctx-diskfull");
    image = path.join(path.dirname(target.runtimeRoot), `ctx-diskfull-image-${process.pid}`, "volume.dmg");
    fs.mkdirSync(path.dirname(image), { recursive: true });
    await run("hdiutil", ["create", "-size", "64m", "-fs", "HFS+", "-volname", "ctxfull", "-layout", "NONE", image]);
    // The node's data folder is the mounted volume (inside the test runtime folder, so the harness accepts it).
    mountPoint = target.runtimeRoot;
    fs.mkdirSync(mountPoint, { recursive: true });
    await run("hdiutil", ["attach", image, "-nobrowse", "-mountpoint", mountPoint]);
    fs.mkdirSync(target.isolatedHome, { recursive: true, mode: 0o700 }); // the mount hides the one made before
    server = await startBuiltTestServer({
      runtimeRoot: target.runtimeRoot,
      environment: createSanitizedTestEnvironment({ HOME: target.isolatedHome }),
    });
    const full = await streamUpload(server.port, { bytes: 100 * MiB, filename: "big.pdf", type: "application/pdf" });
    expect(full.status).toBe(507);
    expect(full.json).toMatchObject({ code: "CONTEXT_FILE_DISK_FULL", detail: "The node has no free disk space for this file." });
    expect(draftFiles(target.runtimeRoot)).toEqual([]);
    const small = await streamUpload(server.port, { bytes: MiB, filename: "small.pdf", type: "application/pdf" });
    expect(small.status).toBe(200);
    expect((await getJson(`http://127.0.0.1:${server.port}/rest/health`)).status).toBe(200);
  }, 300_000);

  it("BS-13: on the same full volume a Project Task context draft answers 507 in its envelope, keeps nothing, and then accepts a small file", async () => {
    expect(server, "BS-11 started the node on the volume").toBeTruthy();
    const url = `http://127.0.0.1:${server!.port}`;
    const draft = await projectDraft(url, target!.runtimeRoot, "BS-13 Project");
    const full = await streamUpload(server!.port, { urlPath: draft.uploadPath, bytes: 100 * MiB, filename: "big.pdf", type: "application/pdf" });
    expect(full.status, full.body.slice(0, 400)).toBe(507);
    expect(full.json).toEqual({ error: { code: "CONTEXT_FILE_DISK_FULL", message: "The node has no free disk space for this file." } });
    expect(draftContextFiles(draft.draftDir)).toEqual([]);
    const small = await streamUpload(server!.port, { urlPath: draft.uploadPath, bytes: MiB, filename: "small.pdf", type: "application/pdf" });
    expect(small.status).toBe(200);
    expect(draftContextFiles(draft.draftDir).map((f) => f.size)).toEqual([MiB]);
    expect((await getJson(`${url}/rest/health`)).status).toBe(200);
  }, 300_000);
});
