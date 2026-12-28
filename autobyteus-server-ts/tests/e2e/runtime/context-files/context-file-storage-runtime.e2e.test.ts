import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ContextFileProcessFixture, PNG, type Attachment } from "../../helpers/context-file-process-fixture.js";

// Run after `pnpm -C autobyteus-server-ts build` with RUN_CONTEXT_FILE_PROCESS_E2E=1.
// External inference is deterministic; HTTP, WS, provider normalization, traces,
// strict package admission and server restart are real.
const run = process.env.RUN_CONTEXT_FILE_PROCESS_E2E === "1" ? describe : describe.skip;
const hash = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");

run("Context-file built-process runtime", () => {
  let f: ContextFileProcessFixture;
  beforeEach(async () => { f = new ContextFileProcessFixture(); await f.setup(); }, 90_000);
  afterEach(async ({ task }) => {
    const evidence = process.env.CONTEXT_FILE_E2E_EVIDENCE_DIR;
    const failed = task.result?.state === "fail";
    if (evidence) {
      await fs.mkdir(evidence, { recursive: true });
      await fs.writeFile(path.join(evidence, task.name.replace(/[^a-z0-9]+/gi, "-") + ".log"), `Fixture root: ${f.root}\n${f.logs}`);
    }
    await f?.cleanup(Boolean(evidence && failed));
  }, 30_000);

  const launch = (kind: "agent" | "team") => f.launch(kind);
  async function attachments(owner: { runId: string; teamRunId: string | null; directory: string }, failFinalizationOnce = false) {
    const draft = owner.teamRunId ? { kind: "team_member_draft", teamDraftId: "draft", memberAddress: "/worker" }
      : { kind: "agent_draft", draftRunId: "draft" };
    const final = owner.teamRunId ? { kind: "team_member_final", teamRunId: owner.teamRunId, agentRunId: owner.runId }
      : { kind: "agent_final", runId: owner.runId };
    const uploaded = [await f.upload(draft, "image.png", PNG, "image/png"),
      await f.upload(draft, "notes.txt", Buffer.from("original file bytes"), "text/plain")];
    for (const a of uploaded) expect((await fetch(f.origin + a.locator)).status).toBe(200);
    if (failFinalizationOnce) {
      // Real filesystem failure, not a mocked transport response. Draft bytes must survive retry.
      await fs.mkdir(owner.directory, { recursive: true });
      const blocker = path.join(owner.directory, "context_files");
      await fs.writeFile(blocker, "owned finalization blocker", { flag: "wx" });
      try {
        const failed = await fetch(`${f.origin}/rest/context-files/finalize`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ draftOwner: draft, finalOwner: final, attachments: uploaded }),
        });
        expect(failed.status).toBe(400);
        await verifyBytes(uploaded);
        expect(f.requests).toHaveLength(0);
      } finally { await fs.unlink(blocker); }
    }
    return f.finalize(draft, final, uploaded);
  }
  async function verifyBytes(files: Attachment[]) {
    for (const [index, file] of files.entries()) {
      const response = await fetch(f.origin + file.locator);
      expect(response.status).toBe(200);
      expect(Buffer.from(await response.arrayBuffer())).toEqual(index === 0 ? PNG : Buffer.from("original file bytes"));
    }
  }

  it.each(["agent", "team"] as const)("delivers %s image/file bytes through HTTP, WS and synchronous provider reads, then survives restart", async kind => {
    const owner = await launch(kind);
    const files = await attachments(owner, kind === "team");
    const events = await f.send(owner.teamRunId ? `/ws/agent-team/${owner.teamRunId}` : `/ws/agent/${owner.runId}`,
      owner.teamRunId ? owner.runId : null, "Validate these disposable attachments.", files);
    await verifyBytes(files);
    const request = JSON.stringify(f.requests.at(-1));
    expect(request).toContain(PNG.toString("base64"));
    expect(request).not.toContain("/rest/team-runs/");
    if (owner.teamRunId) {
      expect(events.find(e => e.type === "MEMBER_INPUT_MESSAGE")?.payload).toMatchObject({
        recipient_agent_run_id: owner.runId,
        context_file_paths: files.map(file => ({ path: file.locator, type: file.displayName.endsWith(".png") ? "image" : "text" })),
      });
    }
    const tracePath = path.join(owner.directory, "raw_traces_active.jsonl");
    const traceBefore = await fs.readFile(tracePath);
    expect(traceBefore.toString()).toContain(files[1]!.locator); // recording keeps file locator while provider gets local path
    await f.stop(); await f.start();
    await verifyBytes(files);
    expect(hash(await fs.readFile(tracePath))).toBe(hash(traceBefore));
  }, 120_000);

  it("rejects uncontained and cross-owner final-file symlinks at HTTP access without blocking valid attachments", async () => {
    const owner = await launch("team"); const files = await attachments(owner);
    const file = path.join(owner.directory, "context_files", files[0]!.storedFilename);
    const outside = path.join(f.root, "outside-memory.txt");
    await fs.writeFile(outside, "must not be returned");
    const other = await launch("agent");
    await fs.mkdir(path.join(other.directory, "context_files"), {recursive:true});
    const otherFile = path.join(other.directory, "context_files", files[0]!.storedFilename);
    await fs.writeFile(otherFile, "other owner bytes");
    for (const target of [outside, otherFile]) {
      await fs.unlink(file); await fs.symlink(target, file);
      expect((await fetch(f.origin + files[0]!.locator)).status).toBe(404);
      expect(await (await fetch(f.origin + files[1]!.locator)).text()).toBe("original file bytes");
    }
    await fs.unlink(file); await fs.writeFile(file, PNG); await verifyBytes(files);
  }, 120_000);

  it("uploads, previews and removes Team drafts before launch, then binds remaining bytes to the returned exact execution", async () => {
    const draft = { kind: "team_member_draft", teamDraftId: "before-launch", memberAddress: "/worker" };
    const removed = await f.upload(draft, "remove.png", PNG, "image/png");
    expect(Buffer.from(await (await fetch(f.origin + removed.locator)).arrayBuffer())).toEqual(PNG);
    expect((await fetch(f.origin + removed.locator, { method: "DELETE" })).status).toBe(204);
    expect((await fetch(f.origin + removed.locator)).status).toBe(404);
    const uploaded = [await f.upload(draft, "image.png", PNG, "image/png"),
      await f.upload(draft, "notes.txt", Buffer.from("original file bytes"), "text/plain")];
    await verifyBytes(uploaded);
    const owner = await launch("team");
    const files = await f.finalize(draft,
      { kind: "team_member_final", teamRunId: owner.teamRunId, agentRunId: owner.runId }, uploaded);
    expect(files.every(file => file.locator.includes(`/agent-runs/${owner.runId}/`))).toBe(true);
    await verifyBytes(files);
    const events = await f.send(`/ws/agent-team/${owner.teamRunId}`, owner.runId, "Prelaunch attachment delivery.", files);
    expect(events.find(event => event.type === "MEMBER_INPUT_MESSAGE")?.payload.recipient_agent_run_id).toBe(owner.runId);
    expect(await fs.readdir(path.join(owner.directory, "context_files"))).not.toContain(removed.storedFilename);
  }, 120_000);

});
