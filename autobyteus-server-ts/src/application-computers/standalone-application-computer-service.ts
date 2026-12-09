import type { ApplicationComputer } from "@autobyteus/application-sdk-contracts";
import type { ApplicationComputerRemovalFailure } from "../application-orchestration/domain/application-computer-removal.js";
import type { ApplicationComputerDesktop, ApplicationComputerService } from "./application-computer-service.js";
import { computersNeedStudio } from "./application-computer-refusal.js";

/**
 * A standalone host's computers (DS-008): it has none. Every request is refused with `COMPUTERS_NEED_STUDIO`; Stop and
 * run deletion have nothing to remove.
 */
export class StandaloneApplicationComputerService implements ApplicationComputerService {
  async list(): Promise<ApplicationComputer[]> {
    throw computersNeedStudio();
  }

  async desktopOf(): Promise<ApplicationComputerDesktop | null> {
    throw computersNeedStudio();
  }

  async remove(): Promise<void> {
    throw computersNeedStudio();
  }

  async removeAll(): Promise<readonly ApplicationComputerRemovalFailure[]> {
    return [];
  }

  async removeBindingComputers(): Promise<readonly ApplicationComputerRemovalFailure[]> {
    return [];
  }
}
