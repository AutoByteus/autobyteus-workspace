import { z } from "zod";
import type { ProjectTaskView, ProjectView, TaskLocation, TaskRootView, TaskWithoutProjectView } from "../domain/models.js";
import { PROJECT_TASK_STATUSES } from "../domain/task-status.js";

/**
 * The `/ws/projects` change feed (server → client, one JSON message per frame). Views are the
 * GraphQL shapes field for field, so a client applies events and snapshot reads alike.
 */
export type TaskScope = Readonly<{ kind: "project"; projectId: string }> | Readonly<{ kind: "no_project" }>;
export const taskScopeOf = (location: TaskLocation): TaskScope =>
  location.projectId === null ? { kind: "no_project" } : { kind: "project", projectId: location.projectId };

const text = z.string().min(1);
const scopeSchema = z.union([
  z.strictObject({ kind: z.literal("project"), projectId: text }),
  z.strictObject({ kind: z.literal("no_project") }),
]);
const statusSchema = z.enum(["running", "initializing", "idle", "error", "offline"]);
const rootSchema = z.strictObject({
  kind: z.enum(["agent", "team"]),
  recipientAddress: text.nullable(),
  displayName: text.nullable(),
  ingressAgentRunId: text,
  teamRunId: text.nullable(),
  delegatingRun: z.strictObject({ kind: z.enum(["agent", "agent_team", "agent_org"]), runId: text }),
  topRun: z.strictObject({ kind: z.enum(["agent", "agent_team", "agent_org"]), runId: text }).nullable(),
  openTarget: z.strictObject({ runKind: z.enum(["agent", "agent_team"]), runId: text, agentRunId: text, nodeId: text.nullable() }).nullable(),
  start: z.enum(["starting", "started", "failed"]),
  startError: z.strictObject({ code: text, message: z.string() }).nullable(),
  closed: z.boolean(),
  status: statusSchema,
});
const taskStatusSchema = z.enum(PROJECT_TASK_STATUSES);
const projectTaskSchema = z.strictObject({
  contextFiles: z.array(z.strictObject({ storedFilename: text, displayName: z.string(), mimeType: z.string(), sizeBytes: z.number().int(), locator: text })),
  taskId: text, projectId: text, taskKey: text, title: text, description: z.string(), status: taskStatusSchema, dependsOnTaskIds: z.array(text),
  partOfTaskId: text.nullable(), comments: z.array(z.strictObject({ id: z.number().int().positive(), createdAt: text, text })),
  createdAt: text, updatedAt: text, root: rootSchema.nullable(),
});
const taskWithoutProjectSchema = z.strictObject({
  taskId: text, description: z.string(), status: taskStatusSchema, referenceFiles: z.array(z.string()),
  createdAt: text, updatedAt: text, root: rootSchema.nullable(),
});
const projectSchema = z.strictObject({
  projectId: text, name: z.string(), description: z.string(), createdAt: text, updatedAt: text,
  workspaces: z.array(z.strictObject({
    workspaceRootPath: z.string(), displayName: z.string(), description: z.string(),
    availability: z.enum(["AVAILABLE", "UNREGISTERED"]),
  })),
  openTaskCount: z.number().int(), taskCount: z.number().int(),
});

export const ProjectChangeMessageSchema = z.union([
  z.strictObject({ type: z.literal("connected") }),
  z.strictObject({ type: z.literal("project_upserted"), project: projectSchema }),
  z.strictObject({ type: z.literal("project_removed"), projectId: text }),
  z.strictObject({ type: z.literal("task_upserted"), scope: z.strictObject({ kind: z.literal("project"), projectId: text }), task: projectTaskSchema }),
  z.strictObject({ type: z.literal("task_upserted"), scope: z.strictObject({ kind: z.literal("no_project") }), task: taskWithoutProjectSchema }),
  z.strictObject({ type: z.literal("task_removed"), scope: scopeSchema, taskId: text }),
  z.strictObject({ type: z.literal("task_worker_status"), scope: scopeSchema, taskId: text, status: statusSchema, lastTurnFailed: z.boolean() }),
]);
export type ProjectChangeMessage = z.infer<typeof ProjectChangeMessageSchema>;
/** The Task view a `task_upserted` carries, by scope. */
export type TaskChangeView =
  | Readonly<{ kind: "project"; projectId: string; task: ProjectTaskView }>
  | Readonly<{ kind: "no_project"; task: TaskWithoutProjectView }>;

/** The exact writer: one validated JSON frame. */
export const serializeProjectChangeMessage = (message: ProjectChangeMessage): string =>
  JSON.stringify(ProjectChangeMessageSchema.parse(message));

const rootWire = (root: TaskRootView | null) => root && {
  kind: root.kind, recipientAddress: root.recipientAddress, displayName: root.displayName, ingressAgentRunId: root.ingressAgentRunId, teamRunId: root.teamRunId,
  delegatingRun: { kind: root.delegatingRun.kind, runId: root.delegatingRun.runId },
  topRun: root.topRun && { kind: root.topRun.kind, runId: root.topRun.runId },
  openTarget: root.openTarget && { runKind: root.openTarget.runKind, runId: root.openTarget.runId, agentRunId: root.openTarget.agentRunId,
    nodeId: root.openTarget.nodeId ?? null },
  start: root.start,
  startError: root.startError && { code: root.startError.code, message: root.startError.message }, closed: root.closed, status: root.status,
};
/** GraphQL `ProjectTask` fields only (no server paths). */
export const projectTaskWire = (task: ProjectTaskView) => ({
  contextFiles: task.contextFiles.map(({ storedFilename, displayName, mimeType, sizeBytes, locator }) =>
    ({ storedFilename, displayName, mimeType, sizeBytes, locator })),
  taskId: task.taskId, projectId: task.projectId, taskKey: task.taskKey, title: task.title, description: task.description, status: task.status,
  dependsOnTaskIds: [...task.dependsOnTaskIds], partOfTaskId: task.partOfTaskId,
  comments: task.comments.map(({ id, createdAt, text }) => ({ id, createdAt, text })), createdAt: task.createdAt, updatedAt: task.updatedAt, root: rootWire(task.root),
});
export const taskWithoutProjectWire = (task: TaskWithoutProjectView) => ({
  taskId: task.taskId, description: task.description, status: task.status, referenceFiles: [...task.referenceFiles],
  createdAt: task.createdAt, updatedAt: task.updatedAt, root: rootWire(task.root),
});
/** GraphQL `Project` fields only. */
export const projectWire = (project: ProjectView) => ({
  projectId: project.projectId, name: project.name, description: project.description, createdAt: project.createdAt, updatedAt: project.updatedAt,
  workspaces: project.workspaces.map(({ workspaceRootPath, displayName, description, availability }) =>
    ({ workspaceRootPath, displayName, description, availability })),
  openTaskCount: project.openTaskCount, taskCount: project.taskCount,
});
