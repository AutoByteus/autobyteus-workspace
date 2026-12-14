export const wslFirewallCommand = (port: number): string =>
  `New-NetFirewallHyperVRule -Name AutoByteus -DisplayName AutoByteus -Direction Inbound -VMCreatorId '{40E0AC32-46A5-438A-A0B2-2B479E8F2E90}' -Protocol TCP -LocalPorts ${port}`;
