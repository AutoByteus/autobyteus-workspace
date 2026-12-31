import fs from "node:fs";
import path from "node:path";
import { RUNTIME_ACCOUNTS_FOLDER } from "../runtime-management/runtime-accounts/runtime-accounts.js";
import { EVERY_INSTANCE_FOLDER_PATTERNS, type EvaluationInstanceFolder } from "./evaluation-instance-folder.js";
import type { InstanceProgram } from "./evaluation-instance-process.js";

/**
 * The folders rule of an evaluation instance's sandbox (autobyteus-1050), the same for both systems. Closed is what holds
 * the user's projects and AutoByteus data; opened again, by name, is what this instance needs inside a closed folder,
 * with the links on the way, so that the name works too. Read only.
 */

type Link = Readonly<{ path: string; target: string }>;

/** All paths are real ones. */
type SandboxFolders = Readonly<{
  /** Can't be read or written. */
  closed: readonly string[];
  links: readonly Link[];
  openedAgain: readonly string[];
  /**
   * This node's data folders that lie in a folder opened again, as a source-run node's does in its worktree: closed
   * once more. What is opened again inside one of them, such as the added accounts, is opened once more.
   */
  closedAgain: readonly string[];
  openedOnceMore: readonly string[];
  /** Linux: the temporary folders in whose place the instance gets its own one; what lies in them counts as closed. */
  hidden: readonly string[];
}>;

/** What a system's form gets: the instance, what the rule found, and the environment the instance starts with. */
export type SandboxFormInput = Readonly<{ folder: EvaluationInstanceFolder; folders: SandboxFolders; env: NodeJS.ProcessEnv }>;

/** The visible entries of the home folder that hold no projects. */
const NOT_PROJECTS: ReadonlySet<string> = new Set(["Library", "Applications", "snap", "go"]);
/** A tool folder of one of these names is taken with what lies beside it. */
const TOOL_BINARIES = /^(s?bin|\.bin|condabin)$/;
/** The folder of this node's program, when it has one of these names, is taken with what lies beside it. */
const PROGRAM_BINARIES = /^(bin|MacOS)$/;
const MAX_LINKS = 40;

export const inside = (folder: string, target: string): boolean =>
  target === folder || target.startsWith(folder.endsWith("/") ? folder : `${folder}/`);

/** A name, step by step, to its real path, with every link on the way; `null` when nothing is there. */
const follow = (name: string): Readonly<{ real: string; links: readonly Link[] }> | null => {
  const links: Link[] = [];
  const rest = path.resolve(name).split("/").filter(Boolean);
  let real = "/";
  while (rest.length) {
    const next = path.join(real, rest.shift()!);
    let target: string;
    try {
      target = fs.readlinkSync(next);
    } catch (error) {
      if (["ENOENT", "ENOTDIR", "ENAMETOOLONG"].includes((error as NodeJS.ErrnoException).code ?? "")) return null;
      // No link. A refusal is also no link: what an outer sandbox closed stays closed for an instance started there.
      real = next;
      continue;
    }
    if (links.push({ path: next, target }) > MAX_LINKS) return null;
    rest.unshift(...path.resolve(real, target).split("/").filter(Boolean));
    real = "/";
  }
  return { real, links };
};

const realPaths = (names: readonly string[]): string[] => names.flatMap((name) => follow(name)?.real ?? []);

/** Nothing for what is no folder or can't be listed. */
const entries = (folder: string): string[] => {
  try { return fs.readdirSync(folder); } catch { return []; }
};

const statOf = (file: string): fs.Stats | null => {
  try { return fs.statSync(file); } catch { return null; }
};

const isLink = (name: string): boolean => {
  try { return fs.lstatSync(name).isSymbolicLink(); } catch { return false; }
};

export const sandboxFolders = (input: Readonly<{
  system: "darwin" | "linux";
  home: string;
  /** This node's data folder. */
  dataFolder: string;
  /** This node's temporary folder, where the instance's folder lies. */
  temporaryFolder: string;
  workspaces: readonly string[];
  packages: readonly string[];
  env: NodeJS.ProcessEnv;
  /** Programs the instance runs that its environment does not name. */
  programFiles: readonly string[];
  program: InstanceProgram;
}>): SandboxFolders => {
  const home = fs.realpathSync(input.home);
  const data = realPaths([path.join(home, ".autobyteus"), input.dataFolder]);
  const hidden = input.system === "linux" ? [...new Set(realPaths(["/tmp", input.temporaryFolder]))] : [];
  const patterns = input.system === "darwin" ? EVERY_INSTANCE_FOLDER_PATTERNS.map((pattern) => new RegExp(pattern)) : [];

  const named = [
    ...realPaths(entries(home)
      .filter((name) => !name.startsWith(".") && !NOT_PROJECTS.has(name)).map((name) => path.join(home, name))),
    ...data,
    ...realPaths(input.workspaces).filter((workspace) => !inside(home, workspace)),
  ].filter((folder) => !inside(folder, home));
  const closed = [...new Set(named)]
    .filter((folder) => ![...named, ...hidden].some((other) => other !== folder && inside(other, folder)));
  const isClosed = (target: string): boolean =>
    [...closed, ...hidden].some((folder) => inside(folder, target)) || patterns.some((pattern) => pattern.test(target));

  /** Opening it would open the home folder or a whole temporary folder. */
  const opensTooMuch = (folder: string): boolean => [home, ...hidden].some((each) => inside(folder, each));
  /** What the instance asks for also never opens AutoByteus data as a whole. */
  const tooWide = (folder: string): boolean => opensTooMuch(folder) || data.some((each) => inside(folder, each));

  const links = new Map<string, string>();
  const openedAgain = new Set<string>();
  const open = (name: string, choose: (real: string) => string = (real) => real, refused = tooWide): void => {
    const found = follow(name);
    if (!found) return;
    for (const link of found.links) if (isClosed(link.path)) links.set(link.path, link.target);
    const real = choose(found.real);
    if (isClosed(real) && !refused(real)) openedAgain.add(real);
  };

  /** A folder of programs counts with what lies beside it, unless the folder above opens too much. */
  const withNeighbours = (folder: string, binaries: RegExp, refused: (folder: string) => boolean): string => {
    const above = path.dirname(folder);
    return binaries.test(path.basename(folder)) && !refused(above) ? above : folder;
  };
  const toolFolder = (folder: string): string => withNeighbours(folder, TOOL_BINARIES, tooWide);

  /** A file the instance is told of, with its folder when it is a program; never one of AutoByteus's data. */
  const openFile = (file: string): void => {
    const stat = statOf(file);
    const real = stat?.isFile() ? follow(file)?.real : undefined;
    if (!stat || !real || data.some((each) => inside(each, real))) return;
    open(file);
    if (stat.mode & 0o111) open(file, (target) => toolFolder(path.dirname(target)));
  };

  /**
   * The server's package. A packaged app holds its server in its program's folder: nothing more. A source checkout,
   * `<checkout>/<package>/dist/app.js` in a pnpm workspace, is taken as it is: its packages link to their neighbours,
   * and nothing around it is needed, also when it lies directly in the home folder. Otherwise it is the outermost folder
   * below a closed one that holds a `node_modules`.
   */
  const serverPackage = (serverFile: string, programAt: string | null): string => {
    if (programAt && !opensTooMuch(programAt) && inside(programAt, serverFile)) return programAt;
    const holds = (folder: string, name: string): boolean => fs.existsSync(path.join(folder, name));
    const checkout = path.dirname(path.dirname(path.dirname(serverFile)));
    if (holds(checkout, "pnpm-workspace.yaml")) return checkout;
    let found = serverFile;
    for (let folder = path.dirname(serverFile); isClosed(path.dirname(folder)); folder = path.dirname(folder)) {
      if (holds(folder, "node_modules")) found = folder;
    }
    return found;
  };

  // 1. The agent packages given to the start.
  for (const folder of input.packages) open(folder);
  // 2. Tool folders, and 3. the files a setting names.
  for (const folder of (input.env.PATH ?? "").split(":").filter(path.isAbsolute)) open(folder, toolFolder);
  for (const [name, value] of Object.entries(input.env)) {
    if (!value || !path.isAbsolute(value)) continue;
    if (name.endsWith("_HOME") || name === "GOPATH") open(value);
    else openFile(value);
  }
  for (const file of input.programFiles.filter(path.isAbsolute)) openFile(file);
  // 4. Settings that are links: `~/.name`, and the links directly in such a folder. Not deeper: that can open a project.
  for (const name of entries(home).filter((each) => each.startsWith(".") && each !== ".autobyteus")) {
    const setting = path.join(home, name);
    for (const each of [setting, ...entries(setting).map((entry) => path.join(setting, entry))]) {
      if (isLink(each)) open(each);
    }
  }
  // 5. This node's program and server.
  const programFolder = (real: string): string => withNeighbours(path.dirname(real), PROGRAM_BINARIES, opensTooMuch);
  open(input.program.execPath, programFolder, opensTooMuch);
  const program = follow(input.program.execPath);
  open(input.program.serverFile, (real) => serverPackage(real, program && programFolder(program.real)), opensTooMuch);
  // 6. The added runtime accounts.
  open(path.join(input.dataFolder, RUNTIME_ACCOUNTS_FOLDER), undefined, opensTooMuch);
  // 7. Linux: the display's socket and the SSH agent's.
  if (input.system === "linux") {
    open("/tmp/.X11-unix", undefined, opensTooMuch);
    const agent = input.env.SSH_AUTH_SOCK;
    if (agent && path.isAbsolute(agent)) open(path.dirname(agent), undefined, opensTooMuch);
  }

  // Point 5 takes a whole program folder. Data in it stays closed, except where the server's own file lies in the data.
  const serverFile = realPaths([input.program.serverFile]);
  const closedAgain = data.filter((folder) =>
    [...openedAgain].some((opened) => opened !== folder && inside(opened, folder))
    && !serverFile.some((file) => inside(folder, file)));

  return {
    closed,
    links: [...links].map(([linkPath, target]) => ({ path: linkPath, target })),
    openedAgain: [...openedAgain],
    closedAgain,
    openedOnceMore: [...openedAgain].filter((folder) => closedAgain.some((each) => inside(each, folder))),
    hidden,
  };
};
