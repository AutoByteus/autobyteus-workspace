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
  ApplicationLaunchChange,
  ApplicationLaunchConfigurationService,
  ApplicationLaunchSaved,
} from "../../application-platform/launch-configuration/application-launch-configuration-service.js";
import {
  AGENT_CONVERSATION,
  isSameConversationLaunch,
  isSameExecutionResource,
  type ConversationSwitch,
} from "../domain/conversation-switch.js";
import type { ApplicationAgentBindingRecord } from "../domain/models.js";
import type { ApplicationRunBindingStore } from "../stores/application-run-binding-store.js";
import { applicationFailureText } from "./application-run-errors.js";
import type { ApplicationRunBindingContinuationService } from "./application-run-binding-continuation-service.js";
import type { WaitingSwitchOutcome } from "./application-waiting-switches.js";

const logger = { warn: (...args: unknown[]) => console.warn(...args) };

/** Each switch may start a runtime. */
const MAX_BINDINGS_AT_ONCE = 4;

/** What Save and Reset answer: the configuration view, and what happened to the conversations already there. */
export type ApplicationLaunchSaveAnswer = ApplicationLaunchConfigurationView
  & Readonly<{ conversationSwitches: ApplicationConversationSwitches }>;

type Conversation = Readonly<{ bindingId: string; memberAddress: string }>;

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
      "getApplicationLaunchConfigurationView" | "upsertOverride" | "removeOverride">;
    bindingStore: Pick<ApplicationRunBindingStore, "getBinding" | "listBindings">;
    continuation: Pick<ApplicationRunBindingContinuationService, "applyWaitingSwitches">;
  }>) {}

  async save(applicationId: string, slotKey: string, change: SlotChange): Promise<ApplicationLaunchSaveAnswer> {
    const saved = await this.write(applicationId, slotKey, change, null);
    const outcomes = await this.apply(applicationId, saved.reachedBindingIds);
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
    const conversation = { bindingId: picked.bindingId, memberAddress: picked.memberAddress ?? AGENT_CONVERSATION };
    try {
      const binding = await this.dependencies.bindingStore.getBinding(applicationId, conversation.bindingId);
      if (!binding) return;
      const view = await this.dependencies.configurationService.getApplicationLaunchConfigurationView(applicationId);
      const slots = view.slots.filter((slot) =>
        isSameExecutionResource(slot.slot.defaultExecutionResourceRef, binding.executionResourceRef));
      for (const slot of slots) {
        const change = pickedChange(slot, conversation.memberAddress, launch);
        if (!change) continue;
        const saved = await this.write(applicationId, slot.slot.slotKey, change, conversation);
        void this.apply(applicationId, saved.reachedBindingIds);
      }
    } catch (error) {
      logger.warn(`A picked model could not be saved for binding '${conversation.bindingId}': ${applicationFailureText(error)}`);
    }
  }

  private async write(
    applicationId: string,
    slotKey: string,
    change: SlotChange,
    picked: Conversation | null,
  ): Promise<ApplicationLaunchSaved> {
    const bindings = (await this.dependencies.bindingStore.listBindings(applicationId))
      .filter((binding) => binding.status !== "ORPHANED");
    const savedAt = new Date().toISOString();
    const switchesOf = (launches: ApplicationLaunchChange) => waitingSwitches(bindings, launches, picked, savedAt);
    // A pick's save checks no model: the switch has just accepted the picked one. Another member's, or the team's shared
    // one, may not be usable just now, which is often why the person picks.
    return change === null
      ? this.dependencies.configurationService.removeOverride(applicationId, slotKey, switchesOf)
      : this.dependencies.configurationService.upsertOverride(
        applicationId, slotKey, change, { requireUsableModels: picked === null }, switchesOf);
  }

  /** Applies the waiting switches of the reached bindings; one conversation's failure fails nothing else. */
  private apply(applicationId: string, bindingIds: readonly string[]): Promise<WaitingSwitchOutcome[][]> {
    return mapAtMost(MAX_BINDINGS_AT_ONCE, bindingIds, async (bindingId) => {
      try {
        return await this.dependencies.continuation.applyWaitingSwitches(applicationId, bindingId);
      } catch (error) {
        logger.warn(`A waiting switch of binding '${bindingId}' failed: ${applicationFailureText(error)}`);
        return [{ kind: "refused" as const, reason: applicationFailureText(error) }];
      }
    });
  }
}

const leafOf = (
  configuration: ApplicationEffectiveLaunchConfiguration,
  memberAddress: string,
): ApplicationEffectiveLeafLaunchProfile | undefined => memberAddress === AGENT_CONVERSATION
  ? configuration.leaves[0]
  : configuration.leaves.find((leaf) => leaf.memberAddress === memberAddress);

/**
 * The conversations the entry's configuration has in a binding, by member address: whatever members the binding has now,
 * since an ended Team gets those of its definition with its restore.
 */
const conversationsOf = (
  binding: ApplicationAgentBindingRecord,
  { leaves }: ApplicationEffectiveLaunchConfiguration,
): Array<Readonly<{ memberAddress: string; leaf: ApplicationEffectiveLeafLaunchProfile }>> =>
  binding.runtime.subject === "AGENT_RUN"
    ? leaves.slice(0, 1).map((leaf) => ({ memberAddress: AGENT_CONVERSATION, leaf }))
    : leaves.map((leaf) => ({ memberAddress: leaf.memberAddress!, leaf }));

/** One per binding of the entry's agent or team and each of its leaves whose runtime, model or settings the change changes. */
const waitingSwitches = (
  bindings: readonly ApplicationAgentBindingRecord[],
  { slot, before, after }: ApplicationLaunchChange,
  picked: Conversation | null,
  savedAt: string,
): ConversationSwitch[] => bindings
  .filter((binding) => isSameExecutionResource(binding.executionResourceRef, slot.defaultExecutionResourceRef))
  .flatMap((binding) => conversationsOf(binding, after).flatMap(({ memberAddress, leaf }) => {
    // The picked conversation runs on the pick already.
    if (picked && picked.bindingId === binding.bindingId && picked.memberAddress === memberAddress) return [];
    const was = before ? leafOf(before, memberAddress) : undefined;
    if (was && isSameConversationLaunch(was, leaf)) return [];
    const { agentDefinitionId, runtimeKind, llmModelIdentifier, llmConfig } = leaf;
    return [{ bindingId: binding.bindingId, memberAddress, agentDefinitionId, runtimeKind, llmModelIdentifier, llmConfig, savedAt }];
  }));

/**
 * The entry's saved override with the pick set for its agent, or for its team member, everything else kept. `null` when
 * Configure shows the pick already, or the entry's saved choice can't be read (only Reset replaces that).
 */
const pickedChange = (slot: ApplicationLaunchSlotView, memberAddress: string, launch: ApplicationAgentModelChoice): SlotChange => {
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
      { memberAddress, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId, ...choice },
    ],
  } };
};

/**
 * A binding counts once: refused if a member was, else waiting if a member works, else switched; an agent that joins an
 * ended conversation counts as switched, as any stopped one does, for it is on the launch from its next message.
 */
const countSwitches = (outcomes: readonly WaitingSwitchOutcome[][]): ApplicationConversationSwitches => {
  let switched = 0;
  let waiting = 0;
  const refused = new Map<string, number>();
  for (const members of outcomes) {
    const failure = members.find((outcome) => outcome.kind === "refused");
    if (failure?.kind === "refused") refused.set(failure.reason, (refused.get(failure.reason) ?? 0) + 1);
    else if (members.some((outcome) => outcome.kind === "waiting")) waiting += 1;
    else if (members.some((outcome) => outcome.kind === "switched" || outcome.kind === "joins")) switched += 1;
  }
  return { switched, waiting, notSwitched: [...refused].map(([reason, count]) => ({ count, reason })) };
};

const mapAtMost = async <T, R>(limit: number, items: readonly T[], work: (item: T) => Promise<R>): Promise<R[]> => {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (let index = next++; index < items.length; index = next++) results[index] = await work(items[index]!);
  }));
  return results;
};
