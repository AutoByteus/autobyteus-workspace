import type { ChosenLaunchRequest, RuntimeChoice } from "../../agent-collaboration/runtime-choice/runtime-choice.js";
import type { DelegatingRunRef } from "../../run-history/store/agent-run-metadata-types.js";
import { parseDelegatingRunRef } from "../../run-history/store/delegated-from-schema.js";
import {
  isoTimestamp,
  nullableString,
  objectRecord,
  requiredString,
} from "../../run-history/store/run-execution-tree-shared-record-schemas.js";
import type {
  AgentProjectionRequest,
  AvailableAgentRuntimesRequest,
  DeliverRemoteMessageRequest,
  DeliverRunMessageRequest,
  DelegatedRunStateRequest,
  ExtensionMessageRequest,
  ExtensionStreamRequest,
  OwnerCommandRequest,
  PeerRunMembersRequest,
  ReceivedFilePieceRequest,
  ReceivedFilesStatusRequest,
  RemoteEnvelope,
  RunObservationOpening,
  RunSummariesRequest,
  StartDelegatedRunRequest,
} from "../domain/remote-requests.js";
import { EXTENSION_MESSAGE_MAX_BYTES } from "../domain/remote-requests.js";
import type { RemoteOwnerCommand } from "../../agent-collaboration/execution/remote/remote-run-channel.js";
import {
  SHA256_HEX_PATTERN,
  TRANSFERRED_FILE_PIECE_MAX_BYTES,
  type SentFile,
  type SharedFileQuestion,
} from "../../agent-collaboration/execution/remote/transferred-files.js";

/** A request body that does not have the shape of its kind: the gateway answers 400. */
export class MalformedRequestError extends Error {}

const field = <T>(read: () => T): T => {
  try { return read(); } catch (error) { throw new MalformedRequestError(error instanceof Error ? error.message : String(error)); }
};
const runRefOf = (value: unknown, label: string): DelegatingRunRef => field(() => parseDelegatingRunRef(value, label));
const runRef = (value: unknown, label: string) => ({ agentRunId: field(() => requiredString(objectRecord(value, label).agentRunId, `${label}.agentRunId`)) });
/** A message's sender: its run ID, and its address in its own run, a string or null (autobyteus-565). */
const senderRef = (value: unknown) => {
  const sender = field(() => objectRecord(value, "sender"));
  return { ...runRef(sender, "sender"), address: field(() => nullableString(sender.address, "sender.address")) };
};

const parseEnvelope = (body: Record<string, unknown>): RemoteEnvelope => ({
  fromNodeId: field(() => requiredString(body.fromNodeId, "fromNodeId")),
  toNodeId: field(() => requiredString(body.toNodeId, "toNodeId")),
});

export const parseEnvelopeRequest = (value: unknown): RemoteEnvelope => parseEnvelope(field(() => objectRecord(value, "request")));

const sha256Of = (value: unknown, label: string): string => {
  if (typeof value !== "string" || !SHA256_HEX_PATTERN.test(value)) throw new MalformedRequestError(`${label} must be 64 lowercase hex characters.`);
  return value;
};
const sizeOf = (value: unknown, label: string): number => {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new MalformedRequestError(`${label} must be a non-negative integer.`);
  return value;
};
/** autobyteus-834: a file in a shared folder: the share and the file's path in it (checked against the share later). */
const sharedPartsOf = (file: Record<string, unknown>, label: string) => {
  const folder = field(() => objectRecord(file.sharedFolder, `${label}.sharedFolder`));
  return {
    sharedFolder: { nodeId: field(() => requiredString(folder.nodeId, `${label}.sharedFolder.nodeId`)),
      name: field(() => requiredString(folder.name, `${label}.sharedFolder.name`)) },
    path: field(() => requiredString(file.path, `${label}.path`)),
  };
};
/** autobyteus-587: the reference files a message or work packet names: `{sha256, size, name}`, or a shared one. */
const filesOf = (value: unknown): readonly SentFile[] => {
  if (!Array.isArray(value)) throw new MalformedRequestError("files must be an array.");
  return value.map((entry, index) => {
    const label = `files[${index}]`;
    const file = field(() => objectRecord(entry, label));
    const name = field(() => requiredString(file.name, `${label}.name`));
    if (file.sharedFolder !== undefined) return { ...sharedPartsOf(file, label), name };
    return { sha256: sha256Of(file.sha256, `${label}.sha256`), size: sizeOf(file.size, `${label}.size`), name };
  });
};
const sharedQuestionsOf = (value: unknown): readonly SharedFileQuestion[] => {
  if (!Array.isArray(value)) throw new MalformedRequestError("sharedFiles must be an array.");
  return value.map((entry, index) => {
    const label = `sharedFiles[${index}]`;
    const file = field(() => objectRecord(entry, label));
    return { ...sharedPartsOf(file, label), size: sizeOf(file.size, `${label}.size`) };
  });
};

export const parseReceivedFilesStatusRequest = (value: unknown): ReceivedFilesStatusRequest => {
  const body = field(() => objectRecord(value, "request"));
  if (!Array.isArray(body.files)) throw new MalformedRequestError("files must be an array.");
  return { ...parseEnvelope(body), sharedFiles: sharedQuestionsOf(body.sharedFiles), files: body.files.map((entry, index) => {
    const file = field(() => objectRecord(entry, `files[${index}]`));
    return { sha256: sha256Of(file.sha256, `files[${index}].sha256`), size: sizeOf(file.size, `files[${index}].size`) };
  }) };
};

/** A piece as the route hands it over: the envelope, the file and the offset from the signed query, the bytes from the body. */
export const parseReceivedFilePieceRequest = (value: unknown): ReceivedFilePieceRequest => {
  const piece = field(() => objectRecord(value, "request"));
  const number = (raw: unknown, label: string) => sizeOf(typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : raw, label);
  if (!Buffer.isBuffer(piece.bytes)) throw new MalformedRequestError("A piece must be sent as application/octet-stream.");
  if (piece.bytes.byteLength > TRANSFERRED_FILE_PIECE_MAX_BYTES) throw new MalformedRequestError("A piece is at most 8 MiB.");
  return { ...parseEnvelope(piece), sha256: sha256Of(piece.sha256, "sha256"), offset: number(piece.offset, "offset"),
    size: number(piece.size, "size"), bytes: piece.bytes };
};

export const parseStartRequest = (value: unknown): StartDelegatedRunRequest => {
  const body = field(() => objectRecord(value, "request"));
  return {
    ...parseEnvelope(body),
    address: field(() => requiredString(body.address, "address")),
    delegator: runRef(body.delegator, "delegator"),
    delegatingRun: runRefOf(body.delegatingRun, "delegatingRun"),
    task: parseStartTask(body.task),
    ...(body.answerWithinMs === undefined ? {} : { answerWithinMs: sizeOf(body.answerWithinMs, "answerWithinMs") }),
    ...(body.launches === undefined || body.launches === null ? {} : { launches: parseLaunches(body.launches) }),
  };
};

/** autobyteus-771 DEC-017: the envelope and an optional runtime ID. */
export const parseAvailableAgentRuntimesRequest = (value: unknown): AvailableAgentRuntimesRequest => {
  const body = field(() => objectRecord(value, "request"));
  if (body.runtime !== undefined && (typeof body.runtime !== "string" || !body.runtime.trim())) throw new MalformedRequestError("runtime must be a runtime ID.");
  return { ...parseEnvelope(body), ...(typeof body.runtime === "string" ? { runtime: body.runtime.trim() } : {}) };
};

/** autobyteus-771: the explicit launches of a start, in the delegator's choice shape (`RuntimeChoice`). */
const parseLaunches = (value: unknown): RuntimeChoice => {
  const launches = field(() => objectRecord(value, "launches"));
  const request = (item: unknown, label: string): ChosenLaunchRequest => {
    const entry = field(() => objectRecord(item, label));
    const settings = entry.settings;
    if (settings !== undefined && settings !== null && (typeof settings !== "object" || Array.isArray(settings))) {
      throw new MalformedRequestError(`${label}.settings must be an object.`);
    }
    return { runtime: field(() => requiredString(entry.runtime, `${label}.runtime`)), model: field(() => requiredString(entry.model, `${label}.model`)),
      ...(settings ? { settings: settings as Record<string, unknown> } : {}) };
  };
  if (!Array.isArray(launches.members)) throw new MalformedRequestError("launches.members must be a list.");
  return {
    chooser: field(() => requiredString(launches.chooser, "launches.chooser")),
    whole: launches.whole === null || launches.whole === undefined ? null : request(launches.whole, "launches.whole"),
    members: launches.members.map((member, index) => {
      const entry = field(() => objectRecord(member, `launches.members[${index}]`));
      return { name: field(() => requiredString(entry.name, `launches.members[${index}].name`)), request: request(entry.request, `launches.members[${index}].request`) };
    }),
  };
};

/** The delegated work and its Task (autobyteus-32): the text and title are required, the Task's identity may be null. */
const parseStartTask = (value: unknown): StartDelegatedRunRequest["task"] => {
  const task = field(() => objectRecord(value, "task"));
  if (typeof task.text !== "string") throw new MalformedRequestError("task.text must be a string.");
  if (typeof task.title !== "string") throw new MalformedRequestError("task.title must be a string.");
  return {
    text: task.text,
    title: task.title,
    taskKey: field(() => nullableString(task.taskKey, "task.taskKey")),
    projectId: field(() => nullableString(task.projectId, "task.projectId")),
    taskId: field(() => nullableString(task.taskId, "task.taskId")),
  };
};

export const parseMessageRequest = (value: unknown): DeliverRemoteMessageRequest => {
  const body = field(() => objectRecord(value, "request"));
  if (body.kind !== "work_packet" && body.kind !== "message") throw new MalformedRequestError("kind must be 'work_packet' or 'message'.");
  if (typeof body.content !== "string") throw new MalformedRequestError("content must be a string.");
  return {
    ...parseEnvelope(body),
    kind: body.kind,
    ...(body.kind === "message" ? { messageId: field(() => requiredString(body.messageId, "messageId")) } : {}),
    sender: senderRef(body.sender),
    targetRoot: runRefOf(body.targetRoot, "targetRoot"),
    target: runRef(body.target, "target"),
    content: body.content,
    messageType: field(() => requiredString(body.messageType, "messageType")),
    createdAt: field(() => isoTimestamp(body.createdAt, "createdAt")),
    files: filesOf(body.files),
  };
};

/** autobyteus-492: a message by run IDs only; no `targetRoot`, no `kind`. */
export const parseRunMessageRequest = (value: unknown): DeliverRunMessageRequest => {
  const body = field(() => objectRecord(value, "request"));
  if (typeof body.content !== "string") throw new MalformedRequestError("content must be a string.");
  return {
    ...parseEnvelope(body),
    messageId: field(() => requiredString(body.messageId, "messageId")),
    sender: senderRef(body.sender),
    target: runRef(body.target, "target"),
    content: body.content,
    messageType: field(() => requiredString(body.messageType, "messageType")),
    createdAt: field(() => isoTimestamp(body.createdAt, "createdAt")),
    files: filesOf(body.files),
  };
};

const startedRunRef = (value: unknown, label: string) => {
  const entry = field(() => objectRecord(value, label));
  if (entry.kind !== "agent" && entry.kind !== "agent_team") throw new MalformedRequestError(`${label}.kind must be 'agent' or 'agent_team'.`);
  return { kind: entry.kind, runId: field(() => requiredString(entry.runId, `${label}.runId`)) } as const;
};

export const parseRunSummariesRequest = (value: unknown): RunSummariesRequest => {
  const body = field(() => objectRecord(value, "request"));
  if (!Array.isArray(body.runs)) throw new MalformedRequestError("runs must be an array.");
  return { ...parseEnvelope(body), runs: body.runs.map((run, index) => startedRunRef(run, `runs[${index}]`)) };
};

export const parseAgentProjectionRequest = (value: unknown): AgentProjectionRequest => {
  const body = field(() => objectRecord(value, "request"));
  return {
    ...parseEnvelope(body),
    targetRoot: runRefOf(body.targetRoot, "targetRoot"),
    agentRunId: field(() => requiredString(body.agentRunId, "agentRunId")),
  };
};

const ownerCommandOf = (value: unknown): RemoteOwnerCommand => {
  const command = field(() => objectRecord(value, "command"));
  if (command.kind === "interrupt" || command.kind === "terminate") return { kind: command.kind };
  if (command.kind !== "post_message") throw new MalformedRequestError("command.kind must be 'post_message', 'interrupt' or 'terminate'.");
  if (typeof command.content !== "string") throw new MalformedRequestError("command.content must be a string.");
  return {
    kind: "post_message",
    content: command.content,
    messageId: field(() => requiredString(command.messageId, "command.messageId")),
    dedupeKey: field(() => requiredString(command.dedupeKey, "command.dedupeKey")),
  };
};

export const parseOwnerCommandRequest = (value: unknown): OwnerCommandRequest => {
  const body = field(() => objectRecord(value, "request"));
  return {
    ...parseEnvelope(body),
    targetRoot: runRefOf(body.targetRoot, "targetRoot"),
    agentRunId: field(() => requiredString(body.agentRunId, "agentRunId")),
    command: ownerCommandOf(body.command),
  };
};

/** FU-003: a Team run's members (each address and run ID) and its coordinator's address. */
export const parsePeerRunMembersRequest = (value: unknown): PeerRunMembersRequest => {
  const body = field(() => objectRecord(value, "request"));
  if (!Array.isArray(body.members)) throw new MalformedRequestError("members must be an array.");
  return {
    ...parseEnvelope(body),
    run: startedRunRef(body.run, "run"),
    coordinatorAddress: field(() => requiredString(body.coordinatorAddress, "coordinatorAddress")),
    members: body.members.map((member: unknown, index: number) => {
      const entry = field(() => objectRecord(member, `members[${index}]`));
      return { address: field(() => requiredString(entry.address, `members[${index}].address`)), agentRunId: field(() => requiredString(entry.agentRunId, `members[${index}].agentRunId`)) };
    }),
  };
};

export const parseDelegatedRunStateRequest = (value: unknown): DelegatedRunStateRequest => {
  const body = field(() => objectRecord(value, "request"));
  if (typeof body.open !== "boolean") throw new MalformedRequestError("open must be a boolean.");
  return { ...parseEnvelope(body), run: startedRunRef(body.run, "run"), open: body.open };
};

/** An observation's opening: a run's (statuses and summaries), or one agent's own stream when it names the agent (SR-088). */
export const parseObservationOpening = (value: unknown): RunObservationOpening & Readonly<{ agentRunId?: string }> => {
  const body = field(() => objectRecord(value, "request"));
  const opening = { ...parseEnvelope(body), targetRoot: runRefOf(body.targetRoot, "targetRoot") };
  return body.agentRunId === undefined ? opening : { ...opening, agentRunId: field(() => requiredString(body.agentRunId, "agentRunId")) };
};

const EXTENSION_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const extensionIdOf = (value: unknown): string => {
  if (typeof value !== "string" || !EXTENSION_ID.test(value)) throw new MalformedRequestError("extensionId must be an extension's id.");
  return value;
};

/** autobyteus-834: a question to an extension; its `input` is the extension's, at most 64 KB. */
export const parseExtensionMessageRequest = (value: unknown): ExtensionMessageRequest => {
  const body = field(() => objectRecord(value, "request"));
  if (body.input === undefined) throw new MalformedRequestError("input is missing.");
  if (Buffer.byteLength(JSON.stringify(body.input)) > EXTENSION_MESSAGE_MAX_BYTES) throw new MalformedRequestError("input is at most 64 KB.");
  return { ...parseEnvelope(body), extensionId: extensionIdOf(body.extensionId), input: body.input };
};

/** autobyteus-834: the query of an extension stream's upgrade. */
export const parseExtensionStreamRequest = (value: unknown): ExtensionStreamRequest => {
  const query = field(() => objectRecord(value, "request"));
  if (typeof query.certificate !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(query.certificate)) {
    throw new MalformedRequestError("certificate must be a certificate fingerprint.");
  }
  return { ...parseEnvelope(query), extensionId: extensionIdOf(query.extensionId), certificate: query.certificate };
};
