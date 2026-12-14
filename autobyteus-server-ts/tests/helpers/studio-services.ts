import { configureStudioApplicationApiServices } from "../../src/api/graphql/studio-application-api-services.js";

/** The complete Studio API services object the composition root registers (autobyteus-461 SR-047). */
export type StudioServices = Parameters<typeof configureStudioApplicationApiServices>[0];

/** The services a test gives: any subset, each one a fake of the public members it needs. */
export type GivenStudioServices = { readonly [Name in keyof StudioServices]?: Partial<StudioServices[Name]> };

/** Every service name, once: a name missing from or added to `StudioServices` fails the typecheck here. */
const SERVICE_NAMES: Readonly<Record<keyof StudioServices, true>> = {
  agentDefinitionService: true,
  agentTeamDefinitionService: true,
  agentOrgDefinitionService: true,
  agentRunService: true,
  teamRunService: true,
  agentOrgRunService: true,
  definitionAdmissionService: true,
  collaborationRootHistoryService: true,
  runModelConfigService: true,
  runTree: true,
  delegatedRunAgents: true,
  runViewStreams: true,
  bundleService: true,
  packageQueries: true,
  packageCommands: true,
  applicationListing: true,
  applicationAgentActivity: true,
};

/** A service the test did not give: reading any of its members fails, naming the service and the member. */
const unavailableService = (serviceName: string): object =>
  new Proxy(Object.create(null) as object, {
    get: (_target, property) => {
      throw new Error(
        `Studio service '${serviceName}' does not implement '${String(property)}' in this test. `
        + "Give the service the test uses.",
      );
    },
  });

/** The complete services object: each given service as given, every other one the throwing fill. */
export const studioServicesWith = (given: GivenStudioServices): StudioServices =>
  Object.fromEntries(
    (Object.keys(SERVICE_NAMES) as (keyof StudioServices)[]).map((name) => [name, given[name] ?? unavailableService(name)]),
  ) as StudioServices;

/** Registers `studioServicesWith(given)` for `run`, and releases the registration after. */
export const withStudioServices = async <T>(given: GivenStudioServices, run: () => Promise<T>): Promise<T> => {
  const registration = configureStudioApplicationApiServices(studioServicesWith(given));
  try {
    return await run();
  } finally {
    registration.close();
  }
};
