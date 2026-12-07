import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { TailscaleServeStatus } from "../domain/models.js";

const execFileAsync = promisify(execFile);
const COMMAND_TIMEOUT_MS = 2000;
const SERVE_ARGS: string[] = ["serve", "status", "--json"];

export type RunFile = (
  command: string,
  args: string[],
  options: { timeout: number; env?: NodeJS.ProcessEnv },
) => Promise<{ stdout: string }>;

/** darwin tries the app bundle's binary first (the GUI install is not necessarily on PATH), then `tailscale`. */
const candidatePrograms = (platform: NodeJS.Platform): string[] =>
  platform === "darwin" ? ["/Applications/Tailscale.app/Contents/MacOS/Tailscale", "tailscale"] : ["tailscale"];

const LOCAL_PROXY_PATTERN = /^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::(\d+))?\/?$/i;

/** The loopback port a Web root's `Proxy` forwards to, or `null` when it is not a loopback HTTP proxy. */
const localPortOfProxy = (proxy: unknown): number | null => {
  if (typeof proxy !== "string") return null;
  const match = LOCAL_PROXY_PATTERN.exec(proxy);
  return match?.[1] ? Number.parseInt(match[1], 10) : null;
};

type RawServeStatus = {
  TCP?: Record<string, unknown>;
  Web?: Record<string, { Handlers?: Record<string, { Proxy?: unknown }> }>;
};

const parseServeStatus = (raw: string): TailscaleServeStatus => {
  const trimmed = raw.trim();
  if (!trimmed) return { status: "read", servedPorts: [] };
  const parsed = JSON.parse(trimmed) as RawServeStatus;
  const tcp = parsed.TCP ?? {};
  const web = Object.entries(parsed.Web ?? {});
  const servedPorts = Object.keys(tcp)
    .map((key) => Number.parseInt(key, 10))
    .filter((port) => Number.isInteger(port))
    .sort((a, b) => a - b)
    .map((port) => {
      const webEntry = web.find(([name]) => name.endsWith(`:${port}`));
      return { port, localPort: localPortOfProxy(webEntry?.[1]?.Handlers?.["/"]?.Proxy) };
    });
  return { status: "read", servedPorts };
};

/**
 * Runs exactly `tailscale serve status --json` (REQ-007: the only Tailscale command AutoByteus ever runs), no shell,
 * and gives up within 2 s (QR-002). Never throws: any failure to find, run, or parse it is `unreadable`.
 *
 * `TAILSCALE_BE_CLI=1` forces the macOS app-bundle binary into CLI mode (Tailscale's own documented switch,
 * https://tailscale.com/kb/1080/cli/?tab=macos): with no shell ancestry — as in the production server's own process
 * environment — the binary otherwise guesses GUI mode, prints a GUI-start failure instead of JSON, and exits 0
 * (API-01/CRR-003). Harmless on `tailscale` itself and on every platform; applied to every candidate.
 */
export const readTailscaleServeStatus = async (
  platform: NodeJS.Platform = process.platform,
  runFile: RunFile = execFileAsync,
): Promise<TailscaleServeStatus> => {
  const programs = candidatePrograms(platform);
  const env = { ...process.env, TAILSCALE_BE_CLI: "1" };
  for (let index = 0; index < programs.length; index += 1) {
    try {
      const { stdout } = await runFile(programs[index]!, SERVE_ARGS, { timeout: COMMAND_TIMEOUT_MS, env });
      return parseServeStatus(stdout);
    } catch (error) {
      const isLastProgram = index === programs.length - 1;
      const programNotFound = (error as NodeJS.ErrnoException)?.code === "ENOENT";
      if (!isLastProgram && programNotFound) {
        continue;
      }
      return { status: "unreadable" };
    }
  }
  return { status: "unreadable" };
};
