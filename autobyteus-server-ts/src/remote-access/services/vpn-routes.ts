import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { formatIpv4Network, ipv4Network, ipv4ToNumber, parseIpv4Network } from "./ipv4-networks.js";

const execFileAsync = promisify(execFile);
const COMMAND_TIMEOUT_MS = 2000;

/** One IPv4 route of this computer: the network it sends somewhere (`a.b.c.d/n`; `0.0.0.0/0` for the default) and through which interface. */
export type Ipv4Route = Readonly<{ destination: string; interfaceName: string }>;

const route = (destination: string | null, interfaceName: string | undefined): Ipv4Route[] =>
  destination && interfaceName ? [Object.freeze({ destination, interfaceName })] : [];

/**
 * macOS `netstat -rn -f inet` (autobyteus-736 evidence 09): `Destination Gateway Flags Netif Expire`. A destination is
 * `default`, a host (flag `H`, `/32`), or a network written short: `10.77/24`, or without the length when it is the
 * natural one for the octets given (`127` = `/8`, `192.168.2` = `/24`).
 */
export const parseMacosNetstatRoutes = (output: string): Ipv4Route[] => output.split("\n").flatMap((line) => {
  const [destination, , flags, interfaceName] = line.trim().split(/\s+/);
  if (!destination || !flags || !interfaceName || destination === "Destination" || destination.includes(":")) return [];
  if (destination === "default") return route("0.0.0.0/0", interfaceName);
  const [address = "", length] = destination.split("/");
  const octets = address.split(".");
  if (octets.length > 4 || !octets.every((octet) => /^\d{1,3}$/.test(octet))) return [];
  const full = [...octets, "0", "0", "0"].slice(0, 4).join(".");
  const prefix = flags.includes("H") ? 32 : length !== undefined ? Number(length) : octets.length * 8;
  const network = parseIpv4Network(`${full}/${prefix}`);
  return route(network ? formatIpv4Network(network) : null, interfaceName);
});

/** The route types `ip route show table all` lists that send nothing out of an interface. */
const NOT_SENT = new Set(["local", "broadcast", "unreachable", "prohibit", "blackhole", "throw", "multicast", "anycast", "nat"]);

/**
 * Linux `ip -4 route show table all`: every table, so a full-tunnel VPN that routes through its own table (wg-quick's
 * `table 51820`) is seen. `default dev wg0 table 51820 …`, `10.77.0.0/24 dev wg0 proto kernel …`, `10.9.0.1 dev tun0 …`.
 */
export const parseLinuxIpRoutes = (output: string): Ipv4Route[] => output.split("\n").flatMap((line) => {
  const tokens = line.trim().split(/\s+/);
  const destination = tokens[0];
  const at = tokens.indexOf("dev");
  if (!destination || NOT_SENT.has(destination) || at < 0) return [];
  const device = tokens[at + 1];
  if (destination === "default") return route("0.0.0.0/0", device);
  const network = parseIpv4Network(destination.includes("/") ? destination : `${destination}/32`);
  return route(network ? formatIpv4Network(network) : null, device);
});

const hexToNumber = (littleEndianHex: string): number | null => {
  if (!/^[0-9a-fA-F]{8}$/.test(littleEndianHex)) return null;
  return ipv4ToNumber([6, 4, 2, 0].map((offset) => Number.parseInt(littleEndianHex.slice(offset, offset + 2), 16)).join("."));
};

/** Linux `/proc/net/route` (the main table only), when `ip` cannot be run: `Iface Destination Gateway Flags … Mask`. */
export const parseLinuxProcRoutes = (content: string): Ipv4Route[] => content.split("\n").slice(1).flatMap((line) => {
  const columns = line.trim().split(/\s+/);
  const [interfaceName, destinationHex, , flagsHex] = columns;
  const destination = hexToNumber(destinationHex ?? "");
  const mask = hexToNumber(columns[7] ?? "");
  if (!interfaceName || destination === null || mask === null || (Number.parseInt(flagsHex ?? "0", 16) & 0x1) === 0) return [];
  const prefix = mask.toString(2).replace(/0+$/, "").length;
  return route(formatIpv4Network(ipv4Network(destination, mask === 0 ? 0 : prefix)), interfaceName);
});

/** Windows `Get-NetRoute -AddressFamily IPv4 | Select-Object DestinationPrefix, InterfaceAlias | ConvertTo-Json`. */
export const parseWindowsNetRoutes = (json: string): Ipv4Route[] => {
  let value: unknown;
  try { value = JSON.parse(json); } catch { return []; }
  const rows = Array.isArray(value) ? value : [value];
  return rows.flatMap((row) => {
    const { DestinationPrefix: destination, InterfaceAlias: interfaceName } = (row ?? {}) as Record<string, unknown>;
    if (typeof destination !== "string" || typeof interfaceName !== "string") return [];
    const network = parseIpv4Network(destination);
    return route(network ? formatIpv4Network(network) : null, interfaceName);
  });
};

const readLinuxRoutes = async (): Promise<Ipv4Route[]> => {
  for (const command of ["ip", "/usr/sbin/ip", "/sbin/ip", "/bin/ip"]) {
    try {
      const { stdout } = await execFileAsync(command, ["-4", "route", "show", "table", "all"], { timeout: COMMAND_TIMEOUT_MS });
      return parseLinuxIpRoutes(stdout);
    } catch { /* the next place, then /proc */ }
  }
  return parseLinuxProcRoutes(await readFile("/proc/net/route", "utf8"));
};

/** This computer's IPv4 routes (read-only); none on a system it cannot read them on. */
export const readIpv4Routes = async (platform: NodeJS.Platform = process.platform): Promise<Ipv4Route[]> => {
  try {
    if (platform === "darwin") {
      return parseMacosNetstatRoutes((await execFileAsync("/usr/sbin/netstat", ["-rn", "-f", "inet"], { timeout: COMMAND_TIMEOUT_MS })).stdout);
    }
    if (platform === "linux") return await readLinuxRoutes();
    if (platform === "win32") {
      const { stdout } = await execFileAsync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
        "Get-NetRoute -AddressFamily IPv4 | Select-Object DestinationPrefix, InterfaceAlias | ConvertTo-Json -Compress"],
      { timeout: COMMAND_TIMEOUT_MS * 3, windowsHide: true });
      return parseWindowsNetRoutes(stdout);
    }
  } catch {
    // The routes cannot be read now: every VPN then reads with what its own address says.
  }
  return [];
};
