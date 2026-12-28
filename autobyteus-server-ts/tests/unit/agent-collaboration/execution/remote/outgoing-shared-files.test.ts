import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OutgoingFiles } from "../../../../../src/agent-collaboration/execution/remote/outgoing-files.js";
import type { RemoteRunChannel } from "../../../../../src/agent-collaboration/execution/remote/remote-run-channel.js";
import type { SentFile, SharedFileQuestion } from "../../../../../src/agent-collaboration/execution/remote/transferred-files.js";
import { FileShares } from "../../../../../src/file-shares/file-shares.js";
import type { PeerNode } from "../../../../../src/remote-collaboration/domain/peer-node.js";
import { ReceivedFiles } from "../../../../../src/remote-collaboration/inbound/received-files.js";

/**
 * autobyteus-834 (AC-016; DS-009): a file in a shared folder, sent to an agent on another node, arrives as its path in
 * that folder, not as a copy. Real `FileShares`, `OutgoingFiles` and `ReceivedFiles` on both sides; the shared path is a
 * link to the folder, as on the computer that stores it, so that one test machine can stand for both computers.
 */
const roots: string[] = [];
afterEach(async () => { await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true }))); });

const node = (nodeId: string, name: string, relation: PeerNode["relation"] = "own"): PeerNode => ({ nodeId, name, address: "http://peer:29700",
  machine: null, account: null, provider: null, relation, computer: false, addedAt: "2026-12-23T00:00:00.000Z", paired: true });
const STORE = node("srv_desktop", "desktop");

type Options = { maxFileBytes?: number; own?: boolean; senderState?: string; receiverState?: string; receiverHasShare?: boolean; waitMs?: number };

const setup = async (options: Options = {}) => {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "shared-files-")));
  roots.push(base);
  const workspace = path.join(base, "work");
  const folder = path.join(workspace, "disk");
  const shared = path.join(base, "volumes", "projects");
  await fs.mkdir(folder, { recursive: true });
  await fs.mkdir(path.dirname(shared), { recursive: true });
  await fs.symlink(folder, shared);
  const skillLinksDir = path.join(base, "volumes", ".skills");
  const sharesOf = async (name: string, nodeId: string, shares: readonly object[]) => {
    const answer = { skillLinksDir, shares };
    const fileShares = new FileShares({ shares: async () => ({ answer }), ownNodeId: async () => nodeId, dataDir: path.join(base, name) });
    await fileShares.changed(answer);
    return fileShares;
  };
  const senderShares = await sharesOf("sender", STORE.nodeId,
    [{ from: null, name: "projects", path: shared, folder, state: options.senderState ?? "ok" }]);
  const receiverShares = await sharesOf("receiver", "srv_studio", (options.receiverHasShare ?? true)
    ? [{ from: { nodeId: STORE.nodeId, name: "desktop" }, name: "projects", path: shared, folder: null, state: options.receiverState ?? "connected" }] : []);
  const receiving = new ReceivedFiles({ storeDir: path.join(base, "peer", "received_files"), memoryDir: path.join(base, "peer", "memory"),
    maxFileBytes: () => options.maxFileBytes ?? 1024 * 1024, fileShares: () => receiverShares, sharedFileWaitMs: options.waitMs ?? 20 });
  const pieces: string[] = [];
  const channel = {
    isOwnUserNode: vi.fn(async () => options.own ?? true),
    receivedFilesStatus: vi.fn(async (_nodeId: string, files: readonly { sha256: string; size: number }[], questions: readonly SharedFileQuestion[]) => {
      const status = await receiving.status(files, questions, STORE);
      return "code" in status ? status : { accepted: true as const, ...status };
    }),
    putReceivedFilePiece: vi.fn(async (input: { sha256: string; offset: number; size: number; bytes: Buffer }) => {
      pieces.push(input.sha256);
      const answer = await receiving.appendPiece(input);
      return "accepted" in answer ? answer : { accepted: true as const, ...answer };
    }),
  };
  const outgoing = new OutgoingFiles({
    runs: { getActiveRun: () => ({ config: { workspaceId: "ws_1" } }) as never },
    workspaces: { getWorkspaceRootPathForHistory: async () => workspace },
    channel: () => channel as unknown as RemoteRunChannel,
    fileShares: () => senderShares,
  });
  const send = async (files: readonly string[]) => {
    const result = await outgoing.send({ senderAgentRunId: "pm", nodeId: "srv_studio", peerName: "studio", referenceFiles: files });
    if (!result.ok) throw new Error(result.refusal.message);
    return result.files;
  };
  const write = async (file: string, content: string) => { await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, content); return file; };
  const agentFolder = path.join(base, "peer", "memory", "agents", "editor_1");
  return { base, workspace, folder, shared, receiving, receiverShares, channel, pieces, send, write, agentFolder };
};

const reference = (inShare: string) => ({ sharedFolder: { nodeId: STORE.nodeId, name: "projects" }, path: inShare, name: path.basename(inShare) });
const isCopy = (file: SentFile) => "sha256" in file;

describe("a file in a shared folder, sent to another node", () => {
  it("goes by its share and path to one of the owner's own nodes, next to a copy of a file outside, and arrives at its path", async () => {
    const t = await setup();
    await t.write(path.join(t.folder, "reports", "brief.pdf"), "%PDF brief");
    const local = await t.write(path.join(t.workspace, "local.txt"), "only here");
    // Named by the shared path, as an agent on another computer would name it.
    const files = await t.send([path.join(t.shared, "reports", "brief.pdf"), local]);
    expect(files[0]).toEqual(reference("reports/brief.pdf"));
    expect(files[1]).toMatchObject({ name: "local.txt", size: 9 });
    expect(t.pieces).toHaveLength(1);
    const accepted = await t.receiving.accept(files, STORE);
    if (!accepted.accepted) throw new Error(accepted.message);
    const plan = t.receiving.planFor({ agentFolder: t.agentFolder, senderAgentRunId: "pm", files: accepted.files });
    const there = path.join(t.shared, "reports", "brief.pdf");
    expect(plan.paths).toEqual([there, path.join(t.agentFolder, "received_files", "pm", "local.txt")]);
    await expect(plan.place()).resolves.toEqual({ ok: true });
    // The shared file is the file itself, not a copy placed in the agent's folder.
    expect(await fs.readdir(path.join(t.agentFolder, "received_files", "pm"))).toEqual(["local.txt"]);
    expect(await fs.readFile(there, "utf8")).toBe("%PDF brief");
  });

  it("by the real folder of the storage computer too; the limits and the repeated-name rule count copies only", async () => {
    const t = await setup({ maxFileBytes: 10 });
    const large = await t.write(path.join(t.folder, "notes.md"), "x".repeat(100));
    const copy = await t.write(path.join(t.workspace, "other", "notes.md"), "short");
    const files = await t.send([large, copy]);
    expect(files[0]).toEqual(reference("notes.md"));
    expect(files[1]).toMatchObject({ name: "notes.md", size: 5 });
  });

  it("is copied, and not asked about, for a node that is not one of the owner's own", async () => {
    const t = await setup({ own: false });
    const files = await t.send([await t.write(path.join(t.folder, "a.txt"), "a")]);
    expect(files.every(isCopy)).toBe(true);
    expect(t.channel.receivedFilesStatus.mock.calls.map((call) => call[2])).toEqual([[]]);
  });

  it.each([
    ["the other node does not have the share", { receiverHasShare: false }],
    ["the other node cannot reach the storage", { receiverState: "unreachable" }],
    ["this computer's share is not usable now", { senderState: "diskAway" }],
  ] as const)("is copied when %s", async (_name, options) => {
    const t = await setup(options);
    const files = await t.send([await t.write(path.join(t.folder, "a.txt"), "a")]);
    expect(files.every(isCopy)).toBe(true);
    expect(t.pieces).toHaveLength(1);
  });

  it("is looked for a few seconds, because a file written a moment ago may not show yet on the other computer", async () => {
    const t = await setup({ waitMs: 3_000 });
    const question = { ...reference("late.txt"), size: 4 };
    const asked = t.receiving.status([], [question], STORE);
    setTimeout(() => { void fs.writeFile(path.join(t.folder, "late.txt"), "here"); }, 200);
    await expect(asked).resolves.toMatchObject({ sharedFiles: [true] });
    // Another size is another file.
    await expect((await setup()).receiving.status([], [{ ...question, size: 5 }], STORE)).resolves.toMatchObject({ sharedFiles: [false] });
  });

  it("is refused, asked about or named, when the sender is not one of the owner's own nodes", async () => {
    const t = await setup();
    await t.write(path.join(t.folder, "a.txt"), "a");
    const teammate = node("srv_friend", "friend", "teammate");
    const refused = { accepted: false, code: "NOT_AN_OWN_NODE" };
    await expect(t.receiving.status([], [{ ...reference("a.txt"), size: 1 }], teammate)).resolves.toMatchObject(refused);
    await expect(t.receiving.accept([reference("a.txt")], teammate)).resolves.toMatchObject(refused);
    await expect(t.receiving.accept([reference("a.txt")], { ...STORE, computer: true })).resolves.toMatchObject(refused);
  });

  it("never leads out of the share: such a path is not usable, and a message naming it delivers nothing", async () => {
    const t = await setup();
    const outside = await t.write(path.join(t.base, "secret.key"), "key");
    await fs.symlink(outside, path.join(t.folder, "innocent.txt"));
    await fs.mkdir(path.join(t.folder, "sub"));
    for (const inShare of ["innocent.txt", "../disk/a.txt", "../../secret.key", outside, "sub\\x", "sub", "missing.txt"]) {
      const file = { ...reference("x"), path: inShare };
      await expect(t.receiving.status([], [{ ...file, size: 3 }], STORE), inShare).resolves.toMatchObject({ sharedFiles: [false] });
      await expect(t.receiving.accept([file], STORE), inShare).resolves.toMatchObject({ accepted: false, code: "REFERENCE_FILE_CHECK_FAILED" });
    }
  });
});
