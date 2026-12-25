import {
  APPLICATION_REQUIRED_EXTENSION_STATES,
  type ApplicationRequiredExtension,
} from "@autobyteus/application-sdk-contracts";

type RequiredExtensionsFetchResponse = { status: number; json: () => Promise<unknown> };
export type RequiredExtensionsFetch = (input: string, init?: { method?: string }) => Promise<RequiredExtensionsFetchResponse>;

const STATES: ReadonlySet<unknown> = new Set(APPLICATION_REQUIRED_EXTENSION_STATES);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isRequiredExtension = (value: unknown): value is ApplicationRequiredExtension =>
  isRecord(value)
  && typeof value.id === "string"
  && typeof value.name === "string"
  && (value.nameTranslations === null
    || (isRecord(value.nameTranslations) && Object.values(value.nameTranslations).every((name) => typeof name === "string")))
  && STATES.has(value.state);

/** An older AutoByteus (no such page route), a refusal, or a body not in the contract. */
export const requiredExtensionsUnreadable = (): Error => new Error("The required extensions could not be read.");

/** `GET <page base>/required-extensions` (autobyteus-72): `200 { requiredExtensions }` gives the list; anything else throws. */
export const listApplicationRequiredExtensions = async (
  fetchImpl: RequiredExtensionsFetch,
  url: string,
): Promise<ApplicationRequiredExtension[]> => {
  let response: RequiredExtensionsFetchResponse;
  try {
    response = await fetchImpl(url, { method: "GET" });
  } catch {
    throw requiredExtensionsUnreadable();
  }
  const body = await response.json().catch(() => null);
  if (response.status === 200 && isRecord(body) && Array.isArray(body.requiredExtensions)
    && body.requiredExtensions.every(isRequiredExtension)) {
    return body.requiredExtensions.map((extension) => ({ ...extension }));
  }
  throw requiredExtensionsUnreadable();
};
