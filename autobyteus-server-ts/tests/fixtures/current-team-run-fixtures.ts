import type { TaskAgentExecutionSource, TaskTeamExecutionSource } from "../../src/run-history/domain/run-execution-tree-shared-records.js";
import {
  assertAgentTeamAddress,
  getAgentTeamAddressBasename,
  type AgentTeamAddress,
} from "../../src/agent-collaboration/domain/agent-team-address.js";
import { MemberCollaborationContext, MemberExecutionContext, type MemberTeamToolNamesReader } from "../../src/agent-collaboration/execution/domain/member-execution-context.js";
import { createCollaborationMemberExecutionIdentity, createTeamRootExecutionIdentity } from "../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import type { MemberTaskCapability } from "../../src/agent-collaboration/execution/task/member-task-capability.js";
import { TeamBackendKind } from "../../src/agent-team-execution/domain/team-backend-kind.js";
import {
  TeamRunConfig,
  type AgentLaunchConfiguration,
  type TeamRunAgentNode,
  type TeamRunAgentTeamNode,
} from "../../src/agent-team-execution/domain/team-run-config.js";
import type { TeamRunExecutionTreeSnapshot } from "../../src/agent-team-execution/domain/team-run-execution-tree.js";
import type { RootTeamRun } from "../../src/agent-team-execution/domain/root-team-run.js";
import { buildInitialTeamRunExecutionTree } from "../../src/agent-team-execution/services/team-run-execution-tree-builder.js";
import { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";
import { TeamRunExecutionTreeStore } from "../../src/run-history/store/team-run-execution-tree-store.js";
import { TeamCommunicationStore } from "../../src/services/team-communication/team-communication-store.js";

export const testAgentNode = (
  addressValue: string,
  overrides: Partial<TeamRunAgentNode> = {},
): TeamRunAgentNode => {
  const address = assertAgentTeamAddress(addressValue);
  const name = getAgentTeamAddressBasename(address) ?? "agent";
  return {
    agentDefinitionId: `agent-${name}`,
    agentRunId: `run-${address.slice(1).replaceAll("/", "-")}`,
    platformAgentRunId: null,
    role: null,
    description: null,
    runtimeKind: RuntimeKind.AUTOBYTEUS,
    llmModelIdentifier: "test-model",
    llmConfig: null,
    autoExecuteTools: true,
    workspaceRootPath: null,
    ...overrides,
    address,
    kind: "agent",
  };
};

export const testAgentTeamNode = (input: {
  address: string;
  coordinatorAddress: string;
  children: readonly TeamRunAgentNode[];
  teamRunId?: string;
  teamDefinitionId?: string;
  role?: string | null;
  description?: string | null;
}): TeamRunAgentTeamNode => {
  const address = assertAgentTeamAddress(input.address);
  const name = getAgentTeamAddressBasename(address) ?? "root";
  const coordinatorAddress = assertAgentTeamAddress(input.coordinatorAddress);
  const coordinator = input.children.find((child) => child.address === coordinatorAddress);
  if (!coordinator) {
    throw new Error(`Test AgentTeam '${address}' requires direct coordinator '${coordinatorAddress}'.`);
  }
  return {
    kind: "agent_team",
    address,
    teamDefinitionId: input.teamDefinitionId ?? `team-${name}`,
    teamRunId: input.teamRunId ?? `team-run-${name}`,
    coordinatorAddress,
    defaultLaunchConfiguration: {
      runtimeKind: coordinator.runtimeKind,
      llmModelIdentifier: coordinator.llmModelIdentifier,
      llmConfig: coordinator.llmConfig,
      autoExecuteTools: coordinator.autoExecuteTools,
      workspaceRootPath: coordinator.workspaceRootPath,
    },
    ...(address === "/" ? {} : {
      role: input.role ?? null,
      description: input.description ?? null,
    }),
    children: input.children,
  };
};

/** A launch for test copies (the 5 launch keys). */
export const testCopyLaunch = (workspaceRootPath: string | null = "/workspace"): AgentLaunchConfiguration => ({
  runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "test-model", llmConfig: null, autoExecuteTools: true, workspaceRootPath,
});

/** The recorded source of an Agent copy (every copy records the snapshot it started from). */
export const testAgentCopySource = (agentDefinitionId: string, launchConfiguration: AgentLaunchConfiguration = testCopyLaunch()): TaskAgentExecutionSource => ({
  kind: "agent", agentDefinitionId, launchConfiguration,
});

const launchOf = (node: TeamRunAgentNode): AgentLaunchConfiguration => ({
  runtimeKind: node.runtimeKind, llmModelIdentifier: node.llmModelIdentifier, llmConfig: node.llmConfig,
  autoExecuteTools: node.autoExecuteTools, workspaceRootPath: node.workspaceRootPath,
});

/**
 * The recorded source of a Team copy started from the catalog: in a flat team run every Team copy is one
 * (its configured places are agents). Every member records its complete launch and follows the Team.
 */
export const testCatalogTeamSource = (node: TeamRunAgentTeamNode): TaskTeamExecutionSource => ({
  kind: "agent_team",
  teamDefinitionId: node.teamDefinitionId,
  coordinatorAddress: node.coordinatorAddress,
  members: node.children.map((child) => ({ address: child.address, agentDefinitionId: child.agentDefinitionId, launchConfiguration: launchOf(child), followsTeam: true })),
  handoffs: [],
  defaultLaunchConfiguration: node.defaultLaunchConfiguration,
});

/**
 * A hosted Team copy in a team tree's `taskExecutions` (data only). autobyteus-461 hosts nothing; this builds the
 * stored list for the readers that still read it until the list is removed from the tree (step 9 cleanup).
 */
export const testCatalogTeamCopy = (input: { node: import("../../src/agent-team-execution/domain/team-run-config.js").TeamRunAgentTeamNode;
  delegatorAgentRunId: string; startedAt: string }) => Object.freeze({
  address: input.node.address,
  teamRunId: input.node.teamRunId,
  members: Object.freeze(input.node.children.map((member) => Object.freeze({ address: member.address, agentRunId: member.agentRunId, platformAgentRunId: member.platformAgentRunId }))),
  taskExecutions: Object.freeze([]),
  delegatorAgentRunId: input.delegatorAgentRunId,
  startedAt: input.startedAt,
  source: testCatalogTeamSource(input.node),
});

/** A hosted Agent copy in a team tree's `taskExecutions` (data only; see `testCatalogTeamCopy`). */
export const projectTaskAgentExecution = <T extends Readonly<{ address: string; agentRunId: string; delegatorAgentRunId: string; startedAt: string; source: unknown }>>(input: T) =>
  Object.freeze({ address: input.address, agentRunId: input.agentRunId, platformAgentRunId: null, delegatorAgentRunId: input.delegatorAgentRunId,
    startedAt: input.startedAt, source: input.source }) as never;

export const testTeamRunConfig = (input: {
  children: readonly TeamRunAgentNode[];
  coordinatorAddress: string;
  rootTeamRunId?: string;
  rootTeamDefinitionId?: string;
  handoffs?: ConstructorParameters<typeof TeamRunConfig>[0]["handoffs"];
  applicationBinding?: ConstructorParameters<typeof TeamRunConfig>[0]["applicationBinding"];
}): TeamRunConfig => new TeamRunConfig({
  teamBackendKind: TeamBackendKind.MIXED,
  applicationBinding: input.applicationBinding,
  rootTeam: testAgentTeamNode({
    address: "/",
    coordinatorAddress: input.coordinatorAddress,
    children: input.children,
    teamRunId: input.rootTeamRunId ?? "root-team-run",
    teamDefinitionId: input.rootTeamDefinitionId ?? "root-team-definition",
  }),
  handoffs: input.handoffs,
});

export const testMemberExecutionContext = (input: {
  memberAddress?: string;
  rootTeamRunId?: string;
  agentRunId?: string;
  deliverInterAgentMessage?: (input: unknown) => Promise<{ accepted: boolean }>;
  outgoingHandoffs?: ReturnType<MemberCollaborationContext["outgoingHandoffs"]>;
  teamInstruction?: string | null;
  taskCapability?: MemberTaskCapability;
  listAvailableAgents?: MemberCollaborationContext["listAvailableAgents"];
  /** The member's Team tools; none by default. */
  teamToolNames?: MemberTeamToolNamesReader | null;
} = {}): MemberExecutionContext => {
  const memberAddress = assertAgentTeamAddress(input.memberAddress ?? "/coordinator");
  const rootTeamRunId = input.rootTeamRunId ?? "root-team-run";
  const agentRunId = input.agentRunId ?? `run-${getAgentTeamAddressBasename(memberAddress) ?? "agent"}`;
  return new MemberExecutionContext({
    teamScoped: true, collaborationRole: "team_member", inOrganization: false,
    identity: createCollaborationMemberExecutionIdentity({
      root: createTeamRootExecutionIdentity(rootTeamRunId),
      memberAddress,
      agentRunId,
    }),
    authoredEnclosingScopeInstruction: input.teamInstruction ?? null,
    teamToolNames: input.teamToolNames ?? null,
    collaboration: new MemberCollaborationContext({
      outgoingHandoffs: () => input.outgoingHandoffs ?? [],
      deliverLogicalMessage: async (message) => input.deliverInterAgentMessage
        ? input.deliverInterAgentMessage(message)
        : { accepted: true },
      listAvailableAgents: input.listAvailableAgents ?? null,
    }),
    tasks: input.taskCapability ?? testMemberTaskCapability(rootTeamRunId),
  });
};

export const testMemberTaskCapability = (
  rootTeamRunId = "root-team-run",
  root: RootTeamRun | null = null,
): MemberTaskCapability => Object.freeze({
  root: createTeamRootExecutionIdentity(rootTeamRunId),
  delegationSource: async (caller) => {
    if (!root) throw new Error("Test task command capability has no RootTeamRun.");
    return root.delegationSource({ identity: caller });
  },
  ownedTaskOf: (caller) => (root ? root.ownedTaskOf({ identity: caller }) : null),
});

export const address = (value: string): AgentTeamAddress => assertAgentTeamAddress(value);

/** Current strict V2 execution-tree fixture derived through the production builder. */
export const testExecutionTree = (input: {
  children: readonly TeamRunAgentNode[];
  coordinatorAddress: string;
  rootTeamRunId?: string;
  rootTeamDefinitionId?: string;
  teamDefinitionName?: string;
  createdAt?: string;
}): TeamRunExecutionTreeSnapshot => buildInitialTeamRunExecutionTree({
  config: testTeamRunConfig(input),
  teamDefinitionName: input.teamDefinitionName ?? "Test Team",
  createdAt: input.createdAt ?? "2026-08-15T00:00:00.000Z",
});

/**
 * Writes a complete current Team run package: the execution tree plus the empty
 * Team communication-messages authority that current root admission requires.
 */
export const writeCurrentTeamRunPackage = async (
  teamDir: string,
  tree: TeamRunExecutionTreeSnapshot,
): Promise<void> => {
  await new TeamRunExecutionTreeStore().write(teamDir, tree);
  await new TeamCommunicationStore().write(teamDir, {
    schemaVersion: 1,
    rootTeamRunId: tree.rootTeam.teamRunId,
    messages: [],
  });
};
