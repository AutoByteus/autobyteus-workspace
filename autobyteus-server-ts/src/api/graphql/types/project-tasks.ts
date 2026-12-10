import {
  Arg,
  Field,
  InputType,
  Int,
  Mutation,
  ObjectType,
  Query,
  Resolver,
  registerEnumType,
} from "type-graphql";
import type { ProjectTaskView, TaskWorkerTaskResult } from "../../../projects/domain/models.js";
import { getProjectTaskService } from "../../../projects/services/project-task-service.js";
import { withProjectErrors } from "./projects.js";

export enum ProjectTaskStatus {
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  DONE = "DONE",
  CANCELLED = "CANCELLED",
}

registerEnumType(ProjectTaskStatus, {
  name: "ProjectTaskStatus",
});

@ObjectType()
export class ProjectTaskContextFile {
  @Field(() => String) storedFilename!: string;
  @Field(() => String) displayName!: string;
  @Field(() => String) mimeType!: string;
  @Field(() => Int) sizeBytes!: number;
  @Field(() => String) locator!: string;
}
@InputType()
export class ProjectTaskContextDraftInput {
  @Field(() => String) draftId!: string;
  @Field(() => [String]) storedFilenames!: string[];
}
@InputType()
export class ProjectTaskContextChangesInput {
  @Field(() => String, {nullable: true}) draftId?: string;
  @Field(() => [String], {nullable: true}) addStoredFilenames?: string[];
  @Field(() => [String], {nullable: true}) removeStoredFilenames?: string[];
}

@ObjectType()
export class TaskRootDelegatingRun {
  @Field(() => String) kind!: string;
  @Field(() => String) runId!: string;
}
/** Where a Task's worker opens, as its tree's row opens (autobyteus-461 SR-086 G-F1). */
@ObjectType()
export class TaskRootOpenTarget {
  @Field(() => String) runKind!: string;
  @Field(() => String) runId!: string;
  @Field(() => String) agentRunId!: string;
  @Field(() => String, { nullable: true }) nodeId?: string;
}
@ObjectType()
export class TaskRootStartError {
  @Field(() => String) code!: string;
  @Field(() => String) message!: string;
}
/** The one agent or team a Task was handed to (its latest assignment), with the worker's own live status. */
@ObjectType()
export class TaskRoot {
  @Field(() => String) kind!: string;
  @Field(() => String, { nullable: true }) recipientAddress!: string | null;
  @Field(() => String, { nullable: true }) displayName!: string | null;
  @Field(() => String) ingressAgentRunId!: string;
  @Field(() => String, { nullable: true }) teamRunId!: string | null;
  @Field(() => TaskRootDelegatingRun) delegatingRun!: TaskRootDelegatingRun;
  /**
   * The run whose view lists its row (SR-080): the top of its delegation tree, or, when that top is a unit run of an Org
   * (CM-3), the Org run that holds the unit (`listedTopRunOf`, autobyteus-696). The Task page opens this run's view with
   * the worker's row selected.
   */
  @Field(() => TaskRootDelegatingRun, { nullable: true }) topRun!: TaskRootDelegatingRun | null;
  /** Where the worker opens (G-F1): its agent run, or its team run at its coordinator; null is a row error. */
  @Field(() => TaskRootOpenTarget, { nullable: true }) openTarget!: TaskRootOpenTarget | null;
  @Field(() => String) start!: string;
  @Field(() => TaskRootStartError, { nullable: true }) startError!: TaskRootStartError | null;
  @Field(() => Boolean) closed!: boolean;
  @Field(() => String) status!: string;
  /** The worker's latest turn failed and the failure is still open; only an open Task's `offline` worker has one (autobyteus-83). */
  @Field(() => Boolean) lastTurnFailed!: boolean;
}

/** One comment of a Project Task: its number within the Task, the server time it was added, its text. */
@ObjectType()
export class ProjectTaskComment {
  @Field(() => Int) id!: number;
  @Field(() => String) createdAt!: string;
  @Field(() => String) text!: string;
}

@ObjectType()
export class ProjectTask {
  @Field(() => TaskRoot, { nullable: true }) root!: TaskRoot | null;
  @Field(() => [ProjectTaskContextFile]) contextFiles!: ProjectTaskContextFile[];
  @Field(() => String)
  taskId!: string;

  @Field(() => String)
  projectId!: string;

  /** The readable key `<prefix>-<number>`; display only (the identity stays `taskId`). */
  @Field(() => String)
  taskKey!: string;

  /** The Task's one-line name, given by its writer. */
  @Field(() => String)
  title!: string;

  @Field(() => String)
  description!: string;

  @Field(() => ProjectTaskStatus)
  status!: ProjectTaskStatus;

  /** Other Tasks of the same Project this Task depends on (informs only). */
  @Field(() => [String])
  dependsOnTaskIds!: string[];

  /** The Task of the same Project this Task is part of (its parent); null when none. */
  @Field(() => String, { nullable: true })
  partOfTaskId!: string | null;

  /** The comment thread, oldest first; add only. */
  @Field(() => [ProjectTaskComment])
  comments!: ProjectTaskComment[];

  @Field(() => String)
  createdAt!: string;

  @Field(() => String)
  updatedAt!: string;
}

@InputType()
export class CreateProjectTaskInput {
  @Field(() => ProjectTaskContextDraftInput, {nullable: true}) contextDraft?: ProjectTaskContextDraftInput;
  @Field(() => String)
  projectId!: string;

  @Field(() => String)
  title!: string;

  @Field(() => String)
  description!: string;

  /** Same-Project Task IDs; omitted means none. */
  @Field(() => [String], { nullable: true })
  dependsOnTaskIds?: string[] | null;

  /** The parent, a same-Project Task ID; omitted or null means none. */
  @Field(() => String, { nullable: true })
  partOfTaskId?: string | null;
}

@InputType()
export class UpdateProjectTaskInput {
  @Field(() => ProjectTaskContextChangesInput, {nullable: true}) contextChanges?: ProjectTaskContextChangesInput;
  @Field(() => String)
  projectId!: string;

  @Field(() => String)
  taskId!: string;

  @Field(() => String)
  title!: string;

  @Field(() => String)
  description!: string;

  /** Replaces the stored list when supplied (`[]` clears it); omitted keeps it. */
  @Field(() => [String], { nullable: true })
  dependsOnTaskIds?: string[] | null;

  /** A same-Project Task ID replaces the parent, null clears it, omitted keeps it. */
  @Field(() => String, { nullable: true })
  partOfTaskId?: string | null;
}

@InputType()
export class AddProjectTaskCommentInput {
  @Field(() => String) projectId!: string;
  @Field(() => String) taskId!: string;
  @Field(() => String) text!: string;
}

@InputType()
export class DeleteProjectTaskInput {
  @Field(() => String)
  projectId!: string;

  @Field(() => String)
  taskId!: string;
}

/** A Task with no Project ("Temp task"); read only. */
@ObjectType()
export class TaskWithoutProject {
  @Field(() => String) taskId!: string;
  @Field(() => String) description!: string;
  @Field(() => ProjectTaskStatus) status!: ProjectTaskStatus;
  @Field(() => [String]) referenceFiles!: string[];
  @Field(() => String) createdAt!: string;
  @Field(() => String) updatedAt!: string;
  @Field(() => TaskRoot, { nullable: true }) root!: TaskRoot | null;
}

/** The current Task of a Task worker; `projectId` null means a Temp task. */
@ObjectType()
export class TaskWorkerTaskView {
  @Field(() => String) taskId!: string;
  @Field(() => String, { nullable: true }) projectId!: string | null;
  /** A Project Task's title; null for a Temp task, which has none. */
  @Field(() => String, { nullable: true }) title!: string | null;
  @Field(() => String) description!: string;
  @Field(() => ProjectTaskStatus) status!: ProjectTaskStatus;
}
/** One Task worker (a task Agent or task Team copy) and its current Task; `task` is null when it has none. */
@ObjectType()
export class TaskWorkerTask {
  @Field(() => String) workerKind!: "agent" | "team";
  @Field(() => String) workerRunId!: string;
  @Field(() => TaskWorkerTaskView, { nullable: true }) task!: TaskWorkerTaskView | null;
}

const toGraphqlTaskWorkerTask = ({ execution, task }: TaskWorkerTaskResult): TaskWorkerTask => ({
  ...("agentRunId" in execution ? { workerKind: "agent", workerRunId: execution.agentRunId } : { workerKind: "team", workerRunId: execution.teamRunId }),
  task: task && { ...task, status: task.status as ProjectTaskStatus },
});

const toGraphqlTask = (task: ProjectTaskView): ProjectTask => ({
  root: task.root,
  contextFiles: task.contextFiles,
  taskId: task.taskId,
  projectId: task.projectId,
  taskKey: task.taskKey,
  title: task.title,
  description: task.description,
  status: task.status as ProjectTaskStatus,
  dependsOnTaskIds: [...task.dependsOnTaskIds],
  partOfTaskId: task.partOfTaskId,
  comments: task.comments.map(({ id, createdAt, text }) => ({ id, createdAt, text })),
  createdAt: task.createdAt,
  updatedAt: task.updatedAt,
});

/**
 * Transport for Project Tasks. There is deliberately no status mutation here:
 * users only create, edit the title and description of, and delete Tasks.
 */
@Resolver()
export class ProjectTaskResolver {
  private get service() {
    return getProjectTaskService();
  }

  @Query(() => [ProjectTask])
  async projectTasks(@Arg("projectId", () => String) projectId: string): Promise<ProjectTask[]> {
    return withProjectErrors(async () => (await this.service.listTasks(projectId)).map(toGraphqlTask));
  }

  @Query(() => [TaskWithoutProject])
  async tasksWithoutProject(): Promise<TaskWithoutProject[]> {
    return withProjectErrors(async () => (await this.service.listTasksWithoutProject()).map((task) => ({
      ...task, status: task.status as ProjectTaskStatus,
    })));
  }

  /** The current Task of each listed task Agent and task Team copy, in one read (agents first, then teams). */
  @Query(() => [TaskWorkerTask])
  async taskWorkerTasks(
    @Arg("agentRunIds", () => [String]) agentRunIds: string[],
    @Arg("teamRunIds", () => [String]) teamRunIds: string[],
  ): Promise<TaskWorkerTask[]> {
    return withProjectErrors(async () => (await this.service.currentTasksOfTaskWorkers([
      ...agentRunIds.map((agentRunId) => ({ agentRunId })), ...teamRunIds.map((teamRunId) => ({ teamRunId })),
    ])).map(toGraphqlTaskWorkerTask));
  }

  @Mutation(() => ProjectTask)
  async createProjectTask(
    @Arg("input", () => CreateProjectTaskInput) input: CreateProjectTaskInput,
  ): Promise<ProjectTask> {
    return withProjectErrors(async () => toGraphqlTask(await this.service.createTask(input)));
  }

  @Mutation(() => ProjectTask)
  async updateProjectTask(
    @Arg("input", () => UpdateProjectTaskInput) input: UpdateProjectTaskInput,
  ): Promise<ProjectTask> {
    return withProjectErrors(async () => toGraphqlTask(await this.service.updateTask(input)));
  }

  /** Adds one comment (the text); the server sets its number and time. Returns the Task. */
  @Mutation(() => ProjectTask)
  async addProjectTaskComment(
    @Arg("input", () => AddProjectTaskCommentInput) input: AddProjectTaskCommentInput,
  ): Promise<ProjectTask> {
    return withProjectErrors(async () => toGraphqlTask(await this.service.addComment(input)));
  }

  @Mutation(() => Boolean)
  async deleteProjectTask(
    @Arg("input", () => DeleteProjectTaskInput) input: DeleteProjectTaskInput,
  ): Promise<boolean> {
    return withProjectErrors(() => this.service.deleteTask(input));
  }
}
