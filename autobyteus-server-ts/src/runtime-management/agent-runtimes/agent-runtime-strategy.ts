import { type RuntimeAccountEnvironment } from "../runtime-accounts/runtime-accounts.js";
import type { ReadDeadline } from "../read-deadline.js";
import type { AgentRuntimeKind, AgentRuntimeSignInRoute, NewestVersionReading } from "./agent-runtime-types.js";
import type { SignInReading } from "./agent-runtime-sign-in-reader.js";
import type { UsageLimitsReading } from "./usage-limits/usage-limits-reading.js";

/**
 * `deadline`: the end time of the read step a call belongs to (the available-agent-runtimes read); every command inside
 * the call shares it. Without it (the Agent Runtimes page, launch readiness) each command keeps its usual time-out.
 */
export type RuntimeReadOptions = Readonly<{ deadline?: ReadDeadline }>;

/** A runtime's shared client kept open for one read; released (awaited) when the read is done. */
export type RuntimeClientHold = Readonly<{ release(): Promise<void> }>;

/**
 * What one runtime's commands and sources are. Stateless; the status service and the sign-in
 * reader select one by `runtimeKind`. `executable` is always what `resolveExecutable()` returned,
 * i.e. the same command AutoByteus runs agents with.
 */
export interface AgentRuntimeStrategy {
  readonly runtimeKind: AgentRuntimeKind;
  readonly signInRoute: AgentRuntimeSignInRoute;
  /** The vendor's official install page (DEC-004). */
  readonly installInstructionsUrl: string;
  /** The runtime's existing command resolver, unchanged (UD-007). */
  resolveExecutable(): string;
  /** The installed full version (`x.y.z` and any prerelease), read fresh; null when the runtime cannot be run (not installed). */
  readVersion(executable: string, options?: RuntimeReadOptions): Promise<string | null>;
  /** Throws if the vendor's own newest version is unreadable, not if another channel is unavailable. */
  readLatestVersion(executable: string): Promise<NewestVersionReading>;
  /** The runtime's own sign-in report; never reads credentials. */
  readSignIn(executable: string, cwd: string, options: RuntimeReadOptions & { account: RuntimeAccountEnvironment }): Promise<SignInReading>;
  /**
   * The runtime's own usage limits, read with 0 tokens, within the deadline. Throws when they cannot be read (an
   * unusable answer: `UsageLimitsUnreadableError`; the deadline: `DeadlineExceededError`); the caller words it.
   * Which models each limit covers and whether it is exhausted follow the runtime's own rules.
   */
  readUsageLimits(executable: string, cwd: string, options: Readonly<{ deadline: ReadDeadline; account: RuntimeAccountEnvironment }>): Promise<UsageLimitsReading>;
  /**
   * Keeps the runtime's shared client for `cwd` open across one read's steps, so they start it once and no step meets
   * another's close. Only runtimes with a shared client implement it (Codex).
   */
  holdClient?(cwd: string, account: RuntimeAccountEnvironment): RuntimeClientHold;
  /** The vendor's own update command (DEC-001). */
  updateArgv(executable: string): readonly string[];
  signOutArgv?(executable: string): readonly string[];
  /** The vendor's own login. The Applications route does not determine terminal support. */
  signInArgv?(executable: string): readonly string[];
}
