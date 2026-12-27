import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextFileType } from "autobyteus-ts/agent/message/context-file-type.js";
import { captureContextFileReference } from "autobyteus-ts/agent/message/context-file-reference.js";
import { ToolResultEvent } from "autobyteus-ts/agent/events/agent-events.js";
import { ToolInvocation } from "autobyteus-ts/agent/tool-invocation.js";
import { OpenAIChatRenderer } from "autobyteus-ts/llm/prompt-renderers/openai-chat-renderer.js";
import { LLMUserMessage } from "autobyteus-ts/llm/user-message.js";
import { sanitizeMediaInputMessages } from "autobyteus-ts/llm/utils/media-input-sanitizer.js";
import { CompleteResponse } from "autobyteus-ts/llm/utils/response-types.js";
import { MemoryManager } from "autobyteus-ts/memory/memory-manager.js";
import { FileMemoryStore } from "autobyteus-ts/memory/store/file-store.js";
import { RunMemoryFileStore } from "autobyteus-ts/memory/store/run-memory-file-store.js";
import { WorkingContextSnapshotStore } from "autobyteus-ts/memory/store/working-context-snapshot-store.js";
import { WorkingContextSnapshotSerializer } from "autobyteus-ts/memory/working-context-snapshot-serializer.js";
import { definitionFolderName } from "../../../src/agent-memory/store/definition-folder-name.js";
import { buildTeamLocalAgentDefinitionId } from "../../../src/agent-team-definition/utils/team-local-definition-id.js";
import { messageReferenceId } from "../../../src/agent-team-execution/services/team-reference-file-projection.js";
import {
  ApplicationMemoryFoldersMigration,
} from "../../../src/app-data-migrations/migrations/application-memory-folders/application-memory-folders-migration.js";
import {
  storedFileNamed,
  storedPathCorrection,
} from "../../../src/app-data-migrations/migrations/application-memory-folders/stored-run-paths.js";
import {
  buildCanonicalApplicationId,
  buildCanonicalApplicationOwnedAgentId,
  buildCanonicalApplicationOwnedTeamId,
} from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { MessageReferenceContentReader } from "../../../src/run-history/services/message-reference-content-reader.js";
import { RunFileChangeProjectionService } from "../../../src/run-history/services/run-file-change-projection-service.js";
import { MessageLog, type MessageLogBaseName } from "../../../src/run-history/store/message-log.js";
import { PublishedArtifactProjectionStore } from "../../../src/services/published-artifacts/published-artifact-projection-store.js";
import { RunFileChangeProjectionStore } from "../../../src/services/run-file-changes/run-file-change-projection-store.js";

/**
 * Step 7 of `20261227_application_memory_folders` (autobyteus-978 D-9, CR-001): the paths a moved run stores about
 * itself. On made-up data only, F-13 to F-18, each for an Agent run and a Team member. The runs are written by the
 * product's own recorders (memory manager, snapshot store, message log, changed-file and artifact stores) into the
 * platform's memory, as before the update; after the migration they are read by the product's own readers, up to the
 * request body a model is sent.
 */
const BRIEF = buildCanonicalApplicationId("studio-package", "brief-studio");
const AGENT = buildCanonicalApplicationOwnedAgentId("studio-package", "brief-studio", "researcher");
const TEAM = buildCanonicalApplicationOwnedTeamId("studio-package", "brief-studio", "crew");
const MEMBER = buildTeamLocalAgentDefinitionId(TEAM, "worker");
const SHARED = "article-writer";
const png = (mark: string) => Buffer.concat([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aS1sAAAAASUVORK5CYII=", "base64"), Buffer.from(mark)]);
const PICTURE = png("picture");
const DIAGRAM = png("diagram");
const OLD_TIME = new Date("2026-03-04T05:06:07.891Z");

let appDataDir: string;
let memoryDir: string;
let workspace: string;
const memory = (...parts: string[]) => path.join(memoryDir, ...parts);
const appMemory = (...parts: string[]) => path.join(appDataDir, "applications", "brief-studio", "memory", ...parts);
const semanticOf = (definitionId: string) => memory("semantic", definitionFolderName(definitionId));

const write = (file: string, content: string | Buffer): string => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
};
const filesUnder = (root: string): string[] => !fs.existsSync(root) ? [] : fs.readdirSync(root, { withFileTypes: true, recursive: true })
  .filter((entry) => entry.isFile()).map((entry) => path.relative(root, path.join(entry.parentPath, entry.name))).sort();
/** Every file's bytes and modification time (to the millisecond, as Memory Sync and the Memory page read it). */
const snapshotOf = (root: string) => Object.fromEntries(filesUnder(root).map((file) => {
  const absolute = path.join(root, file);
  return [file, { content: fs.readFileSync(absolute, "utf8"), modified: Math.trunc(fs.statSync(absolute).mtimeMs) }];
}));

/**
 * One native run's conversation in `runDir`, as the runtime records it: two turns with a picture each and an attached
 * file, a tool call that wrote a knowledge document, and words that name paths. The first turn is sealed by a
 * compaction boundary; an archive segment of the older layout holds one more trace with the picture.
 */
const recordConversation = async (input: {
  runDir: string; runId: string; messageLog: { dir: string; base: MessageLogBaseName }; knowledge: string; sharedKnowledge: string;
}) => {
  const { runDir, runId } = input;
  const picture = write(path.join(runDir, "context_files", "picture.png"), PICTURE);
  const diagram = write(path.join(runDir, "context_files", "diagram.png"), DIAGRAM);
  const notes = write(path.join(runDir, "context_files", "notes.txt"), "made-up notes\n");
  const report = write(path.join(runDir, "received_files", "report.md"), "# Report\n");
  const manager = new MemoryManager({
    store: new FileMemoryStore(runDir, runId, { agentRootSubdir: "" }),
    workingContextSnapshotStore: new WorkingContextSnapshotStore(runDir, runId, { agentRootSubdir: "" }),
  });
  const userTurn = (content: string, image: string, attachments: string[]) => {
    const turnId = manager.startTurn();
    const message = new LLMUserMessage({ content, image_urls: [image] });
    const traceId = manager.ingestUserMessage(message, turnId, "UserMessage",
      attachments.map((uri) => captureContextFileReference({ uri, fileType: ContextFileType.TEXT, fileName: path.basename(uri) })));
    manager.appendWorkingContextUserMessage(message, { turnId, rawTraceIds: [traceId] });
    return { turnId, traceId };
  };

  const first = userTurn(`Look at this. The notes are at ${notes}.`, picture, [notes]);
  manager.ingestAssistantToolResponse(
    new CompleteResponse({ content: `I will note it in ${input.knowledge}.`, reasoning: `The picture is at ${picture}.` }),
    [new ToolInvocation("write_file", { path: input.knowledge }, "call-1", first.turnId)], first.turnId);
  manager.ingestToolResults([new ToolResultEvent("write_file", `Wrote ${input.knowledge}`, "call-1", undefined, { path: input.knowledge }, first.turnId)], first.turnId);
  manager.ingestAssistantResponse(new CompleteResponse({ content: `Done. Your report is at ${report}.` }), first.turnId, "LlmPhase");
  const second = userTurn("And this diagram.", diagram, []);
  manager.ingestAssistantResponse(new CompleteResponse({ content: "Seen." }), second.turnId, "LlmPhase");

  const traces = new RunMemoryFileStore(runDir);
  expect(traces.rotateActiveRawTracesBeforeBoundary({ boundaryType: "native_compaction", boundaryKey: "made-up-1", boundaryTraceId: second.traceId })).not.toBeNull();
  write(path.join(runDir, "raw_traces_archive", "raw_traces_older.jsonl"),
    `${JSON.stringify({ id: "rt_older", trace_type: "user", content: `An older message about ${picture}.`, media: { images: [picture] } })}\n`);

  const log = new MessageLog(input.messageLog.dir, input.messageLog.base, { rotationLimitBytes: 1 });
  for (const [messageId, referenceFiles] of [["message-1", [report]], ["message-2", [notes, path.join(workspace, "plan.md")]]] as const) {
    expect((await log.append({ messageId, senderAgentRunId: "sender", receiverAgentRunId: runId, content: `I saved it at ${referenceFiles[0]}.`,
      messageType: "handoff", referenceFiles: [...referenceFiles], createdAt: "2026-03-04T05:06:07.000Z" })).outcome).toBe("committed");
  }

  const change = (file: string) => ({ id: "made-up", runId, path: file, type: "file" as const, status: "available" as const,
    sourceTool: "write_file" as const, sourceInvocationId: "call-1", createdAt: "2026-03-04T05:06:07.000Z", updatedAt: "2026-03-04T05:06:07.000Z" });
  await new RunFileChangeProjectionStore().writeProjection(runDir, { version: 2,
    entries: [change(input.knowledge), change(input.sharedKnowledge), change(path.join(workspace, "plan.md"))] });
  await new PublishedArtifactProjectionStore().writeProjection(runDir, { version: 1, summaries: [{ id: `${runId}:${picture}`, runId,
    path: picture, type: "image", status: "available", description: null, revisionId: "rev-1", createdAt: "2026-03-04T05:06:07.000Z",
    updatedAt: "2026-03-04T05:06:07.000Z" }], revisions: [] });

  // A file the user gave that has the name of a run file: it is his, and it is never opened.
  write(path.join(runDir, "context_files", "raw_traces_active.jsonl"), `${JSON.stringify({ media: { images: [picture] } })}\n`);
};

type Run = Readonly<{ label: string; runId: string; rootKind: "agent" | "agent_team"; rootRunId: string; semantic: string;
  platform: () => string; moved: () => string; logDir: (runDir: string) => string; logBase: MessageLogBaseName }>;
const RUNS: readonly Run[] = [
  { label: "an Agent run", runId: "app-agent-run", rootKind: "agent", rootRunId: "app-agent-run", semantic: AGENT,
    platform: () => memory("agents", "app-agent-run"), moved: () => appMemory("agents", "app-agent-run"),
    logDir: (runDir) => runDir, logBase: "communication_messages" },
  { label: "a Team member", runId: "member-run", rootKind: "agent_team", rootRunId: "app-team-run", semantic: MEMBER,
    platform: () => memory("agent_teams", "app-team-run", "member-run"), moved: () => appMemory("agent_teams", "app-team-run", "member-run"),
    logDir: (runDir) => path.dirname(runDir), logBase: "team_communication_messages" },
];
const movedKnowledge = (run: Run) => appMemory("semantic", definitionFolderName(run.semantic), "notes.md");

const recordRuns = async (): Promise<void> => {
  write(semanticOf(SHARED) + "/style.md", "# The platform's own knowledge\n");
  write(memory("agents", "app-agent-run", "run_metadata.json"), JSON.stringify({ runId: "app-agent-run", agentDefinitionId: AGENT,
    memoryDir: memory("agents", "app-agent-run"), applicationExecutionContext: { applicationId: BRIEF, launchSource: "application" } }));
  write(memory("agent_teams", "app-team-run", "team_run_execution_tree.json"), JSON.stringify({ teamRunId: "app-team-run",
    rootTeam: { teamDefinitionId: TEAM, members: [{ kind: "agent", agentDefinitionId: MEMBER, agentRunId: "member-run" }] },
    applicationBinding: { applicationId: BRIEF, bindingId: "binding-1" } }));
  for (const run of RUNS) {
    await recordConversation({ runDir: run.platform(), runId: run.runId, messageLog: { dir: run.logDir(run.platform()), base: run.logBase },
      knowledge: write(path.join(semanticOf(run.semantic), "notes.md"), "# Notes\n"), sharedKnowledge: path.join(semanticOf(SHARED), "style.md") });
  }
  for (const file of filesUnder(memoryDir)) fs.utimesSync(memory(file), OLD_TIME, OLD_TIME);
};

/** The pictures in the request body the model is sent for the run's history, restored from `runDir`. */
const picturesSent = async (runDir: string, runId: string): Promise<Buffer[]> => {
  const stored = new WorkingContextSnapshotStore(runDir, runId, { agentRootSubdir: "" }).read(runId);
  const { workingContext } = WorkingContextSnapshotSerializer.deserialize(stored);
  const sanitized = await sanitizeMediaInputMessages(workingContext.buildMessages(),
    { multimodalCapabilities: { image: "supported", audio: "unsupported", video: "unsupported" }, imageSendLimits: null } as never);
  const request = await new OpenAIChatRenderer().render(sanitized.outboundMessages);
  return request.flatMap((message) => Array.isArray(message.content) ? message.content as Array<{ type: string; image_url?: { url: string } }> : [])
    .filter((part) => part.type === "image_url").map((part) => Buffer.from(part.image_url!.url.split(",")[1]!, "base64"));
};
const jsonLines = (file: string) => fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Record<string, any>);
const traceFiles = (runDir: string) => filesUnder(runDir)
  .filter((file) => !file.startsWith("context_files") && /(^|[\\/])raw_traces[^\\/]*\.jsonl$/.test(file)).map((file) => path.join(runDir, file));
/** The attached files the run's traces name, as the conversation view gives them to the page. */
const attachedPaths = (runDir: string): string[] => traceFiles(runDir).flatMap(jsonLines)
  .flatMap((trace) => [...trace.media?.images ?? [], ...(trace.file_attachments ?? []).map((entry: { uri: string }) => entry.uri)]);

/** Each string under a memory folder that still names `old`, as `file: key path`; the user's own files are his. */
const stringsNaming = (root: string, old: readonly string[]): string[] => filesUnder(root)
  .filter((file) => /\.jsonl?$/.test(file) && !file.split(path.sep).includes("context_files"))
  .flatMap((file) => {
    const found = new Set<string>();
    const walk = (value: unknown, key: string): void => {
      if (typeof value === "string") { if (old.some((folder) => value.includes(folder))) found.add(`${file}: ${key}`); return; }
      if (value && typeof value === "object") {
        for (const [name, field] of Object.entries(value)) walk(field, Array.isArray(value) ? `${key}[]` : `${key}${key ? "." : ""}${name}`);
      }
    };
    const content = fs.readFileSync(path.join(root, file), "utf8");
    if (file.endsWith(".jsonl")) content.split("\n").filter(Boolean).forEach((line) => walk(JSON.parse(line), ""));
    else walk(JSON.parse(content), "");
    return [...found];
  });
/** What may name an old place: what was said, the unread stored folder and a published file's origin (design, "Stored paths"). */
const KEPT = /: (content|messages\[\]\.(content|reasoning_content|tool_payload\..*)|reasoning|tool_args\..*|tool_result.*|memoryDir|(summaries|revisions)\[\]\.(id|path))$/;

const changed = vi.fn();
const migrate = () => new ApplicationMemoryFoldersMigration(appDataDir, memoryDir, { memoryHomesChanged: changed }).execute();
const detailsWith = (result: Awaited<ReturnType<typeof migrate>>, status: string) =>
  result.summary.details.filter((detail) => detail.status === status).map((detail) => `${detail.itemId}: ${detail.message}`).sort();

beforeEach(async () => {
  appDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "stored-run-paths-"));
  memoryDir = path.join(appDataDir, "memory");
  workspace = path.join(appDataDir, "workspace");
  write(path.join(workspace, "plan.md"), "# Plan\n");
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  await recordRuns();
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(appDataDir, { recursive: true, force: true });
});

describe("a moved run's files are named by their new place (F-13 to F-17)", () => {
  it.each(RUNS)("sends the pictures of the history of $label to the model (F-13)", async (run) => {
    expect(await picturesSent(run.platform(), run.runId), "before the update").toEqual([PICTURE, DIAGRAM]);

    expect((await migrate()).status).toBe("SUCCEEDED");

    expect(await picturesSent(run.moved(), run.runId)).toEqual([PICTURE, DIAGRAM]);
  });

  it.each(RUNS)("sends the pictures of a history of $label written before pinning, which names context_files/ (F-14)", async (run) => {
    const store = new WorkingContextSnapshotStore(run.platform(), run.runId, { agentRootSubdir: "" });
    const stored = store.read(run.runId) as { messages: Array<{ image_urls?: string[] }> };
    const originals = [path.join(run.platform(), "context_files", "picture.png"), path.join(run.platform(), "context_files", "diagram.png")];
    for (const message of stored.messages) if (message.image_urls?.length) message.image_urls = [originals.shift()!];
    store.write(run.runId, stored as never, []);
    expect(fs.readdirSync(path.join(run.platform(), "working_context_media")), "no pinned copy, as v1.5.14 wrote").toEqual([]);

    expect((await migrate()).status).toBe("SUCCEEDED");

    expect(await picturesSent(run.moved(), run.runId)).toEqual([PICTURE, DIAGRAM]);
  });

  it.each(RUNS)("opens the attached files of $label, from the active, sealed and older traces (F-15)", async (run) => {
    const before = attachedPaths(run.platform());

    await migrate();

    expect(traceFiles(run.moved()).map((file) => path.relative(run.moved(), file).split(path.sep).join("/")))
      .toEqual(["raw_traces_000001.jsonl", "raw_traces_active.jsonl", "raw_traces_archive/raw_traces_older.jsonl"]);
    const after = attachedPaths(run.moved());
    expect(after).toEqual(before.map((file) => file.replace(run.platform(), run.moved())));
    expect(after).toHaveLength(4);
    for (const file of after) expect(fs.existsSync(file), file).toBe(true);
  });

  it.each(RUNS)("opens the received and the changed files of $label (F-16, F-17)", async (run) => {
    await migrate();

    const logDir = run.logDir(run.moved());
    const messages = (await new MessageLog(logDir, run.logBase).read())!;
    expect(filesUnder(logDir).filter((file) => file.startsWith(run.logBase))).toHaveLength(2);
    const reader = new MessageReferenceContentReader({ views: { read: async () => ({ messages }) as never } });
    const open = (messageId: string, file: string) => reader.resolve({ rootKind: run.rootKind, rootRunId: run.rootRunId, messageId,
      referenceId: messageReferenceId(messageId, file) });
    const report = path.join(run.moved(), "received_files", "report.md");
    expect(messages.map((message) => message.referenceFiles)).toEqual([[report],
      [path.join(run.moved(), "context_files", "notes.txt"), path.join(workspace, "plan.md")]]);
    expect((await open("message-1", report)).path).toBe(report);
    expect((await open("message-2", path.join(run.moved(), "context_files", "notes.txt"))).stat.isFile()).toBe(true);

    const changes = new RunFileChangeProjectionService({
      metadataService: { readMetadata: async () => ({ memoryDir: run.moved(), workspaceRootPath: workspace }) } as never,
      agentRunManager: { getActiveRun: () => null } as never, workspaceManager: {} as never,
    });
    const listed = (await changes.getStandaloneRunProjection(run.runId)).map((entry) => entry.path);
    expect(listed.sort()).toEqual([movedKnowledge(run), path.join(semanticOf(SHARED), "style.md"), "plan.md"].sort());
    const resolved = (await changes.resolveStandaloneRunEntry(run.runId, movedKnowledge(run)))!;
    expect(fs.readFileSync(resolved.absolutePath!, "utf8")).toBe("# Notes\n");
  });

  it("changes nothing but those paths: what was said, published files, the user's files and every time stay", async () => {
    const before = Object.fromEntries(RUNS.map((run) => [run.runId, snapshotOf(run.platform())]));

    const result = await migrate();

    expect(result.status).toBe("SUCCEEDED");
    expect(result.summary).toMatchObject({ skippedCount: 0, failedCount: 0 });
    for (const run of RUNS) {
      // Taken back to the old folders, the corrected files are the old files, byte for byte: no other change, no other order.
      const undone = Object.fromEntries(Object.entries(snapshotOf(run.moved())).map(([file, { content, modified }]) => {
        const old = before[run.runId]![file]!.content;
        const restored = content === old ? content : content.replaceAll(run.moved(), run.platform())
          .replaceAll(path.dirname(movedKnowledge(run)), semanticOf(run.semantic));
        return [file, { content: restored, modified }];
      }));
      expect(undone, run.label).toEqual(before[run.runId]);

      const corrected = Object.entries(snapshotOf(run.moved())).filter(([file, { content }]) => content !== before[run.runId]![file]!.content);
      expect(corrected.map(([file]) => file.split(path.sep).join("/")).filter((file) => !file.includes("messages"))).toEqual([
        "file_changes.json", "raw_traces_000001.jsonl", "raw_traces_active.jsonl", "raw_traces_archive/raw_traces_older.jsonl",
        "working_context_snapshot.json"]);
      expect(fs.readFileSync(path.join(run.moved(), "published_artifacts.json"), "utf8")).toBe(before[run.runId]!["published_artifacts.json"]!.content);
      const userFile = path.join("context_files", "raw_traces_active.jsonl");
      expect(fs.readFileSync(path.join(run.moved(), userFile), "utf8")).toBe(before[run.runId]![userFile]!.content);
    }
  });

  it("leaves no stored path of a moved run naming its old folder, outside what is kept", async () => {
    const old = [...RUNS.map((run) => run.platform()), memory("agent_teams", "app-team-run"), semanticOf(AGENT), semanticOf(MEMBER)];
    const homes = () => stringsNaming(appMemory(), old);
    const namedBefore = stringsNaming(memoryDir, old).filter((entry) => !KEPT.test(entry));
    expect(namedBefore.length, "the check finds the paths where they are known to be").toBeGreaterThan(10);

    await migrate();

    expect(homes().filter((entry) => !KEPT.test(entry))).toEqual([]);
    expect(homes().filter((entry) => KEPT.test(entry)).length, "what was said still names the old place").toBeGreaterThan(10);
  });

  it("changes nothing at a second run", async () => {
    await migrate();
    const before = { files: snapshotOf(appDataDir), nodes: filesUnder(appDataDir) };

    const second = await migrate();

    expect(second.status).toBe("SUCCEEDED");
    expect(second.summary).toMatchObject({ scannedCount: 0, migratedCount: 0 });
    const runFiles = (files: typeof before.files) => Object.fromEntries(Object.entries(files).filter(([file]) => !file.includes("_global")));
    expect(runFiles(snapshotOf(appDataDir))).toEqual(runFiles(before.files));
    expect(filesUnder(appDataDir)).toEqual(before.nodes);
  });
});

describe("an attempt that did not finish is finished by the next one (F-18)", () => {
  it("corrects runs that were renamed before the attempt stopped", async () => {
    write(path.join(appDataDir, "applications", "brief-studio", "memory", ".keep"), "");
    for (const [family, runId] of [["agents", "app-agent-run"], ["agent_teams", "app-team-run"]] as const) {
      fs.mkdirSync(appMemory(family), { recursive: true });
      fs.renameSync(memory(family, runId), appMemory(family, runId));
    }
    fs.mkdirSync(appMemory("semantic"), { recursive: true });
    for (const run of RUNS) fs.renameSync(semanticOf(run.semantic), path.dirname(movedKnowledge(run)));
    // What the stopped attempt may have left beside a file.
    const left = write(path.join(RUNS[0]!.moved(), "file_changes.json.moved-paths.tmp"), "half written");

    const result = await migrate();

    expect(result.status).toBe("SUCCEEDED");
    expect(detailsWith(result, "MIGRATED")).toEqual([
      expect.stringMatching(/^applications\/brief-studio\/memory\/agent_teams\/app-team-run: stored paths corrected in \d+ file\(s\)$/),
      expect.stringMatching(/^applications\/brief-studio\/memory\/agents\/app-agent-run: stored paths corrected in \d+ file\(s\)$/),
    ]);
    expect(fs.existsSync(left)).toBe(false);
    for (const run of RUNS) expect(await picturesSent(run.moved(), run.runId), run.label).toEqual([PICTURE, DIAGRAM]);
  });

  it("fails on a file it cannot write, corrects the other runs, and finishes it at the next start", async () => {
    const locked = path.join(memory("agents", "app-agent-run"), "raw_traces_archive");
    fs.chmodSync(locked, 0o555);
    const movedLocked = path.join(RUNS[0]!.moved(), "raw_traces_archive");
    try {
      const result = await migrate();

      expect(result.status).toBe("FAILED");
      expect(detailsWith(result, "FAILED")).toEqual([expect.stringMatching(
        /^applications\/brief-studio\/memory\/agents\/app-agent-run\/raw_traces_archive\/raw_traces_older\.jsonl: its stored paths could not be corrected: /)]);
      expect(jsonLines(path.join(movedLocked, "raw_traces_older.jsonl"))[0]!.media.images, "left as it was")
        .toEqual([path.join(memory("agents", "app-agent-run"), "context_files", "picture.png")]);
      for (const run of RUNS) expect(await picturesSent(run.moved(), run.runId), run.label).toEqual([PICTURE, DIAGRAM]);
    } finally {
      fs.chmodSync(movedLocked, 0o755);
    }

    const next = await migrate();

    expect(next.status).toBe("SUCCEEDED");
    expect(detailsWith(next, "MIGRATED")).toEqual(["applications/brief-studio/memory/agents/app-agent-run: stored paths corrected in 1 file(s)"]);
    expect(jsonLines(path.join(movedLocked, "raw_traces_older.jsonl"))[0]!.media.images)
      .toEqual([path.join(RUNS[0]!.moved(), "context_files", "picture.png")]);
  });

  it("leaves a part that is not JSON and names the old folder, with a warning, and an unfinished last line", async () => {
    const old = memory("agents", "app-agent-run");
    const active = path.join(old, "raw_traces_active.jsonl");
    const broken = `{"media":{"images":["${old}/context_files/picture.png"]\n`;
    const unfinished = `{"id":"rt_cut","content":"${old}`;
    fs.writeFileSync(active, `${broken}${fs.readFileSync(active, "utf8")}${unfinished}`);

    const result = await migrate();

    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(detailsWith(result, "SKIPPED")).toEqual([
      "applications/brief-studio/memory/agents/app-agent-run/raw_traces_active.jsonl: left as it is: a part that names the old memory folder is not JSON"]);
    const corrected = fs.readFileSync(path.join(RUNS[0]!.moved(), "raw_traces_active.jsonl"), "utf8");
    expect(corrected.startsWith(broken)).toBe(true);
    expect(corrected.endsWith(unfinished)).toBe(true);
    expect(corrected).toContain(`"images":["${path.join(RUNS[0]!.moved(), "context_files", "diagram.png")}"]`);
  });
});

describe("paths as Windows writes them", () => {
  const data = "C:\\Users\\example\\autobyteus";
  const old = `${data}\\memory`;
  const moved = `${data}\\applications\\brief-studio\\memory\\agents\\run-1`;
  const correction = storedPathCorrection(old, new Map([["agents/run-1", moved]]));
  const corrected = (name: string, content: string) => correction.correct(storedFileNamed(name, false)!, Buffer.from(content)).content?.toString();
  const forward = (value: string) => value.replaceAll("\\", "/");

  it("finds the memory folder with JSON's doubled backslashes and with forward slashes, and keeps each file's style", () => {
    const snapshot = JSON.stringify({ messages: [{ role: "user", content: `see ${old}\\agents\\run-1\\a.png`,
      image_urls: [`${old}\\agents\\run-1\\working_context_media\\a.png`, `${old}\\agents\\run-2\\b.png`] }] });
    expect(snapshot).toContain("C:\\\\Users\\\\example");
    expect(JSON.parse(corrected("working_context_snapshot.json", snapshot)!).messages[0]).toEqual({ role: "user",
      content: `see ${old}\\agents\\run-1\\a.png`, image_urls: [`${moved}\\working_context_media\\a.png`, `${old}\\agents\\run-2\\b.png`] });

    const changes = JSON.stringify({ version: 2, entries: [{ path: forward(`${old}\\agents\\run-1\\semantic.md`) }] }, null, 2);
    expect(corrected("file_changes.json", changes)).toBe(
      JSON.stringify({ version: 2, entries: [{ path: forward(`${moved}\\semantic.md`) }] }, null, 2));
  });

  it("changes a folder of the same start, a path elsewhere and other fields not at all", () => {
    expect(corrected("communication_messages_active.jsonl", `${JSON.stringify({
      content: `${old}\\agents\\run-1\\a.png`, referenceFiles: [`${old}\\agents\\run-10\\a.png`, `${data}\\other\\agents\\run-1\\a.png`] })}\n`))
      .toBeUndefined();
  });
});
