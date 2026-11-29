/** An upload over the limit of its type; `maxBytes` is the limit that applied. */
export class ContextFileTooLargeError extends Error {
  constructor(readonly maxBytes: number) {
    super("Uploaded file is too large.");
    this.name = "ContextFileTooLargeError";
  }
}

/** An upload whose type the app does not accept as a context file. */
export class UnsupportedContextFileTypeError extends Error {
  constructor(readonly mimeType: string) {
    super(`Unsupported file type: ${mimeType}`);
    this.name = "UnsupportedContextFileTypeError";
  }
}

/** An upload the node's disk had no room for (`ENOSPC`, or a full quota `EDQUOT`); its partial file is removed. */
export class ContextFileDiskFullError extends Error {
  constructor(readonly causeCode: string) {
    super("The node has no free disk space for this file.");
    this.name = "ContextFileDiskFullError";
  }
}

/** Whether a write failed because the disk (or the user's quota) is full. */
export const isDiskFullError = (error: unknown): boolean =>
  ["ENOSPC", "EDQUOT"].includes(String((error as NodeJS.ErrnoException | null)?.code ?? ""));
