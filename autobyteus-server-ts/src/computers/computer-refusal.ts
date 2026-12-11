/** Why a computer request was refused (data-contract §1.4); the tool result's `error.code`. */
export type ComputerRefusalCode =
  | "COMPUTER_ENGINE_UNAVAILABLE" | "COMPUTER_PLATFORM_NOT_SUPPORTED"
  | "COMPUTER_LIMIT_REACHED" | "COMPUTER_IMAGE_UNKNOWN"
  | "COMPUTER_PACKAGE_INVALID" | "COMPUTER_SHARED_FOLDER_INVALID" | "COMPUTER_START_FAILED"
  | "COMPUTER_NOT_FOUND" | "COMPUTER_NOT_YOURS" | "COMPUTER_NOT_READY" | "COMPUTER_ARGUMENT_INVALID"
  | "COMPUTER_REMOVED_WHILE_STARTING" | "COMPUTER_RUN_ENDED";

/**
 * A refused computer request: nothing was created, run or removed (a failed start removes what it made; a computer
 * removed while it started, `COMPUTER_REMOVED_WHILE_STARTING`, was removed by whoever removed it; a `create` whose run
 * ended before its record was written, `COMPUTER_RUN_ENDED`, wrote nothing).
 */
export class ComputerRefusal extends Error {
  constructor(readonly code: ComputerRefusalCode, message: string) {
    super(message);
    this.name = "ComputerRefusal";
  }
}
