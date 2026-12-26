export const COMPUTER_PROBE_APPLICATION_ID: string;
export function buildComputerProbePackage(options: {
  destination: string;
  applicationId?: string;
  name?: string;
  runtimeKind?: string;
  model?: string;
  extensionIds?: string[];
}): { packageRoot: string; applicationRoot: string };
