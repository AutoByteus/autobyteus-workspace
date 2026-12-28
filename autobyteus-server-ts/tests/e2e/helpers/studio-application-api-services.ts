import { RunViewStreams } from "../../../src/agent-collaboration/delegation/run-view-stream.js";
import { MessageViewScope } from "../../../src/agent-collaboration/delegation/message-view-scope.js";
import { AgentDefinitionService } from "../../../src/agent-definition/services/agent-definition-service.js";
import { AgentTeamDefinitionService } from "../../../src/agent-team-definition/services/agent-team-definition-service.js";
import { configureStudioApplicationApiServices } from "../../../src/api/graphql/studio-application-api-services.js";
import { DelegatedRunAgentsReader } from "../../../src/run-history/services/delegated-run-agents-reader.js";
import { RunTreeView } from "../../../src/agent-collaboration/delegation/run-tree-view.js";
import { studioServicesWith, type StudioServices } from "../../helpers/studio-services.js";

export type E2eStudioApplicationApiServiceOverrides = Partial<StudioServices>;

/**
 * The two delegation reads the Studio resolvers use since autobyteus-461 (a run view's children, the agents of runs delegated
 * from a run), over a tree with no delegation: the production composition builds them over its `DelegationIndex`; an
 * in-process suite that starts no delegated run reads none. A suite that does passes its own.
 */
const NO_DELEGATIONS = Object.freeze({ childrenOf: () => [], subtreeOf: () => [], subtreeOfAgent: () => [], openChildrenOf: () => [], peerChildrenOf: () => [], agentsOf: async () => [],
  collaborationTreeOf: () => ({ rows: () => [] }) as never });
const NO_DELEGATIONS_RUN_AGENTS = new DelegatedRunAgentsReader(NO_DELEGATIONS);
/** A run's tree (SR-084) over the same empty delegation tree: a suite that reads trees passes its own run files. */
const NO_DELEGATIONS_RUN_TREE = new RunTreeView({ tree: NO_DELEGATIONS, ownTreeOf: async () => null, projection: { rowOf: async () => null }, isLiveTeamRun: () => false });

/**
 * Registers the complete Studio resolver dependency object for in-process GraphQL E2E tests.
 *
 * Definition resolvers use the current process authorities by default, and the delegation reads and view streams read a
 * tree with no delegation. Every other service is the shared throwing fill (`tests/helpers/studio-services.ts`): a
 * scenario that calls one without supplying the corresponding real or fake service fails explicitly. This keeps
 * production's complete-service fail-fast guard intact while making each test's used boundary intentional.
 */
export const configureE2eStudioApplicationApiServices = (
  overrides: E2eStudioApplicationApiServiceOverrides = {},
): Readonly<{ close(): void }> => {
  const agentDefinitionService = overrides.agentDefinitionService
    ?? AgentDefinitionService.getInstance();
  const agentTeamDefinitionService = overrides.agentTeamDefinitionService
    ?? AgentTeamDefinitionService.getInstance({ agentDefinitionService });

  return configureStudioApplicationApiServices(studioServicesWith({
    ...overrides,
    agentDefinitionService,
    agentTeamDefinitionService,
    delegatedRunAgents: overrides.delegatedRunAgents ?? NO_DELEGATIONS_RUN_AGENTS,
    runTree: overrides.runTree ?? NO_DELEGATIONS_RUN_TREE,
    runViewStreams: overrides.runViewStreams ?? new RunViewStreams({ agent: () => false, agent_team: () => false, agent_org: () => false }, { tree: { chainOf: (run) => [run] }, scope: new MessageViewScope({ tree: { collaborationTreeOf: () => ({ rows: () => [] }) as never } }), events: { agent: (message) => message, agent_team: (message) => message, agent_org: (message) => message } }),
  }));
};
