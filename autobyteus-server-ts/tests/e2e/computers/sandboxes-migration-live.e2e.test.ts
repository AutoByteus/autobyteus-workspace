/**
 * The upgrade from autobyteus-581's sandboxes, live (autobyteus-739 AC-010, DS-007): a test-owned data folder seeded
 * with what a released node left (a records file naming two sandboxes, their two result folders, a `sandbox: true`
 * peer beside a normal one, the old `.env` image key) and one running sandbox container with an anonymous volume,
 * labelled as the released code labelled it (named and removed by its exact name), in a test-owned Docker: the test
 * engine's (autobyteus-770, `helpers/test-engine.ts`; these suites never call Docker Desktop). The BUILT server (this
 * worktree's `dist/app.js`) starts on it with a PATH `docker` that runs the test engine's (the migration calls PATH
 * `docker`, as it calls Docker Desktop's on a user's Mac): the first start removes the container with its volume, the records file and the
 * sandbox peer, moves both folders under `computers/` with their files, and renames the key with its value; a second
 * start changes nothing.
 *
 * Gate: RUN_COMPUTER_LIVE_E2E=1 on an Apple silicon Mac or Linux x86_64, a built server (`pnpm -C autobyteus-server-ts build`), the test engine
 * (COMPUTER_LIVE_E2E_DOCKER_HOST and COMPUTER_LIVE_E2E_DOCKER_COMMAND, as `helpers/test-engine-host.mjs` prints them)
 * and SANDBOXES_MIGRATION_LIVE_E2E_IMAGE: any image in that engine with `sleep` (the stale container only sleeps). Command:
 *   RUN_COMPUTER_LIVE_E2E=1 SANDBOXES_MIGRATION_LIVE_E2E_IMAGE=<image> \
 *     COMPUTER_LIVE_E2E_DOCKER_HOST=<unix://…> COMPUTER_LIVE_E2E_DOCKER_COMMAND=<docker> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/sandboxes-migration-live.e2e.test.ts --no-watch
 * SANDBOXES_MIGRATION_LIVE_E2E_EVIDENCE_DIR (optional) keeps a value-free JSON summary.
 */
import { generateKeyPairSync, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { dockerCallsOf, engineDocker, engineDockerShim, testEngineEndpoint } from "./helpers/test-engine.js";

type Json = Record<string, any>;

const GATE = process.env.RUN_COMPUTER_LIVE_E2E === "1";
const IMAGE = process.env.SANDBOXES_MIGRATION_LIVE_E2E_IMAGE?.trim() ?? "";
const EVIDENCE_DIR = process.env.SANDBOXES_MIGRATION_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
const ENGINE = testEngineEndpoint();
const READY = GATE && Boolean(IMAGE) && ENGINE !== null;
const ROOT = path.join(testRuntimeRoot, `sandboxes-migration-live-${randomBytes(4).toString("hex")}`);
const NODE_ID = `srv_${randomBytes(24).toString("base64url")}`;
const SBX_A = `sbx_${randomBytes(5).toString("hex")}`;
const SBX_B = `sbx_${randomBytes(5).toString("hex")}`;
const CONTAINER = `autobyteus-${SBX_A}`;
const ADDED = "2026-12-01T10:00:00.000Z";
const OLD_IMAGE_VALUE = "example.invalid/autobyteus-server:581-validation";

const docker = ENGINE ? engineDocker(ENGINE) : async (..._args: string[]) => ({ code: 1, stdout: "", stderr: "no test engine" });
/** The node's PATH `docker`: the test engine's, each call recorded. */
const BIN = `${ROOT}-bin`;
const nodeEnvironment = () => ({ PATH: `${BIN}:${process.env.PATH ?? "/usr/bin:/bin"}` });
const at = (...parts: string[]) => path.join(ROOT, ...parts);
const write = (relative: string, content: string) => {
  fs.mkdirSync(path.dirname(at(relative)), { recursive: true, mode: 0o700 });
  fs.writeFileSync(at(relative), content, { mode: 0o600 });
};
const publicKey = () => generateKeyPairSync("ed25519").publicKey.export({ type: "spki", format: "der" }).toString("base64");
const peerRow = (nodeId: string, name: string, extra: Json = {}) => ({ nodeId, name, publicKey: publicKey(),
  address: "http://192.168.2.21:29695", machine: null, account: null, relation: "own", addedAt: ADDED, ...extra });
const PLAIN_PEER = peerRow(`srv_${randomBytes(24).toString("base64url")}`, "lan-peer", { relation: "teammate" });
const SANDBOX_PEER = peerRow(`srv_${randomBytes(24).toString("base64url")}`, SBX_A, { address: "http://127.0.0.1:47581", sandbox: true });
/** Every file under the data folder that the migration touches, with its content (a second start must change none). */
const snapshot = () => {
  const files: Record<string, string> = {};
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else files[path.relative(ROOT, full)] = fs.readFileSync(full, "utf8");
    }
  };
  for (const part of ["sandboxes", "computers", "remote-collaboration"]) walk(at(part));
  files[".env"] = fs.readFileSync(at(".env"), "utf8").split("\n").filter((line) => /IMAGE=/.test(line)).join("\n");
  return files;
};
const migrationLines = (output: string) => output.split("\n")
  .filter((line) => /sandboxes_to_computers|Sandboxes to computers/i.test(line)).map((line) => line.slice(0, 300));

describe.skipIf(!READY)("the upgrade from sandboxes, live (autobyteus-739 AC-010)", () => {
  afterAll(async () => {
    if ((await docker("container", "inspect", "--format", "{{.Name}}", CONTAINER)).code === 0) await docker("rm", "-f", "-v", CONTAINER);
    for (const root of [ROOT, BIN]) await removeOwnedTestRuntime(root).catch(() => undefined);
  }, 120_000);

  it("MIG-01: the first start removes the leftovers and keeps the results; a second start changes nothing", async () => {
    // What a released 581 node left.
    write("remote-access/node-identity.json", `${JSON.stringify({ nodeId: NODE_ID, createdAt: ADDED })}\n`);
    const row = (sandboxId: string) => ({ sandboxId, nodeId: `srv_${randomBytes(24).toString("base64url")}`, image: OLD_IMAGE_VALUE,
      workspaceFolder: at("sandboxes", sandboxId, "workspace"), runMemoryFolder: at("sandboxes", sandboxId, "run-memory"),
      hostPort: 47_581, createdAt: ADDED, expiresAt: ADDED, createdByRunId: "run-581", state: "ready" });
    write("sandboxes/sandboxes.json", `${JSON.stringify({ sandboxes: [row(SBX_A), row(SBX_B)] }, null, 2)}\n`);
    for (const id of [SBX_A, SBX_B]) {
      write(`sandboxes/${id}/workspace/result.md`, `result of ${id}\n`);
      write(`sandboxes/${id}/run-memory/agents/run-1/raw_traces_active.jsonl`, `{"sandbox":"${id}"}\n`);
    }
    write("remote-collaboration/peers.json", `${JSON.stringify({ peers: [PLAIN_PEER, SANDBOX_PEER] }, null, 2)}\n`);
    write(".env", `AUTOBYTEUS_SANDBOX_IMAGE=${OLD_IMAGE_VALUE}\n`);
    const started = await docker("run", "-d", "--name", CONTAINER, "--label", `autobyteus.sandbox=${SBX_A}`,
      "--label", `autobyteus.sandbox.host=${NODE_ID}`, "-v", "/home/autobyteus/data", "--entrypoint", "sleep", IMAGE, "900");
    expect(started.code, "the stale sandbox container starts").toBe(0);
    const volumes = (JSON.parse((await docker("inspect", CONTAINER, "--format", "{{json .Mounts}}")).stdout) as Json[])
      .filter((m) => m.Type === "volume").map((m) => m.Name as string);
    expect(volumes).toHaveLength(1);
    engineDockerShim(ENGINE!, BIN);

    const first = await startBuiltTestServer({ runtimeRoot: ROOT, environment: nodeEnvironment() });
    let firstOutput = "";
    try {
      // The migration runs before the server serves; give Docker's removal a moment to show.
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      firstOutput = first.output();
    } finally {
      await first.stop();
    }
    const after = {
      container: (await docker("container", "inspect", "--format", "{{.Name}}", CONTAINER)).code === 0,
      volume: (await docker("volume", "inspect", volumes[0]!)).code === 0,
      recordsFile: fs.existsSync(at("sandboxes", "sandboxes.json")),
      sandboxesFolder: fs.existsSync(at("sandboxes")),
      results: [SBX_A, SBX_B].map((id) => ({
        workspace: fs.existsSync(at("computers", id, "workspace", "result.md")) && fs.readFileSync(at("computers", id, "workspace", "result.md"), "utf8") === `result of ${id}\n`,
        transcript: fs.existsSync(at("computers", id, "run-memory", "agents", "run-1", "raw_traces_active.jsonl")),
      })),
      peers: (JSON.parse(fs.readFileSync(at("remote-collaboration", "peers.json"), "utf8")).peers as Json[]).map((p) => p.name),
      env: fs.readFileSync(at(".env"), "utf8").split("\n").filter((line) => /IMAGE=/.test(line))
        .map((line) => line.replace(OLD_IMAGE_VALUE, "<the old value>")),
    };
    const settled = snapshot();

    const second = await startBuiltTestServer({ runtimeRoot: ROOT, environment: nodeEnvironment() });
    let secondOutput = "";
    try {
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      secondOutput = second.output();
    } finally {
      await second.stop();
    }
    const unchanged = JSON.stringify(snapshot()) === JSON.stringify(settled);

    const summary = { after, unchanged, dockerCalls: dockerCallsOf(BIN), firstStartMigrationLines: migrationLines(firstOutput), secondStartMigrationLines: migrationLines(secondOutput) };
    if (EVIDENCE_DIR) {
      fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
      fs.writeFileSync(path.join(EVIDENCE_DIR, "MIG-01.json"), `${JSON.stringify(summary, null, 2)}\n`);
    }
    // The migration removes a sandbox container only on macOS (sandboxes never ran elsewhere, sandboxes-to-computers-migration.ts);
    // on another platform it is correctly left as this test created it, and only the records-side migration is proven.
    const containerRemovable = process.platform === "darwin";
    expect(after).toEqual({
      container: !containerRemovable, volume: !containerRemovable, recordsFile: false, sandboxesFolder: false,
      results: [{ workspace: true, transcript: true }, { workspace: true, transcript: true }],
      peers: ["lan-peer"],
      env: ["AUTOBYTEUS_COMPUTER_NODE_IMAGE=<the old value>"],
    });
    expect(unchanged).toBe(true);
  }, 600_000);
});
