import { isSharedFile, type SentFile, type SharedFileQuestion } from "../../agent-collaboration/execution/remote/transferred-files.js";

/**
 * The files of a message or work packet as they are written to a peer and as its status answers about them
 * (autobyteus-587; autobyteus-834: a file in a shared folder is named by its share and path).
 */

export const sentFilesOnWire = (files: readonly SentFile[]): readonly SentFile[] => files.map((file) => isSharedFile(file)
  ? { sharedFolder: { nodeId: file.sharedFolder.nodeId, name: file.sharedFolder.name }, path: file.path, name: file.name }
  : { sha256: file.sha256, size: file.size, name: file.name });

export const sharedQuestionsOnWire = (questions: readonly SharedFileQuestion[]): readonly SharedFileQuestion[] =>
  questions.map(({ sharedFolder, path, size }) => ({ sharedFolder: { nodeId: sharedFolder.nodeId, name: sharedFolder.name }, path, size }));

const count = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

/** The peer's status of the files asked about, read strictly: one entry per file, in order; `null` when malformed. */
export const receivedFilesStatusOf = (
  answer: Readonly<Record<string, unknown>>,
  asked: readonly Readonly<{ sha256: string }>[],
  askedShared: number,
) => {
  if (!count(answer.maxFileBytes) || !Array.isArray(answer.files) || answer.files.length !== asked.length) return null;
  const sharedFiles = answer.sharedFiles;
  if (!Array.isArray(sharedFiles) || sharedFiles.length !== askedShared || sharedFiles.some((usable) => typeof usable !== "boolean")) return null;
  const files = answer.files.map((value: unknown, index) => {
    const file = value as { sha256?: unknown; receivedBytes?: unknown; complete?: unknown } | null;
    return file && file.sha256 === asked[index]!.sha256 && count(file.receivedBytes) && typeof file.complete === "boolean"
      ? Object.freeze({ sha256: file.sha256, receivedBytes: file.receivedBytes, complete: file.complete }) : null;
  });
  return files.some((file) => file === null) ? null
    : Object.freeze({ accepted: true as const, maxFileBytes: answer.maxFileBytes,
      files: Object.freeze(files as NonNullable<(typeof files)[number]>[]), sharedFiles: Object.freeze(sharedFiles as boolean[]) });
};
