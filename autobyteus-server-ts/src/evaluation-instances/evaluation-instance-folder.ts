import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * The folder of one evaluation instance (autobyteus-927): new, for this user only, in the computer's temporary folder,
 * never inside this node's data folder. Its name carries this node's ID, so a node finds its own left ones and no other.
 * With it goes the instance's own temporary folder and, when it runs in a sandbox, the sandbox's files (autobyteus-1050).
 */

/** What a later start of the app needs to remove what is left: the process. */
type EvaluationInstanceRecord = Readonly<{ pid: number }>;

const LOG_TAIL_BYTES = 4_000;
const LOG_TAIL_LINES = 15;

const NAME_START = "autobyteus-evaluation-";
const namePrefix = (nodeId: string): string => `${NAME_START}${nodeId}-`;

/** The Mac's short place for temporary folders: a Unix socket's path may have only 104 bytes there. */
const MAC_TEMPORARY = "/private/tmp";

/**
 * What the folders of every instance are called, wherever they lie, as patterns of a whole path: its own one and, on the
 * Mac, its temporary one. The sandbox closes them, also for an instance that is started inside another one.
 */
export const EVERY_INSTANCE_FOLDER_PATTERNS: readonly string[] = [
  `/${NAME_START}[^/]*-ei_[0-9a-f]+(/|$)`,
  `^${MAC_TEMPORARY}/(.*/)?ei_[0-9a-f]+(/|$)`,
];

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
    fs.mkdirSync(folder.workFolder, { mode: 0o700 });
    // Made with the folder, so that one removal takes both whenever it comes.
    fs.mkdirSync(folder.temporaryFolder, { mode: 0o700 });
    // On Linux it stands in for /tmp, open to every user as that one (apt fails otherwise); the umask takes bits from mkdir.
    if (process.platform === "linux") fs.chmodSync(folder.temporaryFolder, 0o1777);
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
  /** Where the projects the tested agent works on are put. */
  get workFolder(): string { return path.join(this.root, "work"); }
  /** The program file that starts the server in the sandbox. */
  get launcher(): string { return path.join(this.root, "launch"); }
  /** What the system's sandbox is told. */
  get sandboxFile(): string { return path.join(this.root, "sandbox"); }
  /** Mac: the programs that stand in for the system's. */
  get commandsFolder(): string { return path.join(this.root, "commands"); }
  /** Mac: the lists of program folders a login shell reads. */
  get pathsFolder(): string { return path.join(this.root, "paths"); }

  /** The instance's own temporary folder; on Linux the sandbox puts it in the place of /tmp. */
  get temporaryFolder(): string {
    if (process.platform !== "darwin") return path.join(this.root, "tmp");
    const beside = path.dirname(this.root);
    // Inside an instance the node's temporary folder lies there already, and the outer sandbox closes the rest.
    const nested = beside === MAC_TEMPORARY || beside.startsWith(`${MAC_TEMPORARY}/`);
    return path.join(nested ? beside : MAC_TEMPORARY, this.instanceId);
  }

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

  writeSandbox(sandbox: string, launcher: string): void {
    fs.writeFileSync(this.sandboxFile, sandbox, { mode: 0o600 });
    fs.writeFileSync(this.launcher, launcher, { mode: 0o700 });
  }

  // The folders below are made one level at a time: a removal that came meanwhile must not be undone.

  writeCommands(commands: Readonly<Record<string, string>>): void {
    fs.mkdirSync(this.commandsFolder, { mode: 0o700 });
    for (const [name, script] of Object.entries(commands)) {
      fs.writeFileSync(path.join(this.commandsFolder, name), script, { mode: 0o700 });
    }
  }

  /** `etc/paths` with the program folders, and links to the system's other lists. */
  writePaths(programFolders: readonly string[], otherLists: readonly string[]): void {
    const etc = path.join(this.pathsFolder, "etc");
    fs.mkdirSync(this.pathsFolder, { mode: 0o700 });
    fs.mkdirSync(etc, { mode: 0o700 });
    fs.writeFileSync(path.join(etc, "paths"), programFolders.map((each) => `${each}\n`).join(""), { mode: 0o600 });
    for (const list of otherLists) fs.symlinkSync(list, path.join(etc, path.basename(list)));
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

  /** The temporary folder first: a removal cut short is found again by the main folder's name. */
  remove(): void {
    for (const folder of [this.temporaryFolder, this.root]) fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
  }
}
