import { createPublicKey, verify, type KeyObject } from "node:crypto";

/** The result of the latest fetch; entries always come from the last verified copy. */
export type SignedListStatus = "verified" | "unverified" | "unreachable";

/** Every fetch of a signed list is bounded by this time. */
export const SIGNED_LIST_FETCH_TIMEOUT_MS = 10_000;

export type SignedListView<TEntry> = Readonly<{
  /** The result of the latest fetch: `unreachable` before the first one. */
  status: SignedListStatus;
  /** The entries of the last verified copy (empty before one). */
  entries: readonly TEntry[];
}>;

export type SignedListConfig<TEntry extends { id: string }> = Readonly<{
  /** The list's JSON; its signature is the same URL with `.sig` (base64 Ed25519 over the file's exact bytes). */
  url: string;
  /** PEM of the Ed25519 public key the list must verify with. */
  publicKeyPem: string;
  /** The top-level array holding the entries, for example `extensions`. */
  listField: string;
  /** Reads one entry; throws to skip it (the skip is logged with the entry's `id`). */
  readEntry(value: unknown): TEntry;
  /** Names the log lines: `<logName>_UNREACHABLE`, `_UNVERIFIED`, `_UNREADABLE`, `_ENTRY_SKIPPED`. */
  logName: string;
}>;

/**
 * A list of released things that AutoByteus signs: fetches the list and its `.sig`, verifies the signature over the
 * exact bytes with AutoByteus's public key (Ed25519), reads its entries, and keeps the last verified copy in memory
 * for the process.
 *
 * It fetches only when asked (`fetch()`); fetches running at the same time share one request. `current()` never
 * waits on the network. Extensions and the application listing each build one with their own entry reader.
 */
export class SignedList<TEntry extends { id: string }> {
  private status: SignedListStatus = "unreachable";
  private entries: readonly TEntry[] = [];
  private running: Promise<SignedListView<TEntry>> | null = null;
  private readonly publicKey: KeyObject | null;

  constructor(
    private readonly config: SignedListConfig<TEntry>,
    private readonly fetchUrl: typeof fetch,
  ) {
    this.publicKey = readPublicKey(config.publicKeyPem);
  }

  current(): SignedListView<TEntry> {
    return { status: this.status, entries: this.entries };
  }

  fetch(): Promise<SignedListView<TEntry>> {
    this.running ??= this.fetchOnce().finally(() => { this.running = null; });
    return this.running;
  }

  private async fetchOnce(): Promise<SignedListView<TEntry>> {
    const { url, logName } = this.config;
    const signal = AbortSignal.timeout(SIGNED_LIST_FETCH_TIMEOUT_MS);
    let bytes: Buffer;
    let signature: Buffer;
    try {
      [bytes, signature] = await Promise.all([
        this.download(url, signal),
        this.download(`${url}.sig`, signal).then((text) => Buffer.from(text.toString("utf8").trim(), "base64")),
      ]);
    } catch (error) {
      console.warn(`${logName}_UNREACHABLE: ${url}: ${String(error)}`);
      this.status = "unreachable";
      return this.current();
    }
    if (!this.verifies(bytes, signature)) {
      console.warn(`${logName}_UNVERIFIED: ${url}: its signature does not verify with this AutoByteus's public key`);
      this.status = "unverified";
      return this.current();
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(bytes.toString("utf8"));
    } catch (error) {
      console.warn(`${logName}_UNREADABLE: ${url}: ${String(error)}`);
      this.status = "unverified";
      return this.current();
    }
    const listed = (parsed as Record<string, unknown> | null)?.[this.config.listField];
    const entries: TEntry[] = [];
    for (const value of Array.isArray(listed) ? listed : []) {
      try {
        const entry = this.config.readEntry(value);
        if (!entries.some((known) => known.id === entry.id)) entries.push(entry);
      } catch (error) {
        console.warn(`${logName}_ENTRY_SKIPPED: ${String((value as { id?: unknown } | null)?.id)}: ${String(error)}`);
      }
    }
    this.entries = entries;
    this.status = "verified";
    return this.current();
  }

  private verifies(bytes: Buffer, signature: Buffer): boolean {
    if (!this.publicKey) return false;
    try {
      return verify(null, bytes, this.publicKey, signature);
    } catch {
      return false;
    }
  }

  private async download(url: string, signal: AbortSignal): Promise<Buffer> {
    const response = await this.fetchUrl(url, { signal, redirect: "follow" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  }
}

const readPublicKey = (pem: string): KeyObject | null => {
  if (!pem) return null;
  try {
    const key = createPublicKey(pem);
    return key.asymmetricKeyType === "ed25519" ? key : null;
  } catch {
    return null;
  }
};
