/**
 * Old workspace skill links after an agent package moved, through the BUILT server (autobyteus-7, UC-001 to UC-004).
 *
 * A package moves from one folder to another (for a user: from a local folder to a GitHub copy, and back). Skill links
 * AutoByteus made stay in a workspace when it is ended by force, and releases before autobyteus-7 left them at a package
 * removal too. The node under test:
 * - removes a package's unused links with the package and leaves everything else (AC-001, AC-003); the agent then starts
 *   from the other folder, and back (AC-002);
 * - refuses a start that old links block with `OLD_SKILL_LINKS`, removes them on `replaceOldSkillLinks` and starts on
 *   the message sent again (AC-004, AC-005, AC-006), also for a team member;
 * - names the agent that still uses the old copy and leaves it alone (AC-007).
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, GraphQL and the run WebSockets, and the Codex
 * runtime, which links skills into the workspace, over the test-owned fake app server. No Codex program or account.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/skills/old-skill-links-after-package-move.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { removeRunningRunRecord, runningRunRecordPath } from "../../../src/restart-resume/running-run-record.js";
import { agentStreamFramesOf, memberStreamPath, waitConnected } from "../helpers/agent-stream-frames.js";
import { flattenE2eConfiguredAgentExecutions } from "../helpers/team-run-metadata-helpers.js";
import { buildE2eClientCommandIds, sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";

type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type Json = Record<string, any>;
type Stream = { socket: WebSocket; frames: Array<{ type: string; payload: Json }> };
type Copy = "a" | "b";

const CODEX_FAKE = fileURLToPath(new URL("../../fixtures/codex-usage-limit-app-server.mjs", import.meta.url));
const CODEX = { llmModelIdentifier: "gpt-e2e", llmConfig: null, autoExecuteTools: true, runtimeKind: "codex_app_server" };
const AGENT = "a7-reviewer";
const AGENT_NAME = "A7 Reviewer";
/** The agent's two skills, a skill of the package's other agent, and one that only the first copy has. */
const SKILL_OWNERS: Record<string, string> = {
  "a7-alpha": AGENT, "a7-beta": AGENT, "a7-gamma": "a7-writer", "a7-retired": "a7-writer",
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => T | undefined, seen: () => unknown, timeoutMs = 90_000): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = read();
    if (value !== undefined) return value;
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${label}; seen: ${JSON.stringify(seen()).slice(0, 2000)}`);
};
const writeSkill = (folder: string, name: string, text: string): void => {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "SKILL.md"), `---\nname: ${name}\ndescription: Invented notes.\n---\n${text}\n`);
};
/** Every file of a folder with its text, and every sub-folder. */
const contentsOf = (folder: string): string[] => (fs.readdirSync(folder, { recursive: true }) as string[]).sort()
  .map((name) => {
    const full = path.join(folder, name);
    return fs.statSync(full).isFile() ? `${name}: ${fs.readFileSync(full, "utf8")}` : `${name}/`;
  });

describe("old workspace skill links after a package moved (autobyteus-7)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `old-skill-links-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const owned = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "old-skill-links-")));
  const turnLog = path.join(owned, "codex-turns.jsonl");
  const readOnlyFolders: string[] = [];
  const sockets: WebSocket[] = [];
  let server: RunningServer | undefined;
  let port = 0;
  let importedId: string | null = null;
  let marks = 0;

  const from = (copy: Copy) => path.join(owned, `from-${copy}`);
  const skill = (copy: Copy, name: string) => path.join(from(copy), "agents", SKILL_OWNERS[name]!, "skills", name);
  const elsewhere = (name: string) => {
    const folder = path.join(owned, "elsewhere", name);
    writeSkill(folder, name, "From neither copy.");
    return folder;
  };
  const skillsFolder = (workspace: string, runtimeFolder = ".codex") => path.join(workspace, runtimeFolder, "skills");
  const leave = (workspace: string, name: string, target: string, runtimeFolder = ".codex") => {
    fs.mkdirSync(skillsFolder(workspace, runtimeFolder), { recursive: true });
    fs.symlinkSync(target, path.join(skillsFolder(workspace, runtimeFolder), name));
  };
  /** What a runtime's skills folder of the workspace holds: each link's own text, or what else is there. */
  const entries = (workspace: string, runtimeFolder = ".codex"): Record<string, string> => {
    const folder = skillsFolder(workspace, runtimeFolder);
    if (!fs.existsSync(folder)) return {};
    return Object.fromEntries(fs.readdirSync(folder).sort().map((name) => {
      const entry = path.join(folder, name);
      return [name, fs.lstatSync(entry).isSymbolicLink() ? fs.readlinkSync(entry) : "(not a link)"];
    }));
  };
  const ownLinks = (copy: Copy) => ({ "a7-alpha": skill(copy, "a7-alpha"), "a7-beta": skill(copy, "a7-beta") });
  const taken = (mark: string) => fs.existsSync(turnLog) && fs.readFileSync(turnLog, "utf8").includes(mark);

  const graphql = async (query: string, variables: Json = {}): Promise<Json> => {
    const response = await fetch(`${server!.serverUrl}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  };

  const startNode = async (): Promise<void> => {
    server = await startBuiltTestServer({
      runtimeRoot, port, timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(owned, "home"), OLLAMA_HOSTS: "http://127.0.0.1:9",
        CODEX_APP_SERVER_COMMAND: CODEX_FAKE, CODEX_FAKE_MODEL: CODEX.llmModelIdentifier, CODEX_FAKE_LOG: turnLog,
      }),
    });
  };
  /**
   * The node ends without releasing anything, as a forced quit does: the links it made stay.
   *
   * Its record of the running runs goes with it. A node that has run for a few seconds records them, and its next start
   * brings them back holding their links, which a removal then rightly keeps. These cases are about links whose agent
   * does not come back (as a team's other members do not), so the result must not depend on how long the run was open
   * or how fast the next start is.
   */
  const killNode = async (): Promise<void> => {
    const closed = new Promise((resolve) => server!.child.once("close", resolve));
    server!.child.kill("SIGKILL");
    await closed;
    await removeRunningRunRecord(runningRunRecordPath(runtimeRoot));
  };

  const writePackage = (copy: Copy): void => {
    const agents = [
      { agent: AGENT, name: AGENT_NAME, skills: ["a7-alpha", "a7-beta"] },
      { agent: "a7-writer", name: "A7 Writer", skills: copy === "a" ? ["a7-gamma", "a7-retired"] : ["a7-gamma"] },
    ];
    for (const { agent, name, skills } of agents) {
      const folder = path.join(from(copy), "agents", agent);
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, "agent.md"), `---\nname: ${name}\ndescription: Invented agent.\nrole: assistant\n---\n\nReview.\n`);
      fs.writeFileSync(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames: [], skillNames: skills }));
      for (const skillName of skills) writeSkill(path.join(folder, "skills", skillName), skillName, `${skillName} of copy ${copy}.`);
    }
  };
  const importPackage = async (copy: Copy): Promise<void> => {
    const list = (await graphql("mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId path } }",
      { input: { sourceKind: "LOCAL_PATH", source: from(copy) } })).importAgentPackage as Json[];
    importedId = list.find((entry) => entry.path === from(copy))!.packageId as string;
  };
  const removePackage = async (): Promise<void> => {
    if (!importedId) return;
    const left = (await graphql("mutation($id: String!) { removeAgentPackage(packageId: $id) { packageId } }",
      { id: importedId })).removeAgentPackage as Json[];
    expect(left.map((entry) => entry.packageId)).not.toContain(importedId);
    importedId = null;
  };
  /** Removes the package in use, then imports the copy: the order the user follows in Settings. */
  const usePackage = async (copy: Copy): Promise<void> => {
    await removePackage();
    await importPackage(copy);
  };
  const newWorkspace = async (name: string): Promise<string> => {
    const root = path.join(owned, name);
    fs.mkdirSync(root);
    await graphql("mutation($input: CreateWorkspaceInput!) { createWorkspace(input: $input) { workspaceId } }",
      { input: { rootPath: root } });
    return root;
  };

  const open = async (route: string): Promise<Stream> => {
    const socket = new WebSocket(`ws://127.0.0.1:${port}${route}`);
    sockets.push(socket);
    const frames: Stream["frames"] = [];
    socket.on("message", (raw: unknown) => frames.push(...agentStreamFramesOf(JSON.parse(String(raw)))));
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await waitConnected(frames).catch((error: Error) => { throw new Error(`${route}: ${error.message}: ${JSON.stringify(frames)}`); });
    return { socket, frames };
  };
  /** A new chat as the app makes it: the run is prepared, and its first message starts the agent. */
  const prepare = async (workspace: string) => {
    const result = (await graphql("mutation($input: CreateAgentRunInput!) { prepareAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId: AGENT, workspaceRootPath: workspace, ...CODEX } })).prepareAgentRun as Json;
    expect(result.success, result.message).toBe(true);
    return { runId: result.runId as string, stream: await open(`/ws/agent/${result.runId}`) };
  };
  /** Sends a message and returns the command's answer; an accepted message's turn must then complete. */
  const send = async (stream: Stream, runId: string, turns: Stream = stream) => {
    const mark = `MARK-${++marks}.`;
    const ids = buildE2eClientCommandIds();
    const [sentAt, turnsAt] = [stream.frames.length, turns.frames.length];
    sendE2eSendMessageCommand(stream.socket, { ...ids, agent_run_id: runId, content: `Hello ${mark}` });
    const answer = await waitUntil(`the answer to ${mark}`, () => stream.frames.slice(sentAt)
      .find((frame) => frame.payload.message_id === ids.message_id && "accepted" in frame.payload)?.payload,
    () => [stream.frames.slice(sentAt), turns.frames.slice(turnsAt)]);
    if (answer.accepted) {
      const end = await waitUntil(`the turn of ${mark}`, () => turns.frames.slice(turnsAt)
        .find((frame) => ["TURN_COMPLETED", "TURN_FAILED", "ERROR"].includes(frame.type)), () => turns.frames.slice(turnsAt));
      expect(end.type, JSON.stringify(end.payload)).toBe("TURN_COMPLETED");
      expect(taken(mark)).toBe(true);
    } else {
      expect(taken(mark), "a refused message reaches no runtime").toBe(false);
    }
    return { accepted: answer.accepted as boolean, code: answer.code as string, message: String(answer.message ?? "") };
  };
  const replace = async (runId: string): Promise<number> =>
    (await graphql("mutation($id: String!) { replaceOldSkillLinks(agentRunId: $id) }", { id: runId })).replaceOldSkillLinks as number;

  beforeAll(async () => {
    fs.mkdirSync(path.join(owned, "home"));
    writePackage("a");
    writePackage("b");
    port = await reserveLoopbackPort();
    await startNode();
  }, 420_000);

  afterAll(async () => {
    for (const socket of sockets) socket.terminate();
    if (server && server.child.exitCode === null && server.child.signalCode === null) {
      await server.stop().catch(() => server!.child.kill("SIGKILL"));
    }
    for (const folder of readOnlyFolders) fs.chmodSync(folder, 0o755);
    await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(owned, { recursive: true, force: true });
  }, 60_000);

  it("removes a package's unused links with it, keeps everything else, and starts the agent from the other folder and back", async () => {
    await usePackage("a");
    const workspace = await newWorkspace("moved");
    const first = await prepare(workspace);
    expect((await send(first.stream, first.runId)).accepted).toBe(true);
    expect(entries(workspace)).toEqual(ownLinks("a"));

    // A saved workspace whose skills folder cannot be written to, and one whose folder is gone.
    const readOnly = await newWorkspace("read-only");
    leave(readOnly, "a7-alpha", skill("a", "a7-alpha"));
    readOnlyFolders.push(skillsFolder(readOnly));
    fs.chmodSync(skillsFolder(readOnly), 0o555);
    fs.rmSync(await newWorkspace("deleted"), { recursive: true });

    await killNode();
    await startNode();
    expect(entries(workspace)).toEqual(ownLinks("a"));

    // A running agent that uses the package's skills in a second workspace.
    const held = await newWorkspace("held");
    const holder = await prepare(held);
    expect((await send(holder.stream, holder.runId)).accepted).toBe(true);

    // The project's own entries, and the links other runtimes and other agents of the package made.
    writeSkill(path.join(skillsFolder(workspace), "own-folder"), "own-folder", "The project's own.");
    writeSkill(path.join(workspace, "notes"), "notes", "The project's own.");
    const ownRelative = path.join("..", "..", "notes");
    const relativeToPackage = path.relative(skillsFolder(workspace), skill("a", "a7-retired"));
    leave(workspace, "own-relative", ownRelative);
    leave(workspace, "a7-retired", relativeToPackage);
    leave(workspace, "alpha-copy", skill("a", "a7-alpha"));
    leave(workspace, "a7-gamma", skill("a", "a7-gamma"));
    const otherTarget = elsewhere("a7-alpha");
    leave(workspace, "a7-alpha", otherTarget, ".claude");
    leave(workspace, "a7-beta", skill("a", "a7-beta"), ".claude");
    leave(workspace, "a7-alpha", skill("a", "a7-alpha"), ".grok");
    leave(workspace, "a7-beta", skill("a", "a7-beta"), ".dsh");

    const packageBefore = contentsOf(from("a"));
    expect(packageBefore.length).toBeGreaterThan(8);
    await removePackage();

    const projectsOwn = {
      "a7-retired": relativeToPackage, "alpha-copy": skill("a", "a7-alpha"),
      "own-folder": "(not a link)", "own-relative": ownRelative,
    };
    expect(entries(workspace)).toEqual(projectsOwn);
    expect(entries(workspace, ".claude")).toEqual({ "a7-alpha": otherTarget });
    expect(entries(workspace, ".grok")).toEqual({});
    expect(entries(workspace, ".dsh")).toEqual({});
    expect(entries(held)).toEqual(ownLinks("a"));
    // Root writes into a read-only folder, so there the link can be removed.
    if (process.getuid?.() !== 0) expect(entries(readOnly)).toEqual({ "a7-alpha": skill("a", "a7-alpha") });
    expect(contentsOf(from("a"))).toEqual(packageBefore);

    await importPackage("b");
    const moved = await prepare(workspace);
    expect((await send(moved.stream, moved.runId)).accepted).toBe(true);
    expect(entries(workspace)).toEqual({ ...projectsOwn, ...ownLinks("b") });

    // And back, again over the links an ended node left.
    await killNode();
    await startNode();
    await removePackage();
    expect(entries(workspace)).toEqual(projectsOwn);
    await importPackage("a");
    const back = await prepare(workspace);
    expect((await send(back.stream, back.runId)).accepted).toBe(true);
    expect(entries(workspace)).toEqual({ ...projectsOwn, ...ownLinks("a") });
  }, 420_000);

  it("refuses a continued chat on old links, replaces them on one confirmation and starts on the message sent again, also after a restart", async () => {
    await usePackage("a");
    const workspace = await newWorkspace("refused");
    const run = await prepare(workspace);
    expect((await send(run.stream, run.runId)).accepted).toBe(true);
    await killNode();
    await startNode();
    await usePackage("b");
    // Old links as a release without this cleanup left them when their package was removed.
    for (const name of ["a7-alpha", "a7-beta", "a7-gamma", "a7-retired"]) leave(workspace, name, skill("a", name));
    const otherTool = elsewhere("other-tool");
    leave(workspace, "other-tool", otherTool);
    const before = entries(workspace);

    const expectRefusal = async (stream: Stream): Promise<void> => {
      const refusal = await send(stream, run.runId);
      expect(refusal).toMatchObject({ accepted: false, code: "OLD_SKILL_LINKS" });
      expect(refusal.message).toContain("This workspace still gets 3 skills from an old location, so the agent could not start.");
      expect(refusal.message).toContain(`Old location: ${from("a")}\nNew location: ${from("b")}`);
      expect(refusal.message).toContain("Choose Use new location");
      expect(entries(workspace)).toEqual(before);
    };
    await expectRefusal(await open(`/ws/agent/${run.runId}`));

    // Restarted between the card and the press: nothing is left to confirm, and nothing is removed.
    await server!.stop();
    await startNode();
    expect(await replace(run.runId)).toBe(0);
    expect(entries(workspace)).toEqual(before);
    const stream = await open(`/ws/agent/${run.runId}`);
    await expectRefusal(stream);

    expect(await replace(run.runId)).toBe(3);
    expect(await replace(run.runId)).toBe(0);
    expect((await send(stream, run.runId)).accepted).toBe(true);
    expect(entries(workspace)).toEqual({ ...ownLinks("b"), "a7-retired": skill("a", "a7-retired"), "other-tool": otherTool });
  }, 300_000);

  it("leaves a link that changed after the refusal, and never offers the project's own relative link", async () => {
    await usePackage("b");
    const changed = await newWorkspace("changed");
    leave(changed, "a7-alpha", skill("a", "a7-alpha"));
    leave(changed, "a7-beta", skill("a", "a7-beta"));
    const run = await prepare(changed);
    expect(await send(run.stream, run.runId)).toMatchObject({ accepted: false, code: "OLD_SKILL_LINKS" });
    const repointed = elsewhere("a7-beta");
    fs.unlinkSync(path.join(skillsFolder(changed), "a7-beta"));
    leave(changed, "a7-beta", repointed);
    expect(await replace(run.runId)).toBe(1);
    expect(entries(changed)).toEqual({ "a7-beta": repointed });

    const project = await newWorkspace("project");
    writeSkill(path.join(project, "own", "a7-alpha"), "a7-alpha", "The project's own.");
    const relative = path.join("..", "..", "own", "a7-alpha");
    leave(project, "a7-alpha", relative);
    const own = await prepare(project);
    const refusal = await send(own.stream, own.runId);
    expect(refusal.accepted).toBe(false);
    expect(refusal.code).not.toBe("OLD_SKILL_LINKS");
    expect(refusal.message).toContain("Workspace skill path collision");
    expect(await replace(own.runId)).toBe(0);
    expect(entries(project)).toEqual({ "a7-alpha": relative });
  }, 300_000);

  it("names the agent that still uses the old copy, leaves it working, and starts once it is stopped", async () => {
    await usePackage("a");
    const workspace = await newWorkspace("used");
    const running = await prepare(workspace);
    expect((await send(running.stream, running.runId)).accepted).toBe(true);
    await usePackage("b");
    expect(entries(workspace)).toEqual(ownLinks("a"));

    const next = await prepare(workspace);
    const refusal = await send(next.stream, next.runId);
    expect(refusal.accepted).toBe(false);
    expect(refusal.code).not.toBe("OLD_SKILL_LINKS");
    expect(refusal.message).toContain(
      `is still used from its old location by ${AGENT_NAME}. Stop that agent, then send your message again.`);
    expect(refusal.message).toContain(`Old location: ${from("a")}\nNew location: ${from("b")}`);
    expect(await replace(next.runId)).toBe(0);
    expect((await send(running.stream, running.runId)).accepted).toBe(true);
    expect(entries(workspace)).toEqual(ownLinks("a"));

    const stopped = await graphql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message } }",
      { id: running.runId });
    expect(stopped.terminateAgentRun.success, stopped.terminateAgentRun.message).toBe(true);
    expect((await send(next.stream, next.runId)).accepted).toBe(true);
    expect(entries(workspace)).toEqual(ownLinks("b"));
  }, 300_000);

  it("reports a team member's refused start on the member's own stream with the code its card needs", async () => {
    await usePackage("b");
    const workspace = await newWorkspace("team");
    for (const name of ["a7-alpha", "a7-beta"]) leave(workspace, name, skill("a", name));
    const teamDefinitionId = (await graphql(
      "mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }",
      { input: { name: "a7-team", description: "Invented team.", instructions: "Answer.", coordinatorMemberName: "lead", nodes: [
        { memberName: "lead", ref: AGENT, refScope: "SHARED" }, { memberName: "reviewer", ref: AGENT, refScope: "SHARED" },
      ] } })).createAgentTeamDefinition.id as string;
    const config = { workspaceRootPath: workspace, ...CODEX };
    const created = (await graphql(
      "mutation($input: CreateAgentTeamRunInput!) { createAgentTeamRun(input: $input) { success message teamRunId } }",
      { input: { teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...config }],
        memberConfigs: ["/lead", "/reviewer"].map((memberAddress) => ({ memberAddress, agentDefinitionId: AGENT, ...config })) } }))
      .createAgentTeamRun as Json;
    expect(created.success, created.message).toBe(true);
    const tree = (await graphql("query($id: String!) { getTeamRunResumeConfig(teamRunId: $id) { executionTree } }",
      { id: created.teamRunId })).getTeamRunResumeConfig.executionTree as Json;
    const memberRunId = flattenE2eConfiguredAgentExecutions(tree).find((member) => member.memberName === "reviewer")!.agentRunId;
    const team = await open(`/ws/agent-team/${created.teamRunId}`);
    const member = await open(memberStreamPath(memberRunId, "agent_team", created.teamRunId));

    // An accepted team command has no answer of its own: the member's stream shows its card or its turn.
    const tell = async () => {
      const mark = `MARK-${++marks}.`;
      const at = member.frames.length;
      sendE2eSendMessageCommand(team.socket, { agent_run_id: memberRunId, content: `Hello ${mark}` });
      const end = await waitUntil(`the member's answer to ${mark}`, () => member.frames.slice(at)
        .find((frame) => ["TURN_COMPLETED", "TURN_FAILED", "ERROR"].includes(frame.type)), () => member.frames.slice(at));
      return { mark, end };
    };
    const refused = await tell();
    expect(refused.end.type).toBe("ERROR");
    expect(refused.end.payload.code, JSON.stringify(refused.end.payload)).toBe("OLD_SKILL_LINKS");
    expect(refused.end.payload.message).toContain(`Old location: ${from("a")}\nNew location: ${from("b")}`);
    expect(taken(refused.mark)).toBe(false);
    expect(entries(workspace)).toEqual(ownLinks("a"));

    expect(await replace(memberRunId)).toBe(2);
    const started = await tell();
    expect(started.end.type, JSON.stringify(started.end.payload)).toBe("TURN_COMPLETED");
    expect(taken(started.mark)).toBe(true);
    expect(entries(workspace)).toEqual(ownLinks("b"));
  }, 300_000);
});
