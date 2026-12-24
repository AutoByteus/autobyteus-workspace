// Read-only: how the product classifies this Mac's interfaces. Prints interface names and classes only, no addresses.
import os from "node:os";
import { classifyInterfaces, flattenNetworkInterfaces } from "<worktree>/autobyteus-server-ts/src/remote-access/services/network-interface-classifier.ts";
const entries = flattenNetworkInterfaces(os.networkInterfaces());
const c = classifyInterfaces({ entries, reverseNames: new Map(), wslNetworking: null, defaultRouteInterfaceName: "en0" });
const nameOf = (address) => entries.find((e) => e.address === address)?.interfaceName;
const v4 = [...new Set(entries.filter((e) => e.family === "IPv4" && !e.internal).map((e) => e.interfaceName))];
console.log("IPv4 interfaces in OS order:", v4.join(", "));
console.log("local network (offered in this order):", c.localAddresses.map(nameOf).join(", ") || "none");
console.log("tailscale:", c.tailscale ? nameOf(c.tailscale.address) : "none", "| vpn:", c.vpnAddresses.map(nameOf).join(", ") || "none");
process.exit(0);
