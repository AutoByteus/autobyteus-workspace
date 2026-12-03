import { randomUUID } from "node:crypto";
import WebSocket from "ws";
import { agentStreamFramesOf, waitConnected } from "./agent-stream-frames.js";
import { AGY_RUNTIME_KIND, expectAgyLaunch } from "./agy-live-model.js";
import { segment } from "./collaboration-root-harness.js";
import { delegatedRunsTree } from "./run-tree-delegated.js";
import { sendE2eSendMessageCommand } from "./websocket-command-helpers.js";

/**
 * A delegated copy of a catalog agent or Team on a given runtime, for live gates (autobyteus-701, extended by autobyteus-702).
 * Since autobyteus-461 a delegated copy is a run of its own, made when an agent delegates to a listed catalog agent outside
 * itself and its own Team (a delegation to a member of one's own Team is refused). So a standalone delegator run delegates
 * once to a catalog worker whose default launch is the gate's runtime; the copy is found in the delegator's run tree, its
 * frames come from its own stream (`/ws/agent/<copy>`) and its statuses from `/ws/run-status` by its run ID, as the
 * product's clients read them.
 *
 *   const live = await startDelegatedCopy({ url, graphql, workspaceRootPath, delegator: { runtimeKind, model },
 *     worker: { runtimeKind: "antigravity_cli", model, instructions }, delegation: { description } });
 *   await live.until(() => live.copyTasks().find((task) => task.status === "running"), "the copy's running task");
 *   live.sendToCopy("Reply ALIVE");
 *   await live.close();
 *
 * Options of the same capability (autobyteus-702): the worker may be a catalog Team (`worker.team`: the copy is the Team run;
 * its coordinator's run ID is `copyRunId`, it is read by its members' statuses and by what its agents send the delegator); the
 * delegator may run with `autoExecuteTools: false` (its copy inherits manual approval from its launch base; the delegator's
 * own tool calls, which the test dictates, are approved here); `sendToDelegator` asks the delegator for an exact call;
 * `statusesOf`/`subscribeStatuses` read any run's statuses; `startStandaloneAgent` and `openAgentStream` are the same pieces
 * for a run that is not a copy (an unrelated sender, a copy's own delegated run).
 */

type Rec = Record<string, any>;
type Graphql = <T = Rec>(query: string, variables?: Rec) => Promise<T>;
/** One frame as received, unpacked (a `SEGMENT_CONTENT_BATCH` is its items), with its arrival time. */
export type LiveFrame = Readonly<{ type: string; payload: Rec; receivedAt: number }>;
/** One agent's status on `/ws/run-status`, with its arrival time. */
export type LiveStatus = Readonly<{ agentRunId: string; status: string; receivedAt: number }>;
/** One of the copy's background-task updates: from its own stream, or (`polled`) the runtime's task view read on demand. */
export type LiveTask = Readonly<{ taskId: string; status: string; summary: string | null; receivedAt: number; polled: boolean }>;

export type LaunchConfig = Readonly<{ runtimeKind: string; model: string; llmConfig?: Rec | null }>;
/** A catalog agent: its instructions, tools and default launch. */
export type CatalogAgent = LaunchConfig & Readonly<{ instructions: string; toolNames?: readonly string[] }>;

export type DelegatedCopyInput = Readonly<{
  url: URL;
  graphql: Graphql;
  /** The delegator's workspace; the copy runs in it (its launch base) with the delegator's tool approval. */
  workspaceRootPath: string;
  /** The standalone run that delegates. Its tools are `delegate_task` and `send_message_to`; `autoExecuteTools` defaults to true. */
  delegator: LaunchConfig & Readonly<{ instructions?: string; autoExecuteTools?: boolean }>;
  /** The catalog agent delegated to (its default launch is the copy's runtime and model), or a catalog Team of such agents. */
  worker: CatalogAgent & Readonly<{ team?: Readonly<{ coordinator: string; members: Readonly<Record<string, CatalogAgent>> }> }>;
  /** The Task the delegator hands over (`delegate_task`'s description); a function gets the delegator's run ID. */
  delegation: Readonly<{ description: string | ((delegatorRunId: string) => string) }>;
  /** Category of the definitions it creates. */
  category?: string;
}>;

const DELEGATOR_INSTRUCTIONS = [
  "You are the delegator in a live delegation test.",
  "1. When the user asks you to call a tool with exact JSON arguments, call exactly that tool exactly once with exactly those arguments, then reply with the single word DONE.",
  "2. When you receive a message from another agent, do not call any tool; reply with the single word NOTED.",
  "3. Never call a tool unless the current user message gives exact JSON arguments for it. Do not explore the environment.",
].join("\n");

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const describeFrames = (frames: readonly LiveFrame[]) =>
  frames.slice(-30).map((frame) => `${frame.type}:${JSON.stringify(frame.payload).slice(0, 160)}`).join(" | ");

/** A socket whose frames are collected from its first message on; resolves once it is open. */
const collect = async (address: string, sockets: WebSocket[]): Promise<{ socket: WebSocket; frames: LiveFrame[] }> => {
  const socket = new WebSocket(address);
  sockets.push(socket);
  const frames: LiveFrame[] = [];
  socket.on("message", (raw: unknown) => {
    try {
      const parsed = JSON.parse(String(raw)) as { type?: unknown; payload?: unknown };
      frames.push(...agentStreamFramesOf(parsed).map((frame) => ({ ...frame, receivedAt: Date.now() })));
    } catch { /* not a frame */ }
  });
  await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
  return { socket, frames };
};

/** An agent run's own stream (`/ws/agent/<run>`), open from now on: its frames, messages to it and its tool approvals. */
export const openAgentStream = async (url: URL, agentRunId: string, sockets: WebSocket[] = []) => {
  const { socket, frames } = await collect(`ws://${url.host}/ws/agent/${agentRunId}`, sockets);
  // The stream takes commands from its CONNECTED message, not from the socket's open (autobyteus-461 release smoke).
  await waitConnected(frames);
  const decide = (type: "APPROVE_TOOL" | "DENY_TOOL", invocationId: string, reason: string) =>
    socket.send(JSON.stringify({ type, payload: { agent_run_id: agentRunId, invocation_id: invocationId, reason } }));
  return {
    agentRunId,
    frames,
    /** A message to the run (a stopped run is restored by it); returns the index its frames start from. */
    send: (content: string): number => {
      const from = frames.length;
      sendE2eSendMessageCommand(socket, { agent_run_id: agentRunId, content });
      return from;
    },
    approve: (invocationId: string) => decide("APPROVE_TOOL", invocationId, "approved by the live gate"),
    deny: (invocationId: string, reason: string) => decide("DENY_TOOL", invocationId, reason),
    /** Approves every later tool-approval request on this stream (a run whose tool calls the test dictates). */
    approveAll: () => socket.on("message", (raw: unknown) => {
      try {
        const parsed = JSON.parse(String(raw)) as { type?: unknown; payload?: Rec };
        if (parsed.type === "TOOL_APPROVAL_REQUESTED" && typeof parsed.payload?.invocation_id === "string") {
          decide("APPROVE_TOOL", parsed.payload.invocation_id, "approved by the live gate");
        }
      } catch { /* not a frame */ }
    }),
    close: () => { if (socket.readyState === WebSocket.OPEN) socket.close(); },
  };
};
export type AgentStream = Awaited<ReturnType<typeof openAgentStream>>;

const createDefinition = async (graphql: Graphql, name: string, agent: Omit<CatalogAgent, "runtimeKind" | "model"> & Partial<LaunchConfig>,
  category: string): Promise<string> => (await graphql<{ createAgentDefinition: { id: string } }>(
  "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
  { input: { name, role: "assistant", description: `Live delegated-copy gate ${name}`, instructions: agent.instructions,
    toolNames: [...(agent.toolNames ?? [])], category,
    ...(agent.runtimeKind && agent.model ? { defaultLaunchConfig: { runtimeKind: agent.runtimeKind, llmModelIdentifier: agent.model,
      llmConfig: agent.llmConfig ?? null } } : {}) } },
)).createAgentDefinition.id;

/** A standalone agent run a person could start (not a copy): its definition, its run and its own stream. */
export const startStandaloneAgent = async (input: Readonly<{ url: URL; graphql: Graphql; workspaceRootPath: string; name: string;
  launch: LaunchConfig; instructions: string; toolNames: readonly string[]; autoExecuteTools?: boolean; category?: string }>) => {
  const definitionId = await createDefinition(input.graphql, input.name, { instructions: input.instructions, toolNames: input.toolNames },
    input.category ?? "runtime-e2e");
  const created = (await input.graphql<{ createAgentRun: { success: boolean; message: string; runId: string | null } }>(
    "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
    { input: { agentDefinitionId: definitionId, workspaceRootPath: input.workspaceRootPath, llmModelIdentifier: input.launch.model,
      llmConfig: input.launch.llmConfig ?? null, autoExecuteTools: input.autoExecuteTools ?? true, runtimeKind: input.launch.runtimeKind } },
  )).createAgentRun;
  if (!created.success || !created.runId) {
    await input.graphql("mutation($id: String!) { deleteAgentDefinition(id: $id) { success } }", { id: definitionId }).catch(() => undefined);
    throw new Error(`the run of ${input.name} was not created: ${created.message}`);
  }
  const stream = await openAgentStream(input.url, created.runId);
  return {
    ...stream,
    runId: created.runId,
    /** Closes its stream, stops its run and deletes its definition. */
    close: async (): Promise<void> => {
      stream.close();
      await input.graphql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: created.runId }).catch(() => undefined);
      await input.graphql("mutation($id: String!) { deleteAgentDefinition(id: $id) { success } }", { id: definitionId }).catch(() => undefined);
    },
  };
};

export const startDelegatedCopy = async (input: DelegatedCopyInput) => {
  const { url, graphql } = input;
  const unique = randomUUID().slice(0, 8);
  const category = input.category ?? "runtime-e2e";
  const sockets: WebSocket[] = [];
  const definitionIds: string[] = [];
  const teamDefinitionIds: string[] = [];
  const define = async (name: string, agent: Omit<CatalogAgent, "runtimeKind" | "model"> & Partial<LaunchConfig>) => {
    const id = await createDefinition(graphql, name, agent, category);
    definitionIds.push(id);
    return id;
  };

  // The worker: one catalog agent, or a catalog Team whose members each have their own default launch.
  const team = input.worker.team;
  const workerName = team ? `delegated-team-${unique}` : `delegated-worker-${unique}`;
  if (team) {
    const nodes = [];
    for (const [memberName, member] of Object.entries(team.members)) {
      nodes.push({ memberName, ref: await define(`${workerName}-${memberName}`, member), refScope: "SHARED" });
    }
    teamDefinitionIds.push((await graphql<{ createAgentTeamDefinition: { id: string } }>(
      "mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }",
      { input: { name: workerName, description: `Live delegated-copy gate ${workerName}`, instructions: input.worker.instructions,
        coordinatorMemberName: team.coordinator, nodes } },
    )).createAgentTeamDefinition.id);
  } else {
    await define(workerName, input.worker);
  }

  const autoExecuteTools = input.delegator.autoExecuteTools ?? true;
  const delegator = await startStandaloneAgent({ url, graphql, workspaceRootPath: input.workspaceRootPath, name: `delegator-${unique}`,
    launch: input.delegator, instructions: input.delegator.instructions ?? DELEGATOR_INSTRUCTIONS,
    toolNames: ["delegate_task", "send_message_to"], autoExecuteTools, category });
  // The delegator's tool calls are the test's own exact requests: with manual approval they are approved as they come.
  if (!autoExecuteTools) delegator.approveAll();
  const delegatorRunId = delegator.runId;
  const status = await collect(`ws://${url.host}/ws/run-status`, sockets);
  /** The copy's own stream, once the copy is known (an Agent copy's). */
  let copy: AgentStream | null = null;
  let copyAgentRunIds: readonly string[] = [];
  /** The copy's statuses and task updates with their times, once the copy is known (a red run's own record of when). */
  let copyTimeline = (): string => "";

  /** Waits for `probe` to give a value; a bounded, labelled limit whose failure names the frames and the timeline it saw. */
  const until = async <T>(probe: () => T | undefined | Promise<T | undefined>, label: string, ms = 300_000): Promise<T> => {
    const deadline = Date.now() + ms;
    while (Date.now() < deadline) {
      const value = await probe();
      if (value !== undefined) return value;
      await wait(250);
    }
    throw new Error(`Timed out after ${ms} ms waiting for ${label}; the delegator's last frames: ${describeFrames(delegator.frames)}`
      + (copy ? `; the copy's last frames: ${describeFrames(copy.frames)}` : "") + `; the copy's timeline: ${copyTimeline()}`);
  };

  // The delegation: one delegate_task to the worker's catalog address.
  delegator.send(`Call delegate_task exactly once now with these exact JSON arguments: ${JSON.stringify({
    recipient_address: `/${segment(workerName)}`, description: typeof input.delegation.description === "function"
      ? input.delegation.description(delegatorRunId) : input.delegation.description })}. Do not call any other tool.`);

  // The copy: exactly one delegated run under the delegator, on the worker's runtime.
  const record = await until(async () => {
    const executions = (await delegatedRunsTree(graphql as never, "agent", delegatorRunId)).taskExecutions;
    return executions.length > 0 ? executions : undefined;
  }, `a delegated copy in the run tree of ${delegatorRunId}`, 180_000);
  if (record.length !== 1) throw new Error(`expected exactly one delegated copy, found ${JSON.stringify(record)}`);
  const row = record[0]!;
  if (row.delegatorAgentRunId !== delegatorRunId) throw new Error(`the copy's delegator is ${row.delegatorAgentRunId}, not ${delegatorRunId}`);
  const copyTeamRunId: string | null = team ? String(row.teamRunId ?? "") || null : null;
  const copyRunId = String((team ? row.coordinatorAgentRunId : row.agentRunId) ?? "");
  if (!copyRunId || (team && !copyTeamRunId)) throw new Error(`the delegated run is not an ${team ? "Agent Team" : "agent"} run: ${JSON.stringify(row)}`);
  // A Team copy's runtime is its coordinator's (each member's own default launch is checked by the case when it matters).
  const coordinatorRow = team ? ((row.members ?? []) as Rec[]).find((member) => member.agentRunId === copyRunId) : row;
  const copyRuntimeKind = coordinatorRow?.launch?.runtimeKind ?? null;
  const expected = team ? team.members[team.coordinator]! : input.worker;
  // An AGY copy must also run the worker's model: a default the installed agy no longer offers falls back elsewhere
  // (autobyteus-706); the shared check names the fallback.
  if (expected.runtimeKind === AGY_RUNTIME_KIND) expectAgyLaunch(coordinatorRow?.launch, `the copy of ${workerName}`, expected.model);
  else if (copyRuntimeKind !== expected.runtimeKind) {
    throw new Error(`the copy runs on ${String(copyRuntimeKind)}, not ${expected.runtimeKind}: ${JSON.stringify(row)}`);
  }
  copyAgentRunIds = team ? ((row.members ?? []) as Rec[]).map((member) => String(member.agentRunId)) : [copyRunId];
  if (!team) {
    copy = await openAgentStream(url, copyRunId, sockets);
  }
  /** Subscribes `/ws/run-status` to a run (an agent run, or a Team run by its team run ID). */
  const subscribeStatuses = (kind: "agent" | "agent_team", runId: string) =>
    status.socket.send(JSON.stringify({ type: "SUBSCRIBE", payload: { runs: [{ kind, runId }] } }));
  subscribeStatuses(team ? "agent_team" : "agent", team ? copyTeamRunId! : copyRunId);
  const copyFrames: LiveFrame[] = copy ? copy.frames : [];

  /** An agent's statuses on `/ws/run-status` (of a subscribed run): its snapshot entry, then each change. */
  const statusesOf = (agentRunId: string): LiveStatus[] => status.frames.flatMap((frame): LiveStatus[] => {
    if (frame.type === "RUN_STATUS_CHANGED") {
      return frame.payload.agentRunId === agentRunId ? [{ agentRunId, status: String(frame.payload.status), receivedAt: frame.receivedAt }] : [];
    }
    if (frame.type !== "RUN_STATUS_SNAPSHOT") return [];
    return ((frame.payload.runs ?? []) as Rec[]).flatMap((run) => ((run.agents ?? []) as Rec[])
      .filter((agent) => agent.agentRunId === agentRunId).map((agent) => ({ agentRunId, status: String(agent.status), receivedAt: frame.receivedAt })));
  });
  /** The copy's statuses (an Agent copy's; a Team copy's members', in arrival order). */
  const copyStatuses = (): LiveStatus[] => copyAgentRunIds.flatMap(statusesOf).sort((a, b) => a.receivedAt - b.receivedAt);
  // A stream opened after a background task started does not replay it: the runtime's task view is read once on demand, as
  // the product's client does when it opens a run (later changes arrive on the stream).
  const polled: LiveTask[] = [];
  const readTaskView = async (): Promise<void> => {
    const view = (await graphql<{ agentBackgroundTaskView: { rows?: Rec[]; known?: Rec[] } | null }>(
      `query($id:String!){agentBackgroundTaskView(agentRunId:$id){__typename
        ... on AgentBackgroundTaskSnapshot{rows: tasks{taskId status startedAt}} ... on AgentBackgroundTaskEventStream{known: tasks{taskId status startedAt}}}}`,
      { id: copyRunId })).agentBackgroundTaskView;
    for (const task of [...(view?.rows ?? []), ...(view?.known ?? [])]) {
      if (polled.some((seen) => seen.taskId === task.taskId && seen.status === task.status)) continue;
      polled.push({ taskId: String(task.taskId), status: String(task.status), summary: null, receivedAt: Date.parse(String(task.startedAt)), polled: true });
    }
  };
  /** The copy's background-task updates: its own stream's frames, and the task view read once its stream was open. */
  const copyTasks = (): LiveTask[] => [...polled, ...copyFrames.filter((frame) => frame.type === "BACKGROUND_TASK_UPDATED")
    .map((frame) => ({ taskId: String(frame.payload.task_id), status: String(frame.payload.status),
      summary: typeof frame.payload.summary === "string" ? frame.payload.summary : null, receivedAt: frame.receivedAt, polled: false }))]
    .sort((a, b) => a.receivedAt - b.receivedAt);
  copyTimeline = () => JSON.stringify([
    ...copyStatuses().map((entry) => ({ at: entry.receivedAt, agent: entry.agentRunId, status: entry.status })),
    ...copyTasks().map((task) => ({ at: task.receivedAt, task: task.taskId, taskStatus: task.status, summary: task.summary, polled: task.polled })),
  ].sort((a, b) => a.at - b.at).map((entry) => ({ ...entry, at: new Date(entry.at).toISOString() })));
  if (!team) await readTaskView();

  return {
    delegatorRunId,
    /** The run ID that reaches the copy: an Agent copy's run, a Team copy's coordinator (CM-5). */
    copyRunId,
    /** A Team copy's team run ID (null for an Agent copy). */
    copyTeamRunId,
    /** The copy's agents: an Agent copy's run; a Team copy's members (the coordinator among them). */
    copyAgentRunIds,
    copyRuntimeKind,
    /** The copy's row in the delegator's run tree (`members`, `launch`, nested `taskExecutions`), as found. */
    copyRecord: row as Rec,
    /** An Agent copy's own stream frames (`SEGMENT_CONTENT`, `BACKGROUND_TASK_UPDATED`, `TOOL_APPROVAL_REQUESTED`, …), unpacked. */
    copyFrames,
    /** The delegator's own stream frames: its tool steps and the messages it receives. */
    delegatorFrames: delegator.frames,
    copyStatuses,
    statusesOf,
    subscribeStatuses,
    copyTasks,
    /** Reads the copy's background-task view again (a task that started before its stream opened). */
    readTaskView,
    /** A message to the delegator on its own stream (a stopped delegator is restored by it); returns its frame index. */
    sendToDelegator: delegator.send,
    /** A message to an Agent copy on its own stream; returns the index its frames start from. */
    sendToCopy: (content: string): number => {
      if (!copy) throw new Error("a Team copy has no agent stream of its own here: message its coordinator through the delegator");
      return copy.send(content);
    },
    /** An Agent copy's tool-approval decisions, on its own stream (manual approval). */
    approveCopyTool: (invocationId: string) => copy!.approve(invocationId),
    denyCopyTool: (invocationId: string, reason: string) => copy!.deny(invocationId, reason),
    /** Approves every later tool-approval request of an Agent copy (after the one a case holds). */
    approveLaterCopyTools: () => copy!.approveAll(),
    /** The copy's text (its `SEGMENT_CONTENT` deltas) from frame index `from` on. */
    copyTextFrom: (from: number): string => copyFrames.slice(from).filter((frame) => frame.type === "SEGMENT_CONTENT")
      .map((frame) => String(frame.payload.delta ?? "")).join(""),
    until,
    /** Closes the sockets, stops the runs it started (the copy outlives its delegator, 461 REQ-001) and deletes its definitions. */
    close: async (): Promise<void> => {
      for (const socket of sockets) if (socket.readyState === WebSocket.OPEN) socket.close();
      if (copyTeamRunId) await graphql("mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}", { id: copyTeamRunId }).catch(() => undefined);
      else await graphql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: copyRunId }).catch(() => undefined);
      await delegator.close();
      for (const id of teamDefinitionIds) await graphql("mutation($id: String!) { deleteAgentTeamDefinition(id: $id) { success } }", { id }).catch(() => undefined);
      for (const id of definitionIds) await graphql("mutation($id: String!) { deleteAgentDefinition(id: $id) { success } }", { id }).catch(() => undefined);
    },
  };
};

export type DelegatedCopy = Awaited<ReturnType<typeof startDelegatedCopy>>;
