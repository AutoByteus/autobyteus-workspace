import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

export type AccessKeyRecord = Readonly<{
  id: string;
  name: string;
  hash: string;
  createdAt: string;
  lastUse: { node: string; at: string } | null;
}>;

export type SharingRecord = Readonly<{ sharing: boolean; accessKeys: readonly AccessKeyRecord[] }>;

/** The switch and hashes only (C3). A failed write never replaces the in-memory or on-disk list. */
export class VaultSharingFile {
  private readonly file: string;
  constructor(appDataDir: string) {
    this.file = path.join(appDataDir, "vault-sharing", "sharing.json");
  }

  load(): SharingRecord {
    let source: string;
    try {
      source = readFileSync(this.file, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return { sharing: false, accessKeys: [] };
      throw new Error("Cannot read the vault sharing settings.");
    }
    try {
      const record = JSON.parse(source) as SharingRecord;
      if (typeof record.sharing === "boolean" && Array.isArray(record.accessKeys) && record.accessKeys.every(key =>
        typeof key.id === "string" && typeof key.name === "string" && /^[a-f0-9]{64}$/.test(key.hash)
        && typeof key.createdAt === "string" && (key.lastUse === null ||
          (typeof key.lastUse.node === "string" && typeof key.lastUse.at === "string")))) return record;
    } catch { /* No file content in an error. */ }
    throw new Error("Invalid vault sharing settings.");
  }

  save(record: SharingRecord): void {
    const temp = this.file + "." + randomUUID();
    try {
      mkdirSync(path.dirname(this.file), { recursive: true, mode: 0o700 });
      writeFileSync(temp, JSON.stringify(record), { flag: "wx", mode: 0o600, flush: true });
      renameSync(temp, this.file);
    } finally {
      rmSync(temp, { force: true });
    }
  }
}
