import { getAgentTeamAddressBasename } from "../../domain/agent-team-address.js";
import type { LaunchConfigurationSource } from "../../domain/launch-configuration-source.js";
import type { RemoteAgentLaunch } from "../remote/remote-run-channel.js";
import type { LocalDelegationPlacement } from "./task-delegation.js";
import type { DelegatedLaunch } from "./task-delegation-command.js";

const entry = (address: string, launch: Pick<RemoteAgentLaunch, "runtimeKind" | "llmModelIdentifier"> & {
  llmConfig?: Readonly<Record<string, unknown>> | null;
}, source?: LaunchConfigurationSource): DelegatedLaunch => ({
  name: getAgentTeamAddressBasename(address)!,
  runtime: launch.runtimeKind,
  model: launch.llmModelIdentifier,
  ...(launch.llmConfig ? { settings: launch.llmConfig } : {}),
  chosenBy: source?.origin === "settings" ? "configured" : source?.origin ?? "not_recorded",
  ...(source?.origin === "delegator" ? { chooser: source.chooser } : {}),
  ...(source?.origin === "model_router" ? { reason: source.choiceReason } : {}),
});

/** The actual launch records at start, never a later Settings read. */
export const delegatedLaunchList = {
  local({ address, source }: LocalDelegationPlacement): DelegatedLaunch[] {
    return source.kind === "agent" ? [entry(address, source.launchConfiguration, source.launchSource)]
      : source.members.map(member => entry(member.address, member.launchConfiguration,
        member.launchSource ?? (member.followsTeam ? source.defaultLaunchSource : undefined)));
  },
  ofPeer(launches: readonly RemoteAgentLaunch[]): DelegatedLaunch[] {
    return launches.map(launch => entry(launch.address, launch, launch.source));
  },
};
