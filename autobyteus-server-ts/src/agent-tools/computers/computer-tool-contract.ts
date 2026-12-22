import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { valueOrJsonText } from "autobyteus-ts/tools/tool-argument-json-text.js";
import type { CreateComputerInput } from "../../computers/computer-calls.js";
import { COMPUTER_LIMITS } from "../../computers/computer-settings.js";

export const CREATE_COMPUTER_TOOL_NAME = "create_computer";
export const RUN_IN_COMPUTER_TOOL_NAME = "run_in_computer";
export const STOP_COMPUTER_TOOL_NAME = "stop_computer";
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
  "name (optional): a computer that stays, for work to come back to or when the user asks for one: a plain computer in the",
  "user's list under this name, with its files and logins kept when it stops. Later, any of the user's agents uses it by",
  `name. Only the user deletes it, and at most ${COMPUTER_LIMITS.maxKept} can stay: at the limit use one of them, or ask the user to delete one.`,
  "sharedFolders are then whole listed folders ({name}, never path).",
  "Returns computerId, its workspaceFolder on this computer (mapped to /home/autobyteus/workspace inside, the working",
  "folder of its commands: put inputs there, read results and screenshots there, never following links), sharedFolders,",
  "and node: null, or for a computer with AutoByteus {peerName (node in delegate_task), runMemoryFolder (transcripts of",
  "the delegated runs), agents, teams (with their addresses)}.",
  `Without a name it is temporary: removed after ${COMPUTER_LIMITS.idleMinutes} minutes without use and when this node restarts;`,
  "afterwards its computerId gives COMPUTER_NOT_FOUND: create a new one. Destroy it with destroy_computer when you are",
  "done. Before you create one with a name, look in list_computers: the user may already have it.",
  "The user's own computers (list_computers) need no create_computer: use them by name with run_in_computer.",
].join(" ");

export const RUN_IN_COMPUTER_TOOL_DESCRIPTION = [
  "Run one command inside a computer you may use, in /home/autobyteus/workspace: give computerId (yours, or any from",
  "list_computers) or computerName (one of the user's computers, as list_computers names it), exactly one; a stopped one",
  "is started first. argv is the program and its arguments as a list",
  "(no shell; use [\"bash\", \"-lc\", \"…\"] for one). timeoutSeconds 1 to 600, default 60; at the limit the command is stopped.",
  "Returns exitCode (null when it timed out), timedOut, stdout, stderr (each capped at 64 KiB) and truncated.",
].join(" ");

export const STOP_COMPUTER_TOOL_DESCRIPTION = [
  "Stop a computer that stays (one with a name in list_computers) when you are done: its files, logins and settings are",
  "kept, and run_in_computer starts it again. Programs still running in it end. Give computerId or computerName, exactly",
  "one. Refused (COMPUTER_IN_USE) while it starts or a command runs in it. Do not stop it while the user works on its",
  "screen or a run you delegated to it is still working. A temporary computer is not stopped: destroy it. Returns the",
  "computer as list_computers shows it.",
].join(" ");

export const DESTROY_COMPUTER_TOOL_DESCRIPTION = [
  "Remove a temporary computer you created: its container and, for a computer with AutoByteus, its pairing with this",
  "node. Its workspace (and run-memory) folders on this computer are kept. One of the user's computers is never yours to",
  "remove (COMPUTER_NOT_YOURS).",
].join(" ");

export const LIST_COMPUTERS_TOOL_DESCRIPTION = [
  "List the computers you may use: your own temporary ones and the user's computers (by their names), whoever created",
  "them. Returns computers: [{computerId, name (null for a temporary one), kind (plain | autobyteus), state (starting |",
  "running | stopped), temporary, folders}]. Use one with run_in_computer by computerId or computerName; of the user's",
  "computers, never delete, rename or change one.",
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
  new ParameterDefinition({ name: "name", type: ParameterType.STRING, required: false,
    description: "Present: a computer that stays, in the user's list under this name (a plain one, without autobyteus)." }),
]);

const selectorParameters = (): ParameterDefinition[] => [
  new ParameterDefinition({ name: "computerId", type: ParameterType.STRING, required: false,
    description: "The computer's ID (from create_computer or list_computers); or give computerName." }),
  new ParameterDefinition({ name: "computerName", type: ParameterType.STRING, required: false,
    description: "The name of one of the user's computers (from list_computers); or give computerId." }),
];

export const buildRunInComputerSchema = (): ParameterSchema => new ParameterSchema([
  ...selectorParameters(),
  new ParameterDefinition({ name: "argv", type: ParameterType.ARRAY, required: true, arrayItemSchema: ParameterType.STRING,
    description: "The program and its arguments." }),
  new ParameterDefinition({ name: "timeoutSeconds", type: ParameterType.INTEGER, required: false, minValue: 1, maxValue: 600,
    description: "Time limit in seconds (default 60); the command is stopped at it." }),
]);

export const buildStopComputerSchema = (): ParameterSchema => new ParameterSchema(selectorParameters());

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

/** Which computer `run_in_computer` and `stop_computer` mean: exactly one of its ID and the user's name for it. */
const selectorOf = (input: Record<string, unknown>) => {
  if ((input.computerId === undefined) === (input.computerName === undefined)) {
    throw new ComputerToolArgumentError("Give exactly one of computerId and computerName.");
  }
  if (input.computerName !== undefined && (typeof input.computerName !== "string" || !input.computerName.trim())) {
    throw new ComputerToolArgumentError("computerName must be a non-empty string.");
  }
  return input.computerId !== undefined
    ? Object.freeze({ computerId: computerIdOf(input.computerId) })
    : Object.freeze({ computerName: (input.computerName as string).trim() });
};

export const parseCreateComputerInput = (raw: unknown): CreateComputerInput => {
  const input = objectOf(raw, ["sharedFolders", "autobyteus", "name"]);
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
  const sharedFolders = (shared as Array<{ path?: string; name: string }>).map((entry) => (entry.path === undefined
    ? Object.freeze({ name: entry.name.trim() })
    : Object.freeze({ path: entry.path, name: entry.name.trim() })));
  const name = input.name ?? null;
  if (name === null) return Object.freeze({ name, sharedFolders, autobyteus });
  if (typeof name !== "string" || !name.trim()) throw new ComputerToolArgumentError("name must be a non-empty string.");
  if (autobyteus) {
    throw new ComputerToolArgumentError("A computer with a name is a plain one: leave out autobyteus, or leave out name for a "
      + "temporary computer with AutoByteus.");
  }
  return Object.freeze({ name: name.trim(), sharedFolders, autobyteus: null });
};

export const parseRunInComputerInput = (raw: unknown) => {
  const input = objectOf(raw, ["computerId", "computerName", "argv", "timeoutSeconds"]);
  if (input.timeoutSeconds !== undefined && !Number.isInteger(input.timeoutSeconds)) {
    throw new ComputerToolArgumentError("timeoutSeconds must be a whole number.");
  }
  return Object.freeze({
    selector: selectorOf(input),
    argv: stringList(valueOrJsonText(input.argv, "array"), "argv"),
    timeoutSeconds: (input.timeoutSeconds as number | undefined) ?? null,
  });
};

export const parseStopComputerInput = (raw: unknown) => Object.freeze({ selector: selectorOf(objectOf(raw, ["computerId", "computerName"])) });

export const parseDestroyComputerInput = (raw: unknown) => Object.freeze({ computerId: computerIdOf(objectOf(raw, ["computerId"]).computerId) });

export const parseListComputersInput = (raw: unknown) => {
  objectOf(raw ?? {}, []);
  return Object.freeze({});
};
