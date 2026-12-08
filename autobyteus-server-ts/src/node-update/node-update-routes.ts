import type { FastifyInstance } from "fastify";
import { normalizeClientAddress } from "../node-access/domain/client-address.js";
import { RELEASE_VERSION_SETTING } from "../computers/computer-settings.js";
import { starterClientFromEnvironment, type StarterClient } from "./starter-client.js";

/**
 * The version an embedded server was started with: the release the desktop app gives the server it starts
 * (`AUTOBYTEUS_RELEASE_VERSION`, the app's own version, which ships its server in the same build; autobyteus-581).
 * Null without it (a development server).
 */
export function embeddedServerVersionFromEnvironment(env: NodeJS.ProcessEnv = process.env): string | null {
  return env[RELEASE_VERSION_SETTING]?.trim() || null;
}

/**
 * C1, frozen across versions (DESIGN.md rule 9 exception): this node's server package and in-place
 * update, for the desktop. A thin relay to the starter (C2), which knows a Docker node's version; a
 * desktop app's embedded server knows its own from the app (`AUTOBYTEUS_RELEASE_VERSION`, the app's
 * version: the app ships its server in the same build).
 *
 * GET /rest/node-update?target=<version> →
 *   { inPlaceUpdate: "available", version, target?, update, message?, updateBlocker? } from the starter
 *     (`updateBlocker` { code, message }: why this node would refuse any update now);
 *   { inPlaceUpdate: "unavailable", version } when no starter runs this server
 *     (AUTOBYTEUS_STARTER_SOCKET absent): an embedded server's version from the app, or null (a
 *     development server; autobyteus-685 E3-2 filled this existing field, the shape is unchanged);
 *   { inPlaceUpdate: "error", version: null, message } when the starter does not answer.
 * An invalid `target` is answered 400 with the starter's code (INVALID_VERSION).
 *
 * POST /rest/node-update { version } → the starter's answer to the request, which it logs with
 *   `requestedFrom` = the client address of this request:
 *   202 { accepted: true, version } or 409 { refused: code, message } (the starter's gates);
 *   409 { refused: "IN_PLACE_UPDATE_UNAVAILABLE", message } when no starter runs this server;
 *   502 { message } when the starter does not answer; 400 { message } without a version string.
 * Route class TRUSTED_NETWORK_OWNER (both methods): phones are refused.
 */
export async function registerNodeUpdateRoutes(
  app: FastifyInstance,
  starter: StarterClient | null = starterClientFromEnvironment(),
  embeddedVersion: string | null = embeddedServerVersionFromEnvironment(),
): Promise<void> {
  app.get<{ Querystring: { target?: string } }>("/node-update", async (request, reply) => {
    if (!starter) return { inPlaceUpdate: "unavailable", version: embeddedVersion };
    let answer;
    try {
      answer = await starter.getStatus(request.query.target);
    } catch (error) {
      return { inPlaceUpdate: "error", version: null, message: `The node's starter did not answer: ${(error as Error).message}` };
    }
    if (answer.statusCode !== 200) return reply.code(answer.statusCode).send(answer.body);
    const { version, target, update, message, updateBlocker } = answer.body;
    return {
      inPlaceUpdate: "available",
      version,
      ...(target === undefined ? {} : { target }),
      update,
      ...(message === undefined ? {} : { message }),
      ...(updateBlocker === undefined ? {} : { updateBlocker }),
    };
  });

  app.post<{ Body: { version?: unknown } }>("/node-update", async (request, reply) => {
    const version = request.body?.version;
    if (typeof version !== "string" || !version) {
      return reply.code(400).send({ message: "The body must be JSON { version }." });
    }
    if (!starter) {
      return reply.code(409).send({
        refused: "IN_PLACE_UPDATE_UNAVAILABLE",
        message: "This server does not run under a Docker node's starter, so it cannot update in place.",
      });
    }
    const requestedFrom = normalizeClientAddress(request.raw.socket.remoteAddress)?.normalized ?? "unknown address";
    let answer;
    try {
      answer = await starter.requestUpdate(version, requestedFrom);
    } catch (error) {
      return reply.code(502).send({ message: `The node's starter did not answer: ${(error as Error).message}` });
    }
    return reply.code(answer.statusCode).send(answer.body);
  });
}
