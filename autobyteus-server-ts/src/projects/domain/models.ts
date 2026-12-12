import type { ProjectTaskContextFile, ProjectTaskContextFileView, ProjectTaskContextDraft, ProjectTaskContextChanges } from "./project-task-context.js";
import type { ProjectTaskStatus } from "./task-status.js";
import type { TaskExecutionReference } from "../../agent-collaboration/execution/task/task-execution-reference.js";

/** A workspace link as persisted inside a Project record. */
export interface ProjectWorkspaceLink {
  /** Canonical absolute folder path on this node; registration is not required. */
  workspaceRootPath: string;
  description: string;
}

export type { ProjectTaskStatus } from "./task-status.js";

/** A Task as persisted in `<projectId>/tasks/<taskId>/task.json` (which also records its `projectId`). Its title is its one-line name; the description is the content. */
export interface ProjectTask {
  taskId: string;
  /** The readable key `<prefix>-<number>`, assigned at creation and never changed. */
  taskKey: string;
  /** The Task's one-line name, given by its writer: trimmed, not blank, no length limit. */
  title: string;
  description: string;
  status: ProjectTaskStatus;
  contextFiles?: ProjectTaskContextFile[];
  /** Other Tasks of the same Project this Task depends on (informs only); absent in a file means none. */
  dependsOnTaskIds: string[];
  /** The Task of the same Project this Task is part of (its parent, one level only); null (or absent in a file) means none. */
  partOfTaskId: string | null;
  /** The Task's comment thread, oldest first (ID order); add only. Absent in a file means none. */
  comments: ProjectTaskComment[];
  createdAt: string;
  updatedAt: string;
}

/** One comment of a Project Task: its number within the Task (1, 2, 3, …; never reused), the server time it was added, its text. */
export interface ProjectTaskComment {
  id: number;
  createdAt: string;
  text: string;
}

/** Where a Task lives: under its Project, or (`projectId: null`) as an ad-hoc Task with no Project. */
export type TaskLocation = Readonly<{ projectId: string | null; taskId: string }>;

/** The recorded identity and status of a Task after an update by its unique id or key. */
export interface TaskAcknowledgementView {
  projectId: string | null;
  taskId: string;
  /** The agent-facing Task ID: a Project Task's key, or a Task with no Project's ID. */
  taskReference: string;
  /** A Project Task's title; absent for a Task with no Project. */
  title?: string;
  status: ProjectTaskStatus;
  /** A Project Task's dependencies (stored long IDs); absent for a Task with no Project. */
  dependsOnTaskIds?: string[];
  /** A Project Task's parent (stored long ID or null); absent for a Task with no Project. */
  partOfTaskId?: string | null;
  /** The saved context files this update attached, in request order, with their local paths; present only when it attached any. */
  attachedContextFiles?: ProjectTaskContextFileView[];
  /** The keys of the open parts this update closed with their parent (DONE or CANCELLED); present only when it closed any. */
  closedPartReferences?: string[];
  /** The keys of the open parts this update tried to close with their parent but could not; present only when any. */
  partsNotClosedReferences?: string[];
}

/** A Project as persisted in `<appDataDir>/projects/<projectId>/project.json`; its Tasks live in their own folders. */
export interface Project {
  projectId: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  workspaces: ProjectWorkspaceLink[];
  /** Task key allocation state; internal to the store and never returned by any API. */
  taskKeys: ProjectTaskKeys;
}

/** A Project's key prefix (fixed when it was first keyed) and the highest Task number ever assigned in it. */
export interface ProjectTaskKeys {
  prefix: string;
  lastNumber: number;
}

export type ProjectWorkspaceAvailability = "AVAILABLE" | "UNREGISTERED";

/** A stored link plus fields resolved at read time; never persisted. */
export interface ProjectWorkspaceView extends ProjectWorkspaceLink {
  displayName: string;
  availability: ProjectWorkspaceAvailability;
}

export interface ProjectView extends Omit<Project, "workspaces" | "taskKeys"> {
  workspaces: ProjectWorkspaceView[];
  /** Number of open Tasks (status not `DONE` or `CANCELLED`); computed at read time. */
  openTaskCount: number;
  taskCount: number;
}

/** The live status words of a Task's root (the worker's own status). */
export type TaskRootStatus = "running" | "initializing" | "idle" | "error" | "offline";

/**
 * A Task's root: its latest `assigned` entry, i.e. the one agent or team the Task was handed to.
 * `status` is the worker's own live status; it is `offline` when the assignment is closed (Task DONE or CANCELLED),
 * failed to start, or its own run is not active.
 */
export interface TaskRootView {
  kind: "agent" | "team";
  /** The address it was delegated to; null when recorded before it was kept. */
  recipientAddress: string | null;
  /** Its name (SR-091): its slot, as its row and its own view name it; null when its address was not kept. */
  displayName: string | null;
  /** The agent run, or the team's coordinator: the run that opens it. */
  ingressAgentRunId: string;
  teamRunId: string | null;
  /** The run that delegated it (one hop), for display. */
  delegatingRun: { kind: "agent" | "agent_team" | "agent_org"; runId: string };
  /**
   * The run whose view lists its row (SR-080, DS-11): the top of its delegation tree, or, when that top is a unit run of an
   * Org (CM-3), the Org run that holds the unit (`listedTopRunOf`, autobyteus-696). The Task page opens this run's view
   * with the worker's row selected, as base opened its host. Derived, never stored.
   */
  topRun: { kind: "agent" | "agent_team" | "agent_org"; runId: string } | null;
  /**
   * Where the worker opens, as every row of its tree opens (`openTargetOf`, SR-083; autobyteus-461 SR-086 G-F1): its agent
   * run, or its team run at its coordinator; a peer's run names its node. `null` is a row error (no coordinator known).
   */
  openTarget: { runKind: "agent" | "agent_team"; runId: string; agentRunId: string; nodeId?: string } | null;
  start: "starting" | "started" | "failed";
  startError: { code: string; message: string } | null;
  closed: boolean;
  status: TaskRootStatus;
  /**
   * The worker's latest turn failed and the failure is still open (autobyteus-83): only for an open Task whose worker is
   * `offline` (a closed Task, DEC-018, a start that failed or a peer's run reads `false`).
   */
  lastTurnFailed: boolean;
}

/** What the Task root's live feed message carries: the worker's status and whether its failure is open. */
export interface TaskRootLiveStatus {
  status: TaskRootStatus;
  lastTurnFailed: boolean;
}

/** A Task as returned to clients; `projectId` is added for client keying and is not stored in the Task. */
export interface ProjectTaskView extends Omit<ProjectTask, "contextFiles"> {
  contextFiles: ProjectTaskContextFileView[];
  projectId: string;
  root: TaskRootView | null;
}

/** A Task with no Project ("Temp task") as returned to clients; read only. */
export interface TaskWithoutProjectView {
  taskId: string;
  description: string;
  status: ProjectTaskStatus;
  referenceFiles: string[];
  createdAt: string;
  updatedAt: string;
  root: TaskRootView | null;
}

/** The current Task of a Task worker (the copy that is that Task's root); `projectId` null means a Temp task. */
export interface TaskWorkerTaskView {
  taskId: string;
  projectId: string | null;
  /** A Project Task's title; null for a Temp task, which has none. */
  title: string | null;
  description: string;
  status: ProjectTaskStatus;
}

/** One Task worker's answer: null when it is no Task's root, or its Task (or that Task's Project) no longer exists. */
export interface TaskWorkerTaskResult {
  execution: TaskExecutionReference;
  task: TaskWorkerTaskView | null;
}

export interface ProjectWorkspaceInput { workspaceRootPath: string; description?: string | null }

export interface CreateProjectCommand {
  workspaces?: ProjectWorkspaceInput[] | null;
  name: string;
  description?: string | null;
}

export interface UpdateProjectCommand {
  workspaces?: ProjectWorkspaceInput[] | null;
  projectId: string;
  name: string;
  description?: string | null;
}

/** Omission-preserving command, distinct from the active full-form update. */
export interface PatchProjectCommand {
  projectId: string;
  name?: string;
  description?: string;
  workspaces?: ProjectWorkspaceInput[];
}

export interface AddProjectWorkspaceCommand {
  projectId: string;
  workspaceRootPath: string;
  description?: string | null;
}

export interface UpdateProjectWorkspaceCommand {
  projectId: string;
  workspaceRootPath: string;
  description?: string | null;
}

export interface RemoveProjectWorkspaceCommand {
  projectId: string;
  workspaceRootPath: string;
}

export interface CreateProjectTaskCommand {
  contextDraft?: ProjectTaskContextDraft | null;
  projectId: string;
  title: string;
  description: string;
  /** Same-Project Task IDs; omitted or null means none. */
  dependsOnTaskIds?: string[] | null;
  /** The parent: a same-Project Task ID; omitted or null means none. */
  partOfTaskId?: string | null;
}

export interface UpdateProjectTaskCommand {
  projectId: string;
  taskId: string;
  title?: string;
  description?: string;
  status?: ProjectTaskStatus;
  contextChanges?: ProjectTaskContextChanges | null;
  /** Replaces the stored list when supplied (`[]` clears it); omitted or null keeps it. */
  dependsOnTaskIds?: string[] | null;
  /** A same-Project Task ID replaces the parent, null clears it, omitted (undefined) keeps it. */
  partOfTaskId?: string | null;
}

/**
 * Agent-tool create of a Project Task with node-local source files, copied into its saved context.
 * Tool-facing only: local paths never travel on the GraphQL-reachable `CreateProjectTaskCommand`.
 */
export interface CreateTaskWithLocalContextFilesCommand {
  projectId: string;
  title: string;
  description: string;
  /** Normalized absolute node-local file paths; may be empty. */
  localContextFiles: string[];
  /** Tasks of the same Project this one depends on, each by key or long ID; omitted means none. */
  dependsOn?: string[];
  /** The parent, a Task of the same Project by key or long ID; omitted means none. */
  partOf?: string;
}

/**
 * A patch of any Task (Project or ad-hoc) by its unique id, or a Project Task by its key. `localContextFiles` (Project Tasks only)
 * are copied in and appended to the saved context; existing saved context is never removed.
 */
export interface UpdateTaskByIdCommand {
  taskId: string;
  /** A Project Task's new title; a Task with no Project has none (TASK_TITLE_INVALID). */
  title?: string;
  description?: string;
  status?: ProjectTaskStatus;
  localContextFiles?: string[];
  /** Replaces a Project Task's dependencies, each by key or long ID (`[]` clears); omitted keeps them. */
  dependsOn?: string[];
  /** Replaces a Project Task's parent, by key or long ID; "" or null clears it; omitted keeps it. */
  partOf?: string | null;
  /** Text appended to a Project Task as one new comment; the description is not changed. */
  addComment?: string;
}

/** The app's add of one comment to a Project Task (GraphQL). */
export interface AddProjectTaskCommentCommand {
  projectId: string;
  taskId: string;
  text: string;
}

export interface DeleteProjectTaskCommand {
  projectId: string;
  taskId: string;
}
