import { randomUUID } from "node:crypto";
import WebSocket from "ws";
import { agentStreamFramesOf, waitConnected } from "./agent-stream-frames.js";
import { segment } from "./collaboration-root-harness.js";
import { delegatedRunsTree } from "./run-tree-delegated.js";
import { sendE2eSendMessageCommand } from "./websocket-command-helpers.js";

/**
 * A delegated copy of a catalog agent on a given runtime, for live gates (autobyteus-701). Since autobyteus-461 a delegated
 * copy is a run of its own, made when an agent delegates to a listed catalog agent outside itself and its own Team (a
 * delegation to a member of one's own Team is refused). So a standalone delegator run delegates once to a catalog worker
 * whose default launch is the gate's runtime; the copy is found in the delegator's run tree, its frames come from its own
 * stream (`/ws/agent/<copy>`) and its statuses from `/ws/run-status` by its run ID, as the product's clients read them.
 *
 *   const live = await startDelegatedCopy({ url, graphql, workspaceRootPath, delegator: { runtimeKind, model },
 *     worker: { runtimeKind: "antigravity_cli", model, instructions }, delegation: { description } });
 *   await live.until(() => live.copyTasks().find((task) => task.status === "running"), "the copy's running task");
 *   live.sendToCopy("Reply ALIVE");
 *   await live.close();
 */

type Rec = Record<string, any>;
type Graphql = <T = Rec>(query: string, variables?: Rec) => Promise<T>;
/** One frame as received, unpacked (a `SEGMENT_CONTENT_BATCH` is its items), with its arrival time. */
export type LiveFrame = Readonly<{ type: string; payload: Rec; receivedAt: number }>;
/** One of the copy's statuses on `/ws/run-status`, with its arrival time. */
export type LiveStatus = Readonly<{ status: string; receivedAt: number }>;
/** One of the copy's background-task updates: from its own stream, or (`polled`) the runtime's task view read on demand. */
export type LiveTask = Readonly<{ taskId: string; status: string; summary: string | null; receivedAt: number; polled: boolean }>;

type LaunchConfig = Readonly<{ runtimeKind: string; model: string; llmConfig?: Rec | null }>;

export type DelegatedCopyInput = Readonly<{
  url: URL;
  graphql: Graphql;
  /** The delegator's workspace; the copy runs in it (its launch base) with the delegator's auto-executed tools. */
  workspaceRootPath: string;
  /** The standalone run that delegates. Its tools are `delegate_task` and `send_message_to`. */
  delegator: LaunchConfig & Readonly<{ instructions?: string }>;
  /** The catalog agent delegated to; its default launch is the copy's runtime and model. */
  worker: LaunchConfig & Readonly<{ instructions: string; toolNames?: readonly string[] }>;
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

export const startDelegatedCopy = async (input: DelegatedCopyInput) => {
  const { url, graphql } = input;
  const unique = randomUUID().slice(0, 8);
  const sockets: WebSocket[] = [];
  const definitionIds: string[] = [];
  const runIds: string[] = [];
  const createDefinition = async (name: string, instructions: string, toolNames: readonly string[], defaultLaunch: LaunchConfig | null) => {
    const id = (await graphql<{ createAgentDefinition: { id: string } }>(
      "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name, role: "assistant", description: `Live delegated-copy gate ${name}`, instructions, toolNames: [...toolNames],
        category: input.category ?? "runtime-e2e",
        ...(defaultLaunch ? { defaultLaunchConfig: { runtimeKind: defaultLaunch.runtimeKind, llmModelIdentifier: defaultLaunch.model,
          llmConfig: defaultLaunch.llmConfig ?? null } } : {}) } },
    )).createAgentDefinition.id;
    definitionIds.push(id);
    return id;
  };

  const workerName = `delegated-worker-${unique}`;
  await createDefinition(workerName, input.worker.instructions, input.worker.toolNames ?? [], input.worker);
  const delegatorDefinitionId = await createDefinition(`delegator-${unique}`, input.delegator.instructions ?? DELEGATOR_INSTRUCTIONS,
    ["delegate_task", "send_message_to"], null);
  const created = (await graphql<{ createAgentRun: { success: boolean; message: string; runId: string | null } }>(
    "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
    { input: { agentDefinitionId: delegatorDefinitionId, workspaceRootPath: input.workspaceRootPath, llmModelIdentifier: input.delegator.model,
      llmConfig: input.delegator.llmConfig ?? null, autoExecuteTools: true, runtimeKind: input.delegator.runtimeKind } },
  )).createAgentRun;
  if (!created.success || !created.runId) throw new Error(`the delegator run was not created: ${created.message}`);
  const delegatorRunId = created.runId;
  runIds.push(delegatorRunId);

  const ws = `ws://${url.host}`;
  const delegator = await collect(`${ws}/ws/agent/${delegatorRunId}`, sockets);
  // The stream takes commands from its CONNECTED message, not from the socket's open (autobyteus-461 release smoke).
  await waitConnected(delegator.frames);
  const status = await collect(`${ws}/ws/run-status`, sockets);
  /** The copy's own stream, once the copy is known. */
  let copy: { socket: WebSocket; frames: LiveFrame[] } | null = null;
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
      + (copy ? `; the copy's last frames: ${describeFrames(copy.frames)}; the copy's timeline: ${copyTimeline()}` : ""));
  };

  // The delegation: one delegate_task to the worker's catalog address.
  const recipientAddress = `/${segment(workerName)}`;
  sendE2eSendMessageCommand(delegator.socket, { agent_run_id: delegatorRunId,
    content: `Call delegate_task exactly once now with these exact JSON arguments: ${JSON.stringify({
      recipient_address: recipientAddress, description: typeof input.delegation.description === "function"
        ? input.delegation.description(delegatorRunId) : input.delegation.description })}. Do not call any other tool.` });

  // The copy: exactly one delegated run under the delegator, on the worker's runtime.
  const record = await until(async () => {
    const executions = (await delegatedRunsTree(graphql as never, "agent", delegatorRunId)).taskExecutions;
    return executions.length > 0 ? executions : undefined;
  }, `a delegated copy in the run tree of ${delegatorRunId}`, 180_000);
  if (record.length !== 1) throw new Error(`expected exactly one delegated copy, found ${JSON.stringify(record)}`);
  const row = record[0]!;
  const copyRunId = String(row.agentRunId ?? "");
  if (!copyRunId) throw new Error(`the delegated run is not an agent run: ${JSON.stringify(row)}`);
  if (row.delegatorAgentRunId !== delegatorRunId) throw new Error(`the copy's delegator is ${row.delegatorAgentRunId}, not ${delegatorRunId}`);
  const copyRuntimeKind = row.launch?.runtimeKind ?? null;
  if (copyRuntimeKind !== input.worker.runtimeKind) {
    throw new Error(`the copy runs on ${String(copyRuntimeKind)}, not ${input.worker.runtimeKind}: ${JSON.stringify(row)}`);
  }
  runIds.push(copyRunId);
  copy = await collect(`${ws}/ws/agent/${copyRunId}`, sockets);
  await waitConnected(copy.frames);
  status.socket.send(JSON.stringify({ type: "SUBSCRIBE", payload: { runs: [{ kind: "agent", runId: copyRunId }] } }));
  const copyFrames = copy.frames;

  /** The copy's statuses on `/ws/run-status`: its snapshot entry, then each change. */
  const copyStatuses = (): LiveStatus[] => status.frames.flatMap((frame): LiveStatus[] => {
    if (frame.type === "RUN_STATUS_CHANGED") {
      return frame.payload.agentRunId === copyRunId ? [{ status: String(frame.payload.status), receivedAt: frame.receivedAt }] : [];
    }
    if (frame.type !== "RUN_STATUS_SNAPSHOT") return [];
    return ((frame.payload.runs ?? []) as Rec[]).flatMap((run) => ((run.agents ?? []) as Rec[])
      .filter((agent) => agent.agentRunId === copyRunId).map((agent) => ({ status: String(agent.status), receivedAt: frame.receivedAt })));
  });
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
    ...copyStatuses().map((entry) => ({ at: entry.receivedAt, status: entry.status })),
    ...copyTasks().map((task) => ({ at: task.receivedAt, task: task.taskId, taskStatus: task.status, summary: task.summary, polled: task.polled })),
  ].sort((a, b) => a.at - b.at).map((entry) => ({ ...entry, at: new Date(entry.at).toISOString() })));
  await readTaskView();

  return {
    delegatorRunId,
    copyRunId,
    copyRuntimeKind,
    /** The copy's own stream frames (`SEGMENT_CONTENT`, `BACKGROUND_TASK_UPDATED`, `AGENT_STATUS`, …), unpacked. */
    copyFrames,
    /** The delegator's own stream frames: its tool steps and the messages it receives. */
    delegatorFrames: delegator.frames,
    copyStatuses,
    copyTasks,
    /** Reads the copy's background-task view again (a task that started before its stream opened). */
    readTaskView,
    /** A message to the copy on its own stream; returns the index its frames start from. */
    sendToCopy: (content: string): number => {
      const from = copyFrames.length;
      sendE2eSendMessageCommand(copy!.socket, { agent_run_id: copyRunId, content });
      return from;
    },
    /** The copy's text (its `SEGMENT_CONTENT` deltas) from frame index `from` on. */
    copyTextFrom: (from: number): string => copyFrames.slice(from).filter((frame) => frame.type === "SEGMENT_CONTENT")
      .map((frame) => String(frame.payload.delta ?? "")).join(""),
    until,
    /** Closes the sockets, stops the runs it started (the copy outlives its delegator, 461 REQ-001) and deletes its definitions. */
    close: async (): Promise<void> => {
      for (const socket of sockets) if (socket.readyState === WebSocket.OPEN) socket.close();
      for (const id of runIds.reverse()) {
        await graphql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id }).catch(() => undefined);
      }
      for (const id of definitionIds) await graphql("mutation($id: String!) { deleteAgentDefinition(id: $id) { success } }", { id }).catch(() => undefined);
    },
  };
};

export type DelegatedCopy = Awaited<ReturnType<typeof startDelegatedCopy>>;
