import {
  buildEffectiveAgentRunLaunch,
  defineApplication,
  type ApplicationComputerReadyPayload,
  type ApplicationComputerRemovedPayload,
  type ApplicationEventHandler,
  type ApplicationHandlerContext,
} from "@autobyteus/application-backend-sdk";
import { randomUUID } from "node:crypto";
import { createDeskStore } from "./desk-store.js";

const DESK_AGENT_SLOT = "deskAgent";
const LIVE_BINDING = new Set(["ATTACHED"]);

/** The page's call is typed, but nothing checks the request at run time: a field the handler relies on is checked. */
const requiredText = (value: string | undefined, field: string): string => {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${field} is required.`);
  return value.trim();
};

/** Sends the prompt to the desk's agent, starting it on the first prompt or after its run ended. */
const ask = async (input: { text: string }, context: ApplicationHandlerContext) => {
  const text = requiredText(input?.text, "text");
  const store = createDeskStore(context.storage.rootPath);
  const { bindingId } = await store.read();
  const binding = bindingId ? await context.agentExecution.get(bindingId) : null;
  if (binding && LIVE_BINDING.has(binding.status)) {
    await context.agentExecution.sendInput({ address: { bindingId: binding.bindingId, memberAddress: null }, input: { text } });
    return { bindingId: binding.bindingId };
  }
  const agent = await context.agentResources.requireRunnable(DESK_AGENT_SLOT);
  const started = await context.agentExecution.startAgent({
    launchRequestId: randomUUID(),
    executionResourceRef: agent.executionResourceRef,
    launch: buildEffectiveAgentRunLaunch({ configuration: agent }),
    initialInput: { text },
  });
  await store.setBinding(started.bindingId);
  return { bindingId: started.bindingId };
};

/** Records a computer event and tells the page (`computers.changed`). */
const recordComputerEvent: ApplicationEventHandler = async ({ event }, context) => {
  const payload = event.payload as ApplicationComputerReadyPayload | ApplicationComputerRemovedPayload;
  const recorded = await createDeskStore(context.storage.rootPath).addEvent({
    eventId: event.eventId,
    type: event.family === "COMPUTER_READY" ? "ready" : "removed",
    computerId: payload.computerId,
    kind: payload.kind,
    reason: "reason" in payload ? payload.reason : null,
    agentRunId: event.producer?.agentRunId ?? null,
    publishedAt: event.publishedAt,
  });
  if (recorded) await context.publishNotification("computers.changed", { computerId: payload.computerId });
};

export default defineApplication({
  definitionContractVersion: "7",
  queries: {
    computerEvents: async (_input, context) => (await createDeskStore(context.storage.rootPath).read()).events,
  },
  commands: {
    ask,
    /** The application removes one of its computers (`removed_by_application`). */
    removeComputer: async (input: { computerId: string }, context) => {
      await context.computers.remove(requiredText(input?.computerId, "computerId"));
      return { removed: true };
    },
  },
  eventHandlers: {
    computerReady: recordComputerEvent,
    computerRemoved: recordComputerEvent,
  },
});
