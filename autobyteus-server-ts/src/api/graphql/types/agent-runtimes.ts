import { RuntimeAccountError } from "../../../runtime-management/runtime-accounts/runtime-account-types.js";
import { GraphQLError } from "graphql";
import { Arg, Field, FieldResolver, Int, Mutation, ObjectType, Query, Resolver, Root, registerEnumType } from "type-graphql";
import {
  AgentRuntimeError, getAgentRuntimeStatusService,
} from "../../../runtime-management/agent-runtimes/agent-runtime-status-service.js";
import type {
  AgentRuntimeAccountState, AgentRuntimeKind, AgentRuntimeOperation, AgentRuntimeStatus, AgentRuntimeUpdateState,
} from "../../../runtime-management/agent-runtimes/agent-runtime-types.js";
import type { RuntimeKey } from "../../../credential-proxy/provider-relays/provider-relay-access.js";
import { isExternalProviderRuntimeKind, runtimeKindFromString } from "../../../runtime-management/runtime-kind-enum.js";
import { agentRuntimeInstallMode } from "../../../runtime-management/agent-runtime-installs/agent-runtime-node-policy.js";

export enum AgentRuntimeUpdateStateKind {
  CHECKING = "CHECKING", UP_TO_DATE = "UP_TO_DATE", UPDATE_AVAILABLE = "UPDATE_AVAILABLE",
  CHECK_FAILED = "CHECK_FAILED", NOT_CHECKED = "NOT_CHECKED",
}
export enum AgentRuntimeAccountStateKind {
  CHECKING = "CHECKING", SIGNED_IN = "SIGNED_IN", SIGNED_OUT = "SIGNED_OUT", UNKNOWN = "UNKNOWN", NOT_APPLICABLE = "NOT_APPLICABLE",
}
export enum AgentRuntimeSignInRouteKind { BROWSER = "BROWSER", COMMAND_LINE = "COMMAND_LINE", API_KEY_SETTING = "API_KEY_SETTING" }

const SIGN_IN_ROUTE_KINDS: Readonly<Record<AgentRuntimeStatus["signInRoute"], AgentRuntimeSignInRouteKind>> = {
  browser: AgentRuntimeSignInRouteKind.BROWSER,
  commandLine: AgentRuntimeSignInRouteKind.COMMAND_LINE,
  apiKeySetting: AgentRuntimeSignInRouteKind.API_KEY_SETTING,
};
export enum AgentRuntimeOperationKind {
  UPDATE = "UPDATE", SWITCH_CHANNEL = "SWITCH_CHANNEL", INSTALL = "INSTALL", SIGN_IN = "SIGN_IN",
}
/** USER: the user installs this node's agent runtimes (a desktop); NODE: the node installs and updates them (an image node). */
export enum AgentRuntimeInstallModeKind { USER = "USER", NODE = "NODE" }
export enum AgentRuntimeOperationState { RUNNING = "RUNNING", SUCCEEDED = "SUCCEEDED", FAILED = "FAILED", FINISHED = "FINISHED", DID_NOT_FINISH = "DID_NOT_FINISH" }
registerEnumType(AgentRuntimeUpdateStateKind, { name: "AgentRuntimeUpdateState" });
registerEnumType(AgentRuntimeAccountStateKind, { name: "AgentRuntimeAccountState" });
registerEnumType(AgentRuntimeSignInRouteKind, { name: "AgentRuntimeSignInRoute" });
registerEnumType(AgentRuntimeOperationKind, { name: "AgentRuntimeOperationKind" });
registerEnumType(AgentRuntimeOperationState, { name: "AgentRuntimeOperationState" });
registerEnumType(AgentRuntimeInstallModeKind, { name: "AgentRuntimeInstallMode" });

@ObjectType()
export class AgentRuntimeNewerChannel {
  @Field(() => String) channel!: string;
  @Field(() => String) version!: string;
  @Field(() => String, { nullable: true }) switchCommand!: string | null;
}

@ObjectType()
export class AgentRuntimeUpdates {
  @Field(() => AgentRuntimeUpdateStateKind) state!: AgentRuntimeUpdateStateKind;
  @Field(() => String, { nullable: true }) latestVersion!: string | null;
  @Field(() => String, { nullable: true }) channel!: string | null;
  @Field(() => AgentRuntimeNewerChannel, { nullable: true }) newerChannel!: AgentRuntimeNewerChannel | null;
}

@ObjectType()
export class AgentRuntimeAccountIdentity {
  @Field(() => String, { nullable: true }) identityId!: string | null;
  @Field(() => String, { nullable: true }) email!: string | null;
  @Field(() => String, { nullable: true }) organization!: string | null;
  @Field(() => Boolean) active!: boolean;
  @Field(() => Boolean) signedOut!: boolean;
}

@ObjectType()
export class AgentRuntimeAccountResult {
  /** Of a Switch: how many agents were stopped while they worked, and how many could not be stopped. */
  @Field(() => Int, { nullable: true }) workingAgentsStopped?: number | null;
  @Field(() => Int, { nullable: true }) agentsNotStopped?: number | null;
  @Field(() => String, { nullable: true }) code!: string | null;
  @Field(() => String, { nullable: true }) accountId!: string | null;
}

async function accountAction(action: () => void | Promise<string | void | Pick<AgentRuntimeAccountResult, "workingAgentsStopped" | "agentsNotStopped">>): Promise<AgentRuntimeAccountResult> {
  try {
    const result = await action();
    if (typeof result === "object") return { code: null, accountId: null, ...result };
    return { code: null, accountId: result ?? null };
  } catch (error) {
    if (error instanceof RuntimeAccountError || error instanceof AgentRuntimeError) return { code: error.code, accountId: null };
    if (error instanceof GraphQLError) throw error;
    throw new GraphQLError("Could not change runtime accounts.");
  }
}

@ObjectType()
export class AgentRuntimeAccountEntry {
  @Field(() => String) id!: string;
  @Field(() => Boolean) own!: boolean;
  @Field(() => Boolean) active!: boolean;
  @Field(() => String, { nullable: true }) email!: string | null;
  @Field(() => String, { nullable: true }) organization!: string | null;
  @Field(() => AgentRuntimeAccountStateKind) state!: AgentRuntimeAccountStateKind;
}

/** A version skipped by Update after a failed start. The user can retry it with Switch. */
@ObjectType()
export class AgentRuntimeSkippedVersion {
  @Field(() => String) version!: string;
}

/**
 * A running or finished update, install, channel switch, or sign-in. `step`: the installer's latest
 * output line; `error`: its failure text.
 */
@ObjectType()
export class AgentRuntimeOperationInfo {
  @Field(() => String, { nullable: true }) outcome?: string | null;
  @Field(() => String, { nullable: true }) outcomeAccountId?: string | null;
  @Field(() => String, { nullable: true }) accountId!: string | null;
  @Field(() => AgentRuntimeOperationKind) kind!: AgentRuntimeOperationKind;
  @Field(() => AgentRuntimeOperationState) state!: AgentRuntimeOperationState;
  @Field(() => String, { nullable: true }) command!: string | null;
  @Field(() => String, { nullable: true }) step!: string | null;
  @Field(() => String, { nullable: true }) fromVersion!: string | null;
  @Field(() => String, { nullable: true }) toVersion!: string | null;
  @Field(() => String, { nullable: true }) error!: string | null;
}

/** Why the Key Vault has no usable key for a runtime; the page words it from these parts. */
@ObjectType()
export class AgentRuntimeKeyProblem {
  @Field(() => String) problem!: string;
  @Field(() => String) keyring!: string;
  @Field(() => String, { nullable: true }) label!: string | null;
  @Field(() => String, { nullable: true }) vaultName!: string | null;
  @Field(() => String, { nullable: true }) vaultAddress!: string | null;
}

@ObjectType()
export class AgentRuntimeKey {
  @Field(() => String, { nullable: true }) label!: string | null;
  @Field(() => AgentRuntimeKeyProblem, { nullable: true }) problem!: AgentRuntimeKeyProblem | null;
}

@ObjectType()
export class AgentRuntime {
  @Field(() => String) runtimeKind!: string;
  @Field(() => Boolean) installed!: boolean;
  @Field(() => String, { nullable: true }) installedVersion!: string | null;
  @Field(() => AgentRuntimeUpdates) updates!: AgentRuntimeUpdates;
  /** Node installs: the version skipped by Update; null on user installs. */
  @Field(() => AgentRuntimeSkippedVersion, { nullable: true }) skippedVersion!: AgentRuntimeSkippedVersion | null;
  @Field(() => [AgentRuntimeAccountEntry]) accounts!: AgentRuntimeAccountEntry[];
  @Field(() => String) accountsMode!: string;
  @Field(() => AgentRuntimeSignInRouteKind) signInRoute!: AgentRuntimeSignInRouteKind;
  @Field(() => String) installInstructionsUrl!: string;
  @Field(() => Int) runningAgentCount!: number;
  @Field(() => AgentRuntimeOperationInfo, { nullable: true }) operation!: AgentRuntimeOperationInfo | null;
  @Field(() => Boolean) checkInProgress!: boolean;
  @Field(() => Date, { nullable: true }) checkedAt!: Date | null;
  /** A Switch or Remove of one of its accounts is running. */
  @Field(() => Boolean) accountChangeInProgress!: boolean;
}

const UPDATE_STATES: Readonly<Record<AgentRuntimeUpdateState, AgentRuntimeUpdateStateKind>> = {
  checking: AgentRuntimeUpdateStateKind.CHECKING, upToDate: AgentRuntimeUpdateStateKind.UP_TO_DATE,
  updateAvailable: AgentRuntimeUpdateStateKind.UPDATE_AVAILABLE, checkFailed: AgentRuntimeUpdateStateKind.CHECK_FAILED,
  notChecked: AgentRuntimeUpdateStateKind.NOT_CHECKED,
};
const ACCOUNT_STATES: Readonly<Record<AgentRuntimeAccountState, AgentRuntimeAccountStateKind>> = {
  checking: AgentRuntimeAccountStateKind.CHECKING, signedIn: AgentRuntimeAccountStateKind.SIGNED_IN,
  signedOut: AgentRuntimeAccountStateKind.SIGNED_OUT, unknown: AgentRuntimeAccountStateKind.UNKNOWN,
  notApplicable: AgentRuntimeAccountStateKind.NOT_APPLICABLE,
};
const OPERATION_STATES = {
  finished: AgentRuntimeOperationState.FINISHED,
  running: AgentRuntimeOperationState.RUNNING, succeeded: AgentRuntimeOperationState.SUCCEEDED,
  failed: AgentRuntimeOperationState.FAILED, didNotFinish: AgentRuntimeOperationState.DID_NOT_FINISH,
} as const;

const OPERATION_KINDS = {
  switchChannel: AgentRuntimeOperationKind.SWITCH_CHANNEL,
  update: AgentRuntimeOperationKind.UPDATE, install: AgentRuntimeOperationKind.INSTALL,
  signIn: AgentRuntimeOperationKind.SIGN_IN,
} as const;

const toOperation = (operation: AgentRuntimeOperation): AgentRuntimeOperationInfo => {
  if (operation.kind === "signIn") {
    return {
      ...operation.state === "finished" && { outcome: operation.outcome, outcomeAccountId: operation.outcomeAccountId },
      accountId: operation.accountId, kind: AgentRuntimeOperationKind.SIGN_IN, state: OPERATION_STATES[operation.state],
      command: null, step: null, fromVersion: null, toVersion: null, error: null,
    };
  }
  return {
    accountId: null, kind: OPERATION_KINDS[operation.kind],
    state: OPERATION_STATES[operation.state],
    command: operation.command,
    step: operation.state === "running" ? operation.step : null,
    fromVersion: "fromVersion" in operation ? operation.fromVersion : null,
    toVersion: operation.state === "succeeded" ? operation.toVersion : null,
    error: operation.state === "failed" ? operation.error : null,
  };
};

const toKey = ({ label, problem }: RuntimeKey): AgentRuntimeKey => ({
  label,
  problem: problem && {
    problem: problem.problem, keyring: problem.keyring, label: problem.label,
    vaultName: problem.vault?.name ?? null, vaultAddress: problem.vault?.address ?? null,
  },
});

const toAgentRuntime = (status: AgentRuntimeStatus): AgentRuntime => ({
  runtimeKind: status.runtimeKind,
  installed: status.installed,
  installedVersion: status.installedVersion,
  updates: {
    state: UPDATE_STATES[status.updateState],
    latestVersion: status.latestVersion,
    channel: status.channel,
    newerChannel: status.newerChannel && {
      channel: status.newerChannel.channel,
      version: status.newerChannel.version,
      switchCommand: status.newerChannel.switchArgv?.join(" ") ?? null,
    },
  },
  skippedVersion: status.skippedVersion,
  accounts: status.accounts.map(entry => ({ ...entry, state: ACCOUNT_STATES[entry.state] })),
  accountsMode: status.accountsMode,
  signInRoute: SIGN_IN_ROUTE_KINDS[status.signInRoute],
  installInstructionsUrl: status.installInstructionsUrl,
  runningAgentCount: status.runningAgentCount,
  operation: status.operation ? toOperation(status.operation) : null,
  checkInProgress: status.checkInProgress,
  checkedAt: status.checkedAt,
  accountChangeInProgress: status.accountChangeInProgress,
});

const requireAgentRuntimeKind = (value: string): AgentRuntimeKind => {
  const kind = runtimeKindFromString(value);
  if (!kind || !isExternalProviderRuntimeKind(kind)) {
    throw new GraphQLError(`Unknown agent runtime '${value}'.`, { extensions: { code: "AGENT_RUNTIME_UNKNOWN" } });
  }
  return kind as AgentRuntimeKind;
};

/** Refusals of the status service become GraphQL errors with their code. */
const withRuntimeErrors = async <T>(action: () => T | Promise<T>): Promise<T> => {
  try {
    return await action();
  } catch (error) {
    if (error instanceof AgentRuntimeError) throw new GraphQLError(error.message, { extensions: { code: error.code } });
    throw error;
  }
};

/** Settings → Agent Runtimes and the phone's Accounts. The query reads the current state; the mutations start work. */
@Resolver(() => AgentRuntime)
export class AgentRuntimesResolver {
  @Query(() => [AgentRuntime])
  agentRuntimes(): AgentRuntime[] {
    return getAgentRuntimeStatusService().list().map(toAgentRuntime);
  }

  /**
   * Only DeepSeek Harness on an unrelayed node uses a key from this node. Looked up only when a query selects it: a
   * shared Key Vault can be away, and a reading of the accounts must not wait for it.
   */
  @FieldResolver(() => AgentRuntimeKey, { nullable: true })
  async key(@Root() runtime: AgentRuntime): Promise<AgentRuntimeKey | null> {
    const key = await getAgentRuntimeStatusService().readKey(runtime.runtimeKind as AgentRuntimeKind);
    return key && toKey(key);
  }

  /** Whether this node's runtimes' own logins can open a browser on this node's desktop. Read-only. */
  @Query(() => Boolean)
  agentRuntimeSignInBrowserAvailable(): boolean {
    return getAgentRuntimeStatusService().signInBrowserAvailable();
  }

  /** Who installs this node's agent runtimes: the user (a desktop) or the node (an image node). Read-only. */
  @Query(() => AgentRuntimeInstallModeKind)
  agentRuntimeInstallMode(): AgentRuntimeInstallModeKind {
    return agentRuntimeInstallMode() === "node" ? AgentRuntimeInstallModeKind.NODE : AgentRuntimeInstallModeKind.USER;
  }

  /** Checks every runtime that is not checking or busy; settles once installed versions are known. */
  @Mutation(() => Boolean)
  async checkAgentRuntimes(): Promise<boolean> {
    await withRuntimeErrors(() => getAgentRuntimeStatusService().checkAll());
    return true;
  }

  @Mutation(() => Boolean)
  async updateAgentRuntime(@Arg("runtimeKind", () => String) runtimeKind: string): Promise<boolean> {
    await withRuntimeErrors(() => getAgentRuntimeStatusService().startUpdate(requireAgentRuntimeKind(runtimeKind)));
    return true;
  }

  @Mutation(() => Boolean)
  async switchAgentRuntimeChannel(@Arg("runtimeKind", () => String) runtimeKind: string): Promise<boolean> {
    await withRuntimeErrors(() => getAgentRuntimeStatusService().startSwitchChannel(requireAgentRuntimeKind(runtimeKind)));
    return true;
  }

  @Mutation(() => AgentRuntimeAccountResult)
  addAgentRuntimeAccount(@Arg("runtimeKind", () => String) runtimeKind: string) {
    return accountAction(() => getAgentRuntimeStatusService().addAccount(requireAgentRuntimeKind(runtimeKind)));
  }

  @Query(() => [AgentRuntimeAccountIdentity])
  agentRuntimeAccountIdentities(@Arg("runtimeKind", () => String) runtimeKind: string) {
    return getAgentRuntimeStatusService().identities(requireAgentRuntimeKind(runtimeKind));
  }

  @Mutation(() => AgentRuntimeAccountResult)
  useAgentRuntimeAccount(@Arg("runtimeKind", () => String) runtimeKind: string, @Arg("accountId", () => String) accountId: string) {
    return accountAction(() => getAgentRuntimeStatusService().useAccount(requireAgentRuntimeKind(runtimeKind), accountId));
  }

  @Mutation(() => AgentRuntimeAccountResult)
  removeAgentRuntimeAccount(@Arg("runtimeKind", () => String) runtimeKind: string, @Arg("accountId", () => String) accountId: string) {
    return accountAction(() => getAgentRuntimeStatusService().removeAccount(requireAgentRuntimeKind(runtimeKind), accountId));
  }

  @Mutation(() => AgentRuntimeAccountResult)
  startAgentRuntimeSignIn(@Arg("runtimeKind", () => String) runtimeKind: string, @Arg("accountId", () => String) accountId: string) {
    return accountAction(() => getAgentRuntimeStatusService().startSignIn(requireAgentRuntimeKind(runtimeKind), accountId));
  }

  @Mutation(() => AgentRuntimeAccountResult)
  endAgentRuntimeSignIn(@Arg("runtimeKind", () => String) runtimeKind: string) {
    return accountAction(() => getAgentRuntimeStatusService().endSignIn(requireAgentRuntimeKind(runtimeKind)));
  }

}
