export const CONFIGURATION_PROBE_APPLICATION_ID: string;
export const CONFIGURATION_PROBE_TOOL: string;
export const CONFIGURATION_PROBE_TEAM_SLOT: string;
export const CONFIGURATION_PROBE_AGENT_SLOT: string;
export function buildConfigurationProbePackage(options: {
  destination: string;
  applicationId?: string;
  fields?: unknown[];
  runtimeKind?: string;
  model?: string;
  /** A backend job: a timer-driven counter and a `jobStatus` query `{ pid, startedAt, ticks }` (autobyteus-732). */
  job?: boolean;
  /** A single-agent slot with its own bundled agent and a `launchProbeAgentRun` query `{ launchRequestId, text }` (autobyteus-732, SR-010). */
  agent?: boolean;
  /** The package as that release reads it (its frontend SDK contract and team slot keys); today's server refuses it. */
  releasedFormat?: "v1.5.15-beta.11";
}): { packageRoot: string; applicationRoot: string; manifestPath: string };
