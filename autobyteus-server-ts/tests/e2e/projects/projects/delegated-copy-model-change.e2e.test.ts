import "reflect-metadata";
import { StandaloneStoppedRunSelectionUpdater } from "../../../../src/agent-execution/services/standalone-stopped-run-selection-updater.js";
import { StandaloneAgentRunLifecycleService } from "../../../../src/agent-execution/services/standalone-agent-run-lifecycle-service.js";
import { AgentTeamRunManager } from "../../../../src/agent-team-execution/services/agent-team-run-manager.js";
import { TeamRunHistoryCatalogService } from "../../../../src/run-history/services/team-run-history-catalog-service.js";
import { TeamRunExecutionTreeStore } from "../../../../src/run-history/store/team-run-execution-tree-store.js";
import { ConfiguredAgentExecutionHandle } from "../../../../src/agent-collaboration/execution/backends/configured-agent-execution-handle.js";
import fs from "node:fs/promises";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import type { FastifyInstance } from "fastify";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { delegatedConversation } from "../../helpers/own-run-reads.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { flattenE2eConfiguredAgentExecutions } from "../../helpers/team-run-metadata-helpers.js";
import { grokAcpFixturePath } from "../../helpers/grok-fake-cli.js";
import { fileURLToPath } from "node:url";
import { delegatedRunsTree } from "../../helpers/run-tree-delegated.js";

import { historyEntriesOfFrames } from "../../../helpers/history-entries.js";
// A delegated copy's model changed by the user (delegated-copy-model-change SR-004..SR-007: REQ-001..REQ-009,
// AC-001..AC-011) through the real Studio HTTP/GraphQL/WebSocket server, scoped MCP agent tools, the task lifecycle,
// the real model catalog and run history, in the Agent Team and standalone Agent roots. Only the AGY CLI is scripted
// (tests/fixtures/agy-failure-cli.mjs, `linked_skills`): `CALL_TOOL:{...}` makes the agent call the actual tool; every
// launch is logged with its argv, so the model a copy resumes on is proven at the runtime (`--model`).
// DCM-009 (autobyteus-348) a stopped agent copy switches its agent runtime (AGY -> Grok) in the Team, Org and Agent roots: the next
//   message archives exactly the AGY agent's records as one segment and starts the new file with one marker.
// DCM-733: three-member status, all-or-none validation and a reviewer switch with effort.
// DCM-734: idle individual Save interlocks a new message and refuses the wrong sender or shape.
// DCM-735: only the opted-in Team member sees delegated run tools over MCP.
// DCM-736: delivery refuses a retired member model and recovers when the model returns.
// DCM-731/732 (autobyteus-729): real activation during a delayed tree write, member and whole-Team.
// DCM-729/730 (autobyteus-729): manager opts in to delegated tools; Grok holds a real prompt open for
//   refusal and cancellation; AGY records the resumed model (one member, individual copy, whole Team).
// The update() helper below submits exact API scopes, not Settings drafts. A raw "/" patch alone is not
//   the Team-wide action: Settings and the tool supply member patches too (SSR-002 and DCM-730).
// DCM-001 an agent copy: running → the change is refused (its own save: RUN_ACTIVE); Stop (the copy alone, the root keeps running);
//   options; Save; its next message resumes it with its conversation on the chosen model.
// DCM-002 a Team copy: Stop as one unit; a root-only patch leaves member launches unchanged.
// DCM-003 a stopped Team run: the copies' choices and the run's own settings in one Save; one unavailable model
//   refuses the whole Save and writes nothing; after the run is reopened, the copy's next message runs on its choice.
// DCM-004 the standalone Agent root: Stop, Save, resume on the chosen model.
// DCM-005 the Org root: an agent copy and a Team copy are stopped, changed and resumed; the live
//   view receives `delegated_launch_selections_changed`; the same definition delegated again starts on normal resolution
//   (AC-007).
// DCM-006 a Team copy whose member is mid-turn (a fake Grok replaying `cancel.jsonl`: the turn stays open until the server
//   sends `session/cancel`): Stop interrupts it, leaving the PM, nested copy and another copy live.
//   A root-only patch leaves the lead and never-started members unchanged.
// DCM-007 the copy woken by its delegating agent during the edit refuses the Save and records nothing (AC-011); settings
//   that are not an object are refused (AC-006; undeclared settings are left out, SR-004); the Team stream publishes the saved choice; the provider stops offering
//   the chosen model before the resume: the failure is visible, nothing starts, the conversation is kept, and after the
//   user picks another model the copy resumes the same conversation on it (REQ-008).
// DCM-008 one member of a Team copy (the reviewer, after it has run; REQ-001 "any member", the AC-010 scenario): the copy is
//   stopped and only the reviewer gets its own model: it resumes on it in the same conversation, while the coordinator and
//   the never-started member keep their models. Separate exact writes then update only the root and reviewer.
// DCM-010 (autobyteus-9, AC-012, AC-013) a stopped agent copy saved onto the Claude Agent SDK runtime follows the Claude CLI's
//   current model list, which the test changes while the server runs (the scripted `claude` of agent-runtimes-fake-cli.mjs,
//   `claude-models` state): a model it does not offer yet is refused with the "refresh the model list" text, the CLI starts
//   offering it and the Save records it, the CLI offers nothing and the refusal says the list could not be read; each refusal
//   changes nothing; then the copy is saved back onto AGY (a runtime switch there and back).
// About 40 seconds. Run: env -i PATH="$PATH" HOME="$HOME" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 \
//   ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
//   pnpm -C autobyteus-server-ts exec vitest run tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts --no-watch
const { home, priorHome } = await vi.hoisted(async () => {
  if (process.env["RUN_AGY_FAILURE_E2E"] !== "1") return { home: "", priorHome: process.env["HOME"] };
  const nodeFs = await import("node:fs");
  const nodeOs = await import("node:os");
  const nodePath = await import("node:path");
  const priorHome = process.env["HOME"];
  const home = nodeFs.realpathSync(nodeFs.mkdtempSync(nodePath.join(nodeOs.tmpdir(), "dcm-e2e-home-")));
  process.env["HOME"] = home;
  return { home, priorHome };
});
const cli = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const enabled = process.env.RUN_AGY_FAILURE_E2E === "1" && spawnSync(cli, ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;

const AGY = "antigravity_cli";
const MODEL = "gemini-3.8-flash-low";
const ALT = "dcm-alt-model";
const ALT2 = "dcm-alt2-model";
const NOT_OFFERED = "dcm-no-such-model";
const CLAUDE = "claude_agent_sdk";
const NEW_CLAUDE_MODEL = "claude-new-model";
const GROK = "grok_build";
const GROK_MODEL = "grok-4.7";
const FAKE_RUNTIME_CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../fixtures/agent-runtimes-fake-cli.mjs");
const FAKE_GROK_SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../fixtures/grok-acp/fake-grok-cli.mjs");
type Kind = "agent" | "team" | "org";
type Frame = { type: string; payload: Record<string, any> };
type Rec = Record<string, any>;

const segment = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const callTool = (name: string, args: object) => `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const objectsIn = (value: unknown): Rec[] => {
  if (Array.isArray(value)) return value.flatMap(objectsIn);
  if (!value || typeof value !== "object") return [];
  return [value as Rec, ...Object.values(value).flatMap(objectsIn)];
};
const calledResults = (conversation: unknown): string[] => (Array.isArray(conversation) ? conversation : []).flatMap((entry) => {
  const strings = objectsIn(entry).flatMap((record) => Object.values(record)).filter((value): value is string =>
    typeof value === "string" && value.includes("CALLED:"));
  return strings.length ? [strings[0]!.slice(strings[0]!.indexOf("CALLED:") + "CALLED:".length)] : [];
});
const toolResult = (called: string): Rec => {
  const raw = JSON.parse(called) as Rec;
  if (raw.structuredContent && typeof raw.structuredContent === "object") return raw.structuredContent;
  const text = raw.content?.find?.((part: any) => part.type === "text")?.text;
  try { return JSON.parse(text); } catch { return { text: text ?? called, isError: raw.isError === true }; }
};

suite("A delegated copy's model changed by the user: stop, choose, resume (real HTTP/WS/scoped MCP, task lifecycle, catalog; scripted AGY)", () => {
  let dataDir = "", workspace = "", argvLog = "", app: FastifyInstance | undefined, url!: URL;
  const sockets: WebSocket[] = [];
  const active: Array<{ kind: Kind; rootId: string }> = [];
  let grokDir = "", grokRecord = "", claudeDir = "";
  /** The scripted Claude CLI's offered models, changed while the server runs: ids, comma-separated, or `none`. */
  const claudeOffers = async (models: string) => fs.writeFile(path.join(claudeDir, "claude-models"), models);
  const ids: Record<string, string> = {};
  const names: Record<string, string> = {};
  const savedEnv = new Map<string, string | undefined>();

  const graphql = async <T = any>(query: string, variables?: Record<string, unknown>): Promise<T> => {
    const response = await fetch(new URL("/graphql", url), { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  const config = (model = MODEL) => ({ workspaceRootPath: workspace, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: AGY });
  const agentDefinition = async (key: string, toolNames: string[], defaultLaunchConfig: Rec | null = null) => {
    names[key] = `DCM ${key} ${randomUUID().slice(0, 6)}`;
    ids[key] = (await graphql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
      { input: { name: names[key], role: "assistant", description: `${key} (delegated copy model change E2E)`, instructions: "Follow the user's request.", toolNames,
        ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}) } })).createAgentDefinition.id;
  };
  const teamDefinition = async (key: string, members: Record<string, string>, coordinator = "lead") => {
    names[key] = `DCM ${key} ${randomUUID().slice(0, 6)}`;
    ids[key] = (await graphql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: names[key], description: `${key} team`, instructions: "Follow requests.", coordinatorMemberName: coordinator,
        nodes: Object.entries(members).map(([memberName, ref]) => ({ memberName, ref: ids[ref], refScope: "SHARED" })) } })).createAgentTeamDefinition.id;
  };
  const connect = async (route: string, id: string, ready: (frames: Frame[]) => boolean) => {
    const socket = new WebSocket(`ws://${url.host}/ws/${route}/${id}`);
    sockets.push(socket);
    const frames: Frame[] = [];
    socket.on("message", (raw: unknown) => frames.push(JSON.parse(String(raw))));
    await new Promise<void>((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
    await until(() => ready(frames), `${route} stream ready`);
    return { socket, frames };
  };
  /** AGY launches so far: the run each belongs to and its `--model`. */
  const agyLaunches = async () => (await fs.readFile(argvLog, "utf8").catch(() => "")).trim().split("\n").filter(Boolean).map((line) => {
    const entry = JSON.parse(line) as { argv: string[]; cwd: string };
    const index = entry.argv.indexOf("--model");
    const conversation = entry.argv.indexOf("--conversation");
    return { runId: /([^/]+)\/agy-project$/.exec(entry.cwd)?.[1] ?? entry.cwd, model: index >= 0 ? entry.argv[index + 1] ?? null : null,
      conversation: conversation >= 0 ? entry.argv[conversation + 1] ?? null : null };
  });
  /** Working directories of live scripted AGY processes (one per running agent: `…/<runId>/agy-project`). */
  const liveAgyCwds = (): string[] => spawnSync("pgrep", ["-f", "agy-failure-cli"], { encoding: "utf8" }).stdout.trim().split("\n")
    .filter(Boolean).map((pid) => (spawnSync("lsof", ["-a", "-d", "cwd", "-p", pid, "-Fn"], { encoding: "utf8" }).stdout
      .split("\n").find((line) => line.startsWith("n")) ?? "").slice(1));
  const agyLive = (runId: string) => liveAgyCwds().some((cwd) => cwd.includes(`/${runId}/`));
  /** Client messages the fake Grok agent received (FAKE_ACP_RECORD), by method. */
  const grokMethods = async () => (await fs.readFile(grokRecord, "utf8").catch(() => "")).trim().split("\n").filter(Boolean)
    .map((line) => { try { return (JSON.parse(line) as Rec).method as string | undefined; } catch { return undefined; } }).filter(Boolean);
  const launchesOf = async (runId: string, from = 0) => (await agyLaunches()).slice(from).filter((entry) => entry.runId === runId).map((entry) => entry.model);
  const terminate = async (kind: Kind, rootId: string) => {
    const result = kind === "agent"
      ? (await graphql(`mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}`, { id: rootId })).terminateAgentRun
      : kind === "team"
        ? (await graphql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}`, { id: rootId })).terminateAgentTeamRun
        : (await graphql(`mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success message}}`, { id: rootId })).terminateAgentOrgRun;
    expect(result.success, result.message).toBe(true);
    const index = active.findIndex((run) => run.rootId === rootId);
    if (index >= 0) active.splice(index, 1);
  };
  // autobyteus-461 rule 2 (SR-064, SR-065): a delegated run is stopped, saved and offered models through its own calls; the
  // delegator's Settings compose its Save from each run's own stopped-run save. The root arguments are kept for the call sites.
  const stop = async (_rootKind: string, _rootRunId: string, target: Rec) => target.teamRunId
    ? (await graphql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}`, { id: target.teamRunId })).terminateAgentTeamRun
    : (await graphql(`mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}`, { id: target.agentRunId })).terminateAgentRun;
  const isRunActive = async (target: Rec) => target.teamRunId
    ? Boolean((await graphql(`query($id:String!){getTeamRunResumeConfig(teamRunId:$id){isActive}}`, { id: target.teamRunId })).getTeamRunResumeConfig?.isActive)
    : Boolean((await graphql(`query($id:String!){getAgentRunResumeConfig(runId:$id){isActive}}`, { id: target.agentRunId })).getAgentRunResumeConfig?.isActive);
  /** A second Stop of a stopped run does nothing: the run stays stopped (the removed service answered ALREADY_STOPPED). */
  const stopAgain = async (target: Rec) => { await stop("", "", target); expect(await isRunActive(target), "a second Stop leaves it stopped").toBe(false); };
  /** The Save, as the editor composes it (SR-064): each change on its run's own stopped-run save, in row order; the first refusal ends it. */
  const update = async (_rootKind: string, _rootRunId: string, changes: Rec[], configuredPatches?: Rec[]) => {
    if (configuredPatches?.length) throw new Error("configured patches go to the delegator's own save; not used by this suite");
    let last: Rec = { success: true, outcome: "UPDATED", message: null };
    for (const change of changes) {
      const { runtimeKind, llmModelIdentifier, llmConfig } = change.selection as Rec;
      last = change.teamRunId
        ? (await graphql(`mutation($input:UpdateTeamRunSelectionsInput!){updateTeamRunSelections(input:$input){success outcome message}}`,
          { input: { teamRunId: change.teamRunId, selectionPatches: [{ scopeKind: "CONFIGURED_TEAM", scopeAddress: "/", runtimeKind, llmModelIdentifier, llmConfig }] } })).updateTeamRunSelections
        : await (async () => {
          const member = await teamMemberOf(change.agentRunId as string);
          if (member) return (await graphql(`mutation($input:UpdateTeamRunSelectionsInput!){updateTeamRunSelections(input:$input){success outcome message}}`,
            { input: { teamRunId: member.teamRunId, selectionPatches: [{ scopeKind: "CONFIGURED_AGENT", scopeAddress: member.address, runtimeKind, llmModelIdentifier, llmConfig }] } })).updateTeamRunSelections;
          return (await graphql(`mutation($input:UpdateStoppedAgentRunSelectionInput!){updateStoppedAgentRunSelection(input:$input){success outcome message fieldErrors{path message}}}`,
            { input: { agentRunId: change.agentRunId, runtimeKind, llmModelIdentifier, llmConfig } })).updateStoppedAgentRunSelection;
        })();
      if (!last.success) return last;
    }
    return last;
  };
  /** A member of a delegated team run: its team and its address there (from the team's own file). */
  const teamMemberOf = async (agentRunId: string): Promise<{ teamRunId: string; address: string } | null> => {
    const teams = await fs.readdir(path.join(dataDir, "memory", "agent_teams")).catch(() => [] as string[]);
    for (const teamRunId of teams) {
      const tree = JSON.parse(await fs.readFile(path.join(dataDir, "memory", "agent_teams", teamRunId, "team_run_execution_tree.json"), "utf8").catch(() => "null"));
      const member = (tree?.rootTeam?.members ?? []).find((m: Rec) => m.agentRunId === agentRunId);
      if (member) return { teamRunId, address: member.address };
    }
    return null;
  };
  /** A delegated agent run's own file (contract E6: its launch is its own; the delegator keeps no selection). */
  const agentMetadata = async (agentRunId: string): Promise<Rec> => {
    const dir = findDir(path.join(dataDir, "memory", "agents"), agentRunId) ?? path.join(dataDir, "memory", "agents", agentRunId);
    return JSON.parse(await fs.readFile(path.join(dir, "run_metadata.json"), "utf8")) as Rec;
  };
  /** A delegated team run's own file: its default launch and its members (own-team addresses, TC-12). */
  const teamFile = async (teamRunId: string): Promise<Rec> =>
    JSON.parse(await fs.readFile(path.join(dataDir, "memory", "agent_teams", teamRunId, "team_run_execution_tree.json"), "utf8")) as Rec;
  /** The delegator's own Settings save (its configured members), as the editor sends it first in row order (SR-064). */
  const ownTeamSave = async (teamRunId: string, patches: Rec[]) =>
    (await graphql(`mutation($input:UpdateTeamRunSelectionsInput!){updateTeamRunSelections(input:$input){success outcome message}}`,
      { input: { teamRunId, selectionPatches: patches } })).updateTeamRunSelections as Rec;
  /** A run's own model options (SR-065: `agentRunModelOptions` / `teamRunModelOptions`), in the rows the suite reads. */
  const options = async (_rootKind: string, _rootRunId: string, target: Rec) => {
    const rows = target.teamRunId
      ? (await graphql(`query($id:String!){teamRunModelOptions(teamRunId:$id){scopeKind currentModelIdentifier replacements{llmModelIdentifier}}}`, { id: target.teamRunId })).teamRunModelOptions as Rec[]
      : [(await graphql(`query($id:String!){agentRunModelOptions(agentRunId:$id){currentModelIdentifier replacements{llmModelIdentifier}}}`, { id: target.agentRunId })).agentRunModelOptions as Rec];
    return rows.map((row): Rec => ({ ...row, scope: target.teamRunId ? "team" : "agent", agentRunId: target.agentRunId, teamRunId: target.teamRunId }));
  };
  const choice = (model: string, runtimeKind = AGY) => ({ runtimeKind, llmModelIdentifier: model, llmConfig: null });

  beforeAll(async () => {
    dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "dcm-e2e-"));
    workspace = path.join(dataDir, "workspace");
    await fs.mkdir(workspace);
    argvLog = path.join(dataDir, "agy-argv.jsonl");
    await fs.writeFile(path.join(dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    // A member on the fake Grok replays `cancel.jsonl`: its turn stays open until the server sends `session/cancel`.
    grokDir = await fs.mkdtemp(path.join(os.tmpdir(), "dcm-fake-grok-"));
    grokRecord = path.join(grokDir, "acp-client-messages.jsonl");
    await fs.writeFile(path.join(grokDir, "grok"), `#!/bin/sh\nexec "${process.execPath}" "${FAKE_GROK_SCRIPT}" "$@"\n`, { mode: 0o755 });
    claudeDir = await fs.mkdtemp(path.join(os.tmpdir(), "dcm-fake-claude-"));
    await fs.symlink(FAKE_RUNTIME_CLI, path.join(claudeDir, "claude"));
    for (const [key, value] of Object.entries({ AGY_FAKE_CASE: "linked_skills", AGY_FAKE_ARGV_LOG: argvLog, AGY_FAKE_EXTRA_MODELS: `${ALT},${ALT2}`,
      CLAUDE_CODE_EXECUTABLE_PATH: path.join(claudeDir, "claude"), FAKE_RUNTIME_STATE_DIR: claudeDir,
      GROK_BUILD_COMMAND: path.join(grokDir, "grok"), FAKE_ACP_FIXTURE: grokAcpFixturePath("cancel"), FAKE_ACP_RECORD: grokRecord })) {
      savedEnv.set(key, process.env[key]);
      process.env[key] = value;
    }
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    const started = await startStudioE2eRuntimeServer();
    app = started.fastify; url = started.mainUrl;
    await agentDefinition("manager", ["get_agent_status", "get_agent_runtime_model", "update_agent_runtime_model"]);
    await agentDefinition("worker", []);
    await agentDefinition("writer", []);
    await teamDefinition("duo", { lead: "worker", helper: "writer" });
    await teamDefinition("home", { manager: "manager", worker: "worker" }, "manager");
    await agentDefinition("scribe", []);
    await agentDefinition("grokker", [], { runtimeKind: GROK, llmModelIdentifier: GROK_MODEL });
    await agentDefinition("specialist", [], { runtimeKind: AGY, llmModelIdentifier: ALT2 });
    await agentDefinition("fresh", []);
    await teamDefinition("crew", { lead: "worker", slow: "grokker", own: "specialist", fresh: "fresh" });
    await teamDefinition("trio", { lead: "worker", reviewer: "scribe", tester: "fresh" });
    ids.org = (await graphql(`mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}`,
      { input: { name: `DCM Org ${randomUUID().slice(0, 6)}`, description: "Org root", instructions: "Follow requests.", handoffs: [], members: [
        { memberName: "manager", ref: ids.manager, refType: "AGENT", refScope: "SHARED" }] } })).createAgentOrgDefinition.id;
  }, 120_000);

  afterAll(async () => {
    const errors: string[] = [];
    for (const socket of sockets) socket.terminate();
    for (const run of [...active]) await terminate(run.kind, run.rootId).catch((error) => errors.push(String(error)));
    if (app) await app.close();
    await wait(1_000);
    const leftover = spawnSync("pgrep", ["-f", dataDir || "dcm-e2e-unset"], { encoding: "utf8" }).stdout.trim();
    if (dataDir && leftover) errors.push(`processes still referencing the data dir: ${leftover}`);
    if (dataDir) await fs.rm(dataDir, { recursive: true, force: true });
    if (grokDir) await fs.rm(grokDir, { recursive: true, force: true });
    if (claudeDir) await fs.rm(claudeDir, { recursive: true, force: true });
    for (const [key, value] of savedEnv) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    if (home) {
      if (priorHome === undefined) delete process.env["HOME"]; else process.env["HOME"] = priorHome;
      await fs.rm(home, { recursive: true, force: true });
    }
    expect(errors, "owned cleanup").toEqual([]);
  }, 120_000);

  /** A live root with its Manager on AGY/MODEL: its tree, view frames, the Manager's and copy members' tool calls. */
  const startRoot = async (kind: Kind) => {
    let rootId: string, managerRunId: string;
    if (kind === "agent") {
      const created = (await graphql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
        { input: { agentDefinitionId: ids.manager, ...config() } })).createAgentRun;
      expect(created.success, created.message).toBe(true);
      rootId = managerRunId = created.runId;
    } else if (kind === "team") {
      const created = (await graphql(`mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}`,
        { input: { teamDefinitionId: ids.home, teamConfigs: [{ teamAddress: "/", ...config() }], memberConfigs: [
          { memberAddress: "/manager", agentDefinitionId: ids.manager, ...config() },
          { memberAddress: "/worker", agentDefinitionId: ids.worker, ...config() }] } })).createAgentTeamRun;
      expect(created.success, created.message).toBe(true);
      rootId = created.teamRunId;
      const tree = (await graphql(`query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}`, { id: rootId })).getTeamRunResumeConfig.executionTree;
      managerRunId = flattenE2eConfiguredAgentExecutions(tree).find((member) => member.memberAddress === "/manager")!.agentRunId;
    } else {
      const created = (await graphql(`mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}`,
        { input: { agentOrgDefinitionId: ids.org, rootConfiguration: config(), teamOverrides: [], agentOverrides: [] } })).createAgentOrgRun;
      expect(created.success, created.message).toBe(true);
      rootId = created.agentOrgRunId;
      const tree = (await graphql(`query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}`, { id: rootId })).getAgentOrgRunConfig.executionTree;
      managerRunId = (tree.rootOrg.members as Rec[]).find((member) => member.address === "/manager")!.agentRunId;
    }
    active.push({ kind, rootId });
    const input = kind === "agent" ? await connect("agent", rootId, (frames) => frames.some((frame) => frame.type === "CONNECTED")) : null;
    const viewRoute = kind === "agent" ? "agent-collaboration" : kind === "team" ? "agent-team" : "agent-org";
    const isSnapshot = (frame: Frame) => frame.type === (kind === "team" ? "TEAM_EXECUTION_VIEW_SNAPSHOT" : "ROOT_EXECUTION_VIEW_SNAPSHOT");
    const view: { socket: WebSocket; frames: Frame[] } = await connect(viewRoute, rootId, (frames) => frames.some(isSnapshot));
    /** The root's own parts as its stored config holds them. */
    const storedOwnTree = async () => kind === "agent"
      ? (await graphql(`query($id:String!){agentRunCollaboration(runId:$id)}`, { id: rootId })).agentRunCollaboration?.root_agent?.execution_tree ?? null
      : kind === "team"
        ? (await graphql(`query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}`, { id: rootId })).getTeamRunResumeConfig.executionTree
        : (await graphql(`query($id:String!){getAgentOrgRootHistory(orgRunId:$id){org}}`, { id: rootId })).getAgentOrgRootHistory.org;
    // autobyteus-461 SR-084: its own parts, and its delegated runs from its tree (its view and config carry its own parts only).
    const storedTree = async () => ({ own: await storedOwnTree(), delegated: await delegatedRunsTree(graphql, kind, rootId) });
    /** The conversation of the Manager, or of any agent of the run (a copy member, a collaborator) by run ID and address. */
    const conversationOf = async (agentRunId: string, address: string) => {
      // A run this root (or one of its runs) delegated to is read by its own run (autobyteus-461 rule 2).
      const ownRead = await delegatedConversation(graphql, path.join(dataDir, "memory"), rootId, agentRunId);
      if (ownRead) return ownRead;
      if (agentRunId === managerRunId && kind === "agent") return historyEntriesOfFrames((await graphql(`query($id:String!){getRunProjection: agentRunHistoryPage(agentRunId: $id) { conversation: frames }}`, { id: agentRunId })).getRunProjection?.conversation ?? []);
      // An agent root has no other agent of its own: the runs it delegated to are read by their own run (above).
      if (kind === "agent") throw new Error(`agent root ${rootId}: ${agentRunId} is neither the root nor a run it delegated to`);
      if (kind === "team") return historyEntriesOfFrames((await graphql(`query($id:String!,$a:String!){getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_team", runId: $id }) { conversation: frames }}`,
        { id: rootId, a: agentRunId })).getTeamMemberRunProjection?.conversation ?? []);
      return historyEntriesOfFrames((await graphql(`query($id:String!,$a:String!){getAgentOrgMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_org", runId: $id }) { conversation: frames }}`,
        { id: rootId, a: agentRunId, m: address })).getAgentOrgMemberRunProjection?.conversation ?? []);
    };
    const managerAddress = kind === "agent" ? "/" : "/manager";
    const managerConversation = () => conversationOf(managerRunId, managerAddress);
    const sendToManager = (content: string) => {
      if (kind === "org") view.socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: {
        root_subject_kind: "agent_org", root_run_id: rootId, target_agent_run_id: managerRunId, command_id: randomUUID(),
        message_id: randomUUID(), dedupe_key: randomUUID(), content, context_file_paths: [], image_urls: [] } }));
      else sendE2eSendMessageCommand(kind === "agent" ? input!.socket : view.socket, { agent_run_id: managerRunId, content });
    };
    const callsFrom = async (agentRunId: string, address: string, send: () => unknown) => {
      const before = calledResults(await conversationOf(agentRunId, address)).length;
      await send();
      let results: string[] = [];
      await until(async () => { results = calledResults(await conversationOf(agentRunId, address)); return results.length > before; },
        `${kind}: tool result of ${address}`, 90_000);
      return toolResult(results[before]!);
    };
    const managerCalls = (content: string) => callsFrom(managerRunId, managerAddress, () => sendToManager(content));
    /** The Manager asks one agent of the run (by run ID) to call an agent tool; returns that agent's tool result. */
    const memberCalls = (target: { agentRunId: string; address: string }, content: string) => callsFrom(target.agentRunId, target.address, async () => {
      const sent = await managerCalls(callTool("send_message_to", { target_agent_run_id: target.agentRunId, content }));
      expect(sent, `${kind}: Manager → ${target.address} ${JSON.stringify(sent)}`).toMatchObject({ accepted: true });
    });
    /**
     * Reopens a stopped Team run (as from history) and connects its view again: the view opens from the stored file; the
     * next message to one of its members on it restores the run (autobyteus-461 SR-046 … SR-048: no restore mutation).
     */
    const reopen = async () => {
      active.push({ kind, rootId });
      const reconnected = await connect("agent-team", rootId, (frames) => frames.some((frame) => frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"));
      view.socket = reconnected.socket;
      view.frames = reconnected.frames;
    };
    const rootKind = kind === "agent" ? "AGENT" : kind === "team" ? "AGENT_TEAM" : "AGENT_ORG";
    return { kind, rootId, managerRunId, rootKind, view, storedTree, storedOwnTree, conversationOf, managerCalls, memberCalls, reopen };
  };
  type Root = Awaited<ReturnType<typeof startRoot>>;
  /** The Manager messages a copy by run ID (a stopped copy is restored first, REQ-004). */
  const messageCopy = (root: Root, agentRunId: string, content: string) =>
    root.managerCalls(callTool("send_message_to", { target_agent_run_id: agentRunId, content }));

  const agentCopyScenario = async (root: Root) => {
    const delegated = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.writer!)}`, description: "Draft the notes." }));
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    const copyRunId = delegated.target_agent_run_id as string;
    await until(async () => (await launchesOf(copyRunId)).length > 0, `${root.kind}: copy started`, 60_000);
    expect(await launchesOf(copyRunId)).toEqual([MODEL]);

    // AC-011: a running copy refuses the change; nothing is written.
    await expect(update(root.rootKind, root.rootId, [{ agentRunId: copyRunId, selection: choice(ALT) }]))
      .resolves.toMatchObject({ success: false, outcome: "RUN_ACTIVE" });
    // REQ-009 / AC-002: Stop of the copy alone; the root keeps running and a second Stop finds it stopped.
    await expect(stop(root.rootKind, root.rootId, { agentRunId: copyRunId })).resolves.toMatchObject({ success: true });
    await stopAgain({ agentRunId: copyRunId });
    // REQ-003: the copy's options come from its runtime's catalog.
    const offered = (await options(root.rootKind, root.rootId, { agentRunId: copyRunId }))[0]!;
    expect(offered).toMatchObject({ scope: "agent", currentModelIdentifier: MODEL });
    expect(offered.replacements.map((row: Rec) => row.llmModelIdentifier)).toContain(ALT);
    // AC-006: the same validation as stopped-run switching refuses a model its runtime does not offer.
    await expect(update(root.rootKind, root.rootId, [{ agentRunId: copyRunId, selection: choice(NOT_OFFERED) }]))
      .resolves.toMatchObject({ success: false, outcome: "MODEL_UNAVAILABLE" });
    // AC-001: Save records the choice beside the started values.
    await expect(update(root.rootKind, root.rootId, [{ agentRunId: copyRunId, selection: choice(ALT) }]))
      .resolves.toMatchObject({ success: true, outcome: "UPDATED" });
    // The choice is the copy's own fact, in its own file (contract E6; the delegator keeps no selection).
    expect(await agentMetadata(copyRunId)).toMatchObject({ runtimeKind: AGY, llmModelIdentifier: ALT, llmConfig: null });
    // REQ-004 / AC-004: the next message resumes the copy on the chosen model.
    const from = (await agyLaunches()).length;
    await expect(messageCopy(root, copyRunId, "One more paragraph, please.")).resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(copyRunId, from)).length > 0, `${root.kind}: copy resumed`, 60_000);
    expect(await launchesOf(copyRunId, from)).toEqual([ALT]);
    return copyRunId;
  };

  it("DCM-001 / DCM-002 / DCM-003: a live Team run's agent and Team copies, then a stopped run's combined Save", async () => {
    const root = await startRoot("team");
    const copyRunId = await agentCopyScenario(root);

    // DCM-002: a Team copy stops as one unit; a root-only patch changes its default only.
    const team = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.duo!)}`, description: "Review the notes." }));
    expect(team.delegated, JSON.stringify(team)).toBe(true);
    const lead = team.target_team_coordinator_agent_run_id as string;
    const teamRunId = team.target_team_run_id as string;
    await until(async () => (await launchesOf(lead)).length > 0, "team: copy lead started", 60_000);
    await expect(update(root.rootKind, root.rootId, [{ teamRunId, selection: choice(ALT) }])).resolves.toMatchObject({ success: false, outcome: "RUN_ACTIVE" });
    await expect(stop(root.rootKind, root.rootId, { teamRunId })).resolves.toMatchObject({ success: true });
    await expect(update(root.rootKind, root.rootId, [{ teamRunId, selection: choice(ALT) }])).resolves.toMatchObject({ outcome: "UPDATED" });
    const from = (await agyLaunches()).length;
    await expect(messageCopy(root, lead, "Please continue the review.")).resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(lead, from)).length > 0, "team: copy lead resumed", 60_000);
    // This member was not in the submitted patches.
    expect(await launchesOf(lead, from), "lead omitted from patch").toEqual([MODEL]);

    // DCM-003 (SR-064): the stopped run's Settings Save is composed by the editor from each run's own stopped-run save,
    // in row order (its check-first and its partial-failure report are the editor's). Here each run's own save as the
    // editor sends it. The root's Stop stops its own parts only (REQ-001): the copy is stopped by its own Stop.
    await terminate("team", root.rootId);
    await stop("AGENT_TEAM", root.rootId, { agentRunId: copyRunId });
    await until(async () => !(await isRunActive({ agentRunId: copyRunId })), "team: copy stopped by its own Stop", 30_000);
    const workerTree = async () => flattenE2eConfiguredAgentExecutions(await root.storedOwnTree()).find((member) => member.memberAddress === "/worker")!;
    const workerPatch = { scopeKind: "CONFIGURED_AGENT", scopeAddress: "/worker", runtimeKind: AGY, llmModelIdentifier: ALT, llmConfig: null };
    const copyBefore = JSON.stringify(await agentMetadata(copyRunId));
    await expect(update("AGENT_TEAM", root.rootId, [{ agentRunId: copyRunId, selection: choice(NOT_OFFERED) }]))
      .resolves.toMatchObject({ success: false, outcome: "MODEL_UNAVAILABLE" });
    expect(JSON.stringify(await agentMetadata(copyRunId)), "a refused save writes nothing").toBe(copyBefore);
    expect(JSON.stringify(await workerTree())).not.toContain(ALT);
    await expect(ownTeamSave(root.rootId, [workerPatch])).resolves.toMatchObject({ success: true, outcome: "UPDATED" });
    expect(JSON.stringify(await workerTree())).toContain(ALT);
    await expect(update("AGENT_TEAM", root.rootId, [{ agentRunId: copyRunId, selection: choice(MODEL) }]))
      .resolves.toMatchObject({ success: true, outcome: "UPDATED" });
    expect(await agentMetadata(copyRunId)).toMatchObject({ llmModelIdentifier: MODEL });
    // A stopped run has nothing to stop.
    await stopAgain({ agentRunId: copyRunId });
    // AC-005 / AC-009: the choice survives the root's stop and reopen; the copy's next message runs on it.
    await root.reopen();
    const reopenedFrom = (await agyLaunches()).length;
    await expect(messageCopy(root, copyRunId, "Back after the reopen.")).resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(copyRunId, reopenedFrom)).length > 0, "team: copy resumed after reopen", 60_000);
    expect(await launchesOf(copyRunId, reopenedFrom)).toEqual([MODEL]);
  }, 300_000);

  it("DCM-004: the standalone Agent root stops a copy, saves its choice and resumes it on that model", async () => {
    const root = await startRoot("agent");
    await agentCopyScenario(root);
  }, 240_000);

  /** A Team copy's members by name (address and run ID), from the team run's own file (own-team addresses, TC-12). */
  const teamCopyMembers = async (_root: Root, teamRunId: string) => {
    let members: Rec[] = [];
    await until(async () => (members = ((await teamFile(teamRunId).catch(() => ({} as Rec))).rootTeam?.members ?? []) as Rec[]).length > 0, "the team copy's own file", 30_000);
    return Object.fromEntries(members.map((member) => [String(member.address).split("/").pop(),
      { address: member.address as string, agentRunId: member.agentRunId as string }]));
  };
  const started = (runId: string, label: string) => until(async () => (await launchesOf(runId)).length > 0, label, 60_000);

  it("DCM-005: the Org root: an agent copy and a Team copy are stopped, changed and resumed; an outside address is not found; the view publishes the choice; a later copy uses normal resolution", async () => {
    const root = await startRoot("org");
    const copyRunId = await agentCopyScenario(root);
    // The design removes `delegated_launch_selections_changed` (DS-8: after a Save the editor reloads its rows from each
    // run): the committed choice is the copy's own fact.
    expect(await agentMetadata(copyRunId)).toMatchObject({ llmModelIdentifier: ALT });
    // AC-007 (REQ-006): the same definition delegated again starts on normal resolution, not on the earlier choice.
    const again = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.writer!)}`, description: "Another draft." }));
    expect(again, JSON.stringify(again)).toMatchObject({ delegated: true, target_kind: "agent" });
    expect(again.target_agent_run_id).not.toBe(copyRunId);
    await started(again.target_agent_run_id, "org: later copy started");
    expect(await launchesOf(again.target_agent_run_id)).toEqual([MODEL]);

    // A Team copy in the Org root: running → refused; Stop; a root-only patch; the lead resumes unchanged.
    const team = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.duo!)}`, description: "Review the notes." }));
    expect(team.delegated, JSON.stringify(team)).toBe(true);
    const lead = team.target_team_coordinator_agent_run_id as string;
    const teamRunId = team.target_team_run_id as string;
    await started(lead, "org: Team copy lead started");
    await expect(update(root.rootKind, root.rootId, [{ teamRunId, selection: choice(ALT) }])).resolves.toMatchObject({ success: false, outcome: "RUN_ACTIVE" });
    await expect(stop(root.rootKind, root.rootId, { teamRunId })).resolves.toMatchObject({ success: true });
    await expect(update(root.rootKind, root.rootId, [{ teamRunId, selection: choice(ALT) }])).resolves.toMatchObject({ success: true, outcome: "UPDATED" });
    let from = (await agyLaunches()).length;
    await expect(messageCopy(root, lead, "Please continue the review.")).resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(lead, from)).length > 0, "org: Team copy lead resumed", 60_000);
    // This member was not in the submitted patches.
    expect(await launchesOf(lead, from), "lead omitted from patch").toEqual([MODEL]);

    // collaboration-model-contract: collaborators no longer exist, so there is no collaborator to change; messaging an
    // outside address is not found and records nothing, and a stored collaborator is a delegated run (the copies above).
    const scribeAddress = `/${segment(names.scribe!)}`;
    const treeBefore = JSON.stringify(objectsIn(await root.storedTree()).filter((entry) => entry.address === scribeAddress));
    await expect(root.managerCalls(callTool("send_message_to", { recipient_address: scribeAddress, content: "Take notes." })))
      .resolves.toMatchObject({ accepted: false, code: "COLLABORATION_TARGET_NOT_FOUND" });
    expect(JSON.stringify(objectsIn(await root.storedTree()).filter((entry) => entry.address === scribeAddress))).toBe(treeBefore);
    await terminate("org", root.rootId);
  }, 300_000);

  it("DCM-006: Stop of a Team copy interrupts a member mid-turn and keeps its nested copy (a run of its own) and the PM and another copy running; a root-only patch leaves members unchanged", async () => {
    const root = await startRoot("team");
    const other = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.writer!)}`, description: "Keep writing." }));
    expect(other.delegated, JSON.stringify(other)).toBe(true);
    const otherRunId = other.target_agent_run_id as string;
    await started(otherRunId, "team: other copy started");
    const crew = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.crew!)}`, description: "Crew work." }));
    expect(crew.delegated, JSON.stringify(crew)).toBe(true);
    const teamRunId = crew.target_team_run_id as string;
    const members = await teamCopyMembers(root, teamRunId);
    const lead = members.lead!;
    await started(lead.agentRunId, "team: crew lead started");
    // The crew's lead starts a copy of its own (inside the crew, DEC-008).
    const nested = await root.memberCalls(lead, callTool("delegate_task", { recipient_address: `/${segment(names.scribe!)}`, description: "Nested notes." }));
    expect(nested.delegated, JSON.stringify(nested)).toBe(true);
    const nestedRunId = nested.target_agent_run_id as string;
    await started(nestedRunId, "team: nested copy started");
    // The slow member (fake Grok) begins a turn that stays open until it is interrupted.
    await expect(root.memberCalls(lead, callTool("send_message_to", { recipient_address: members.slow!.address, content: "Think it through." })))
      .resolves.toMatchObject({ accepted: true });
    await until(async () => (await grokMethods()).includes("session/prompt"), "team: slow member mid-turn", 60_000);
    await wait(1_000);
    expect(await grokMethods()).not.toContain("session/cancel");
    expect(agyLive(lead.agentRunId) && agyLive(nestedRunId) && agyLive(otherRunId)).toBe(true);

    // AC-002 / REQ-009: Stop the crew from its row.
    await expect(stop(root.rootKind, root.rootId, { teamRunId })).resolves.toMatchObject({ success: true });
    await until(async () => (await grokMethods()).includes("session/cancel"), "team: the slow member's turn was interrupted", 30_000);
    // REQ-001: Stop stops a run's own parts only. The nested copy is a run of its own (delegated by the crew's lead): it
    // keeps running, as the other copy does.
    await until(() => !agyLive(lead.agentRunId), "team: the crew stopped", 30_000);
    expect(agyLive(nestedRunId), "the nested copy, a run of its own, keeps running").toBe(true);
    expect(agyLive(otherRunId), "the other copy keeps running").toBe(true);
    // The PM keeps running: it answers and reaches the other copy.
    await expect(root.managerCalls(callTool("send_message_to", { target_agent_run_id: otherRunId, content: "Still there?" }))).resolves.toMatchObject({ accepted: true });
    // The copy's Task stays open: it is still listed and resumes on the next message.
    await stopAgain({ teamRunId });

    // The raw root-only patch does not touch the members or nested copy.
    await expect(update(root.rootKind, root.rootId, [{ teamRunId, selection: choice(ALT) }])).resolves.toMatchObject({ success: true, outcome: "UPDATED" });
    const from = (await agyLaunches()).length;
    await expect(messageCopy(root, lead.agentRunId, "Please continue.")).resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(lead.agentRunId, from)).length > 0, "team: crew lead resumed", 60_000);
    // This member was not in the submitted patches.
    expect(await launchesOf(lead.agentRunId, from), "lead omitted from patch").toEqual([MODEL]);
    for (const [name, model] of [["fresh", MODEL], ["own", ALT2]] as const) {
      await expect(root.memberCalls(lead, callTool("send_message_to", { recipient_address: members[name]!.address, content: `Work for ${name}.` })))
        .resolves.toMatchObject({ accepted: true });
      await until(async () => (await launchesOf(members[name]!.agentRunId, from)).length > 0, `team: ${name} started`, 60_000);
      // Each member keeps its own saved launch ("fresh": the one resolved at delegation; "own": its default).
      expect(await launchesOf(members[name]!.agentRunId, from), name).toEqual([model]);
    }
    // The nested copy kept running on its started model; it is not touched by the crew's choice.
    await expect(root.memberCalls(lead, callTool("send_message_to", { target_agent_run_id: nestedRunId, content: "Resume the notes." })))
      .resolves.toMatchObject({ accepted: true });
    expect(await launchesOf(nestedRunId, from), "no relaunch: it never stopped").toEqual([]);
    expect(await agentMetadata(nestedRunId)).toMatchObject({ llmModelIdentifier: MODEL });
    await terminate("team", root.rootId);
  }, 300_000);

  it("DCM-008: one member of a Team copy gets its own model: it resumes on it in the same conversation while its teammates keep theirs; separate root and reviewer writes leave other members untouched", async () => {
    const root = await startRoot("team");
    const delegated = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.trio!)}`, description: "Review the change." }));
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    const teamRunId = delegated.target_team_run_id as string;
    const members = await teamCopyMembers(root, teamRunId);
    const { lead, reviewer, tester } = members as Record<"lead" | "reviewer" | "tester", { address: string; agentRunId: string }>;
    await started(lead.agentRunId, "team: trio lead started");
    // The reviewer has run once (on the copy's started model).
    await expect(root.memberCalls(lead, callTool("send_message_to", { recipient_address: reviewer.address, content: "First review. Marker REVIEW-ONE." })))
      .resolves.toMatchObject({ accepted: true });
    await started(reviewer.agentRunId, "team: reviewer started");
    expect(await launchesOf(reviewer.agentRunId)).toEqual([MODEL]);

    // Stop the copy; only the reviewer gets its own model.
    await expect(stop(root.rootKind, root.rootId, { teamRunId })).resolves.toMatchObject({ success: true });
    await expect(update(root.rootKind, root.rootId, [{ agentRunId: reviewer.agentRunId, selection: choice(ALT2) }]))
      .resolves.toMatchObject({ success: true, outcome: "UPDATED" });
    // The choices are the team run's own facts, in its own file (contract E6): its default and each member's launch.
    const recorded = async () => {
      const file = await teamFile(teamRunId);
      const byName = Object.fromEntries((file.rootTeam.members as Rec[]).map((member) => [String(member.address).split("/").pop(), member.launchConfiguration?.llmModelIdentifier ?? null]));
      return { team: file.rootTeam.defaultLaunchConfiguration?.llmModelIdentifier ?? null, reviewer: byName.reviewer };
    };
    expect(await recorded()).toEqual({ team: MODEL, reviewer: ALT2 });

    // The coordinator resumes on its own model and sends the reviewer work: the reviewer resumes its conversation on the
    // choice; the never-started tester starts on its started model.
    let from = (await agyLaunches()).length;
    await expect(root.memberCalls(lead, callTool("send_message_to", { recipient_address: reviewer.address, content: "Second review. Marker REVIEW-TWO." })))
      .resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(reviewer.agentRunId, from)).length > 0, "team: reviewer resumed", 60_000);
    const reviewerResume = (await agyLaunches()).slice(from).filter((entry) => entry.runId === reviewer.agentRunId);
    expect(reviewerResume.map((entry) => entry.model)).toEqual([ALT2]);
    const reviewerConversation = reviewerResume[0]!.conversation;
    expect(reviewerConversation, "the reviewer resumes its own conversation").toBeTruthy();
    expect(await launchesOf(lead.agentRunId, from)).toEqual([MODEL]);
    await expect(root.memberCalls(lead, callTool("send_message_to", { recipient_address: tester.address, content: "Please test it." })))
      .resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(tester.agentRunId, from)).length > 0, "team: tester started", 60_000);
    expect(await launchesOf(tester.agentRunId, from)).toEqual([MODEL]);
    expect(JSON.stringify(await root.conversationOf(reviewer.agentRunId, reviewer.address))).toContain("Marker REVIEW-ONE");

    // Two exact writes: root then reviewer. Other members keep their launches.
    await expect(stop(root.rootKind, root.rootId, { teamRunId })).resolves.toMatchObject({ success: true });
    await expect(update(root.rootKind, root.rootId, [{ teamRunId, selection: choice(ALT) }, { agentRunId: reviewer.agentRunId, selection: choice(ALT2) }]))
      .resolves.toMatchObject({ success: true });
    expect(await recorded()).toEqual({ team: ALT, reviewer: ALT2 });
    from = (await agyLaunches()).length;
    for (const target of [reviewer, tester]) {
      await expect(root.memberCalls(lead, callTool("send_message_to", { recipient_address: target.address, content: "Once more." })))
        .resolves.toMatchObject({ accepted: true });
      await until(async () => (await launchesOf(target.agentRunId, from)).length > 0, `team: ${target.address} resumed`, 60_000);
    }
    const after = (await agyLaunches()).slice(from);
    // This member was not in the submitted patches.
    expect(after.filter((entry) => entry.runId === lead.agentRunId).map((entry) => entry.model), "untouched member").toEqual([MODEL]);
    expect(after.filter((entry) => entry.runId === reviewer.agentRunId).map((entry) => [entry.model, entry.conversation])).toEqual([[ALT2, reviewerConversation]]);
    // This member was not in the submitted patches.
    expect(after.filter((entry) => entry.runId === tester.agentRunId).map((entry) => entry.model), "untouched member").toEqual([MODEL]);
    await terminate("team", root.rootId);
  }, 300_000);

  it("DCM-007: a copy woken while edited refuses the Save and keeps nothing; invalid settings are refused; the Team stream publishes the choice; a provider refusal at resume is visible and recoverable in the same conversation", async () => {
    const root = await startRoot("team");
    const delegated = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.writer!)}`, description: "Draft the notes." }));
    const copyRunId = delegated.target_agent_run_id as string;
    await started(copyRunId, "team: copy started");
    const copyFile = async () => JSON.stringify(await agentMetadata(copyRunId));
    await expect(stop(root.rootKind, root.rootId, { agentRunId: copyRunId })).resolves.toMatchObject({ success: true });
    // AC-011: the delegating agent wakes the copy while the user edits; the Save is refused and nothing is written.
    let from = (await agyLaunches()).length;
    await expect(messageCopy(root, copyRunId, "Are you there? Marker WAKE.")).resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(copyRunId, from)).length > 0, "team: copy woken", 60_000);
    const conversation = (await agyLaunches()).slice(from).find((entry) => entry.runId === copyRunId)!.conversation;
    expect(conversation, "the woken copy resumes its conversation").toBeTruthy();
    const refused = await update(root.rootKind, root.rootId, [{ agentRunId: copyRunId, selection: choice(ALT) }]);
    expect(refused).toMatchObject({ success: false, outcome: "RUN_ACTIVE" });
    // The run's own stopped-run save refuses an active run with its own text (SR-064: RUN_ACTIVE).
    expect(refused.message).toMatch(/became active|running/i);
    const copyAtRefusal = await copyFile();
    expect(JSON.parse(copyAtRefusal)).toMatchObject({ llmModelIdentifier: MODEL });
    // AC-006: invalid settings are refused and nothing is recorded. (Settings the model does not declare are left out of the
    // saved config instead of refused since claude-anthropic-effort-control SR-004; settings that are not an object stay invalid.)
    await expect(stop(root.rootKind, root.rootId, { agentRunId: copyRunId })).resolves.toMatchObject({ success: true });
    const invalid = await update(root.rootKind, root.rootId, [{ agentRunId: copyRunId, selection: { runtimeKind: AGY, llmModelIdentifier: MODEL, llmConfig: ["temperature", 0.2] } }]);
    expect(invalid).toMatchObject({ success: false, outcome: "VALIDATION_FAILED" });
    expect(invalid.fieldErrors.length).toBeGreaterThan(0);
    expect(JSON.parse(await copyFile()), "an invalid save writes no model").toMatchObject({ llmModelIdentifier: MODEL });
    // Save: the copy's own file (the removed DELEGATED_LAUNCH_SELECTIONS_CHANGED: the editor reloads its rows, DS-8).
    await expect(update(root.rootKind, root.rootId, [{ agentRunId: copyRunId, selection: choice(ALT2) }])).resolves.toMatchObject({ success: true, outcome: "UPDATED" });
    expect(JSON.parse(await copyFile())).toMatchObject({ llmModelIdentifier: ALT2 });
    // REQ-008: the provider stops offering the chosen model before the copy resumes: the failure is visible, nothing starts,
    // and the conversation is kept.
    process.env["AGY_FAKE_EXTRA_MODELS"] = ALT;
    try {
      from = (await agyLaunches()).length;
      const failed = await messageCopy(root, copyRunId, "Next paragraph.");
      expect(failed.accepted ?? false, JSON.stringify(failed)).toBe(false);
      // autobyteus-500 G-5 (REQ-016, D-12): a saved model its runtime no longer offers is refused before the runtime starts,
      // with the agent, model, runtime and repair named (before, AGY itself refused: AGY_MODEL_UNAVAILABLE).
      expect(String(failed.message ?? JSON.stringify(failed))).toMatch(new RegExp(`can't start: its saved model '${ALT2}' is not offered by Antigravity CLI now\\. Stop it, then choose a runtime and model for \\S+ in Settings\\.`));
      expect(await launchesOf(copyRunId, from)).toEqual([]);
      expect(JSON.stringify(await root.conversationOf(copyRunId, delegated.target_agent_address ?? ""))).toContain("Marker WAKE");
      // The user chooses another model; the next message resumes the same conversation on it.
      await expect(stop(root.rootKind, root.rootId, { agentRunId: copyRunId })).resolves.toMatchObject({ success: true });
      await expect(update(root.rootKind, root.rootId, [{ agentRunId: copyRunId, selection: choice(MODEL) }])).resolves.toMatchObject({ success: true, outcome: "UPDATED" });
      await expect(messageCopy(root, copyRunId, "Next paragraph, again.")).resolves.toMatchObject({ accepted: true });
      await until(async () => (await launchesOf(copyRunId, from)).length > 0, "team: copy resumed after the refusal", 60_000);
      const resumed = (await agyLaunches()).slice(from).filter((entry) => entry.runId === copyRunId);
      expect(resumed.map((entry) => [entry.model, entry.conversation])).toEqual([[MODEL, conversation]]);
    } finally {
      process.env["AGY_FAKE_EXTRA_MODELS"] = `${ALT},${ALT2}`;
    }
    await terminate("team", root.rootId);
  }, 240_000);

  /** The folder named `name` anywhere under `base` (a copy's memory folder is placed by its own run). */
  const findDir = (base: string, name: string, depth = 0): string | null => {
    if (depth > 6 || !existsSync(base)) return null;
    for (const entry of readdirSync(base)) {
      const full = path.join(base, entry);
      if (!statSync(full).isDirectory()) continue;
      if (entry === name) return full;
      const nested = findDir(full, name, depth + 1);
      if (nested) return nested;
    }
    return null;
  };
  const readRaw = (file: string): Rec[] => {
    try { return readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Rec); } catch { return []; }
  };

  // autobyteus-348: a delegated agent copy switches its agent runtime (AGY -> Grok) while stopped, in each root that can hold it.
  it.each(["team", "org", "agent"] as const)("DCM-009: %s root: a stopped agent copy switches its agent runtime; the next message archives exactly the AGY agent's records as one segment and starts Grok under one marker", async (kind) => {
    const root = await startRoot(kind);
    const delegated = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.writer!)}`, description: "Draft the notes." }));
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    const copyRunId = delegated.target_agent_run_id as string;
    await until(async () => (await launchesOf(copyRunId)).length > 0, `${kind}: copy started`, 60_000);
    const firstStop = await stop(root.rootKind, root.rootId, { agentRunId: copyRunId });
    expect(firstStop, JSON.stringify(firstStop)).toMatchObject({ success: true });

    const copyDir = findDir(path.join(dataDir, "memory"), copyRunId)!;
    expect(copyDir, "the copy's memory folder").toBeTruthy();
    const agyIds = readRaw(path.join(copyDir, "raw_traces_active.jsonl")).map((record) => record.id as string);
    expect(agyIds.length, "the AGY agent recorded its work").toBeGreaterThan(0);

    // The save: the choice names another agent runtime; it is a pending switch of that copy, and no raw trace moves.
    await expect(update(root.rootKind, root.rootId, [{ agentRunId: copyRunId, selection: choice(GROK_MODEL, GROK) }]))
      .resolves.toMatchObject({ success: true, outcome: "UPDATED" });
    expect((await agentMetadata(copyRunId)).runtimeKind, "the pending switch is in the copy's own file").toBe(GROK);
    expect(readRaw(path.join(copyDir, "raw_traces_active.jsonl")).map((record) => record.id), "the save changed no raw trace").toEqual(agyIds);
    expect(existsSync(path.join(copyDir, "raw_traces_manifest.json")), "nothing archived by the save").toBe(false);

    // The next message restores the copy on Grok: the switch is made real first.
    const agyBefore = (await launchesOf(copyRunId)).length;
    const grokBefore = (await grokMethods()).length;
    await expect(messageCopy(root, copyRunId, "One more paragraph, please.")).resolves.toMatchObject({ accepted: true });
    await until(async () => (await grokMethods()).length > grokBefore, `${kind}: Grok started for the copy`, 60_000);
    expect((await launchesOf(copyRunId)).length, "no AGY launch for the switched copy").toBe(agyBefore);
    const manifest = JSON.parse(readFileSync(path.join(copyDir, "raw_traces_manifest.json"), "utf8")) as { segments: Rec[] };
    const done = manifest.segments.filter((segment) => segment.status === "complete");
    expect(done, "exactly one segment").toHaveLength(1);
    expect(done[0], "the segment carries the switch and the previous runtime").toMatchObject({ boundary_type: "runtime_switch", runtime_kind: AGY });
    expect(readRaw(path.join(copyDir, done[0]!.file_name)).map((record) => record.id), "I-7: exactly the AGY agent's records").toEqual(agyIds);
    const records = readRaw(path.join(copyDir, "raw_traces_active.jsonl"));
    expect(records[0], "I-3: the marker starts the new file").toMatchObject({ trace_type: "system_task_notification", sender_id: "system.runtime_handover",
      correlation_id: done[0]!.boundary_key, content: expect.stringMatching(/^Agent runtime changed from Antigravity CLI \(.+\) to Grok Build \(.+\)\.$/) });
    expect(records.filter((record) => String(record.correlation_id ?? "").startsWith("runtime_switch:")), "I-5: one marker").toHaveLength(1);

    // A refused stop shows its whole result (outcome, message) (autobyteus-447 D13).
    const stopped = await stop(root.rootKind, root.rootId, { agentRunId: copyRunId });
    expect(stopped.success, JSON.stringify(stopped)).toBe(true);
    await terminate(kind, root.rootId);
  }, 240_000);

  it.each(["team", "agent"] as const)("DCM-010: %s root: a stopped agent copy saved onto the Claude Agent SDK runtime follows the CLI's current model list; each refusal says what to do and saves nothing", async (kind) => {
    const root = await startRoot(kind);
    const delegated = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.writer!)}`, description: "Draft the notes." }));
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    const copyRunId = delegated.target_agent_run_id as string;
    await until(async () => (await launchesOf(copyRunId)).length > 0, `${kind}: copy started`, 60_000);
    await expect(stop(root.rootKind, root.rootId, { agentRunId: copyRunId })).resolves.toMatchObject({ success: true });
    const recordedSelection = async () => JSON.stringify(await agentMetadata(copyRunId));
    const toClaude = [{ agentRunId: copyRunId, selection: choice(NEW_CLAUDE_MODEL, CLAUDE) }];
    const stoppedRecord = await recordedSelection();

    // The CLI does not offer the model yet: the refusal names it, says to refresh the list and that nothing was saved.
    await claudeOffers("claude-fake-sonnet");
    const refused = await update(root.rootKind, root.rootId, toClaude);
    expect(refused).toMatchObject({ success: false, outcome: "MODEL_UNAVAILABLE" });
    expect(refused.message).toMatch(new RegExp(`'${NEW_CLAUDE_MODEL}' is not offered by Claude Agent SDK now.*Refresh the model list and choose again\\. Saved settings were not changed\\.$`));
    expect(await recordedSelection(), "a refused Save changes nothing").toBe(stoppedRecord);
    // The CLI starts offering it while the server runs: the next Save records the choice with its runtime.
    await claudeOffers(`claude-fake-sonnet,${NEW_CLAUDE_MODEL}`);
    await expect(update(root.rootKind, root.rootId, toClaude)).resolves.toMatchObject({ success: true, outcome: "UPDATED" });
    const savedRecord = await recordedSelection();
    expect(savedRecord).toContain(NEW_CLAUDE_MODEL);
    expect(savedRecord).toContain(CLAUDE);
    // The CLI offers nothing: the list could not be read, which is not "the model is not offered".
    await claudeOffers("none");
    const unreadable = await update(root.rootKind, root.rootId, toClaude);
    expect(unreadable).toMatchObject({ success: false, outcome: "MODEL_LIST_UNAVAILABLE" });
    expect(unreadable.message).toBe("The model list of Claude Agent SDK could not be read. Try again. Saved settings were not changed.");
    expect(await recordedSelection(), "an unreadable list changes nothing").toBe(savedRecord);
    // Back onto AGY: the copy is saved on its first runtime again and keeps no trace of the Claude choice.
    await expect(update(root.rootKind, root.rootId, [{ agentRunId: copyRunId, selection: choice(MODEL, AGY) }]))
      .resolves.toMatchObject({ success: true });
    expect(await recordedSelection()).not.toContain(NEW_CLAUDE_MODEL);

    await terminate(kind, root.rootId);
  }, 240_000);

  it.each([false, true])("DCM-729: interrupt only with permission, report interrupted even on release refusal (%s)", async refuse => {
    const root = await startRoot("team");
    const ask = (name: string, input: object) => root.managerCalls(callTool(name, input));
    const crew = await ask("delegate_task", { recipient_address: `/${segment(names.crew!)}`, description: "Review the notes." });
    expect(crew.delegated, JSON.stringify(crew)).toBe(true);
    const target = { target_team_run_id: crew.target_team_run_id as string };
    const members = await teamCopyMembers(root, target.target_team_run_id);
    const lead = members.lead!, slow = members.slow!;
    await started(lead.agentRunId, "crew lead started");
    const send = () => root.memberCalls(lead, callTool("send_message_to", { recipient_address: slow.address, content: "Review this." }));
    const before = (await grokMethods()).length;
    await expect(send()).resolves.toMatchObject({ accepted: true });
    await until(async () => (await grokMethods()).slice(before).includes("session/prompt"), "slow member working", 60_000);
    const status = () => ask("get_agent_status", target);
    const read = () => ask("get_agent_runtime_model", target);
    const initial = await read();
    expect(initial.members, JSON.stringify(initial)).toContainEqual(expect.objectContaining({ name: "slow", model: GROK_MODEL }));
    expect((await status()).members).toContainEqual(expect.objectContaining({ name: "slow", status: "running" }));
    const change = { ...target, runtime_model: { members: [{ name: "slow", runtime: AGY, model: ALT }] } };
    await expect(ask("update_agent_runtime_model", change)).resolves.toMatchObject({ updated: false, running: ["slow"] });
    expect(await read()).toEqual(initial);
    expect((await grokMethods()).slice(before)).not.toContain("session/cancel");
    if (refuse) {
      // Only the release after the real interrupt refuses. No replacement stop,
      // fake tool answer or simulated "running" state.
      const handle = ConfiguredAgentExecutionHandle.prototype;
      const release = handle.releaseRuntime;
      const gate = vi.spyOn(handle, "releaseRuntime").mockImplementation(async function (this: ConfiguredAgentExecutionHandle, close) {
        if (this.identity.agentRunId === slow.agentRunId && close === false) {
          throw new Error("test release refused");
        }
        return release.call(this, close);
      });
      try {
        const failed = await ask("update_agent_runtime_model", { ...change, stop_if_running: true });
        expect(failed).toMatchObject({ updated: false, interrupted: ["slow"], message: expect.stringContaining("test release refused") });
        expect((await grokMethods()).slice(before)).toContain("session/cancel");
        expect(await read()).toEqual(initial);
      } finally { gate.mockRestore(); }
      await terminate("team", root.rootId);
      return;
    }
    const result = await ask("update_agent_runtime_model", { ...change, stop_if_running: true });
    expect(result, JSON.stringify(result)).toMatchObject({ updated: true, interrupted: ["slow"] });
    expect((await grokMethods()).slice(before)).toContain("session/cancel");
    expect((await status()).members).toContainEqual(expect.objectContaining({ name: "slow", status: "stopped" }));
    expect(agyLive(lead.agentRunId)).toBe(true);
    const from = (await agyLaunches()).length;
    await expect(send()).resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(slow.agentRunId, from)).length > 0, "teammate wakes saved member", 60_000);
    expect(await launchesOf(slow.agentRunId, from)).toEqual([ALT]);
    await terminate("team", root.rootId);
  }, 240_000);

  it("DCM-730: the manager can change a running agent and a whole Team only with permission; reads leave both stopped", async () => {
    const root = await startRoot("team");
    const ask = (name: string, input: object) => root.managerCalls(callTool(name, input));
    const delegate = (key: string) => ask("delegate_task", { recipient_address: `/${segment(names[key]!)}`, description: "Review these notes." });
    for (const team of [false, true]) {
      const before = (await grokMethods()).length;
      const copy = await delegate(team ? "crew" : "grokker");
      expect(copy.delegated, JSON.stringify(copy)).toBe(true);
      const target = team ? { target_team_run_id: copy.target_team_run_id } : { target_agent_run_id: copy.target_agent_run_id };
      const receiver = team ? copy.target_team_coordinator_agent_run_id : copy.target_agent_run_id;
      if (team) {
        const members = await teamCopyMembers(root, copy.target_team_run_id);
        await started(receiver, "lead started");
        await expect(root.memberCalls(members.lead!, callTool("send_message_to", {
          recipient_address: members.slow!.address, content: "Review this.",
        }))).resolves.toMatchObject({ accepted: true });
      }
      await until(async () => (await grokMethods()).slice(before).includes("session/prompt"), "working", 60_000);
      const read = () => ask("get_agent_runtime_model", target);
      const status = () => ask("get_agent_status", target);
      const initial = await read();
      await expect(status()).resolves.toMatchObject({ status: "running" });
      const change = { ...target, runtime_model: { runtime: AGY, model: ALT } };
      const refused = await ask("update_agent_runtime_model", change);
      expect(refused, JSON.stringify(refused)).toMatchObject({ updated: false });
      expect(refused.running).toHaveLength(1);
      if (team) expect(refused.running).toEqual(["slow"]);
      expect(await read()).toEqual(initial);
      expect((await grokMethods()).slice(before)).not.toContain("session/cancel");
      const result = await ask("update_agent_runtime_model", { ...change, stop_if_running: true });
      expect(result, JSON.stringify(result)).toMatchObject({ updated: true, interrupted: refused.running });
      const from = (await agyLaunches()).length;
      const saved = await read();
      expect(saved).toMatchObject({ ...target, runtime: AGY, model: ALT });
      if (team) {
        expect(saved.members).toHaveLength(4);
        for (const member of saved.members) expect(member).toMatchObject({ runtime: AGY, model: ALT });
      }
      await expect(status()).resolves.toMatchObject({ status: "stopped" });
      expect(await launchesOf(receiver, from)).toEqual([]);
      await expect(messageCopy(root, receiver, "Continue now.")).resolves.toMatchObject({ accepted: true });
      await until(async () => (await launchesOf(receiver, from)).length > 0, "resumed", 60_000);
      expect(await launchesOf(receiver, from)).toEqual([ALT]);
    }
    await terminate("team", root.rootId);
  }, 300_000);

  // Hold just this Team's write. Never fake the outcome, activation, shutdown or catalog.
  const holdChoice = (id: string) => {
    const store = TeamRunExecutionTreeStore.prototype;
    const write = store.write;
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    const events: string[] = [];
    const spy = vi.spyOn(store, "write").mockImplementation(async function (this: TeamRunExecutionTreeStore, dir, tree) {
      if (tree.rootTeam.teamRunId !== id ||
          !tree.rootTeam.members.some(member => member.launchConfiguration.llmModelIdentifier === ALT)) {
        return write.call(this, dir, tree);
      }
      events.push("writing");
      await pending;
      const result = await write.call(this, dir, tree);
      events.push(result.outcome);
      return result;
    });
    return { events, release, close: () => { release(); spy.mockRestore(); } };
  };

  it("DCM-731: teammate delivery waits for the live Settings write before activating the stopped worker", async () => {
    const root = await startRoot("team");
    const worker = (await teamCopyMembers(root, root.rootId)).worker!;
    const send = () => root.managerCalls(callTool("send_message_to", { recipient_address: "/worker", content: "Review these notes." }));
    await expect(send()).resolves.toMatchObject({ accepted: true });
    await started(worker.agentRunId, "worker on initial model");
    const stopped = await graphql(`mutation($team:String!,$id:String!){stopTeamRunMember(teamRunId:$team,memberRunId:$id){success message}}`,
      { team: root.rootId, id: worker.agentRunId });
    expect(stopped.stopTeamRunMember).toMatchObject({ success: true });
    const from = (await agyLaunches()).length;
    const hold = holdChoice(root.rootId);
    const reserve = vi.spyOn(ConfiguredAgentExecutionHandle.prototype, "reserveInput");
    const save = ownTeamSave(root.rootId, [{ scopeKind: "CONFIGURED_AGENT", scopeAddress: "/worker", runtimeKind: AGY,
      llmModelIdentifier: ALT, llmConfig: null }]);
    try {
      await until(() => hold.events.includes("writing"), "live worker write");
      const delivery = send();
      await until(() => reserve.mock.contexts.some(handle =>
        handle instanceof ConfiguredAgentExecutionHandle && handle.identity.agentRunId === worker.agentRunId), "worker reservation");
      expect(await launchesOf(worker.agentRunId, from)).toEqual([]);
      hold.release();
      await expect(save).resolves.toMatchObject({ success: true, outcome: "UPDATED" });
      await expect(delivery).resolves.toMatchObject({ accepted: true });
      await until(async () => (await launchesOf(worker.agentRunId, from)).length > 0, "worker restarted", 60_000);
      expect(await launchesOf(worker.agentRunId, from)).toEqual([ALT]);
      expect(hold.events.slice(0, 2)).toEqual(["writing", "committed"]);
    } finally { hold.close(); reserve.mockRestore(); await save; }
    await terminate("team", root.rootId);
  }, 180_000);

  it("DCM-732: a user message during a tool's whole-Team Save restores after the end record, on the new choice", async () => {
    const root = await startRoot("team");
    const crew = await root.managerCalls(callTool("delegate_task", { recipient_address: `/${segment(names.trio!)}`, description: "Review." }));
    expect(crew.delegated, JSON.stringify(crew)).toBe(true);
    const id = crew.target_team_run_id as string;
    const lead = crew.target_team_coordinator_agent_run_id as string;
    await started(lead, "lead started");
    const from = (await agyLaunches()).length;
    const hold = holdChoice(id);
    const catalog = TeamRunHistoryCatalogService.prototype;
    const end = catalog.recordTeamRunTerminated;
    const stop = vi.spyOn(catalog, "recordTeamRunTerminated").mockImplementation(async function (this: TeamRunHistoryCatalogService, input) {
      await end.call(this, input);
      if (input.teamRunId === id) hold.events.push("ended");
    });
    const restore = vi.spyOn(AgentTeamRunManager.prototype, "restoreTeamRun");
    const resume = catalog.recordTeamRunRestored;
    const start = vi.spyOn(catalog, "recordTeamRunRestored").mockImplementation(async function (this: TeamRunHistoryCatalogService, input) {
      if (input.tree.rootTeam.teamRunId === id) hold.events.push("restoring");
      await resume.call(this, input);
    });
    const save = root.managerCalls(callTool("update_agent_runtime_model", {
      target_team_run_id: id, runtime_model: { runtime: AGY, model: ALT }, stop_if_running: true,
    }));
    try {
      await until(() => hold.events.includes("writing"), "whole-Team write", 60_000);
      const view = await connect("agent-team", id, frames => frames.some(frame => frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"));
      const prior = restore.mock.calls.length;
      sendE2eSendMessageCommand(view.socket, { agent_run_id: lead, content: "One more review." });
      await until(() => restore.mock.calls.slice(prior).some(([run]) => run === id), "input requesting restore");
      expect(hold.events).toEqual(["writing"]);
      hold.release();
      await expect(save).resolves.toMatchObject({ updated: true });
      await until(async () => (await launchesOf(lead, from)).length > 0, "lead relaunched", 60_000);
      expect(hold.events.slice(0, 4)).toEqual(["writing", "committed", "ended", "restoring"]);
      expect(await launchesOf(lead, from)).toEqual([ALT]);
      expect(await isRunActive({ teamRunId: id })).toBe(true);
    } finally { hold.close(); restore.mockRestore(); stop.mockRestore(); start.mockRestore(); await save; }
    await terminate("team", root.rootId);
  }, 180_000);

  it("DCM-733: three-member status, all-or-none validation and a stopped reviewer's runtime switch with effort", async () => {
    const root = await startRoot("team");
    const ask = (name: string, input: object) => root.managerCalls(callTool(name, input));
    const copy = await ask("delegate_task", { recipient_address: `/${segment(names.trio!)}`, description: "Review these notes." });
    const teamRunId = copy.target_team_run_id as string;
    const target = { target_team_run_id: teamRunId };
    const status = () => ask("get_agent_status", target);
    const read = () => ask("get_agent_runtime_model", target);
    const updateMembers = (...members: object[]) => ask("update_agent_runtime_model", { ...target, runtime_model: { members } });
    const members = await teamCopyMembers(root, teamRunId);
    const lead = members.lead!, reviewer = members.reviewer!;
    const send = (content: string) => root.memberCalls(lead, callTool("send_message_to", { recipient_address: reviewer.address, content }));
    await started(lead.agentRunId, "lead started");
    await expect(send("Marker REVIEW-BEFORE")).resolves.toMatchObject({ accepted: true });
    await started(reviewer.agentRunId, "reviewer started");
    const initial = await read();
    expect(initial.members).toHaveLength(3);
    const ownId = await ask("update_agent_runtime_model", { target_agent_run_id: reviewer.agentRunId, runtime_model: { runtime: AGY, model: ALT } });
    for (const hint of ["target_team_run_id", teamRunId, "reviewer"]) expect(JSON.stringify(ownId)).toContain(hint);
    const alternate = { name: "reviewer", runtime: AGY, model: ALT };
    const bad = await updateMembers(alternate, { name: "lead", runtime: AGY, model: NOT_OFFERED });
    expect(JSON.stringify(bad)).toContain(MODEL);
    expect(await read()).toEqual(initial);
    expect(agyLive(lead.agentRunId) && agyLive(reviewer.agentRunId)).toBe(true);
    await expect(status()).resolves.toMatchObject({ status: "idle" });
    await expect(stop(root.rootKind, root.rootId, { teamRunId })).resolves.toMatchObject({ success: true });
    expect(await read()).toEqual(initial);
    const settings = { reasoning_effort: "high" };
    const choice = { name: "reviewer", runtime: GROK, model: GROK_MODEL, settings };
    const before = readRaw(grokRecord).length;
    await expect(updateMembers(choice)).resolves.toMatchObject({ updated: true });
    expect(await read()).toEqual({ ...initial, members: initial.members.map((m: Rec) => m.name === "reviewer" ? { ...m, ...choice } : m) });
    await expect(status()).resolves.toMatchObject({ status: "stopped" });
    expect(readRaw(grokRecord).slice(before).some(m => m.method === "session/prompt")).toBe(false);
    await expect(send("Continue the review.")).resolves.toMatchObject({ accepted: true });
    await until(async () => readRaw(grokRecord).slice(before).some(m => m.method === "session/prompt"), "new runtime working", 60_000);
    expect(readRaw(grokRecord).slice(before).some(m => m.method === "session/set_config_option"
      && m.params.configId === "reasoning_effort" && m.params.value === "high")).toBe(true);
    expect(JSON.stringify(await root.conversationOf(reviewer.agentRunId, reviewer.address))).toContain("Marker REVIEW-BEFORE");
    const mixed = await status();
    expect(mixed.status).toBe("running");
    expect(Object.fromEntries(mixed.members.map((m: Rec) => [m.name, m.status]))).toEqual({ lead: "idle", reviewer: "running", tester: "stopped" });
    await expect(updateMembers(alternate)).resolves.toMatchObject({ updated: false, running: ["reviewer"] });
    expect(readRaw(grokRecord).slice(before).some(m => m.method === "session/cancel")).toBe(false);

    // AC-038: the earlier idle status is not permission. AC-029: the reviewer keeps its real in-flight turn.
    await expect(ask("send_message_to", { target_agent_run_id: lead.agentRunId, content: "HOLD_TURN lead" }))
      .resolves.toMatchObject({ accepted: true });
    const leadChoice = { name: "lead", runtime: AGY, model: ALT };
    await until(async () => (await status()).members.some((m: Rec) => m.name === "lead" && m.status === "running"), "lead busy");
    await expect(updateMembers(leadChoice)).resolves.toMatchObject({ updated: false, running: ["lead"] });
    await expect(ask("update_agent_runtime_model", { ...target, runtime_model: { members: [leadChoice] }, stop_if_running: true }))
      .resolves.toMatchObject({ updated: true, interrupted: ["lead"] });
    expect((await status()).members).toContainEqual(expect.objectContaining({ name: "reviewer", status: "running" }));
    const peerMethods = readRaw(grokRecord).slice(before).map(m => m.method);
    expect(peerMethods).not.toContain("session/cancel");
    expect(peerMethods.filter(method => method === "session/prompt")).toHaveLength(1);
    await stop(root.rootKind, root.rootId, { teamRunId });
    await terminate("team", root.rootId);
  }, 300_000);

  it("DCM-734: idle individual change interlocks a user message; the wrong sender and shape cannot update it", async () => {
    const root = await startRoot("team");
    const ask = (name: string, input: object) => root.managerCalls(callTool(name, input));
    const copy = await ask("delegate_task", { recipient_address: `/${segment(names.writer!)}`, description: "Marker FIRST-WRITER." });
    expect(copy.delegated).toBe(true);
    const id = copy.target_agent_run_id as string;
    const target = { target_agent_run_id: id };
    await started(id, "writer started");
    const status = () => ask("get_agent_status", target);
    await until(async () => (await status()).status === "idle", "writer idle");
    const choice = { runtime: AGY, model: ALT };
    const change = { ...target, runtime_model: choice };
    const wrongShape = await ask("update_agent_runtime_model", { ...target, runtime_model: { members: [{ name: "writer", ...choice }] } });
    expect(JSON.stringify(wrongShape)).toContain("members apply only to a team");
    const outsider = await startRoot("agent");
    for (const [tool, input] of [["get_agent_status", target], ["get_agent_runtime_model", target], ["update_agent_runtime_model", change]] as const) {
      const refused = await outsider.managerCalls(callTool(tool, input));
      expect(JSON.stringify(refused)).toMatch(/not one of your task agents|last delegated/);
      expect(refused).not.toHaveProperty("model");
      expect(refused).not.toHaveProperty("status");
    }
    await terminate("agent", outsider.rootId);
    expect(JSON.stringify(await ask("get_agent_status", { target_agent_run_id: root.managerRunId }))).toContain("cannot target yourself");
    expect(JSON.stringify(await ask("get_agent_runtime_model", { target_team_run_id: root.rootId }))).toContain("cannot target your own team");
    await expect(ask("get_agent_runtime_model", target)).resolves.toMatchObject({ model: MODEL });
    await expect(status()).resolves.toMatchObject({ status: "idle" });

    const from = (await agyLaunches()).length;
    const view = await connect("agent", id, frames => frames.some(frame => frame.type === "CONNECTED"));
    const updater = StandaloneStoppedRunSelectionUpdater.prototype;
    const write = updater.update;
    let entered = false, release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    const pause = vi.spyOn(updater, "update").mockImplementation(async function (this: StandaloneStoppedRunSelectionUpdater, run, input, source) {
      if (run === id) { entered = true; await pending; }
      return write.call(this, run, input, source);
    });
    const activation = vi.spyOn(StandaloneAgentRunLifecycleService.prototype, "activateRunAgent");
    const save = ask("update_agent_runtime_model", change);
    try {
      await until(() => entered, "idle stopped; changing model");
      sendE2eSendMessageCommand(view.socket, { agent_run_id: id, content: "Marker SECOND-WRITER." });
      await until(() => activation.mock.calls.some(([run]) => run === id), "input requesting activation");
      expect(await launchesOf(id, from)).toEqual([]);
      release();
      await expect(save).resolves.toMatchObject({ updated: true, model: ALT });
      const history = async () => JSON.stringify(await root.conversationOf(id, "/"));
      await until(async () => (await launchesOf(id, from)).length > 0 && (await history()).includes("SECOND-WRITER"), "resumed", 60_000);
      expect(await launchesOf(id, from)).toEqual([ALT]);
      expect(await history()).toContain("FIRST-WRITER");
    } finally { release(); activation.mockRestore(); pause.mockRestore(); await save; }
    await terminate("team", root.rootId);
  }, 240_000);

  it("DCM-735: only the opted-in Team member sees the delegated run tools over MCP", async () => {
    const root = await startRoot("team");
    const required = ["get_agent_status", "get_agent_runtime_model", "update_agent_runtime_model"];
    const members = flattenE2eConfiguredAgentExecutions(await root.storedOwnTree());
    for (const address of ["/manager", "/worker"]) {
      const id = members.find(member => member.memberAddress === address)!.agentRunId;
      sendE2eSendMessageCommand(root.view.socket, { agent_run_id: id, content: "LIST_TOOLS" });
      let listing = "";
      await until(async () => {
        const entries = await root.conversationOf(id, address);
        listing = objectsIn(entries).find(entry => entry.role === "assistant" && typeof entry.content === "string" && entry.content.startsWith("TOOLS:"))?.content ?? "";
        return Boolean(listing);
      }, address + " inventory", 60_000);
      const names = (JSON.parse(listing.slice("TOOLS:".length)) as { name: string }[]).map(tool => tool.name);
      expect(names).toContain("send_message_to");
      for (const tool of required) expect(names.includes(tool), address + ": " + tool).toBe(address === "/manager");
    }
    await terminate("team", root.rootId);
  }, 180_000);

  it("DCM-736: a teammate cannot wake a stopped member on a retired model; delivery recovers when offered", async () => {
    const root = await startRoot("team");
    const id = (await teamCopyMembers(root, root.rootId)).worker!.agentRunId;
    const send = () => root.managerCalls(callTool("send_message_to", { recipient_address: "/worker", content: "Check notes." }));
    await expect(send()).resolves.toMatchObject({ accepted: true });
    await started(id, "worker on initial model");
    const stopped = await graphql(`mutation($team:String!,$id:String!){stopTeamRunMember(teamRunId:$team,memberRunId:$id){success}}`,
      { team: root.rootId, id });
    expect(stopped.stopTeamRunMember.success).toBe(true);
    await expect(ownTeamSave(root.rootId, [{ scopeKind: "CONFIGURED_AGENT", scopeAddress: "/worker", ...choice(ALT2) }]))
      .resolves.toMatchObject({ success: true });
    const from = (await agyLaunches()).length;
    process.env["AGY_FAKE_EXTRA_MODELS"] = ALT;
    try {
      const refusal = await send();
      expect(refusal.accepted ?? false).toBe(false);
      expect(refusal.message).toContain(ALT2);
      expect(await launchesOf(id, from)).toEqual([]);
    } finally { process.env["AGY_FAKE_EXTRA_MODELS"] = `${ALT},${ALT2}`; }
    await expect(send()).resolves.toMatchObject({ accepted: true });
    await until(async () => (await launchesOf(id, from)).length > 0, "worker recovered", 60_000);
    expect(await launchesOf(id, from)).toEqual([ALT2]);
    await terminate("team", root.rootId);
  }, 180_000);
});
