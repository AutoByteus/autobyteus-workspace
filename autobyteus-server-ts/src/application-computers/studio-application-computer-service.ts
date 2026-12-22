import type { ApplicationComputer } from "@autobyteus/application-sdk-contracts";
import type { ComputerManager } from "../computers/computer-manager.js";
import type { ComputerRemovalReason, ComputerSummary } from "../computers/computer-lifecycle.js";
import type { ApplicationRunLookupStore } from "../application-orchestration/stores/application-run-lookup-store.js";
import type {
  ApplicationComputerRemovalFailure,
  ApplicationComputersRemovalReason,
} from "../application-orchestration/domain/application-computer-removal.js";
import type { ApplicationComputerDesktop, ApplicationComputerService } from "./application-computer-service.js";
import { applicationComputerNotFound } from "./application-computer-refusal.js";

/** The application and binding whose run created a computer. */
export type ApplicationComputerOwner = Readonly<{ applicationId: string; bindingId: string }>;

/**
 * Studio's computers for applications (autobyteus-752): the application ↔ computer relation and every
 * application-scoped operation on the node's `ComputerManager`. A computer belongs to the application whose binding owns
 * its creating run (the run lookup, which covers team members and keeps ended bindings' rows); that is derived in
 * `ownerOf` only and never stored. A binding's lookup rows go only after its computers (SR-004): the backend's delete
 * (`deleteRunBinding`) removes them with `removeBindingComputers` first, so no computer outlives its owner unowned.
 */
export class StudioApplicationComputerService implements ApplicationComputerService {
  constructor(private readonly deps: Readonly<{
    computers: Pick<ComputerManager, "listComputers" | "desktopTarget" | "noteControlInput" | "remove">;
    runLookup: Pick<ApplicationRunLookupStore, "getLookupByRunId">;
  }>) {}

  /**
   * Which application and binding a computer belongs to; `null`: a run no application owns (a user's own run), or a
   * computer that stays, which is the user's (autobyteus-808: never an application's).
   */
  ownerOf(computer: Pick<ComputerSummary, "owner">): ApplicationComputerOwner | null {
    if (computer.owner.kind !== "run") return null;
    const lookup = this.deps.runLookup.getLookupByRunId(computer.owner.runId);
    return lookup ? Object.freeze({ applicationId: lookup.applicationId, bindingId: lookup.bindingId }) : null;
  }

  async list(applicationId: string): Promise<ApplicationComputer[]> {
    return (await this.owned(applicationId)).map(({ computer, owner, runId }) => ({
      computerId: computer.computerId,
      state: computer.state,
      kind: computer.kind,
      agentRunId: runId,
      bindingId: owner.bindingId,
    }));
  }

  async desktopOf(applicationId: string, computerId: string): Promise<ApplicationComputerDesktop | null> {
    if (!(await this.find(applicationId, computerId))) return null;
    const target = await this.deps.computers.desktopTarget(computerId);
    if (!target) return null;
    return Object.freeze({ target, noteControlInput: () => this.deps.computers.noteControlInput(computerId) });
  }

  async remove(applicationId: string, computerId: string): Promise<void> {
    if (!(await this.find(applicationId, computerId))) throw applicationComputerNotFound(String(computerId));
    await this.deps.computers.remove(computerId, "removed_by_application");
  }

  async removeAll(applicationId: string, reason: ApplicationComputersRemovalReason): Promise<readonly ApplicationComputerRemovalFailure[]> {
    return this.removeOwned(applicationId, reason, () => true);
  }

  async removeBindingComputers(applicationId: string, bindingId: string): Promise<readonly ApplicationComputerRemovalFailure[]> {
    return this.removeOwned(applicationId, "run_deleted", (owner) => owner.bindingId === bindingId);
  }

  private async removeOwned(
    applicationId: string,
    reason: ComputerRemovalReason,
    selects: (owner: ApplicationComputerOwner) => boolean,
  ): Promise<readonly ApplicationComputerRemovalFailure[]> {
    let owned: Awaited<ReturnType<StudioApplicationComputerService["owned"]>>;
    try {
      owned = (await this.owned(applicationId)).filter(({ owner }) => selects(owner));
    } catch (error) {
      return [Object.freeze({ computerId: null, error })];
    }
    const failures: ApplicationComputerRemovalFailure[] = [];
    for (const { computer } of owned) {
      await this.deps.computers.remove(computer.computerId, reason)
        .catch((error: unknown) => failures.push(Object.freeze({ computerId: computer.computerId, error })));
    }
    return failures;
  }

  private async owned(applicationId: string): Promise<Array<{ computer: ComputerSummary; owner: ApplicationComputerOwner; runId: string }>> {
    return (await this.deps.computers.listComputers()).flatMap((computer) => {
      const owner = this.ownerOf(computer);
      return owner?.applicationId === applicationId && computer.owner.kind === "run" ? [{ computer, owner, runId: computer.owner.runId }] : [];
    });
  }

  private async find(applicationId: string, computerId: unknown): Promise<ComputerSummary | null> {
    if (typeof computerId !== "string") return null;
    return (await this.owned(applicationId)).find((entry) => entry.computer.computerId === computerId)?.computer ?? null;
  }
}
