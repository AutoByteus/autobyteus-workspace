import fs from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import {
  isShareRelativePath,
  pathInside,
  readSharesAnswer,
  type FileShare,
  type FileShareState,
  type KnownShare,
  type SharedFolderRef,
  type SharesAnswer,
} from "./file-share.js";
import { KnownShares } from "./known-shares.js";
import { shareUnavailableText, type ShareBlock } from "./share-unavailable-text.js";

/** The extension's answer to `shares`, or why it gives none. */
export type SharesCall =
  | Readonly<{ answer: unknown }>
  | Readonly<{ unavailable: "notInstalled" | "off" | "updating" | "noAnswer" }>;

export type FileSharesDependencies = Readonly<{
  /** Asks the extension what is shared now. It may take long: the wait is bounded here. */
  shares(): Promise<SharesCall>;
  ownNodeId(): Promise<string>;
  dataDir: string;
  timing?: Partial<Readonly<{ answerMs: number; waitMs: number; askAgainMs: number }>>;
}>;

/** How long the extension may take to say what is shared, and how long a start waits for a share that is coming. */
const TIMING: Readonly<{ answerMs: number; waitMs: number; askAgainMs: number }> = Object.freeze({ answerMs: 2_000, waitMs: 10_000, askAgainMs: 500 });

export type ShareAvailability =
  | Readonly<{ state: "outside" }>
  | Readonly<{ state: "usable" }>
  | Readonly<{ state: "coming" | "away"; sentence: string }>;

/** A share that a path lies in: by its shared path or, for the own share, its real folder. */
export type ShareOfPath = Readonly<{ sharedFolder: SharedFolderRef; inside: string; sharedPath: string }>;

export type ListedShare = Readonly<{ computer: string | null; name: string; path: string; state: FileShareState }>;

export type SharesChangedListener = () => void | Promise<void>;

/**
 * What the server core does with file shares (autobyteus-834): whether a path is in a share and where it is there, from
 * the list core keeps, never asking the extension; whether a share can be used now, and the sentence when it cannot; that
 * a path another node names stays inside the share. It never touches a shared folder to find these out, except to check a
 * file that is sent by reference.
 */
export class FileShares {
  private readonly known: KnownShares;
  private readonly listeners = new Set<SharesChangedListener>();
  private readonly timing: typeof TIMING;

  constructor(private readonly deps: FileSharesDependencies) {
    this.known = new KnownShares(deps.dataDir);
    this.timing = Object.freeze({ ...TIMING, ...deps.timing });
  }

  /** The shares with their states, for the workspace menu; none when the extension cannot say. */
  async list(): Promise<ListedShare[]> {
    const call = await this.ask();
    if (!("answer" in call)) {
      if (call.unavailable === "noAnswer") console.warn("Shared File System did not say what is shared.");
      return [];
    }
    return call.answer.shares.map((share) => Object.freeze({
      computer: share.from?.name ?? null, name: share.name, path: share.path, state: share.state,
    }));
  }

  async skillLinksDir(): Promise<string | null> {
    return (await this.known.read()).skillLinksDir;
  }

  async shareOf(absolutePath: string): Promise<ShareOfPath | null> {
    for (const share of (await this.known.read()).shares) {
      const inside = pathInside(share.path, absolutePath)
        ?? (share.folder === null ? null : pathInside(share.folder, absolutePath));
      if (inside === null) continue;
      return Object.freeze({
        sharedFolder: Object.freeze({ nodeId: await this.nodeIdOf(share), name: share.name }),
        inside,
        sharedPath: path.join(share.path, inside),
      });
    }
    return null;
  }

  /** The shared path of the share another node names, when this computer has it; null otherwise. */
  async sharedPathOf(ref: SharedFolderRef): Promise<string | null> {
    return (await this.shareNamed(ref))?.path ?? null;
  }

  /**
   * Where the file another node names is on this computer: its shared path, when it is a file that is there and really
   * inside the share's folder; null otherwise.
   */
  async localPath(ref: SharedFolderRef, inside: string): Promise<string | null> {
    if (!isShareRelativePath(inside)) return null;
    const share = await this.shareNamed(ref);
    if (!share) return null;
    const folder = share.folder ?? share.path;
    try {
      const [root, file] = await Promise.all([fs.realpath(folder), fs.realpath(path.join(folder, inside))]);
      if (!pathInside(root, file) || !(await fs.stat(file)).isFile()) return null;
    } catch {
      return null;
    }
    return path.join(share.path, inside);
  }

  /**
   * Whether a run could work in `folder` now. The folder is compared as given with the shared paths and no link is
   * resolved, because that would wait on a lost folder. The real folder of the own share is an ordinary folder.
   */
  async availability(folder: string): Promise<ShareAvailability> {
    const share = (await this.known.read()).shares.find((candidate) => pathInside(candidate.path, folder) !== null);
    if (!share) return { state: "outside" };
    const call = await this.ask();
    const blocked = (state: "coming" | "away", block: ShareBlock): ShareAvailability =>
      ({ state, sentence: shareUnavailableText(block, { name: share.name, computer: share.from?.name ?? null }) });
    if (!("answer" in call)) {
      // Not installed any more: there is no share, and the folder is what it is.
      if (call.unavailable === "notInstalled") return { state: "outside" };
      if (call.unavailable === "updating") return blocked("coming", "updating");
      return blocked("away", call.unavailable === "off" ? "extensionOff" : "noAnswer");
    }
    const now = call.answer.shares.find((candidate) => this.isSame(candidate, share));
    if (!now) return { state: "outside" };
    if (now.state === "ok" || now.state === "connected") return { state: "usable" };
    return blocked(now.state === "connecting" || now.state === "starting" ? "coming" : "away", now.state);
  }

  /** The sentence that refuses a start in `folder`, or null when it can start: a share that is coming is waited for. */
  async unavailable(folder: string): Promise<string | null> {
    const until = Date.now() + this.timing.waitMs;
    for (;;) {
      const availability = await this.availability(folder);
      if (availability.state === "outside" || availability.state === "usable") return null;
      if (availability.state === "away" || Date.now() >= until) return availability.sentence;
      await delay(this.timing.askAgainMs);
    }
  }

  /** A share was added or removed: takes the extension's new `shares` answer, then tells every listener. */
  async changed(answer: unknown): Promise<void> {
    const read = readSharesAnswer(answer);
    if (!read) {
      console.warn("Shared File System answered `shares` in a form this node does not read: its list of shares stays as it was.");
      return;
    }
    await this.known.write(read);
    await this.tellListeners();
  }

  /** The extension was removed: there are no shares. */
  async removed(): Promise<void> {
    await this.known.write({ skillLinksDir: await this.skillLinksDir(), shares: [] });
    await this.tellListeners();
  }

  onChanged(listener: SharesChangedListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private async tellListeners(): Promise<void> {
    await Promise.all([...this.listeners].map(async (listener) => {
      try {
        await listener();
      } catch (error) {
        console.warn(`A change of the file shares was not applied: ${error instanceof Error ? error.message : String(error)}`);
      }
    }));
  }

  private async ask(): Promise<Readonly<{ answer: SharesAnswer }> | Exclude<SharesCall, { answer: unknown }>> {
    const late = new AbortController();
    const noAnswer: SharesCall = { unavailable: "noAnswer" };
    const call = await Promise.race([
      this.deps.shares().catch(() => noAnswer),
      delay(this.timing.answerMs, noAnswer, { signal: late.signal, ref: false }).catch(() => noAnswer),
    ]);
    late.abort();
    if (!("answer" in call)) return call;
    const answer = readSharesAnswer(call.answer);
    return answer ? { answer } : { unavailable: "noAnswer" };
  }

  private async shareNamed(ref: SharedFolderRef): Promise<KnownShare | null> {
    for (const share of (await this.known.read()).shares) {
      if (share.name === ref.name && await this.nodeIdOf(share) === ref.nodeId) return share;
    }
    return null;
  }

  private async nodeIdOf(share: KnownShare): Promise<string> {
    return share.from?.nodeId ?? this.deps.ownNodeId();
  }

  private isSame(left: FileShare, right: KnownShare): boolean {
    return left.name === right.name && (left.from?.nodeId ?? null) === (right.from?.nodeId ?? null);
  }
}

let processShares: FileShares | null = null;

/** Each host gives its process's one `FileShares`, before it listens (`composeFileShares`). */
export const bindProcessFileShares = (shares: FileShares | null): void => {
  processShares = shares;
};

/** For the process-wide skill materializers only; everything else is given its `FileShares`. */
export const processFileShares = (): FileShares => {
  if (!processShares) throw new Error("No host gave this process its file shares.");
  return processShares;
};
