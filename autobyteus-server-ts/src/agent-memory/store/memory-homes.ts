import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import type { RootSubjectKind } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { definitionFolderName } from "./definition-folder-name.js";

/**
 * A memory home is a folder that holds memory in one structure: the run folders by family, `semantic/`,
 * `semantic-global/` and `episodic/`. The platform's home is `<data>/memory/`; an application's home is
 * `<data>/applications/<folder>/memory/`, with `<folder>` as its storage has it (record A).
 */

/** The folder of a home that holds the root runs of each kind. */
const RUN_ROOT_FOLDERS: Readonly<Record<RootSubjectKind, string>> = Object.freeze({
  agent: "agents",
  agent_team: "agent_teams",
  agent_org: "agent_orgs",
});
const RUN_ROOT_KINDS = Object.keys(RUN_ROOT_FOLDERS) as RootSubjectKind[];

/** The kind of root run a home's folder holds, or null for a folder that holds no runs. */
export const runKindOfFolder = (folderName: string): RootSubjectKind | null =>
  RUN_ROOT_KINDS.find((kind) => RUN_ROOT_FOLDERS[kind] === folderName) ?? null;

const APPLICATIONS_FOLDER = "applications";
const APPLICATION_MEMORY_FOLDER = "memory";
/** What the run key of a folder in any application's home starts with; a key of the platform's home never does. */
export const APPLICATION_RUN_KEY_PREFIX = `${APPLICATIONS_FOLDER}/`;

const isFolderName = (name: string): boolean =>
  Boolean(name) && name !== "." && name !== ".." && !name.includes("/") && !name.includes("\\");

const isInside = (target: string, folder: string): boolean => target.startsWith(`${folder}${path.sep}`);

/** The names of a folder's direct folders; none when the folder is not there. */
const folderNamesIn = (folder: string): string[] => {
  try {
    return readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return [];
    throw error;
  }
};

/** The paths of one memory home. It creates nothing. */
export class MemoryHome {
  constructor(
    /** The home's absolute folder. */
    readonly dir: string,
    /** The application's folder name, or null for the platform's home. */
    readonly applicationFolderName: string | null,
  ) {}

  /** What a run folder's key in the search index starts with: nothing for the platform's home. */
  get runKeyPrefix(): string {
    return this.applicationFolderName === null ? "" : `${APPLICATIONS_FOLDER}/${this.applicationFolderName}/`;
  }

  runRootDir(kind: RootSubjectKind): string {
    return path.join(this.dir, RUN_ROOT_FOLDERS[kind]);
  }

  /** Every agent's semantic memory folder in this home is a direct child of it. */
  semanticRootDir(): string {
    return path.join(this.dir, "semantic");
  }

  /** The semantic memory every agent of this home shares; a sibling of `semantic/`. */
  globalSemanticDir(): string {
    return path.join(this.dir, "semantic-global");
  }

  /** Every agent's episodic folder of this home and its overview `index.md`. */
  episodicRootDir(): string {
    return path.join(this.dir, "episodic");
  }

  agentSemanticDir(agentDefinitionId: string): string {
    return path.join(this.semanticRootDir(), definitionFolderName(agentDefinitionId));
  }

  /** Named as the agent's semantic folder. */
  agentEpisodicDir(agentDefinitionId: string): string {
    return path.join(this.episodicRootDir(), definitionFolderName(agentDefinitionId));
  }
}

/** The application homes and the runs they hold, by folder name; a run not listed here is in the platform's home. */
type ApplicationHomes = Readonly<{ folders: Set<string>; folderByRun: Map<string, string> }>;

const runEntry = (kind: RootSubjectKind, runId: string): string => `${kind}:${runId}`;

/**
 * Which memory homes exist under one data folder, and which home a run or a path is in. Where a run is, the folders
 * say: the application homes are listed once, at the first question, and that listing is kept in memory. A new run is
 * placed here before its folder exists (`placeRun`); which home it gets is decided elsewhere.
 */
export class MemoryHomes {
  readonly platform: MemoryHome;
  private readonly applicationsRoot: string;
  private applications: ApplicationHomes | null = null;

  /** `memoryDir`: the data folder's `memory/`; application folders are beside it. */
  constructor(memoryDir: string) {
    const platformDir = path.resolve(memoryDir);
    this.platform = new MemoryHome(platformDir, null);
    this.applicationsRoot = path.join(path.dirname(platformDir), APPLICATIONS_FOLDER);
  }

  /** The home of the application with this folder name, whether or not it exists yet. */
  ofApplication(folderName: string): MemoryHome {
    if (!isFolderName(folderName)) throw new Error(`'${folderName}' is not an application folder name.`);
    return new MemoryHome(path.join(this.applicationsRoot, folderName, APPLICATION_MEMORY_FOLDER), folderName);
  }

  /** The platform's home, then every application home, by folder name. */
  list(): MemoryHome[] {
    return [this.platform, ...[...this.applicationHomes().folders].sort().map((folderName) => this.ofApplication(folderName))];
  }

  /**
   * The home of a root run, by its kind and ID. A run ID inside another run (a Team's member) is not a root run; a
   * caller that has such a run has its folder.
   */
  ofRun(kind: RootSubjectKind, runId: string): MemoryHome {
    const folderName = this.applicationHomes().folderByRun.get(runEntry(kind, runId));
    return folderName === undefined ? this.platform : this.ofApplication(folderName);
  }

  /** A new root run's home, known from now on, before its folder exists. */
  placeRun(kind: RootSubjectKind, runId: string, home: MemoryHome): void {
    if (home.applicationFolderName === null) return;
    const { folders, folderByRun } = this.applicationHomes();
    folders.add(home.applicationFolderName);
    folderByRun.set(runEntry(kind, runId), home.applicationFolderName);
  }

  /** The home a path lies in (the home itself included), or null. Read from the path's text; no file is touched. */
  ofPath(target: string): MemoryHome | null {
    const resolved = path.resolve(target);
    if (resolved === this.platform.dir || isInside(resolved, this.platform.dir)) return this.platform;
    if (!isInside(resolved, this.applicationsRoot)) return null;
    const [folderName, memoryFolder] = path.relative(this.applicationsRoot, resolved).split(path.sep);
    return folderName && memoryFolder === APPLICATION_MEMORY_FOLDER ? this.ofApplication(folderName) : null;
  }

  /** The search index's name of a folder in a home: its path there, behind the home's prefix; null outside the homes. */
  runKeyOf(dir: string): string | null {
    const home = this.ofPath(dir);
    return home ? `${home.runKeyPrefix}${path.relative(home.dir, path.resolve(dir)).split(path.sep).join("/")}` : null;
  }

  /** The folder a run key names, or null when it names none inside a home. */
  dirOfRunKey(runKey: string): string | null {
    const segments = runKey.split("/");
    const inApplication = segments[0] === APPLICATIONS_FOLDER;
    if (inApplication && !isFolderName(segments[1] ?? "")) return null;
    const home = inApplication ? this.ofApplication(segments[1]!) : this.platform;
    const dir = path.resolve(home.dir, ...segments.slice(inApplication ? 2 : 0));
    return isInside(dir, home.dir) ? dir : null;
  }

  /** Run folders were moved into application homes: the next question lists the folders again. */
  forget(): void {
    this.applications = null;
  }

  private applicationHomes(): ApplicationHomes {
    if (this.applications) return this.applications;
    const folders = new Set<string>();
    const folderByRun = new Map<string, string>();
    for (const folderName of folderNamesIn(this.applicationsRoot)) {
      const home = this.ofApplication(folderName);
      if (!existsSync(home.dir)) continue;
      folders.add(folderName);
      try {
        for (const kind of RUN_ROOT_KINDS) {
          for (const runId of folderNamesIn(home.runRootDir(kind))) folderByRun.set(runEntry(kind, runId), folderName);
        }
      } catch (error) {
        // One application's unreadable folder never takes the platform's or another application's runs (DESIGN.md rule 7).
        console.warn("MEMORY_HOME_UNREADABLE", { folder: home.dir, reason: error instanceof Error ? error.message : String(error) });
      }
    }
    return (this.applications = { folders, folderByRun });
  }
}

const lookups = new Map<string, MemoryHomes>();

/** The process's one lookup of a data folder's homes, by its `memory/` folder. */
export const memoryHomesOf = (memoryDir: string): MemoryHomes => {
  const key = path.resolve(memoryDir);
  let homes = lookups.get(key);
  if (!homes) {
    homes = new MemoryHomes(key);
    lookups.set(key, homes);
  }
  return homes;
};

/** Run folders under this data folder moved between homes. */
export const memoryHomesChanged = (memoryDir: string): void => {
  lookups.get(path.resolve(memoryDir))?.forget();
};
