import type { CommandRunOutcome } from '../../src/tools/terminal/background-process-manager.js';
import type { MovedShellCall, ShellCall } from '../../src/tools/terminal/command-execution/shell-command-executor.js';

/** For calls that nothing moves to the background: the call as it ended. */
export const endedCall = (call: ShellCall | MovedShellCall): ShellCall => {
  if (call.kind !== 'ended') throw new Error('The command was moved to the background.');
  return call;
};

/** For calls that nothing moves to the background: the run as it ended, with the tasks it left. */
export const endedRun = (outcome: CommandRunOutcome): Extract<CommandRunOutcome, { kind: 'ended' }> => {
  if (outcome.kind !== 'ended') throw new Error('The command was moved to the background.');
  return outcome;
};
