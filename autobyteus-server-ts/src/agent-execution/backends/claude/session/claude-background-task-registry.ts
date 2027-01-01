import { asArray, asObject, asString } from "../../../../runtime-management/claude/client/claude-sdk-values.js";
import type {
  AgentBackgroundTask,
  AgentBackgroundTaskKind,
  AgentBackgroundTaskStatus,
} from "../../../domain/agent-background-task.js";
import { NO_CLAUDE_TASK_END, readClaudeTaskEnd, type ClaudeTaskEnd } from "./claude-background-task-end.js";

/**
 * How far a completion recorded mid CLI turn has progressed towards the model:
 * a later tool_result then an assistant frame (before any Stop) mean a model call
 * that included the queued notification ran (probe J).
 */
type CompletionProgress = "awaiting_tool_result" | "awaiting_assistant" | "outside_cli_turn";

type BackgroundTaskCompletion = {
  taskId: string;
  description: string;
  status: string;
  outputFile: string | null;
  sequence: number;
  progress: CompletionProgress;
};

export type ClaudeBackgroundTaskCarryOver = Readonly<{
  taskIds: readonly string[];
  notes: readonly string[];
}>;

export type ClaudeBackgroundTaskChangeListener = (task: AgentBackgroundTask) => void;

/**
 * Raw CLI `task_type` -> runtime-neutral kind. Mirrors the CLI's own friendly labels
 * (SDK 0.3.280: local_bash=shell, local_agent=subagent, local_workflow=workflow,
 * monitor_mcp/monitor_ws=monitor); every other type is `other`.
 */
const toBackgroundTaskKind = (taskType: string | null): AgentBackgroundTaskKind => {
  switch (taskType) {
    case "local_bash":
      return "shell";
    case "local_agent":
      return "subagent";
    case "local_workflow":
      return "workflow";
    default:
      return taskType?.includes("monitor") ? "monitor" : "other";
  }
};

const TERMINAL_UPDATE_STATUSES: Readonly<Record<string, AgentBackgroundTaskStatus>> = {
  completed: "completed",
  failed: "failed",
  killed: "stopped",
};

const notificationStatus = (status: string | null): AgentBackgroundTaskStatus =>
  status === "failed" ? "failed" : status === "stopped" ? "stopped" : "completed";

const nonEmpty = (value: string | null): string | null => (value && value.length > 0 ? value : null);

const contentBlocks = (frame: Record<string, unknown>): Record<string, unknown>[] =>
  asArray(asObject(frame.message)?.content).flatMap((block) => {
    const entry = asObject(block);
    return entry ? [entry] : [];
  });

/** The exact `input.command` of a tool_use block (Bash, Monitor, ...); null for any other block. */
const toolUseCommand = (block: Record<string, unknown>): string | null => {
  if (block.type !== "tool_use") return null;
  const command = asObject(block.input)?.command;
  return typeof command === "string" && command.trim().length > 0 ? command : null;
};

const NO_PENDING_COMPLETION_NOTICE = "Claude started a turn on its own.";

const noticeLine = (completion: BackgroundTaskCompletion): string =>
  `Background task completed: ${completion.description} (${completion.status})`;

const carryOverNote = (completion: BackgroundTaskCompletion): string =>
  `[System note: background task ${completion.taskId} (${completion.description}) finished with status ` +
  `${completion.status} while you were stopped` +
  (completion.outputFile ? `; its output is at ${completion.outputFile}.]` : ".]");

/**
 * Pure owner of the Claude CLI's background-task view: the live background set, the
 * per-task snapshot shown to the user (including the command, correlated from the tool_use
 * named by `task_started.tool_use_id`), and background completions the model may not
 * have seen yet. Emits no turn events; reports every snapshot change through
 * `onBackgroundTaskChanged`. Free of I/O: time comes from the injected clock.
 */
export class ClaudeBackgroundTaskRegistry {
  private readonly backgroundTaskIds = new Set<string>();
  private readonly descriptions = new Map<string, string>();
  private readonly taskTypes = new Map<string, string>();
  /** Commands of tool calls in flight by tool_use id, until their task starts or their result arrives. */
  private readonly pendingToolCommands = new Map<string, string>();
  private readonly commands = new Map<string, string>();
  /** The tool calls in flight that the main agent made, not one of its subagents. */
  private readonly mainAgentToolUseIds = new Set<string>();
  /** Task id to tool_use id of the main agent's shell commands that run in the foreground. */
  private readonly foregroundShell = new Map<string, string>();
  private readonly commandStarts = new Map<string, string>();
  private readonly view = new Map<string, AgentBackgroundTask>();
  private pending: BackgroundTaskCompletion[] = [];
  private carryOver: BackgroundTaskCompletion[] = [];
  private sequence = 0;
  private cliTurnOpen = false;

  constructor(
    private readonly onBackgroundTaskChanged: ClaudeBackgroundTaskChangeListener,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Last assigned completion sequence; completions recorded later have a larger one. */
  get currentSequence(): number {
    return this.sequence;
  }

  foregroundShellCommands(): readonly Readonly<{ taskId: string; toolUseId: string }>[] {
    return [...this.foregroundShell].map(([taskId, toolUseId]) => ({ taskId, toolUseId }));
  }

  /** The command's real start, for a task that enters the background after its command has run for a while. */
  recordCommandStart(taskId: string, startedAt: string): void {
    this.commandStarts.set(taskId, startedAt);
    const task = this.view.get(taskId);
    if (task && task.startedAt !== startedAt) this.publish({ ...task, startedAt });
  }

  observeTaskFrame(frame: Record<string, unknown>): void {
    const subtype = asString(frame.subtype);
    if (subtype === "background_tasks_changed") {
      // Absence from the set does not end a task: a terminal frame follows (probes J/O).
      for (const task of asArray(frame.tasks)) {
        const entry = asObject(task);
        const taskId = asString(entry?.task_id);
        if (!taskId) continue;
        this.backgroundTaskIds.add(taskId);
        this.recordIdentity(taskId, asString(entry?.description), asString(entry?.task_type));
        this.enterBackground(taskId);
      }
      return;
    }
    const taskId = asString(frame.task_id);
    if (!taskId) {
      return;
    }
    if (subtype === "task_started") {
      this.recordIdentity(taskId, asString(frame.description), asString(frame.task_type));
      // Consumed even when not backgrounded, so a later move to the background keeps the command.
      const toolUseId = asString(frame.tool_use_id);
      this.recordCommand(taskId, toolUseId);
      if (frame.is_backgrounded === true) {
        this.backgroundTaskIds.add(taskId);
        this.enterBackground(taskId);
      } else if (toolUseId && this.mainAgentToolUseIds.has(toolUseId) && this.taskTypes.get(taskId) === "local_bash") {
        this.foregroundShell.set(taskId, toolUseId);
      }
      return;
    }
    if (subtype === "task_updated") {
      const patch = asObject(frame.patch);
      if (patch?.is_backgrounded === true) {
        this.backgroundTaskIds.add(taskId);
        this.enterBackground(taskId);
      }
      const terminal = TERMINAL_UPDATE_STATUSES[asString(patch?.status) ?? ""];
      if (terminal) this.finishTask(taskId, terminal, nonEmpty(asString(patch?.error)), NO_CLAUDE_TASK_END);
      return;
    }
    if (subtype === "task_notification") {
      const summary = nonEmpty(asString(frame.summary));
      const end = readClaudeTaskEnd({ status: asString(frame.status), summary, reason: asString(frame.reason) });
      this.finishTask(taskId, notificationStatus(asString(frame.status)), summary, end);
      this.recordCompletion(taskId, frame);
    }
    // task_progress is ignored: it changes no snapshot field (QR-002).
  }

  /**
   * Learns the commands of tool calls in flight (always, so a task started during an interrupt
   * still gets its command), then tracks consumption of pending completions by the running CLI
   * turn (SPINE-3).
   */
  observeConversationFrame(
    frameType: "user" | "assistant",
    frame: Record<string, unknown>,
    interruptRequested: boolean,
  ): void {
    this.observeToolCommands(frameType, frame);
    if (interruptRequested) {
      return;
    }
    if (frameType === "user") {
      for (const completion of this.pending) {
        if (completion.progress === "awaiting_tool_result") completion.progress = "awaiting_assistant";
      }
      return;
    }
    this.pending = this.pending.filter((completion) => completion.progress !== "awaiting_assistant");
  }

  beginCliTurn(): void {
    this.cliTurnOpen = true;
    for (const completion of this.pending) completion.progress = "outside_cli_turn";
  }

  /**
   * A CLI turn the CLI ran for queued task notifications (`origin.kind === "task-notification"`)
   * delivered every completion recorded before that turn began.
   */
  endCliTurn(resultOrigin: unknown): void {
    this.cliTurnOpen = false;
    if (asString(asObject(resultOrigin)?.kind) === "task-notification") {
      this.pending = this.pending.filter((completion) => completion.progress !== "outside_cli_turn");
    }
    for (const completion of this.pending) completion.progress = "outside_cli_turn";
  }

  /** Notice text for a provider-initiated turn; drains every pending completion. */
  drainForProviderTurn(): string {
    const lines = this.pending.map(noticeLine);
    this.pending = [];
    return lines.length > 0 ? lines.join("\n") : NO_PENDING_COMPLETION_NOTICE;
  }

  /**
   * On an interrupted settle, completions recorded up to `stopSequence` may have been
   * dequeued by `cancelQueued`: announce them and carry them into the next input. Later
   * completions survived the cancel and stay pending for the CLI's own turn (IC-2).
   */
  announceStopped(stopSequence: number): string | null {
    const stopped = this.pending.filter((completion) => completion.sequence <= stopSequence);
    if (stopped.length === 0) {
      return null;
    }
    this.pending = this.pending.filter((completion) => completion.sequence > stopSequence);
    this.carryOver.push(...stopped);
    return stopped
      .map((completion) => `${noticeLine(completion)} — Claude was stopped before reporting it`)
      .join("\n");
  }

  peekCarryOver(): ClaudeBackgroundTaskCarryOver {
    return {
      taskIds: this.carryOver.map((completion) => completion.taskId),
      notes: this.carryOver.map(carryOverNote),
    };
  }

  clearCarryOver(taskIds: readonly string[]): void {
    const sent = new Set(taskIds);
    this.carryOver = this.carryOver.filter((completion) => !sent.has(completion.taskId));
  }

  /** The background tasks in the view now, running and ended (autobyteus-473: a late viewer starts from them). */
  list(): readonly AgentBackgroundTask[] {
    return [...this.view.values()];
  }

  /** The process closed or exited; its background tasks died with it. */
  clear(): void {
    for (const task of [...this.view.values()]) {
      if (task.status === "running") this.publish({ ...task, status: "stopped", endReason: "run_ended" });
    }
    this.view.clear();
    this.taskTypes.clear();
    this.backgroundTaskIds.clear();
    this.descriptions.clear();
    this.pendingToolCommands.clear();
    this.commands.clear();
    this.mainAgentToolUseIds.clear();
    this.foregroundShell.clear();
    this.commandStarts.clear();
    this.pending = [];
    this.carryOver = [];
    this.cliTurnOpen = false;
  }

  private recordIdentity(taskId: string, description: string | null, taskType: string | null): void {
    if (description) this.descriptions.set(taskId, description);
    if (taskType) this.taskTypes.set(taskId, taskType);
    const task = this.view.get(taskId);
    if (task && task.description.length === 0 && description) this.publish({ ...task, description });
  }

  /** An assistant tool_use announces a command; its user tool_result ends the tool call. */
  private observeToolCommands(frameType: "user" | "assistant", frame: Record<string, unknown>): void {
    for (const block of contentBlocks(frame)) {
      if (frameType === "assistant") {
        const toolUseId = asString(block.id);
        const command = toolUseCommand(block);
        if (toolUseId && command) this.pendingToolCommands.set(toolUseId, command);
        if (toolUseId && command && !asString(frame.parent_tool_use_id)) this.mainAgentToolUseIds.add(toolUseId);
      } else if (block.type === "tool_result") {
        const toolUseId = asString(block.tool_use_id);
        if (!toolUseId) continue;
        this.pendingToolCommands.delete(toolUseId);
        this.mainAgentToolUseIds.delete(toolUseId);
      }
    }
  }

  /** `task_started.tool_use_id` names the tool call whose command the task runs. */
  private recordCommand(taskId: string, toolUseId: string | null): void {
    const command = toolUseId ? this.pendingToolCommands.get(toolUseId) : undefined;
    if (!toolUseId || command === undefined) {
      return;
    }
    this.pendingToolCommands.delete(toolUseId);
    this.commands.set(taskId, command);
    const task = this.view.get(taskId);
    if (task && task.command === null) this.publish({ ...task, command });
  }

  /** First sight of a background task adds it as running. */
  private enterBackground(taskId: string): void {
    this.foregroundShell.delete(taskId);
    if (this.view.has(taskId)) {
      return;
    }
    this.publish({
      taskId,
      kind: toBackgroundTaskKind(this.taskTypes.get(taskId) ?? null),
      description: this.descriptions.get(taskId) ?? "",
      command: this.commands.get(taskId) ?? null,
      status: "running",
      summary: null,
      endReason: null,
      exitCode: null,
      startedAt: this.commandStarts.get(taskId) ?? this.now().toISOString(),
    });
  }

  /**
   * Foreground tasks are never in the view, so their terminal frames change nothing. A task a `task_updated` frame
   * ended first gets the summary, end reason and exit code that its later notification reports, where still null.
   */
  private finishTask(taskId: string, status: AgentBackgroundTaskStatus, summary: string | null, end: ClaudeTaskEnd): void {
    this.foregroundShell.delete(taskId);
    const task = this.view.get(taskId);
    if (!task) {
      return;
    }
    if (task.status === "running") {
      this.publish({ ...task, status, summary, endReason: end.endReason, exitCode: end.exitCode });
      return;
    }
    const filled: AgentBackgroundTask = {
      ...task,
      summary: task.summary ?? summary,
      endReason: task.endReason ?? end.endReason,
      exitCode: task.exitCode ?? end.exitCode,
    };
    if (filled.summary !== task.summary || filled.endReason !== task.endReason || filled.exitCode !== task.exitCode) {
      this.publish(filled);
    }
  }

  private publish(task: AgentBackgroundTask): void {
    const snapshot = Object.freeze({ ...task });
    this.view.set(snapshot.taskId, snapshot);
    this.onBackgroundTaskChanged(snapshot);
  }

  private recordCompletion(taskId: string, frame: Record<string, unknown>): void {
    if (!this.backgroundTaskIds.has(taskId)) {
      return; // foreground tasks also emit task_notification (probe J)
    }
    if (this.pending.some((completion) => completion.taskId === taskId)) {
      return;
    }
    this.sequence += 1;
    this.pending.push({
      taskId,
      description: this.descriptions.get(taskId) ?? asString(frame.summary) ?? taskId,
      status: asString(frame.status) ?? "completed",
      outputFile: asString(frame.output_file),
      sequence: this.sequence,
      progress: this.cliTurnOpen ? "awaiting_tool_result" : "outside_cli_turn",
    });
  }
}
