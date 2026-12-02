import type { FastifyError, FastifyInstance, FastifyReply } from "fastify";
import { ApplicationPackageError, errorMessage } from "../../application-packages/application-package-error.js";
import { APPLICATION_PACKAGE_MAX_BYTES } from "../../application-packages/installers/application-package-archive-installer.js";
import type { ApplicationPackageCommandService } from "../../application-packages/services/application-package-command-service.js";

const send = (reply: FastifyReply, statusCode: number, body: Record<string, unknown>) => reply.code(statusCode).send(body);

/**
 * `POST /rest/application-package-files?fileName=<name>&replace=<true|false>` (design-spec C-4): Install from a file.
 * The body is the released package file (`application/octet-stream`, at most 100 MiB). Owner only (route table).
 * `200 { packageId, applicationName, replaced }`; `409 APPLICATION_ALREADY_INSTALLED` (with `applicationName`) when a
 * file install of that application exists and `replace` is not `true`; `409 APPLICATION_BUSY`;
 * `400 APPLICATION_PACKAGE_REFUSED` (with the reason); `413` too large. Thin transport: the command service decides.
 */
export async function registerApplicationPackageFileRoutes(
  app: FastifyInstance,
  dependencies: Readonly<{ commands: Pick<ApplicationPackageCommandService, "installPackageFile"> }>,
): Promise<void> {
  const { commands } = dependencies;
  await app.register(async (scope) => {
    // Fastify refuses `application/octet-stream` without a parser: this one, with its own limit, serves only this route.
    scope.addContentTypeParser("application/octet-stream", { parseAs: "buffer", bodyLimit: APPLICATION_PACKAGE_MAX_BYTES },
      (_request, body, done) => done(null, body));
    scope.setErrorHandler((error: FastifyError, _request, reply) => {
      if (error.statusCode === 413) {
        return send(reply, 413, { code: "APPLICATION_PACKAGE_REFUSED", message: `The package file is larger than ${APPLICATION_PACKAGE_MAX_BYTES / (1024 * 1024)} MiB.` });
      }
      return reply.send(error);
    });
    scope.post<{ Querystring: { fileName?: string; replace?: string } }>(
      "/application-package-files",
      { bodyLimit: APPLICATION_PACKAGE_MAX_BYTES },
      async (request, reply) => {
        if (!Buffer.isBuffer(request.body)) {
          return send(reply, 400, { code: "APPLICATION_PACKAGE_REFUSED", message: "Send the package file as the request body (application/octet-stream)." });
        }
        try {
          return await commands.installPackageFile({
            bytes: request.body,
            fileName: request.query.fileName ?? "",
            replace: request.query.replace === "true",
          });
        } catch (error) {
          if (error instanceof ApplicationPackageError) {
            const { code, message, applicationName } = error;
            if (code === "APPLICATION_ALREADY_INSTALLED") return send(reply, 409, { code, message, applicationName });
            if (code === "APPLICATION_BUSY") return send(reply, 409, { code, message });
            return send(reply, 400, { code, message });
          }
          return send(reply, 500, { code: "APPLICATION_PACKAGE_REFUSED", message: errorMessage(error) });
        }
      },
    );
  });
}
