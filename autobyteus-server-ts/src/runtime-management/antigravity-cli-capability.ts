import { spawn } from "node:child_process";
import { commandBound, deadlineCause, type CommandBound, type ReadDeadline } from "./read-deadline.js";
import { armProbeTimeBound } from "./probe-time-bound.js";
import { processNodeRelayAccess } from "../credential-proxy/provider-relays/provider-relay-process-access.js";
import { agyRelayLaunch } from "./antigravity-relay-launch.js";
import { compareRuntimeVersions, extractRuntimeVersion } from "./agent-runtimes/runtime-version.js";

const COMMAND = process.env.ANTIGRAVITY_CLI_COMMAND?.trim() || "agy";
const REQUIRED_FLAGS = ["--agent", "--new-project", "--add-dir", "--conversation", "--input-format", "--output-format", "--dangerously-skip-permissions"];
// Room for a busy computer (e06-delegation-wait-margin): starting the CLI can take seconds under load. A caller's step
// deadline still cuts a step shorter (`commandBound`).
const SHORT_PROBE_TIMEOUT_MS = 10_000;
const MODELS_TIMEOUT_MS = 30_000;
const SHORT_OUTPUT_LIMIT = 64 * 1024;
const MODELS_OUTPUT_LIMIT = 1024 * 1024;

export type AgyDiscoveryDiagnosticCode =
  | "AGY_CLI_UNAVAILABLE"
  | "AGY_CLI_UNSUPPORTED"
  | "AGY_SIGN_IN_REQUIRED"
  | "AGY_MODEL_DISCOVERY_TIMEOUT"
  | "AGY_MODEL_DISCOVERY_FAILED"
  | "AGY_MODEL_CATALOG_INVALID";

export type AgyDiscoveryDiagnostic = Readonly<{ code: AgyDiscoveryDiagnosticCode; message: string }>;

const DIAGNOSTICS: Readonly<Record<AgyDiscoveryDiagnosticCode, AgyDiscoveryDiagnostic>> = Object.freeze({
  AGY_CLI_UNAVAILABLE: { code: "AGY_CLI_UNAVAILABLE", message: "Antigravity CLI is not installed or not on this node's PATH. Install it, or set ANTIGRAVITY_CLI_COMMAND, then try again." },
  AGY_CLI_UNSUPPORTED: { code: "AGY_CLI_UNSUPPORTED", message: "Antigravity CLI is too old for AutoByteus (required options are missing). Run `agy update`, then try again." },
  AGY_SIGN_IN_REQUIRED: { code: "AGY_SIGN_IN_REQUIRED", message: "Not signed in on this node. Run `agy` to sign in." },
  AGY_MODEL_DISCOVERY_TIMEOUT: { code: "AGY_MODEL_DISCOVERY_TIMEOUT", message: "Antigravity model discovery timed out; check the CLI and retry." },
  AGY_MODEL_DISCOVERY_FAILED: { code: "AGY_MODEL_DISCOVERY_FAILED", message: "Antigravity model discovery failed; check authentication or network and retry." },
  AGY_MODEL_CATALOG_INVALID: { code: "AGY_MODEL_CATALOG_INVALID", message: "Antigravity CLI returned an invalid or empty model catalog; check authentication and network and retry." },
});

export class AgyDiscoveryError extends Error {
  readonly diagnostic: AgyDiscoveryDiagnostic;
  /** `cause`: a `DeadlineExceededError` when a read step's deadline ended the command. */
  constructor(code: AgyDiscoveryDiagnosticCode, options?: { cause: Error }) {
    const diagnostic = DIAGNOSTICS[code];
    super(diagnostic.message, options);
    this.name = "AgyDiscoveryError";
    this.diagnostic = diagnostic;
  }
}

export const toAgyDiscoveryDiagnostic = (error: unknown): AgyDiscoveryDiagnostic =>
  error instanceof AgyDiscoveryError ? error.diagnostic : DIAGNOSTICS.AGY_MODEL_DISCOVERY_FAILED;

export const antigravityCommand = (): string => COMMAND;

type CommandOutput = Readonly<{ stdout: string; stderr: string }>;

/**
 * Known `agy` sign-in phrasings, e.g. 1.3.3 `agy models`: "Please sign in to view available models. Launch the CLI without
 * arguments to sign in."; 1.5.23 refusing a run start signed out (SD-B5): "authentication failed or timed out".
 * The one matcher for `agy models` output and for a refused run start. Unrecognised wording keeps the caller's generic
 * failure.
 */
const AGY_SIGN_IN_PATTERN =
  /\b(?:please (?:sign|log) ?in|not (?:signed|logged) ?in(?:to)?|(?:sign|log)[- ]?in required|authentication (?:required|failed))\b/i;

export const isAgySignInRefusal = (text: string): boolean => AGY_SIGN_IN_PATTERN.test(text);

/**
 * Child I/O is bounded and nonblocking; provider output never becomes a user-facing error.
 * A failed command's bounded output only selects a fixed diagnostic code.
 */
const runCommand = (
  args: readonly string[], bound: CommandBound, outputLimit: number, env?: NodeJS.ProcessEnv,
): Promise<CommandOutput> =>
  new Promise((resolve, reject) => {
    const timedOut = () => new AgyDiscoveryError("AGY_MODEL_DISCOVERY_TIMEOUT", deadlineCause(bound));
    // The step's deadline has passed: nothing starts.
    if (bound.timeoutMs <= 0) { reject(timedOut()); return; }
    let child: ReturnType<typeof spawn>;
    try { child = spawn(COMMAND, [...args], { env, shell: false, stdio: ["ignore", "pipe", "pipe"] }); }
    catch { reject(new AgyDiscoveryError("AGY_MODEL_DISCOVERY_FAILED")); return; }
    let stdout = Buffer.alloc(0);
    let stderr = Buffer.alloc(0);
    let settled = false;
    const finish = (output?: CommandOutput, error?: AgyDiscoveryError) => {
      if (settled) return;
      settled = true;
      disarm();
      if (error) {
        child.kill("SIGKILL");
        reject(error);
      } else resolve(output!);
    };
    // A child that has already exited when the bound fires finishes with its real result (FU-008).
    const disarm = armProbeTimeBound({
      child, bound, runtime: "antigravity", command: [COMMAND, ...args].join(" "), onTimedOut: () => finish(undefined, timedOut()),
    });
    child.stdout!.on("data", (chunk: Buffer) => {
      if (settled) return;
      if (stdout.length + chunk.length > outputLimit) return finish(undefined, new AgyDiscoveryError("AGY_MODEL_DISCOVERY_FAILED"));
      stdout = Buffer.concat([stdout, chunk]);
    });
    child.stderr!.on("data", (chunk: Buffer) => {
      if (settled) return;
      if (stderr.length + chunk.length > outputLimit) return finish(undefined, new AgyDiscoveryError("AGY_MODEL_DISCOVERY_FAILED"));
      stderr = Buffer.concat([stderr, chunk]);
    });
    child.once("error", (error: NodeJS.ErrnoException) => finish(undefined,
      new AgyDiscoveryError(error.code === "ENOENT" ? "AGY_CLI_UNAVAILABLE" : "AGY_MODEL_DISCOVERY_FAILED")));
    child.once("close", (code) => {
      const output = { stdout: stdout.toString("utf8"), stderr: stderr.toString("utf8") };
      if (code === 0) return finish(output);
      finish(undefined, new AgyDiscoveryError(isAgySignInRefusal(output.stdout + "\n" + output.stderr)
        ? "AGY_SIGN_IN_REQUIRED" : "AGY_MODEL_DISCOVERY_FAILED"));
    });
  });

/**
 * `agy --help` (required options), then `agy models`. `deadline`: the end time of the whole read step; both commands
 * share it (each gets its usual bound cut to the time left). Without it, the usual bounds. The list is the one of the
 * account the runs use: `agy`'s own sign-in, or an API key through the relay (which needs no sign-in).
 */
export const listAntigravityModels = async (
  options: Readonly<{ deadline?: ReadDeadline; account: { build(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv } }>,
): Promise<{ id: string; name: string }[]> => {
  const help = await runCommand(["--help"], commandBound(options.deadline, SHORT_PROBE_TIMEOUT_MS), SHORT_OUTPUT_LIMIT);
  if (REQUIRED_FLAGS.some((flag) => !(help.stdout + help.stderr).includes(flag)))
    throw new AgyDiscoveryError("AGY_CLI_UNSUPPORTED");
  const relay = processNodeRelayAccess("gemini", "antigravity_cli");
  const launch = relay ? agyRelayLaunch(process.env, relay) : null;
  const result = await runCommand([...(launch?.args ?? []), "models"],
    commandBound(options.deadline, MODELS_TIMEOUT_MS), MODELS_OUTPUT_LIMIT, launch?.env ?? options.account.build(process.env));
  const models = result.stdout.split(/\r?\n/).map((line) => {
    const [id, name] = line.split("\t", 2);
    return id && /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(id) && name ? { id, name } : null;
  }).filter((model): model is { id: string; name: string } => model !== null);
  if (models.length === 0) throw new AgyDiscoveryError("AGY_MODEL_CATALOG_INVALID");
  return models;
};

/** First AGY CLI version proven to stream one `checkpoint` DONE step per automatic compaction. */
export const AGY_COMPACTION_DETECTION_MIN_VERSION = "1.2.16";

/** Whether the CLI's version text names a version at or above the minimum (SemVer precedence); no version: no. */
export const isAgyCompactionDetectionSupported = (version: string | null): boolean => {
  const actual = extractRuntimeVersion(version);
  return actual !== null && compareRuntimeVersions(actual, AGY_COMPACTION_DETECTION_MIN_VERSION) >= 0;
};

let cachedVersion: string | null = null;

/**
 * `agy --version` (bounded). A read version is cached for the server process; a failed read
 * returns null without caching, so the next run probes again. Never throws.
 */
export const readAntigravityCliVersion = async (): Promise<string | null> => {
  if (cachedVersion) return cachedVersion;
  try {
    const output = await runCommand(["--version"], commandBound(undefined, SHORT_PROBE_TIMEOUT_MS), SHORT_OUTPUT_LIMIT);
    cachedVersion = output.stdout.trim() || null;
  } catch {
    return null;
  }
  return cachedVersion;
};
