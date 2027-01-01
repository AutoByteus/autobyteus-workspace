/**
 * What a call for an evaluation instance takes and answers, its refusals and its limits (autobyteus-927). An evaluation
 * instance is a second, temporary process of this node's server with an empty data folder, for testing agents.
 */

export const EVALUATION_INSTANCE_LIMITS = Object.freeze({
  /** Instances on a node at once. */
  atOnce: 6,
  /** An instance in which nothing was written for this long is removed. */
  idleMs: 60 * 60_000,
  /** The whole start: an agent on some runtimes gives up a tool call after 60 s. */
  startMs: 50_000,
  /** How long an instance has to stop by itself before it is ended by force. */
  stopMs: 20_000,
  /** How long reading all keys of this node may take; they may come from another node. */
  keyReadMs: 10_000,
  /** How long the instance may take to answer for one key or custom provider. */
  keyAnswerMs: 20_000,
  /** How often forgotten instances are looked for. */
  sweepMs: 60_000,
  /** How long a closing app waits for its instances; less than the server's own 10 s to clean up. */
  closeMs: 7_000,
});

export type EvaluationInstanceLimits = Readonly<Record<keyof typeof EVALUATION_INSTANCE_LIMITS, number>>;

type EvaluationInstanceRefusalCode =
  | "EVALUATION_INSTANCE_UNAVAILABLE"
  | "EVALUATION_INSTANCE_LIMIT_REACHED"
  | "EVALUATION_INSTANCE_PACKAGE_INVALID"
  | "EVALUATION_INSTANCE_START_FAILED"
  | "EVALUATION_INSTANCE_NOT_FOUND";

/** A refused call: the message is what the agent reads. */
export class EvaluationInstanceRefusal extends Error {
  constructor(readonly code: EvaluationInstanceRefusalCode, message: string) { super(message); }
}

/** An agent, team or Agent Org the packages brought, with the ID that starts a run of it. */
export type LoadedDefinition = Readonly<{ id: string; name: string; loadIssue?: string }>;

/** A key in use, or a custom provider, that the instance does not have, and why. Never the key. */
export type KeyNotCopied = Readonly<{ key: string; reason: string }>;

export type StartedEvaluationInstance = Readonly<{
  instanceId: string;
  address: string;
  /** This answer as a file of the instance, for this user only, so that a script can be given it. */
  answerFile: string;
  /** The app's release; missing for a server run from source. */
  appVersion?: string;
  /** The package folders in use, as absolute paths. */
  agentPackages: readonly string[];
  /** A file holding the credential of the instance's API, never the credential itself. */
  credentialFile: string;
  /** A program file that runs a JavaScript file with this node's own program. */
  nodeJsProgram: string;
  /** The instance's run records. */
  memoryFolder: string;
  /** A folder inside the instance for the projects the tested agent works on. */
  workFolder: string;
  /** Present only when the instance has no sandbox: why. */
  withoutSandbox?: string;
  agents: readonly LoadedDefinition[];
  teams: readonly LoadedDefinition[];
  orgs: readonly LoadedDefinition[];
  /** Present only when there is one. */
  keysNotCopied?: readonly KeyNotCopied[];
}>;
