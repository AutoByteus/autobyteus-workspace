// API/E2E throwaway (autobyteus-736): runs the bundled VPN facts parser of this ticket on this runner and prints what
// it reads: every VPN (interface, address, range, acceptedRanges) and the routes it read through tunnel interfaces.
// Usage: node probe/run-parser.mjs <label>
import os from 'node:os';
import { readHostVpns, readIpv4Routes } from './vpn-parser.mjs';
const label = process.argv[2] ?? 'run';
const vpns = await readHostVpns();
const routes = await readIpv4Routes();
const tunnelNames = new Set(vpns.map((v) => v.interface));
const interfaces = Object.entries(os.networkInterfaces()).flatMap(([name, list]) => (list ?? [])
  .filter((e) => e.family === 'IPv4' && !e.internal).map((e) => ({ name, address: e.address, cidr: e.cidr })));
console.log(`API736 ${label} platform=${process.platform} vpns=${JSON.stringify(vpns)}`);
console.log(`API736 ${label} routesThroughVpns=${JSON.stringify(routes.filter((r) => tunnelNames.has(r.interfaceName)))}`);
console.log(`API736 ${label} routesRead=${routes.length} interfaces=${JSON.stringify(interfaces)}`);
