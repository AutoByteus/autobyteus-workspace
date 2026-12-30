import { ApplicationUnavailableError } from "../../application-orchestration/services/application-availability-service.js";
import { ApplicationConfigurationVaultError } from "../../application-platform/configuration/application-configuration-secrets.js";
import { ApplicationConfigurationChangeError, ApplicationSecretOwnerOnlyError } from "../../application-platform/configuration/application-configuration-service.js";
import { ApplicationLaunchOverrideValidationError } from "../../application-platform/launch-configuration/application-launch-override-normalizer.js";
import { ApplicationLaunchConfigurationError } from "../../application-platform/launch-configuration/application-launch-configuration-diagnostics.js";
import { ApplicationStorageNotMigratedError } from "../../application-storage/application-storage-capability.js";
import { ApplicationPackageError } from "../../application-packages/application-package-error.js";
import { ApplicationStoppedError } from "../../application-platform/runtime/application-platform-runtime-contracts.js";

export const sendApplicationRouteError = (
  reply: { code: (statusCode: number) => { send: (payload: unknown) => unknown } },
  error: unknown,
) => {
  if (error instanceof ApplicationStorageNotMigratedError) {
    return reply.code(503).send({ detail: error.message, code: error.code, retryable: false });
  }
  if (error instanceof ApplicationStoppedError) {
    return reply.code(409).send({ detail: error.message, code: error.code, applicationId: error.applicationId });
  }
  if (error instanceof ApplicationUnavailableError) {
    return reply.code(503).send({
      detail: error.message,
      applicationId: error.applicationId,
      availabilityState: error.state,
      retryable: true,
    });
  }
  if (error instanceof ApplicationConfigurationChangeError) {
    return reply.code(400).send({ detail: error.message, issues: error.issues });
  }
  if (error instanceof ApplicationSecretOwnerOnlyError) {
    return reply.code(403).send({ code: error.code, message: error.message });
  }
  if (error instanceof ApplicationConfigurationVaultError) {
    return reply.code(409).send({ detail: error.message, code: error.code });
  }
  if (error instanceof ApplicationPackageError) {
    return reply.code(409).send({ detail: error.message, code: error.code });
  }
  if (error instanceof ApplicationLaunchOverrideValidationError) {
    return reply.code(400).send({ detail: error.message });
  }
  if (error instanceof ApplicationLaunchConfigurationError) {
    return reply.code(409).send({
      detail: error.message,
      readiness: error.readiness,
    });
  }
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("was not found")) return reply.code(404).send({ detail: message });
  if ([
    "must match", "does not support", "requires a resource selection", "cannot persist launchProfile",
    "no longer supports", "malformed", "No application route matched",
  ].some((part) => message.includes(part))) return reply.code(400).send({ detail: message });
  return reply.code(500).send({ detail: message });
};
