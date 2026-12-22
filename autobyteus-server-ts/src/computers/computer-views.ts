import type { CreatedComputer } from "./computer-calls.js";
import { pathInComputerOf } from "./computer-container-spec.js";
import { nameInComputer } from "./computer-folders.js";
import type { ComputerSummary } from "./computer-lifecycle.js";
import type { ComputerRecord, ComputerState } from "./computer-records-store.js";
import { COMPUTER_LIMITS } from "./computer-settings.js";

/** A computer's image download while it starts (DS-L3): its desktop, AutoByteus for computers, or a new release. */
export type ComputerProgress = Readonly<{ what: "desktop" | "autobyteus" | "release"; version: string | null; doneBytes: number; totalBytes: number }>;

/** What its last start or creation left to say (C-E `note`). */
export type ComputerNote =
  | Readonly<{ code: "createdStopped" }>
  | Readonly<{ code: "foldersLeftOut"; names: readonly string[] }>
  | Readonly<{ code: "startFailed"; message: string }>;

/** The labels of a temporary computer's run (A-12, A-13): its agent and conversation, and its application if any. */
export type RunLabels = Readonly<{
  agentName: string | null;
  conversation: string | null;
  application: Readonly<{ applicationId: string; name: string }> | null;
}>;

export type ComputerListOwner =
  | Readonly<{ kind: "user"; name: string }>
  | Readonly<{ kind: "run"; runId: string } & RunLabels>;

/** One computer in the app's list (C-E `GET /rest/computers`). */
export type ComputerListItem = Readonly<{
  computerId: string;
  kind: "plain" | "autobyteus";
  state: Exclude<ComputerState, "removing">;
  owner: ComputerListOwner;
  folders: readonly string[];
  appliedFolders: readonly string[];
  nodeId: string | null;
  nodeAddress: string | null;
  newRelease: string | null;
  progress: ComputerProgress | null;
  note: ComputerNote | null;
}>;

export type ComputersView = Readonly<{
  computers: readonly ComputerListItem[];
  limits: Readonly<{ running: number; kept: number }>;
  firstDownload: Readonly<{ plain: boolean; autobyteus: boolean }>;
}>;

/** One computer an agent may use (C-F `list_computers`). */
export type UsableComputer = Readonly<{
  computerId: string;
  name: string | null;
  kind: "plain" | "autobyteus";
  state: "starting" | "running" | "stopped";
  temporary: boolean;
  folders: readonly string[];
}>;

/** The images a new container of each kind starts from now (`computer-images.ts`), `null` when unknown. */
export type CurrentImages = Readonly<{ plain: string | null; node: string | null }>;

export const kindOf = (record: Pick<ComputerRecord, "node">): "plain" | "autobyteus" => (record.node ? "autobyteus" : "plain");

/** The release in an image's tag (`autobyteus/autobyteus-server:1.6.1` → `1.6.1`); `null` for a digest or no tag. */
export const releaseOf = (image: string): string | null => {
  if (image.includes("@")) return null;
  const tag = image.slice(image.lastIndexOf("/") + 1).split(":")[1];
  return tag ?? null;
};

/** The release a kept computer With AutoByteus gets at its next start, or `null` (UC-022). */
const newReleaseOf = (record: ComputerRecord, images: CurrentImages): string | null =>
  record.owner.kind === "user" && record.node && images.node && record.image !== images.node ? releaseOf(images.node) : null;

/** The list names of a kept computer's applied folders (their names in the computer, mapped back to the list's names). */
const appliedNamesOf = (record: ComputerRecord, listedNames: readonly string[]): string[] => {
  const candidates = record.owner.kind === "user" ? [...record.owner.folders, ...listedNames] : [];
  return (record.applied?.folders ?? []).map((folder) => candidates.find((name) => nameInComputer(name) === folder.name) ?? folder.name);
};

/** The app's list (DS-006), oldest first; a computer being removed is not listed. */
export const computersViewOf = (input: Readonly<{
  records: readonly ComputerRecord[];
  labels: ReadonlyMap<string, RunLabels>;
  progress: ReadonlyMap<string, ComputerProgress>;
  notes: ReadonlyMap<string, ComputerNote>;
  images: CurrentImages;
  listedNames: readonly string[];
}>): ComputersView => {
  const items = [...input.records]
    .filter((record) => record.state !== "removing")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((record): ComputerListItem => {
      const appliedFolders = appliedNamesOf(record, input.listedNames);
      const owner: ComputerListOwner = record.owner.kind === "user"
        ? Object.freeze({ kind: "user", name: record.owner.name })
        : Object.freeze({ kind: "run", runId: record.owner.runId, ...(input.labels.get(record.owner.runId) ?? { agentName: null, conversation: null, application: null }) });
      return Object.freeze({
        computerId: record.computerId,
        kind: kindOf(record),
        state: record.state as Exclude<ComputerState, "removing">,
        owner,
        folders: Object.freeze(record.owner.kind === "user" ? [...record.owner.folders] : appliedFolders),
        appliedFolders: Object.freeze(appliedFolders),
        nodeId: record.node?.nodeId ?? null,
        nodeAddress: record.node ? `127.0.0.1:${record.node.port}` : null,
        newRelease: newReleaseOf(record, input.images),
        progress: input.progress.get(record.computerId) ?? null,
        note: input.notes.get(record.computerId) ?? null,
      });
    });
  const hasCurrent = (kind: "plain" | "autobyteus", image: string | null) =>
    image !== null && input.records.some((record) => kindOf(record) === kind && record.image === image);
  return Object.freeze({
    computers: Object.freeze(items),
    limits: Object.freeze({ running: COMPUTER_LIMITS.maxRunning, kept: COMPUTER_LIMITS.maxKept }),
    firstDownload: Object.freeze({ plain: !hasCurrent("plain", input.images.plain), autobyteus: !hasCurrent("autobyteus", input.images.node) }),
  });
};

/** A computer as an agent's `list_computers` shows it (C-F). */
export const usableComputerOf = (record: ComputerRecord): UsableComputer => Object.freeze({
  computerId: record.computerId,
  name: record.owner.kind === "user" ? record.owner.name : null,
  kind: kindOf(record),
  state: record.state === "ready" ? "running" : record.state === "starting" ? "starting" : "stopped",
  temporary: record.owner.kind === "run",
  folders: Object.freeze(record.owner.kind === "user" ? [...record.owner.folders] : (record.applied?.folders ?? []).map((folder) => folder.name)),
});

/** What `create_computer` answers (data-contract §1.1): its folders are the ones its container got (`applied`). */
export const createdComputerOf = (record: ComputerRecord, node: CreatedComputer["node"]): CreatedComputer => Object.freeze({
  computerId: record.computerId,
  name: record.owner.kind === "user" ? record.owner.name : null,
  workspaceFolder: record.workspaceFolder,
  sharedFolders: (record.applied?.folders ?? []).map((folder) => Object.freeze({
    name: folder.name, pathInComputer: pathInComputerOf(folder), access: folder.writable ? "read, write" as const : "read" as const,
  })),
  node,
});

/** A starting or ready computer as `ComputerManager` announces it (DS-R1) and lists it for applications. */
export const summaryOf = (record: ComputerRecord): ComputerSummary => Object.freeze({
  computerId: record.computerId,
  state: record.state === "ready" ? "ready" : "starting",
  kind: kindOf(record),
  owner: record.owner,
  createdAt: record.createdAt,
});
