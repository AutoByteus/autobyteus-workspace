import type { AgentLaunchConfiguration } from "../../agent-team-execution/domain/team-run-config.js";
import type { LaunchConfigurationSource } from "../domain/launch-configuration-source.js";

export type ChosenLaunch = Readonly<{ launch: AgentLaunchConfiguration; chooser: string; named: boolean }>;

export const delegatorSource = (chooser: string): LaunchConfigurationSource =>
  Object.freeze({ origin: "delegator", chooser, fallbacks: [] as const });

export const chosenAgent = ({ launch, chooser }: ChosenLaunch) =>
  ({ launchConfiguration: launch, launchSource: delegatorSource(chooser) });

export const chosenMember = (choice: ChosenLaunch) => choice.named
  ? { ...chosenAgent(choice), followsTeam: false }
  : { launchConfiguration: choice.launch, followsTeam: true };

export const chosenTeamLevel = ({ launch, chooser }: ChosenLaunch) =>
  ({ defaultLaunchConfiguration: launch, defaultLaunchSource: delegatorSource(chooser) });
