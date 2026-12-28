/**
 * The texts an agent reads when a new message moves its running shell command to the background, and when its next
 * command is held back for that message. One wording for every runtime; a runtime names the task and how to stop it.
 */

/** How long a background task ran: `12s`, `4m 12s` or `1h 5m`. */
export const formatTaskDuration = (ms: number): string => {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

export type MovedCommand = Readonly<{
  /** The task as the agent's tools know it: `task <id>` or `pid <pid>`. */
  task: string;
  /** How the agent stops it, for example `TaskStop (task_id <id>)`. */
  stop: string;
  /** The command's start, ISO-8601. */
  startedAt: string;
  /** Where its output goes on. */
  outputFile: string;
}>;

export const runningCommandMovedNote = (command: MovedCommand, now: number = Date.now()): string =>
  `This command is still running in the background (${command.task}, started ${command.startedAt.slice(11, 19)} UTC, `
  + `${formatTaskDuration(now - Date.parse(command.startedAt))} ago). Its output: ${command.outputFile}. `
  + 'A new message has arrived for you, so you no longer wait for the command. Read the message, then decide: let the '
  + `command finish (you are told when it ends), or stop it with ${command.stop} and run it again. `
  + 'Do not start another command that uses the same files while it runs.';

export const COMMAND_HELD_BACK_NOTE =
  'Not started: a new message has arrived for you, and your previous command is still running in the background. '
  + 'Read the message first, then start this command if you still need it.';
