import type { LaunchUnusableReason } from "../../launch-preferences/launch-unusable-reason.js";

/** A configured launch layer an agent can take its runtime, model and model settings from. */
export type ConfiguredLaunchLayer = "agent_default" | "team_default";

/**
 * A layer that can be skipped before an agent's launch: a configured layer, or the node's Model Router when it was
 * needed but not active or could not choose (autobyteus-32).
 */
export type SkippableLaunchLayer = ConfiguredLaunchLayer | "model_router";

/**
 * Where an agent's (or a Team's) launch values came from: the delegator, a configured layer, the node's Model Router, this agent's
 * history or the node's fallback (autobyteus-646 R-8, R-17: after a default was skipped as exhausted and the router did
 * not choose; R-19: also an automatic runtime switch's chooser), the run root,
 * (for a delegated run) the configured placement of the coordinating run it was started from (`configured`), or the
 * user's own Settings edit (`settings`, autobyteus-461 V-11: the edit is the run's own launch, shown with no origin).
 */
export type LaunchConfigurationOrigin = ConfiguredLaunchLayer | "model_router" | "agent_history" | "node_fallback" | "inherited" | "configured" | "settings" | "delegator";

/** Why a layer was skipped: the launch check's verdict, or the Model Router's own (`router_not_active`, `router_failed`). */
export type LaunchConfigurationFallbackReason = LaunchUnusableReason | "router_not_active" | "router_failed";

/**
 * A layer that was skipped, with what it named and why it could not be used. For the Model Router layer the runtime
 * and model are null (it named none) and the reason is `router_not_active` or `router_failed`.
 */
export type LaunchConfigurationFallback = Readonly<{
  layer: SkippableLaunchLayer;
  runtimeKind: string | null;
  llmModelIdentifier: string | null;
  reason: LaunchConfigurationFallbackReason;
  detail: string;
}>;

/**
 * The recorded origin of launch values plus the layers skipped before it (REQ-005). A Model Router choice also
 * carries the router's one-sentence reason (`choiceReason`; `reason` already names a fallback's reason) and its task
 * kind. Rendered note text is derived from these; it is never stored.
 */
export type LaunchConfigurationSource =
  | Readonly<{
      origin: Exclude<LaunchConfigurationOrigin, "model_router" | "delegator">;
      fallbacks: readonly LaunchConfigurationFallback[];
    }>
  | Readonly<{
      origin: "delegator";
      chooser: string;
      fallbacks: readonly [];
    }>
  | Readonly<{
      origin: "model_router";
      fallbacks: readonly LaunchConfigurationFallback[];
      choiceReason: string;
      taskKind: string;
    }>;

/** Provenance is independent of followsTeam: a configured member can have its own values but no own source. */
export const effectiveMemberLaunchSource = (
  member: { readonly launchSource?: LaunchConfigurationSource },
  team: { readonly defaultLaunchSource?: LaunchConfigurationSource },
): LaunchConfigurationSource | undefined => member.launchSource ?? team.defaultLaunchSource;

export const LAUNCH_CONFIGURATION_ORIGINS: readonly LaunchConfigurationOrigin[] = [
  "agent_default", "team_default", "model_router", "agent_history", "node_fallback", "inherited", "configured", "settings", "delegator",
];
export const CONFIGURED_LAUNCH_LAYERS: readonly ConfiguredLaunchLayer[] = ["agent_default", "team_default"];
export const SKIPPABLE_LAUNCH_LAYERS: readonly SkippableLaunchLayer[] = ["agent_default", "team_default", "model_router"];
export const LAUNCH_CONFIGURATION_FALLBACK_REASONS: readonly LaunchConfigurationFallbackReason[] = [
  "incomplete", "runtime_unavailable", "signed_out", "model_unavailable", "blocked", "model_settings_invalid",
  "router_not_active", "router_failed",
];

/** The source a changing Settings save records (autobyteus-461 V-11, CR-461-078): the edit is the run's own launch. */
export const SETTINGS_LAUNCH_SOURCE: LaunchConfigurationSource = Object.freeze({ origin: "settings", fallbacks: Object.freeze([]) as never });
