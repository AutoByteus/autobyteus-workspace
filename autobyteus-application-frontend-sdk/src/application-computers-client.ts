import {
  ApplicationComputersError,
  type ApplicationComputer,
} from "@autobyteus/application-sdk-contracts";

type ComputersFetchResponse = { status: number; json: () => Promise<unknown> };
export type ComputersFetch = (input: string, init?: { method?: string }) => Promise<ComputersFetchResponse>;

const STATES: ReadonlySet<unknown> = new Set(["starting", "ready"]);
const KINDS: ReadonlySet<unknown> = new Set(["plain", "autobyteus"]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isComputer = (value: unknown): value is ApplicationComputer =>
  isRecord(value)
  && typeof value.computerId === "string"
  && STATES.has(value.state)
  && KINDS.has(value.kind)
  && typeof value.agentRunId === "string"
  && typeof value.bindingId === "string";

/** An older AutoByteus (no such page route: the page sees only a network error), a refusal, or a body not in the contract. */
export const computersUnavailable = (): ApplicationComputersError => new ApplicationComputersError(
  "COMPUTERS_UNAVAILABLE",
  "This AutoByteus has no computer service, or it could not be reached.",
);

const readJson = (response: ComputersFetchResponse): Promise<unknown> => response.json().catch(() => null);

/**
 * `GET <page base>/computers` (C1, C4): `200 { computers }` gives the list; a `409` with code `COMPUTERS_NEED_STUDIO` (the
 * standalone host) throws that code; anything else throws `COMPUTERS_UNAVAILABLE`.
 */
export const listApplicationComputers = async (fetchImpl: ComputersFetch, url: string): Promise<ApplicationComputer[]> => {
  let response: ComputersFetchResponse;
  try {
    response = await fetchImpl(url, { method: "GET" });
  } catch {
    throw computersUnavailable();
  }
  const body = await readJson(response);
  if (response.status === 200 && isRecord(body) && Array.isArray(body.computers) && body.computers.every(isComputer)) {
    return body.computers.map((computer) => ({ ...computer }));
  }
  if (response.status === 409 && isRecord(body) && body.code === "COMPUTERS_NEED_STUDIO") {
    throw new ApplicationComputersError("COMPUTERS_NEED_STUDIO",
      typeof body.message === "string" ? body.message : "Computers need AutoByteus Studio.");
  }
  throw computersUnavailable();
};
