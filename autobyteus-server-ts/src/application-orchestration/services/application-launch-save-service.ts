import type { ApplicationConversationSwitches } from "@autobyteus/agent-presentation-contracts";
import type {
  ApplicationAgentModelChoice,
  ApplicationEffectiveLaunchConfiguration,
  ApplicationEffectiveLeafLaunchProfile,
  ApplicationLaunchConfigurationView,
  ApplicationLaunchOverride,
  ApplicationLaunchSlotView,
} from "@autobyteus/application-sdk-contracts";
import type {
  ApplicationLaunchConfigurationService,
  ApplicationLaunchModelCheck,
  ApplicationLaunchSaved,
} from "../../application-platform/launch-configuration/application-launch-configuration-service.js";
import { isSameConversationLaunch, isSameExecutionResource } from "../domain/conversation-switch.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import { applicationFailureText } from "./application-run-errors.js";
import type { ApplicationRunBindingContinuationService } from "./application-run-binding-continuation-service.js";
import type { SavedLaunchNow, SavedLaunchOutcome } from "./application-saved-launch-switches.js";

const logger = { warn: (...args: unknown[]) => console.warn(...args) };

/** Each switch may start a runtime. */
const MAX_BINDINGS_AT_ONCE = 4;

/** What Save and Reset answer: the configuration view, and what happened to the conversations already there. */
export type ApplicationLaunchSaveAnswer = ApplicationLaunchConfigurationView
  & Readonly<{ conversationSwitches: ApplicationConversationSwitches }>;

/** A Save's override, or `null` for Reset. */
type SlotChange = Readonly<{ launchOverride?: ApplicationLaunchOverride | null }> | null;

/**
 * Saving an application's agent or team (autobyteus-98): a Save or Reset in Configure, and a model picked in a chat. It
 * decides which conversations a changed launch reaches and what override a pick becomes, and counts what happened.
 * The launch configuration service validates and writes; the continuation service switches.
 */
export class ApplicationLaunchSaveService {
  constructor(private readonly dependencies: Readonly<{
    configurationService: Pick<ApplicationLaunchConfigurationService,
      "getApplicationLaunchConfigurationView" | "getEffectiveLaunch" | "upsertOverride" | "removeOverride">;
    bindingStore: Pick<ApplicationRunBindingStore, "getBinding" | "listBindings">;
    continuation: Pick<ApplicationRunBindingContinuationService, "switchToSaved">;
  }>) {}

  async save(applicationId: string, slotKey: string, change: SlotChange): Promise<ApplicationLaunchSaveAnswer> {
    const saved = await this.write(applicationId, slotKey, change, { requireUsableModels: true });
    const outcomes = await this.switchReached(applicationId, saved);
    return { ...saved.view, conversationSwitches: countSwitches(outcomes) };
  }

  /**
   * A conversation was switched by a pick in its chat: the pick is saved for its agent or team member, and the other
   * conversations follow as after a Save. It resolves when the Save is stored, not when they have switched. The pick
   * stands whatever happens here.
   */
  async savePick(
    applicationId: string,
    picked: Readonly<{ bindingId: string; memberAddress: string | null }>,
    launch: ApplicationAgentModelChoice,
  ): Promise<void> {
    try {
      const binding = await this.dependencies.bindingStore.getBinding(applicationId, picked.bindingId);
      if (!binding) return;
      const view = await this.dependencies.configurationService.getApplicationLaunchConfigurationView(applicationId);
      const slots = view.slots.filter((slot) =>
        isSameExecutionResource(slot.slot.defaultExecutionResourceRef, binding.executionResourceRef));
      for (const slot of slots) {
        const change = pickedChange(slot, picked.memberAddress, launch);
        if (!change) continue;
        // No model check: the switch has just accepted the picked one. Another member's, or the team's shared one, may not
        // be usable just now, which is often why the person picks.
        const saved = await this.write(applicationId, slot.slot.slotKey, change, { requireUsableModels: false });
        // The picked conversation is reached like the others, and is on the launch already.
        void this.switchReached(applicationId, saved).catch((error: unknown) =>
          logger.warn(`A picked model did not reach the other conversations: ${applicationFailureText(error)}`));
      }
    } catch (error) {
      logger.warn(`A picked model could not be saved for binding '${picked.bindingId}': ${applicationFailureText(error)}`);
    }
  }

  private write(
    applicationId: string,
    slotKey: string,
    change: SlotChange,
    modelCheck: ApplicationLaunchModelCheck,
  ): Promise<ApplicationLaunchSaved> {
    return change === null
      ? this.dependencies.configurationService.removeOverride(applicationId, slotKey)
      : this.dependencies.configurationService.upsertOverride(applicationId, slotKey, change, modelCheck);
  }

  /**
   * Switches the conversations of the entry's agent or team whose launch the change changed, one list of outcomes per
   * conversation. Each is switched to what Configure says when its turn comes, so the last choice counts everywhere.
   * One conversation's failure fails nothing else.
   */
  private async switchReached(
    applicationId: string,
    { slot, before, after }: ApplicationLaunchSaved,
  ): Promise<SavedLaunchOutcome[][]> {
    const changed = (after?.leaves ?? []).filter((leaf) => {
      const was = before ? leafOf(before, leaf.memberAddress ?? null) : undefined;
      return !was || !isSameConversationLaunch(was, leaf);
    });
    if (!changed.length) return [];
    const bindings = (await this.dependencies.bindingStore.listBindings(applicationId)).filter((binding) =>
      binding.status !== "ORPHANED"
      && isSameExecutionResource(binding.executionResourceRef, slot.defaultExecutionResourceRef));
    const launchNow: SavedLaunchNow = async (memberAddress) => {
      const configuration = await this.dependencies.configurationService.getEffectiveLaunch(applicationId, slot.slotKey);
      const leaf = configuration ? leafOf(configuration, memberAddress) : undefined;
      if (!leaf) return null;
      const { agentDefinitionId, runtimeKind, llmModelIdentifier, llmConfig } = leaf;
      return { agentDefinitionId, runtimeKind, llmModelIdentifier, llmConfig };
    };
    return mapAtMost(MAX_BINDINGS_AT_ONCE, bindings, async (binding) => {
      // An ended Team may have other members than the entry's configuration: whoever is at an address is compared.
      const memberAddresses = binding.runtime.subject === "AGENT_RUN" ? [null] : changed.map((leaf) => leaf.memberAddress!);
      try {
        return await this.dependencies.continuation.switchToSaved(applicationId, binding.bindingId, memberAddresses, launchNow);
      } catch (error) {
        logger.warn(`Binding '${binding.bindingId}' could not be switched: ${applicationFailureText(error)}`);
        return [{ kind: "refused" as const, reason: applicationFailureText(error) }];
      }
    });
  }
}

const leafOf = (
  configuration: ApplicationEffectiveLaunchConfiguration,
  memberAddress: string | null,
): ApplicationEffectiveLeafLaunchProfile | undefined => memberAddress === null
  ? configuration.leaves[0]
  : configuration.leaves.find((leaf) => leaf.memberAddress === memberAddress);

/**
 * The entry's saved override with the pick set for its agent, or for its team member, everything else kept. `null` when
 * Configure shows the pick already, or the entry's saved choice can't be read (only Reset replaces that).
 */
const pickedChange = (slot: ApplicationLaunchSlotView, memberAddress: string | null, launch: ApplicationAgentModelChoice): SlotChange => {
  if (slot.savedOverrideState === "INVALID") {
    logger.warn(`A picked model is not saved: the saved choice of '${slot.slot.slotKey}' is invalid.`);
    return null;
  }
  const leaf = slot.effectiveConfiguration ? leafOf(slot.effectiveConfiguration, memberAddress) : undefined;
  if (!leaf || isSameConversationLaunch(leaf, launch)) return null;
  const saved = slot.savedOverride?.launchOverride ?? null;
  const choice = {
    runtimeKind: launch.runtimeKind,
    llmModelIdentifier: launch.llmModelIdentifier,
    llmConfig: launch.llmConfig ? { ...launch.llmConfig } : null,
  };
  if (slot.slot.defaultExecutionResourceRef.kind === "AGENT") {
    return { launchOverride: { ...(saved?.kind === "AGENT" ? saved : {}), kind: "AGENT", ...choice } };
  }
  const team = saved?.kind === "AGENT_TEAM" ? saved : null;
  return { launchOverride: {
    kind: "AGENT_TEAM",
    defaults: team?.defaults ?? null,
    memberProfiles: [
      ...(team?.memberProfiles ?? []).filter((member) => member.memberAddress !== memberAddress),
      { memberAddress: leaf.memberAddress!, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId, ...choice },
    ],
  } };
};

/**
 * A binding counts once: not switched if a member was refused, else not started if a new runtime did not start, else
 * switched. A binding on which nothing had to change is not counted.
 */
const countSwitches = (outcomes: readonly SavedLaunchOutcome[][]): ApplicationConversationSwitches => {
  let switched = 0;
  const notStarted = new Map<string, number>();
  const notSwitched = new Map<string, number>();
  const count = (reasons: Map<string, number>, reason: string) => reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  for (const members of outcomes) {
    const refused = members.flatMap((member) => member.kind === "refused" ? [member.reason] : [])[0];
    const down = members.flatMap((member) => member.kind === "switched" && member.notStarted !== null ? [member.notStarted] : [])[0];
    if (refused !== undefined) count(notSwitched, refused);
    else if (down !== undefined) count(notStarted, down);
    else if (members.some((member) => member.kind === "switched")) switched += 1;
  }
  const grouped = (reasons: Map<string, number>) => [...reasons].map(([reason, times]) => ({ count: times, reason }));
  return { switched, notStarted: grouped(notStarted), notSwitched: grouped(notSwitched) };
};

const mapAtMost = async <T, R>(limit: number, items: readonly T[], work: (item: T) => Promise<R>): Promise<R[]> => {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (let index = next++; index < items.length; index = next++) results[index] = await work(items[index]!);
  }));
  return results;
};
