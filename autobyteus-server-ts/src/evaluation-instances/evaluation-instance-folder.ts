import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { VendorFolders } from "./vendor-chat-removal.js";

/**
 * The folder of one evaluation instance (autobyteus-927): new, for this user only, in the computer's temporary folder,
 * never inside this node's data folder. Its name carries this node's ID, so a node finds its own left ones and no other.
 */

/** What a later start of the app needs to remove what is left: the process, and where its test chats are. */
export type EvaluationInstanceRecord = Readonly<{ pid: number; vendorFolders: VendorFolders }>;

const LOG_TAIL_BYTES = 4_000;
const LOG_TAIL_LINES = 15;

const namePrefix = (nodeId: string): string => `autobyteus-evaluation-${nodeId}-`;

/** A text as one word of a POSIX shell script. */
export const shellWord = (value: string): string => `'${value.replaceAll("'", `'\\''`)}'`;

export class EvaluationInstanceFolder {
  private constructor(readonly root: string, readonly instanceId: string) {}

  static create(nodeId: string, instanceId: string, temporary = os.tmpdir()): EvaluationInstanceFolder {
    const folder = new EvaluationInstanceFolder(path.join(fs.realpathSync(temporary), namePrefix(nodeId) + instanceId), instanceId);
    fs.mkdirSync(folder.root, { mode: 0o700 });
    fs.mkdirSync(folder.dataFolder, { mode: 0o700 });
    // Empty: the server needs its settings file to exist and gets every setting from its environment.
    fs.writeFileSync(path.join(folder.dataFolder, ".env"), "", { mode: 0o600 });
    return folder;
  }

  /** The folders this node's instances left behind. */
  static leftBy(nodeId: string, temporary = os.tmpdir()): EvaluationInstanceFolder[] {
    const root = fs.realpathSync(temporary);
    const prefix = namePrefix(nodeId);
    return fs.readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name.startsWith(prefix))
      .map((entry) => new EvaluationInstanceFolder(path.join(root, entry.name), entry.name.slice(prefix.length)));
  }

  get dataFolder(): string { return path.join(this.root, "server-data"); }
  get memoryFolder(): string { return path.join(this.dataFolder, "memory"); }
  get logFile(): string { return path.join(this.root, "server.log"); }
  get credentialFile(): string { return path.join(this.root, "credential"); }
  get nodeJsProgram(): string { return path.join(this.root, "node"); }
  get antigravityProgram(): string { return path.join(this.root, "agy"); }
  private get recordFile(): string { return path.join(this.root, "instance.json"); }

  writeCredential(credential: string): void {
    fs.writeFileSync(this.credentialFile, credential, { mode: 0o600 });
  }

  /** The program file that runs JavaScript with this node's own program, so a caller's script needs nothing installed. */
  writeNodeJsProgram(program: Readonly<{ execPath: string; electron: boolean }>): void {
    const asNode = program.electron ? "ELECTRON_RUN_AS_NODE=1 " : "";
    fs.writeFileSync(this.nodeJsProgram, `#!/bin/sh\n${asNode}exec ${shellWord(program.execPath)} "$@"\n`, { mode: 0o700 });
  }

  writeAntigravityProgram(script: string): void {
    fs.writeFileSync(this.antigravityProgram, script, { mode: 0o700 });
  }

  writeRecord(record: EvaluationInstanceRecord): void {
    fs.writeFileSync(this.recordFile, JSON.stringify(record), { mode: 0o600 });
  }

  /** `null` when the app ended before the instance's process was started. */
  readRecord(): EvaluationInstanceRecord | null {
    try { return JSON.parse(fs.readFileSync(this.recordFile, "utf8")) as EvaluationInstanceRecord; }
    catch { return null; }
  }

  /** The last lines the instance's server wrote, for the words of a failed start. */
  logTail(): string {
    let text: string;
    try {
      const size = fs.statSync(this.logFile).size;
      const bytes = Buffer.alloc(Math.min(size, LOG_TAIL_BYTES));
      const file = fs.openSync(this.logFile, "r");
      try { fs.readSync(file, bytes, 0, bytes.length, size - bytes.length); }
      finally { fs.closeSync(file); }
      text = bytes.toString("utf8");
    } catch { return ""; }
    return text.split("\n").filter((line) => line.trim()).slice(-LOG_TAIL_LINES).join("\n");
  }

  remove(): void {
    fs.rmSync(this.root, { recursive: true, force: true, maxRetries: 3 });
  }
}
