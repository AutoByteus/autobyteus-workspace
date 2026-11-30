import {
  APPLICATION_CONFIGURATION_REDACTION_MARKER,
  type ApplicationSecret,
} from "@autobyteus/application-sdk-contracts";

const NODE_INSPECT = Symbol.for("nodejs.util.inspect.custom");

/**
 * A resolved secret in the worker: renders as the redaction marker when stringified, serialized or inspected;
 * the plain value comes only from an explicit `reveal()`.
 */
export const createApplicationSecret = (value: string): ApplicationSecret => {
  const marker = (): string => APPLICATION_CONFIGURATION_REDACTION_MARKER;
  const secret = {
    reveal: (): string => value,
    toString: marker,
    toJSON: marker,
    [NODE_INSPECT]: marker,
  };
  return Object.freeze(secret) as ApplicationSecret;
};
