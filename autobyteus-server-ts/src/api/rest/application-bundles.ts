import fs from "node:fs";
import type { FastifyInstance, FastifyReply } from "fastify";
import { lookup as lookupMime } from "mime-types";
import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import { APPLICATION_PAGE_SANDBOX_POLICY, CONTENT_SECURITY_POLICY_HEADER } from "./application-page-sandbox-policy.js";

/**
 * Sends one of an application's `ui/` files, with the application page sandbox policy: whatever opens it, an
 * application's HTML runs in an opaque origin. No referrer leaves a page (autobyteus-781 NA-8): a page path carries the
 * page token or a phone page pass, which a request the page makes elsewhere must not send on.
 */
export const sendApplicationUiAsset = async (
  reply: FastifyReply,
  bundleService: Pick<ApplicationBundleService, "resolveUiAsset">,
  applicationId: string,
  relativeAssetPath: string | undefined,
): Promise<FastifyReply> => {
  if (!relativeAssetPath) {
    return reply.code(400).send({ detail: "Missing application asset path." });
  }

  try {
    const asset = await bundleService.resolveUiAsset(applicationId, relativeAssetPath);
    const mimeType = lookupMime(asset.absolutePath) || "application/octet-stream";
    reply.header(CONTENT_SECURITY_POLICY_HEADER, APPLICATION_PAGE_SANDBOX_POLICY);
    reply.header("Referrer-Policy", "no-referrer");
    reply.type(mimeType.toString());
    return reply.send(fs.createReadStream(asset.absolutePath));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("not found")) {
      return reply.code(404).send({ detail: message });
    }
    if (message.includes("must stay")) {
      return reply.code(400).send({ detail: message });
    }
    return reply.code(500).send({ detail: "An internal server error occurred." });
  }
};

/** An application's `ui/` files by application ID, for Studio's catalog (icons). Pages load from their page path. */
export async function registerApplicationBundleRoutes(
  app: FastifyInstance,
  bundleService: Pick<ApplicationBundleService, "resolveUiAsset">,
): Promise<void> {
  app.get<{
    Params: { applicationId: string } & Record<string, string>;
  }>("/application-bundles/:applicationId/assets/*", async (request, reply) =>
    sendApplicationUiAsset(reply, bundleService, request.params.applicationId, request.params["*"]));
}
