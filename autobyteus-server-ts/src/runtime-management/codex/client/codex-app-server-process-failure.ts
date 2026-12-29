/** What a Codex app-server process that could not start, or ended on its own, is called. */
import { existsSync, readdirSync } from "node:fs";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import { RuntimeKind } from "../../runtime-kind-enum.js";
import type { CodexAppServerClientOptions } from "./codex-app-server-client-types.js";

/** What the person who uses the agent reads when this node has no `codex` program: no path, and where to fix it. */
const CODEX_NOT_INSTALLED_MESSAGE =
  `${agentRuntimeName(RuntimeKind.CODEX_APP_SERVER)} isn't installed on this node. Install it in Settings → Agent Runtimes.`;

/** The shell's "command not found", also what the shim of a runtime without a copy ends with (`runtime-shim.ts`). */
const COMMAND_NOT_FOUND_EXIT_CODE = 127;

const DESCRIPTOR_PRESSURE_CODES = new Set(["EBADF", "EMFILE", "ENFILE"]);

/**
 * The error of a process that could not start. `ENOENT` while the folder exists is the program that is missing and is
 * said in plain words; anything else keeps its technical detail (`diagnostic`, which the caller has logged).
 */
export function codexAppServerStartError(cwd: string, error: unknown, diagnostic: string): Error {
  if (getErrorCode(error) === "ENOENT" && existsSync(cwd)) return new Error(CODEX_NOT_INSTALLED_MESSAGE);
  return new Error(`Codex app server process error: ${String(error)}. ${diagnostic}`);
}

/** The error of a process that ended on its own. `answered`: it had answered a request before. */
export function codexAppServerExitError(
  code: number | null,
  signal: NodeJS.Signals | null,
  answered: boolean,
): Error {
  if (code === COMMAND_NOT_FOUND_EXIT_CODE && !answered) return new Error(CODEX_NOT_INSTALLED_MESSAGE);
  return new Error(`Codex app server process closed unexpectedly (${code ?? signal}).`);
}

export function describeCodexAppServerSpawnFailure(
  options: Pick<CodexAppServerClientOptions, "command" | "args" | "cwd">,
  error: unknown,
): string {
  const code = getErrorCode(error);
  const fdCount = getOpenFileDescriptorCount();
  const resourceUsage = process.resourceUsage();
  const descriptorHint = code && DESCRIPTOR_PRESSURE_CODES.has(code)
    ? " Descriptor pressure is likely; inspect active file watchers and leaked descriptors."
    : "";

  return [
    `[CodexAppServerClient] Failed to spawn '${options.command}' (${String(error)}).`,
    "runtime=codex_app_server",
    `cwd=${formatDiagnosticValue(options.cwd)}`,
    `command=${formatDiagnosticValue(options.command)}`,
    `args=${formatDiagnosticArgs(options.args)}`,
    `code=${code ?? "unknown"}`,
    `open_fds=${fdCount ?? "unavailable"}`,
    `fs_read=${resourceUsage.fsRead}`,
    `fs_write=${resourceUsage.fsWrite}`,
    descriptorHint.trim(),
  ].filter(Boolean).join(" ");
}

function formatDiagnosticValue(value: string): string {
  return JSON.stringify(value);
}

function formatDiagnosticArgs(args: readonly string[]): string {
  return JSON.stringify(args);
}

function getErrorCode(error: unknown): string | null {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

function getOpenFileDescriptorCount(): number | null {
  for (const fdDir of ["/proc/self/fd", "/dev/fd"]) {
    try {
      return readdirSync(fdDir).length;
    } catch {
      // try next platform-specific fd directory
    }
  }
  return null;
}
