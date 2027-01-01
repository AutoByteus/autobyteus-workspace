import type { HookCallback } from "@anthropic-ai/claude-agent-sdk";
import { COMMAND_HELD_BACK_NOTE, runningCommandMovedNote } from "autobyteus-ts";
import type { ClaudeSdkHooks } from "../../../../runtime-management/claude/client/claude-sdk-client.js";
import { UnreadMessageWatch } from "../../shared/unread-message-watch.js";
import { logger } from "../claude-runtime-shared.js";
import { asObject, asString } from "../../../../runtime-management/claude/client/claude-sdk-values.js";
import type { ClaudeBackgroundTaskRegistry } from "./claude-background-task-registry.js";

/**
 * Moves the main agent's running Bash commands to the background when a message waits for them, so the CLI can hand the
 * message over in the same turn (autobyteus-925). Which messages wait is read from the CLI's `command_lifecycle` frames.
 * Each command is moved by its tool call id, the result the model gets says why it came back early (the CLI's own text
 * would blame the user), and the next command is held back until the message is read.
 */
export class ClaudeCommandBackgrounding {
  private readonly watch = new UnreadMessageWatch(() => this.moveForegroundCommands());
  /** A command was moved for a message the agent has not read yet. */
  private movedForUnread = false;
  /** This process refused to move a command (background tasks are disabled in it). */
  private moveRefused = false;

  constructor(private readonly input: {
    runId: string;
    tracker: { isOpenInput(uuid: string): boolean };
    registry: ClaudeBackgroundTaskRegistry;
    process: { moveCommandToBackground(toolUseId: string): Promise<boolean> };
  }) {}

  processOpened(): void {
    this.moveRefused = false;
  }

  observeFrame(rawFrame: unknown): void {
    const frame = asObject(rawFrame);
    const uuid = asString(frame?.command_uuid);
    if (frame?.type !== "command_lifecycle" || !uuid) return;
    if (frame.state === "queued") {
      // The CLI queues items of its own too; only a message of this run's turn counts.
      if (this.input.tracker.isOpenInput(uuid)) this.watch.messageWaiting(uuid);
      return;
    }
    this.watch.messageRead(uuid);
    if (!this.watch.hasUnread) this.movedForUnread = false;
  }

  /** Stop and the turn's end: nothing more is moved or held back for the messages so far. */
  clear(): void {
    this.watch.clear();
    this.movedForUnread = false;
  }

  private async moveForegroundCommands(): Promise<void> {
    if (this.moveRefused) return;
    for (const { toolUseId } of this.input.registry.foregroundShellCommands()) {
      try {
        await this.input.process.moveCommandToBackground(toolUseId);
      } catch (error) {
        this.moveRefused = true;
        logger.warn(`Claude CLI for run '${this.input.runId}' could not move a command to the background: ${String(error)}`);
        return;
      }
    }
  }

  private readonly holdBackNextCommand: HookCallback = async (hook) => {
    if (hook.hook_event_name !== "PreToolUse" || hook.tool_name !== "Bash" || hook.agent_id || !this.movedForUnread) return {};
    return {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: COMMAND_HELD_BACK_NOTE,
      },
    };
  };

  private readonly wordMovedResult: HookCallback = async (hook) => {
    if (hook.hook_event_name !== "PostToolUse" || hook.tool_name !== "Bash" || hook.agent_id) return {};
    const result = asObject(hook.tool_response);
    const taskId = asString(result?.backgroundTaskId);
    const outputFile = asString(result?.backgroundOutputPath);
    // `backgroundedByUser` marks a command the client moved; the agent's own background commands do not carry it.
    if (result?.backgroundedByUser !== true || !taskId || !outputFile) return {};
    const ranForMs = Number.isFinite(hook.duration_ms) ? hook.duration_ms! : 0;
    const startedAt = new Date(Date.now() - ranForMs).toISOString();
    this.input.registry.recordCommandStart(taskId, startedAt);
    this.movedForUnread = this.watch.hasUnread;
    const note = runningCommandMovedNote({ task: `task ${taskId}`, stop: `TaskStop (task_id ${taskId})`, startedAt, outputFile });
    return {
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        // The CLI ignores a plain string here: it takes the Bash result object, without the fields that word its own text.
        updatedToolOutput: {
          ...result,
          stdout: note,
          backgroundTaskId: undefined,
          backgroundOutputPath: undefined,
          backgroundedByUser: undefined,
        },
      },
    };
  };

  readonly hooks: ClaudeSdkHooks = {
    PreToolUse: [{ matcher: "Bash", hooks: [this.holdBackNextCommand] }],
    PostToolUse: [{ matcher: "Bash", hooks: [this.wordMovedResult] }],
  };
}
