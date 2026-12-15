/**
 * Why a launch candidate cannot be used (`LaunchVerdict` with `usable: false`). A skipped layer records
 * one of these reasons or a Model Router reason (`LaunchConfigurationFallbackReason`).
 */
export type LaunchUnusableReason =
  | "incomplete"
  | "runtime_unavailable"
  | "signed_out"
  | "model_unavailable"
  | "blocked"
  | "model_settings_invalid";
