/** Why a computer request was refused (data-contract §1.4); the tool result's `error.code`. */
export type ComputerRefusalCode =
  | "COMPUTER_DOCKER_UNAVAILABLE" | "COMPUTER_PLATFORM_NOT_SUPPORTED"
  | "COMPUTER_LIMIT_REACHED" | "COMPUTER_IMAGE_UNKNOWN"
  | "COMPUTER_PACKAGE_INVALID" | "COMPUTER_SHARED_FOLDER_INVALID" | "COMPUTER_START_FAILED"
  | "COMPUTER_NOT_FOUND" | "COMPUTER_NOT_YOURS" | "COMPUTER_NOT_READY" | "COMPUTER_ARGUMENT_INVALID";

/** A refused computer request: nothing was created, run or removed (a failed start removes what it made). */
export class ComputerRefusal extends Error {
  constructor(readonly code: ComputerRefusalCode, message: string) {
    super(message);
    this.name = "ComputerRefusal";
  }
}
