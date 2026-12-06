export const CONFIGURATION_PROBE_APPLICATION_ID: string;
export const CONFIGURATION_PROBE_TOOL: string;
export const CONFIGURATION_PROBE_TEAM_SLOT: string;
export function buildConfigurationProbePackage(options: {
  destination: string;
  applicationId?: string;
  fields?: unknown[];
  runtimeKind?: string;
  model?: string;
  /** A backend job: a timer-driven counter and a `jobStatus` query `{ pid, startedAt, ticks }` (autobyteus-732). */
  job?: boolean;
}): { packageRoot: string; applicationRoot: string; manifestPath: string };
