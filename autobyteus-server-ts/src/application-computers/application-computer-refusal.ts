import { ApplicationComputersError } from "@autobyteus/application-sdk-contracts";

/** The standalone host has no computers (DS-008): its page and backend get this for every computer request. */
export const computersNeedStudio = (): ApplicationComputersError =>
  new ApplicationComputersError("COMPUTERS_NEED_STUDIO", "Computers need AutoByteus Studio.");

/** The computer is unknown or another application's: the same answer for both (UC-009). */
export const applicationComputerNotFound = (computerId: string): ApplicationComputersError =>
  new ApplicationComputersError("COMPUTER_NOT_FOUND", `This application has no computer ${computerId}.`);
