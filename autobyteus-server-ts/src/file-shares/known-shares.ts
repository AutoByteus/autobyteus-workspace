import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { readKnownShareList, type KnownShareList } from "./file-share.js";

const NONE: KnownShareList = Object.freeze({ skillLinksDir: null, shares: Object.freeze([]) });

/**
 * The shares of this computer as last told by the extension, kept in memory and in
 * `<app data>/file-shares/known-shares.json`, so that core knows them when the extension cannot speak (it is off, being
 * updated or broken). This class is the file's only writer. Read at the first use. A failed write is logged and memory
 * leads; the next `start(ctx)` of the extension writes the list again.
 */
export class KnownShares {
  private readonly file: string;
  private list: KnownShareList | null = null;
  private loading: Promise<KnownShareList> | null = null;
  private writing: Promise<void> = Promise.resolve();

  constructor(dataDir: string) {
    this.file = path.join(dataDir, "file-shares", "known-shares.json");
  }

  async read(): Promise<KnownShareList> {
    if (this.list) return this.list;
    this.loading ??= this.load();
    const loaded = await this.loading;
    // A list written meanwhile is newer than the file that was read.
    this.list ??= loaded;
    return this.list;
  }

  /** Takes the new list at once; the file follows, one write after the other. */
  async write(list: KnownShareList): Promise<void> {
    this.list = Object.freeze({
      skillLinksDir: list.skillLinksDir,
      shares: Object.freeze(list.shares.map(({ from, name, path: sharedPath, folder }) => Object.freeze({ from, name, path: sharedPath, folder }))),
    });
    const content = `${JSON.stringify(this.list)}\n`;
    this.writing = this.writing.then(() => this.save(content)).catch((error) => {
      console.warn(`The list of file shares was not saved: ${error instanceof Error ? error.message : String(error)}`);
    });
    await this.writing;
  }

  private async load(): Promise<KnownShareList> {
    try {
      const list = readKnownShareList(JSON.parse(await fs.readFile(this.file, "utf8")));
      if (!list) console.warn("The list of file shares cannot be read: none is known until the extension tells them.");
      return list ?? NONE;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        console.warn(`The list of file shares cannot be read: ${error instanceof Error ? error.message : String(error)}`);
      }
      return NONE;
    }
  }

  private async save(content: string): Promise<void> {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const temporary = `${this.file}.${randomUUID()}.tmp`;
    try {
      // On the disk before it takes the old list's place: a power cut must not leave an empty list.
      const handle = await fs.open(temporary, "w", 0o600);
      try {
        await handle.writeFile(content);
        await handle.sync();
      } finally {
        await handle.close();
      }
      await fs.rename(temporary, this.file);
    } finally {
      await fs.rm(temporary, { force: true });
    }
  }
}
