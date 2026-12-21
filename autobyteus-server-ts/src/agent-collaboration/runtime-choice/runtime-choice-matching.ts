import type { TaskExecutionSource } from "../../run-history/domain/run-execution-tree-shared-records.js";
import { getAgentTeamAddressBasename } from "../domain/agent-team-address.js";
import { RuntimeChoiceError, type ChosenLaunchRequest, type RuntimeChoice } from "./runtime-choice.js";

type ChoiceMember = Readonly<{
  key: object;
  name: string;
  coordinator: boolean;
  configured: Readonly<{ runtime: string | null; model: string | null }> | null;
}>;

export type ChoiceTarget = Readonly<{
  key: object;
  kind: "agent" | "agent_team";
  name: string;
  members: readonly ChoiceMember[];
}>;

type LaunchIdentity = Readonly<{ runtimeKind: string | null; llmModelIdentifier: string | null }>;

// Read only the catalog facts needed for matching, keeping the original plan and member objects as keys.
type ChoicePlan =
  | Readonly<{ kind: "agent"; name: string }>
  | Readonly<{
      kind: "agent_team";
      name: string;
      coordinatorAddress: string;
      teamDefault: LaunchIdentity | null;
      members: readonly Readonly<{ address: string; agentDefault: LaunchIdentity | null }>[];
    }>;

const memberOf = (key: { address: string }, coordinator: string, launch: LaunchIdentity | null): ChoiceMember => ({
  key, name: getAgentTeamAddressBasename(key.address)!, coordinator: key.address === coordinator,
  configured: launch ? { runtime: launch.runtimeKind, model: launch.llmModelIdentifier } : null,
});

export const choiceTargetOfPlan = (plan: ChoicePlan): ChoiceTarget => ({
  key: plan, kind: plan.kind, name: plan.name,
  members: plan.kind === "agent" ? [] : plan.members.map(member =>
    memberOf(member, plan.coordinatorAddress, member.agentDefault ?? plan.teamDefault)),
});

export const choiceTargetOfSnapshot = (address: string, source: TaskExecutionSource): ChoiceTarget => ({
  key: source, kind: source.kind, name: getAgentTeamAddressBasename(address)!,
  members: source.kind === "agent" ? [] : source.members.map(member =>
    memberOf(member, source.coordinatorAddress, member.launchConfiguration)),
});

export const choiceTargetOfTeamTree = (tree: import("../../agent-team-execution/domain/team-run-execution-tree.js").TeamRunExecutionTreeSnapshot,
  name: string): ChoiceTarget => ({
  key: tree.rootTeam, kind: "agent_team", name,
  members: tree.rootTeam.members.map(member => memberOf(member, tree.rootTeam.coordinatorAddress, member.launchConfiguration)),
});

export type MatchedRequest = Readonly<{ key: object; request: ChosenLaunchRequest; field: string; named: boolean }>;

/** Include the team default itself, even when every member overrides it. */
export const matchRuntimeChoice = (target: ChoiceTarget, choice: RuntimeChoice): MatchedRequest[] => {
  const matches: MatchedRequest[] = [];
  if (choice.whole) matches.push({ key: target.key, request: choice.whole, field: "runtime_model", named: false });
  if (target.kind === "agent") {
    if (choice.members.length) throw new RuntimeChoiceError(["members apply only to a team; for an agent give runtime and model."]);
    return matches;
  }
  const names = new Set(target.members.map(member => member.name));
  const named = new Map<string, ChosenLaunchRequest>();
  const problems: string[] = [];
  for (const { name, request } of choice.members) {
    if (!names.has(name)) problems.push(`members: "${name}" is not a member of ${target.name}. Members: ${[...names].join(", ")}.`);
    else if (named.has(name)) problems.push(`members: "${name}" is named twice. Give each member once.`);
    else named.set(name, request);
  }
  if (problems.length) throw new RuntimeChoiceError(problems);
  for (const { key, name } of target.members) {
    const own = named.get(name);
    const request = own ?? choice.whole;
    if (request) matches.push({ key, request, field: own ? `members[${name}]` : "runtime_model", named: !!own });
  }
  return matches;
};
