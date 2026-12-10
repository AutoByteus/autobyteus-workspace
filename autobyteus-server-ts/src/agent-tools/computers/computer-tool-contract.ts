import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { valueOrJsonText } from "autobyteus-ts/tools/tool-argument-json-text.js";
import { COMPUTER_LIMITS } from "../../computers/computer-settings.js";

export const CREATE_COMPUTER_TOOL_NAME = "create_computer";
export const RUN_IN_COMPUTER_TOOL_NAME = "run_in_computer";
export const DESTROY_COMPUTER_TOOL_NAME = "destroy_computer";

export const CREATE_COMPUTER_TOOL_DESCRIPTION = [
  "Create a computer: a Linux desktop with Chromium in its own container on this computer, with nothing of AutoByteus",
  "inside, no key and no login. Drive its browser from inside with run_in_computer; the user can watch and operate its",
  "screen in Studio's Computers tab (for a login you cannot do, tell the user, then check the page yourself afterwards).",
  "sharedFolders (optional): [{path, name}] folders on this computer it reads (read-only) at /home/autobyteus/shared/<name>.",
  "autobyteus (optional): {agentPackages: [absolute folders]} makes it a computer with AutoByteus: a node from this release,",
  "paired with this node as a peer, sending its model calls through this node, with these agent packages imported.",
  "Returns computerId, its workspaceFolder on this computer (mapped to /home/autobyteus/workspace inside, the working",
  "folder of its commands: put inputs there, read results and screenshots there, never following links), sharedFolders,",
  "and node: null, or for a computer with AutoByteus {peerName (node in delegate_task), runMemoryFolder (transcripts of",
  "the delegated runs), agents, teams (with their addresses)}.",
  `It is removed after ${COMPUTER_LIMITS.idleMinutes} minutes without use and when this node restarts; afterwards`,
  "its computerId gives COMPUTER_NOT_FOUND: create a new one. Destroy it with destroy_computer when you are done.",
].join(" ");

export const RUN_IN_COMPUTER_TOOL_DESCRIPTION = [
  "Run one command inside your computer, in /home/autobyteus/workspace: argv is the program and its arguments as a list",
  "(no shell; use [\"bash\", \"-lc\", \"…\"] for one). timeoutSeconds 1 to 600, default 60; at the limit the command is stopped.",
  "Returns exitCode (null when it timed out), timedOut, stdout, stderr (each capped at 64 KiB) and truncated.",
].join(" ");

export const DESTROY_COMPUTER_TOOL_DESCRIPTION = [
  "Remove your computer: its container and, for a computer with AutoByteus, its pairing with this node.",
  "Its workspace (and run-memory) folders on this computer are kept.",
].join(" ");

/** An argument a computer tool refuses: a missing or wrong-typed field, or an unknown one. */
export class ComputerToolArgumentError extends Error {
  readonly code = "COMPUTER_ARGUMENT_INVALID";
}

export const buildCreateComputerSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "sharedFolders", type: ParameterType.ARRAY, required: false,
    arrayItemSchema: new ParameterSchema([
      new ParameterDefinition({ name: "path", type: ParameterType.STRING, required: true, description: "Absolute path of a folder on this computer." }),
      new ParameterDefinition({ name: "name", type: ParameterType.STRING, required: true, description: "Its name in the computer: lower-case letters, digits, '-'." }),
    ]),
    description: "Folders the computer may read, read-only, at /home/autobyteus/shared/<name>." }),
  new ParameterDefinition({ name: "autobyteus", type: ParameterType.OBJECT, required: false,
    objectSchema: new ParameterSchema([
      new ParameterDefinition({ name: "agentPackages", type: ParameterType.ARRAY, required: true, arrayItemSchema: ParameterType.STRING,
        description: "Absolute paths of agent package folders to copy into the computer and import (at least one)." }),
    ]),
    description: "Present: a computer with AutoByteus, paired with this node, with these agent packages imported." }),
]);

export const buildRunInComputerSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "computerId", type: ParameterType.STRING, required: true, description: "The computer, from create_computer." }),
  new ParameterDefinition({ name: "argv", type: ParameterType.ARRAY, required: true, arrayItemSchema: ParameterType.STRING,
    description: "The program and its arguments." }),
  new ParameterDefinition({ name: "timeoutSeconds", type: ParameterType.INTEGER, required: false, minValue: 1, maxValue: 600,
    description: "Time limit in seconds (default 60); the command is stopped at it." }),
]);

export const buildDestroyComputerSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "computerId", type: ParameterType.STRING, required: true, description: "The computer, from create_computer." }),
]);

const objectOf = (raw: unknown, allowed: readonly string[], label = "Arguments"): Record<string, unknown> => {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new ComputerToolArgumentError(`${label} must be an object.`);
  const input = raw as Record<string, unknown>;
  const unknown = Object.keys(input).find((key) => !allowed.includes(key));
  if (unknown) throw new ComputerToolArgumentError(`Unsupported argument '${unknown}'.`);
  return input;
};
const stringList = (value: unknown, name: string): string[] => {
  if (!Array.isArray(value) || value.length === 0 || value.some((entry) => typeof entry !== "string" || !entry.trim())) {
    throw new ComputerToolArgumentError(`${name} must be a non-empty list of strings.`);
  }
  return value.map((entry) => (entry as string).trim());
};
const computerIdOf = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim()) throw new ComputerToolArgumentError("computerId must be a non-empty string.");
  return value.trim();
};

export const parseCreateComputerInput = (raw: unknown) => {
  const input = objectOf(raw, ["sharedFolders", "autobyteus"]);
  // A list or object the model wrote as JSON text is the list or object it spells (autobyteus-88).
  const shared = input.sharedFolders === undefined ? [] : valueOrJsonText(input.sharedFolders, "array");
  if (!Array.isArray(shared) || shared.some((entry) => !entry || typeof entry !== "object"
    || typeof (entry as Record<string, unknown>).path !== "string" || typeof (entry as Record<string, unknown>).name !== "string")) {
    throw new ComputerToolArgumentError("sharedFolders must be a list of {path, name}.");
  }
  const autobyteusInput = valueOrJsonText(input.autobyteus, "object");
  const autobyteus = autobyteusInput === undefined || autobyteusInput === null
    ? null
    : Object.freeze({ agentPackages: stringList(objectOf(autobyteusInput, ["agentPackages"], "autobyteus").agentPackages, "autobyteus.agentPackages") });
  return Object.freeze({
    sharedFolders: (shared as Array<{ path: string; name: string }>).map((entry) => Object.freeze({ path: entry.path, name: entry.name })),
    autobyteus,
  });
};

export const parseRunInComputerInput = (raw: unknown) => {
  const input = objectOf(raw, ["computerId", "argv", "timeoutSeconds"]);
  if (input.timeoutSeconds !== undefined && !Number.isInteger(input.timeoutSeconds)) {
    throw new ComputerToolArgumentError("timeoutSeconds must be a whole number.");
  }
  return Object.freeze({
    computerId: computerIdOf(input.computerId),
    argv: stringList(valueOrJsonText(input.argv, "array"), "argv"),
    timeoutSeconds: (input.timeoutSeconds as number | undefined) ?? null,
  });
};

export const parseDestroyComputerInput = (raw: unknown) => Object.freeze({ computerId: computerIdOf(objectOf(raw, ["computerId"]).computerId) });
