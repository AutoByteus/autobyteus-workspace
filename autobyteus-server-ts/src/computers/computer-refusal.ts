import { COMPUTER_LIMITS } from "./computer-settings.js";

/** Why a computer request was refused (data-contract §1.4); the tool result's `error.code`. */
export type ComputerRefusalCode =
  | "COMPUTER_ENGINE_UNAVAILABLE" | "COMPUTER_PLATFORM_NOT_SUPPORTED"
  | "COMPUTER_LIMIT_REACHED" | "COMPUTER_IMAGE_UNKNOWN"
  | "COMPUTER_PACKAGE_INVALID" | "COMPUTER_SHARED_FOLDER_INVALID" | "COMPUTER_START_FAILED"
  | "COMPUTER_NOT_FOUND" | "COMPUTER_NOT_YOURS" | "COMPUTER_NOT_READY" | "COMPUTER_ARGUMENT_INVALID"
  | "COMPUTER_REMOVED_WHILE_STARTING" | "COMPUTER_RUN_ENDED"
  // autobyteus-808 (C-G): the Shared folders list, kept computers and their starts.
  | "COMPUTER_SHARED_FOLDER_NOT_LISTED" | "COMPUTER_SHARED_FOLDER_PENDING" | "COMPUTER_SHARED_FOLDER_AMBIGUOUS"
  | "COMPUTER_NAME_INVALID" | "COMPUTER_NAME_TAKEN" | "COMPUTER_KEPT_LIMIT_REACHED" | "COMPUTER_START_INTERRUPTED"
  // autobyteus-910: an agent's stop of a computer that starts or runs a command.
  | "COMPUTER_IN_USE";

/**
 * A refused computer request: nothing was created, run or removed (a failed start removes what it made; a computer
 * removed while it started, `COMPUTER_REMOVED_WHILE_STARTING`, was removed by whoever removed it; a `create` whose run
 * ended before its record was written, `COMPUTER_RUN_ENDED`, wrote nothing; a kept computer's start that the engine's
 * stop, Stop or Delete ended, `COMPUTER_START_INTERRUPTED`, stopped what it had started). `COMPUTER_LIMIT_REACHED`
 * means that 4 computers are running.
 */
export class ComputerRefusal extends Error {
  constructor(readonly code: ComputerRefusalCode, message: string) {
    super(message);
    this.name = "ComputerRefusal";
  }
}

/** An agent's creation, temporary or named, when as many computers run as may (autobyteus-910). */
export const runningFullForCreation = (): ComputerRefusal => new ComputerRefusal("COMPUTER_LIMIT_REACHED",
  `${COMPUTER_LIMITS.maxRunning} computers are running, the most at a time, so none was created. Stop one that is no longer `
  + "needed (stop_computer; destroy_computer for a temporary one of yours), or ask the user to stop one.");
