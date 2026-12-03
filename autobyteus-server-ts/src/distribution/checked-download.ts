import { createHash } from "node:crypto";

/** Why a download was refused: the server could not be reached or refused, the bytes are not the published ones, or they are too many. */
export type CheckedDownloadFailure = "unreachable" | "checksum" | "too-large";

export class CheckedDownloadError extends Error {
  constructor(readonly reason: CheckedDownloadFailure, message: string) {
    super(message);
  }
}

export type CheckedDownloadRequest = Readonly<{
  url: string;
  /** Lowercase hex SHA-256 the bytes must have. */
  sha256: string;
  timeoutMs: number;
  /** Refuse a body larger than this. No limit when absent. */
  maxBytes?: number;
  /** Names the download in a message, for example `Hello 1.0.0`. */
  label: string;
}>;

const describe = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Reads the body; with a limit it stops reading at the first byte over it. */
const readBody = async (response: Response, maxBytes: number | undefined, tooLarge: () => Error): Promise<Buffer> => {
  if (maxBytes === undefined) return Buffer.from(await response.arrayBuffer());
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) throw tooLarge();
  if (!response.body) {
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > maxBytes) throw tooLarge();
    return bytes;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw tooLarge();
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks, total);
};

/**
 * Downloads a package file, bounded in time (and in size when `maxBytes` is given), and returns its bytes only when
 * their SHA-256 is the published one. Throws a `CheckedDownloadError`.
 */
export const downloadChecked = async (fetchUrl: typeof fetch, request: CheckedDownloadRequest): Promise<Buffer> => {
  const tooLarge = () => new CheckedDownloadError("too-large", `The package of ${request.label} is larger than ${Math.floor((request.maxBytes ?? 0) / (1024 * 1024))} MiB.`);
  let bytes: Buffer;
  try {
    const response = await fetchUrl(request.url, { redirect: "follow", signal: AbortSignal.timeout(request.timeoutMs) });
    if (!response.ok) {
      throw new CheckedDownloadError("unreachable", `The package of ${request.label} could not be downloaded: HTTP ${response.status}.`);
    }
    bytes = await readBody(response, request.maxBytes, tooLarge);
  } catch (error) {
    if (error instanceof CheckedDownloadError) throw error;
    throw new CheckedDownloadError("unreachable", `The package of ${request.label} could not be downloaded: ${describe(error)}`);
  }
  if (createHash("sha256").update(bytes).digest("hex") !== request.sha256) {
    throw new CheckedDownloadError("checksum", `The download of ${request.label} does not match its published SHA-256. Nothing was installed.`);
  }
  return bytes;
};
