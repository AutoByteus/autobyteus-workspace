import fs from "node:fs";
import path from "node:path";
import { writeAtomicJsonSync } from "../persistence/file/atomic-json-sync.js";

/** What this node keeps about its person (autobyteus-674): their picture's address, or nothing. */
export type PersonProfile = Readonly<{ avatarUrl: string | null }>;

const EMPTY: PersonProfile = Object.freeze({ avatarUrl: null });

/**
 * `<app data>/person-profile.json`: `{ "avatarUrl"?: string }`; absent means no picture. A tolerant read (an unreadable or
 * malformed file is no picture, with a warning) and an atomic write (write, then rename). This store is the file's only
 * writer; writes are synchronous, so one completes before the next starts.
 */
export class PersonProfileStore {
  constructor(
    private readonly resolveFilePath: () => string,
    private readonly logger: Pick<Console, "warn"> = console,
  ) {}

  get filePath(): string {
    return this.resolveFilePath();
  }

  read(): PersonProfile {
    let text: string;
    try {
      text = fs.readFileSync(this.filePath, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") this.logger.warn(`The person profile could not be read (${this.filePath}).`, error);
      return EMPTY;
    }
    try {
      const raw = JSON.parse(text) as unknown;
      const avatarUrl = raw && typeof raw === "object" ? (raw as { avatarUrl?: unknown }).avatarUrl : undefined;
      return { avatarUrl: typeof avatarUrl === "string" && avatarUrl.trim() ? avatarUrl.trim() : null };
    } catch (error) {
      this.logger.warn(`The person profile is not valid JSON and is read as empty (${this.filePath}).`, error);
      return EMPTY;
    }
  }

  write(profile: PersonProfile): void {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    writeAtomicJsonSync(this.filePath, profile.avatarUrl ? { avatarUrl: profile.avatarUrl } : {});
  }
}
