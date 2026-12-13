import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { valueOrJsonText } from "autobyteus-ts/tools/tool-argument-json-text.js";
import { COMPUTER_LIMITS } from "../../computers/computer-settings.js";

export const CREATE_COMPUTER_TOOL_NAME = "create_computer";
export const RUN_IN_COMPUTER_TOOL_NAME = "run_in_computer";
export const DESTROY_COMPUTER_TOOL_NAME = "destroy_computer";
export const LIST_COMPUTERS_TOOL_NAME = "list_computers";

export const CREATE_COMPUTER_TOOL_DESCRIPTION = [
  "Create a computer: a Linux desktop with Chromium in its own container on this computer, with nothing of AutoByteus",
  "inside, no key and no login. Drive its browser from inside with run_in_computer; the user can watch and operate its",
  "screen in Studio's Computers tab (for a login you cannot do, tell the user, then check the page yourself afterwards).",
  "sharedFolders (optional): folders from the user's Shared folders list, each at /home/autobyteus/shared/<name> with the",
  "access the user gave it (read, or read, write): {name} names a listed folder, \"autobyteus-shared\" (the user's",
  "AutoByteus-Shared folder) or a folder directly inside AutoByteus-Shared; {path, name} is a folder inside a listed one.",
  "A folder outside the list is refused (COMPUTER_SHARED_FOLDER_NOT_LISTED): ask the user to add it in Settings →",
  "Extensions → Computer Engine → Shared folders.",
  "autobyteus (optional): {agentPackages: [absolute folders]} makes it a computer with AutoByteus: a node from this release,",
  "paired with this node as a peer, sending its model calls through this node, with these agent packages imported.",
  "Returns computerId, its workspaceFolder on this computer (mapped to /home/autobyteus/workspace inside, the working",
  "folder of its commands: put inputs there, read results and screenshots there, never following links), sharedFolders,",
  "and node: null, or for a computer with AutoByteus {peerName (node in delegate_task), runMemoryFolder (transcripts of",
  "the delegated runs), agents, teams (with their addresses)}.",
  `It is temporary: removed after ${COMPUTER_LIMITS.idleMinutes} minutes without use and when this node restarts;`,
  "afterwards its computerId gives COMPUTER_NOT_FOUND: create a new one. Destroy it with destroy_computer when you are",
  "done. The user's own computers (list_computers) need no create_computer: use them by name with run_in_computer.",
].join(" ");

export const RUN_IN_COMPUTER_TOOL_DESCRIPTION = [
  "Run one command inside a computer you may use, in /home/autobyteus/workspace: give computerId (yours, or any from",
  "list_computers) or computerName (a computer the user made, as list_computers names it), exactly one; a stopped one",
  "is started first. argv is the program and its arguments as a list",
  "(no shell; use [\"bash\", \"-lc\", \"…\"] for one). timeoutSeconds 1 to 600, default 60; at the limit the command is stopped.",
  "Returns exitCode (null when it timed out), timedOut, stdout, stderr (each capped at 64 KiB) and truncated.",
].join(" ");

export const DESTROY_COMPUTER_TOOL_DESCRIPTION = [
  "Remove a temporary computer you created: its container and, for a computer with AutoByteus, its pairing with this",
  "node. Its workspace (and run-memory) folders on this computer are kept. A computer the user made is never yours to",
  "remove (COMPUTER_NOT_YOURS).",
].join(" ");

export const LIST_COMPUTERS_TOOL_DESCRIPTION = [
  "List the computers you may use: your own temporary ones and the computers the user made (by their names).",
  "Returns computers: [{computerId, name (null for a temporary one), kind (plain | autobyteus), state (starting |",
  "running | stopped), temporary, folders}]. Use one with run_in_computer by computerId or computerName; never delete,",
  "rename or change a computer the user made.",
].join(" ");

/** An argument a computer tool refuses: a missing or wrong-typed field, or an unknown one. */
export class ComputerToolArgumentError extends Error {
  readonly code = "COMPUTER_ARGUMENT_INVALID";
}

export const buildCreateComputerSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "sharedFolders", type: ParameterType.ARRAY, required: false,
    arrayItemSchema: new ParameterSchema([
      new ParameterDefinition({ name: "name", type: ParameterType.STRING, required: true,
        description: "A listed folder's name, autobyteus-shared, or a folder's name inside AutoByteus-Shared; with path: its name in the computer." }),
      new ParameterDefinition({ name: "path", type: ParameterType.STRING, required: false,
        description: "Optional: the absolute path of a folder inside a listed folder." }),
    ]),
    description: "Folders from the user's Shared folders list, at /home/autobyteus/shared/<name>." }),
  new ParameterDefinition({ name: "autobyteus", type: ParameterType.OBJECT, required: false,
    objectSchema: new ParameterSchema([
      new ParameterDefinition({ name: "agentPackages", type: ParameterType.ARRAY, required: true, arrayItemSchema: ParameterType.STRING,
        description: "Absolute paths of agent package folders to copy into the computer and import (at least one)." }),
    ]),
    description: "Present: a computer with AutoByteus, paired with this node, with these agent packages imported." }),
]);

export const buildRunInComputerSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "computerId", type: ParameterType.STRING, required: false,
    description: "The computer's ID (from create_computer or list_computers); or give computerName." }),
  new ParameterDefinition({ name: "computerName", type: ParameterType.STRING, required: false,
    description: "The name of a computer the user made (from list_computers); or give computerId." }),
  new ParameterDefinition({ name: "argv", type: ParameterType.ARRAY, required: true, arrayItemSchema: ParameterType.STRING,
    description: "The program and its arguments." }),
  new ParameterDefinition({ name: "timeoutSeconds", type: ParameterType.INTEGER, required: false, minValue: 1, maxValue: 600,
    description: "Time limit in seconds (default 60); the command is stopped at it." }),
]);

export const buildDestroyComputerSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "computerId", type: ParameterType.STRING, required: true, description: "The computer, from create_computer." }),
]);

export const buildListComputersSchema = (): ParameterSchema => new ParameterSchema([]);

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
    || typeof (entry as Record<string, unknown>).name !== "string" || !((entry as Record<string, unknown>).name as string).trim()
    || !["undefined", "string"].includes(typeof (entry as Record<string, unknown>).path)
    || Object.keys(entry).some((key) => key !== "name" && key !== "path"))) {
    throw new ComputerToolArgumentError("sharedFolders must be a list of {name} or {path, name}.");
  }
  const autobyteusInput = valueOrJsonText(input.autobyteus, "object");
  const autobyteus = autobyteusInput === undefined || autobyteusInput === null
    ? null
    : Object.freeze({ agentPackages: stringList(objectOf(autobyteusInput, ["agentPackages"], "autobyteus").agentPackages, "autobyteus.agentPackages") });
  return Object.freeze({
    sharedFolders: (shared as Array<{ path?: string; name: string }>).map((entry) => (entry.path === undefined
      ? Object.freeze({ name: entry.name.trim() })
      : Object.freeze({ path: entry.path, name: entry.name.trim() }))),
    autobyteus,
  });
};

export const parseRunInComputerInput = (raw: unknown) => {
  const input = objectOf(raw, ["computerId", "computerName", "argv", "timeoutSeconds"]);
  if (input.timeoutSeconds !== undefined && !Number.isInteger(input.timeoutSeconds)) {
    throw new ComputerToolArgumentError("timeoutSeconds must be a whole number.");
  }
  if ((input.computerId === undefined) === (input.computerName === undefined)) {
    throw new ComputerToolArgumentError("Give exactly one of computerId and computerName.");
  }
  if (input.computerName !== undefined && (typeof input.computerName !== "string" || !input.computerName.trim())) {
    throw new ComputerToolArgumentError("computerName must be a non-empty string.");
  }
  return Object.freeze({
    selector: input.computerId !== undefined
      ? Object.freeze({ computerId: computerIdOf(input.computerId) })
      : Object.freeze({ computerName: (input.computerName as string).trim() }),
    argv: stringList(valueOrJsonText(input.argv, "array"), "argv"),
    timeoutSeconds: (input.timeoutSeconds as number | undefined) ?? null,
  });
};

export const parseDestroyComputerInput = (raw: unknown) => Object.freeze({ computerId: computerIdOf(objectOf(raw, ["computerId"]).computerId) });

export const parseListComputersInput = (raw: unknown) => {
  objectOf(raw ?? {}, []);
  return Object.freeze({});
};
