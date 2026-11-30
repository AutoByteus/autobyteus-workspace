export const CONFIGURATION_PROBE_APPLICATION_ID: string;
export const CONFIGURATION_PROBE_TOOL: string;
export const CONFIGURATION_PROBE_TEAM_SLOT: string;
export function buildConfigurationProbePackage(options: {
  destination: string;
  applicationId?: string;
  fields?: unknown[];
  runtimeKind?: string;
  model?: string;
}): { packageRoot: string; applicationRoot: string; manifestPath: string };
