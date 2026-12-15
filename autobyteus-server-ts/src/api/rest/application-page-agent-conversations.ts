import type { FastifyInstance, FastifyReply } from "fastify";
import {
  ApplicationAgentTargetError, type ApplicationAgentModelSwitch, type ApplicationAgentTargetAddress,
} from "@autobyteus/application-sdk-contracts";
import { ApplicationAgentTargetAuthorizationError } from "../../application-orchestration/services/application-agent-target-authorization-service.js";
import { ApplicationUnavailableError } from "../../application-orchestration/services/application-availability-service.js";
import type {
  ApplicationPlatformLifecycleReadiness,
  ApplicationPlatformRestContracts,
} from "../../application-platform/runtime/application-platform-runtime-contracts.js";
import { HistoryCursorExpiredError } from "../../run-history/projection/history-window.js";
import { APPLICATION_PAGE_ROUTE_BASE } from "../security/application-page-origin.js";

export type ApplicationAgentConversationRestContract = ApplicationPlatformRestContracts["agentConversations"];
export type ApplicationAgentConversationRouteAction = "read" | "reopen" | "interrupt" | "switch-options" | "model" | "continue";
/** A request's query (`version`: the read with switching facts; `turn`: the failed turn a picker is for). */
export type ApplicationAgentConversationQuery = { member?: string; before?: string; version?: string; turn?: string };
type ConversationRequest = Readonly<{ bindingId: string; body?: unknown }> & Readonly<ApplicationAgentConversationQuery>;

/**
 * Answers one conversation request of a page (autobyteus-789 DS-F3): `200` with the page, `{ status }`, `{}`, or the
 * switch's or continue's options or outcome (autobyteus-844); a
 * refusal (`ApplicationAgentTargetError`, the target authorization's, an expired page cursor, an app that is not
 * available) is `409 { code, message }`; anything else `500 { code: null, message }`. Studio's and the standalone
 * host's routes both answer through it.
 */
export const sendApplicationAgentConversation = async (
  reply: FastifyReply,
  conversations: ApplicationAgentConversationRestContract,
  action: ApplicationAgentConversationRouteAction,
  applicationId: string,
  request: ConversationRequest,
): Promise<FastifyReply> => {
  // The member is checked against the binding's members by the conversation service.
  const memberAddress = (request.member || null) as ApplicationAgentTargetAddress["memberAddress"];
  const address: ApplicationAgentTargetAddress = { bindingId: request.bindingId, memberAddress };
  try {
    if (action === "read") {
      const options = { before: request.before || null };
      return reply.send(request.version === "2"
        ? await conversations.readWithSwitching(applicationId, address, options)
        : await conversations.read(applicationId, address, options));
    }
    if (action === "reopen") return reply.send(await conversations.reopen(applicationId, address));
    if (action === "switch-options") return reply.send(await conversations.switchOptions(applicationId, address, request.turn || null));
    // The bodies are checked where the change is made (`application-conversation-change-validator.ts`).
    const body = (request.body ?? {}) as ApplicationAgentModelSwitch & { turnId: string };
    if (action === "model") return reply.send(await conversations.switchModel(applicationId, address, body));
    if (action === "continue") return reply.send(await conversations.continueTurn(applicationId, address, body.turnId));
    await conversations.interrupt(applicationId, address);
    return reply.send({});
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof ApplicationAgentTargetError || error instanceof ApplicationAgentTargetAuthorizationError
      || error instanceof HistoryCursorExpiredError) return reply.code(409).send({ code: error.code, message });
    if (error instanceof ApplicationUnavailableError) return reply.code(409).send({ code: "APPLICATION_NOT_AVAILABLE", message });
    return reply.code(500).send({ code: null, message });
  }
};

/**
 * The page's agent conversation (autobyteus-789): `GET …/agent-conversations/:bindingId?member=&before=` reads a page of
 * its history, `POST …/reopen?member=` reopens it, `POST …/interrupt?member=` stops its current turn. For switching
 * (autobyteus-844): the read with `version=2`, `GET …/switch-options?member=&turn=`, `POST …/model?member=` and
 * `POST …/continue?member=`. Registered inside the page plugin, so the page token hook runs first; a phone's page uses them
 * as it uses the page's agent WebSocket.
 */
export async function registerApplicationPageAgentConversationRoutes(
  app: FastifyInstance,
  dependencies: Readonly<{
    conversations: ApplicationAgentConversationRestContract;
    lifecycle: ApplicationPlatformLifecycleReadiness;
  }>,
): Promise<void> {
  const base = `${APPLICATION_PAGE_ROUTE_BASE}/agent-conversations/:bindingId`;
  type Route = { Params: { applicationId: string; bindingId: string }; Querystring: ApplicationAgentConversationQuery };
  const handle = (action: ApplicationAgentConversationRouteAction) =>
    async (request: { params: Route["Params"]; query: Route["Querystring"]; body?: unknown }, reply: FastifyReply) => {
      await dependencies.lifecycle.awaitReady();
      return sendApplicationAgentConversation(reply, dependencies.conversations, action, request.params.applicationId, {
        ...request.query, bindingId: request.params.bindingId, body: request.body,
      });
    };
  app.get<Route>(base, handle("read"));
  app.get<Route>(`${base}/switch-options`, handle("switch-options"));
  app.post<Route>(`${base}/reopen`, handle("reopen"));
  app.post<Route>(`${base}/interrupt`, handle("interrupt"));
  app.post<Route>(`${base}/model`, handle("model"));
  app.post<Route>(`${base}/continue`, handle("continue"));
}
