import "reflect-metadata";
import path from "node:path";
import { createRequire } from "node:module";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { graphql as graphqlFn, GraphQLSchema } from "graphql";
import { ProjectError } from "../../../../../src/projects/domain/project-errors.js";

const mockProjectService = vi.hoisted(() => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
}));

const mockProjectTaskService = vi.hoisted(() => ({
  listTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  addComment: vi.fn(),
  deleteTask: vi.fn(),
  currentTasksOfTaskWorkers: vi.fn(),
}));

vi.mock("../../../../../src/projects/services/project-service.js", () => ({
  getProjectService: () => mockProjectService,
}));

vi.mock("../../../../../src/projects/services/project-task-service.js", () => ({
  getProjectTaskService: () => mockProjectTaskService,
}));

import { buildGraphqlSchema } from "../../../../../src/api/graphql/schema.js";

const taskView = {
  taskId: "project_task_1",
  projectId: "project_1",
  taskKey: "autobyteus-42",
  title: "Release notes 1.4.87",
  description: "Write release notes for 1.4.87\nInclude Projects and Tasks",
  status: "TODO",
  dependsOnTaskIds: ["project_task_0"],
  partOfTaskId: "project_task_0",
  comments: [{ id: 1, createdAt: "2026-09-26T00:00:01.000Z", text: "Dispatched with this direction." }],
  createdAt: "2026-09-26T00:00:00.000Z",
  updatedAt: "2026-09-26T00:00:00.000Z",
};

describe("Project Tasks GraphQL schema", () => {
  let schema: GraphQLSchema;
  let graphql: typeof graphqlFn;

  beforeAll(async () => {
    schema = await buildGraphqlSchema();
    const require = createRequire(import.meta.url);
    const typeGraphqlRoot = path.dirname(require.resolve("type-graphql"));
    const graphqlPath = require.resolve("graphql", { paths: [typeGraphqlRoot] });
    graphql = (await import(graphqlPath)).graphql as typeof graphqlFn;
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exposes Task list/create/update/delete, and no status mutation", () => {
    const queryFields = Object.keys(schema.getQueryType()?.getFields() ?? {});
    const mutationFields = Object.keys(schema.getMutationType()?.getFields() ?? {});

    expect(queryFields).toContain("projectTasks");
    expect(mutationFields).toEqual(expect.arrayContaining(["createProjectTask", "updateProjectTask", "addProjectTaskComment", "deleteProjectTask"]));
    expect(mutationFields.filter((name) => /projecttask/i.test(name) && /status/i.test(name))).toEqual([]);
    const updateInput = schema.getType("UpdateProjectTaskInput") as { getFields(): Record<string, unknown> };
    expect(Object.keys(updateInput.getFields()).sort()).toEqual(["contextChanges", "dependsOnTaskIds", "description", "partOfTaskId", "projectId", "taskId", "title"]);
    const createInput = schema.getType("CreateProjectTaskInput") as { getFields(): Record<string, unknown> };
    expect(Object.keys(createInput.getFields()).sort()).toEqual(["contextDraft", "dependsOnTaskIds", "description", "partOfTaskId", "projectId", "title"]);
    // Key allocation state is never part of the Project type.
    const projectType = schema.getType("Project") as { getFields(): Record<string, unknown> };
    expect(Object.keys(projectType.getFields())).not.toContain("taskKeys");
    // A Task worker's answer carries no key: the Workspaces tree shows only the Task line (a title, or a Temp task first line) (task-keys-declutter REQ-004).
    const workerTaskType = schema.getType("TaskWorkerTaskView") as { getFields(): Record<string, unknown> };
    expect(Object.keys(workerTaskType.getFields()).sort()).toEqual(["description", "projectId", "status", "taskId", "title"]);
  });

  it("names Task types distinctly from delegated tasks (REQ-012)", () => {
    const typeNames = Object.keys(schema.getTypeMap());
    expect(typeNames).toEqual(expect.arrayContaining(["ProjectTask", "ProjectTaskStatus"]));
    expect(typeNames).not.toContain("Task");
    expect(typeNames).not.toContain("TaskStatus");
  });

  it("returns a Project's Tasks with status as an enum", async () => {
    mockProjectTaskService.listTasks.mockResolvedValue([taskView]);

    const result = await graphql({
      schema,
      source: `query { projectTasks(projectId: "project_1") { taskId projectId taskKey title description status dependsOnTaskIds partOfTaskId comments { id createdAt text } createdAt updatedAt } }`,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ projectTasks: [taskView] });
    expect(mockProjectTaskService.listTasks).toHaveBeenCalledWith("project_1");
  });

  it("answers taskWorkerTasks from typed agent and team run-ID lists in one service call", async () => {
    mockProjectTaskService.currentTasksOfTaskWorkers.mockResolvedValue([
      { execution: { agentRunId: "a1" }, task: { taskId: "project_task_1", projectId: "project_1", title: "Ship it", description: "Ship it", status: "IN_PROGRESS" } },
      { execution: { teamRunId: "t1" }, task: { taskId: "ad_hoc_task_1", projectId: null, title: null, description: "Review it", status: "CANCELLED" } },
      { execution: { teamRunId: "t2" }, task: null },
    ]);

    const result = await graphql({
      schema,
      source: `query { taskWorkerTasks(agentRunIds: ["a1"], teamRunIds: ["t1", "t2"]) { workerKind workerRunId task { taskId projectId title description status } } }`,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ taskWorkerTasks: [
      { workerKind: "agent", workerRunId: "a1", task: { taskId: "project_task_1", projectId: "project_1", title: "Ship it", description: "Ship it", status: "IN_PROGRESS" } },
      { workerKind: "team", workerRunId: "t1", task: { taskId: "ad_hoc_task_1", projectId: null, title: null, description: "Review it", status: "CANCELLED" } },
      { workerKind: "team", workerRunId: "t2", task: null },
    ] });
    expect(mockProjectTaskService.currentTasksOfTaskWorkers).toHaveBeenCalledTimes(1);
    expect(mockProjectTaskService.currentTasksOfTaskWorkers).toHaveBeenCalledWith([{ agentRunId: "a1" }, { teamRunId: "t1" }, { teamRunId: "t2" }]);
  });

  it("forwards create, update and delete inputs", async () => {
    mockProjectTaskService.createTask.mockResolvedValue(taskView);
    mockProjectTaskService.updateTask.mockResolvedValue({ ...taskView, description: "edited" });
    mockProjectTaskService.deleteTask.mockResolvedValue(true);

    const result = await graphql({
      schema,
      source: `mutation {
        created: createProjectTask(input: { projectId: "project_1", title: "T", description: "d", dependsOnTaskIds: ["project_task_0"] }) { taskId status }
        updated: updateProjectTask(input: { projectId: "project_1", taskId: "project_task_1", title: "T", description: "edited", dependsOnTaskIds: [] }) { description }
        deleted: deleteProjectTask(input: { projectId: "project_1", taskId: "project_task_1" })
      }`,
    });

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({
      created: { taskId: "project_task_1", status: "TODO" },
      updated: { description: "edited" },
      deleted: true,
    });
    expect(mockProjectTaskService.createTask).toHaveBeenCalledWith(expect.objectContaining({ projectId: "project_1", title: "T", description: "d", dependsOnTaskIds: ["project_task_0"] }));
    expect(mockProjectTaskService.updateTask).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: "project_1", taskId: "project_task_1", title: "T", description: "edited", dependsOnTaskIds: [] }),
    );
    expect(mockProjectTaskService.deleteTask).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: "project_1", taskId: "project_task_1" }),
    );
  });

  it("passes partOfTaskId by value: omitted stays undefined (keep), null stays null (clear), an ID replaces (task-part-of)", async () => {
    mockProjectTaskService.updateTask.mockResolvedValue(taskView);
    mockProjectTaskService.createTask.mockResolvedValue(taskView);
    const update = (field: string) => graphql({ schema, source: `mutation { updateProjectTask(input: { projectId: "p", taskId: "t", title: "T", description: "d"${field} }) { partOfTaskId } }` });
    for (const [field, expected] of [["", undefined], [", partOfTaskId: null", null], [', partOfTaskId: "project_task_0"', "project_task_0"]] as const) {
      mockProjectTaskService.updateTask.mockClear();
      expect((await update(field)).errors).toBeUndefined();
      expect(mockProjectTaskService.updateTask.mock.calls[0]![0].partOfTaskId).toBe(expected);
    }
    const created = await graphql({ schema, source: `mutation { createProjectTask(input: { projectId: "p", title: "T", description: "d", partOfTaskId: "project_task_0" }) { partOfTaskId } }` });
    expect(created.data).toEqual({ createProjectTask: { partOfTaskId: "project_task_0" } });
    expect(mockProjectTaskService.createTask).toHaveBeenCalledWith(expect.objectContaining({ partOfTaskId: "project_task_0" }));
  });

  it("addProjectTaskComment forwards {projectId, taskId, text} and returns the Task with its thread (task-comments DS-002)", async () => {
    mockProjectTaskService.addComment.mockResolvedValue(taskView);
    const result = await graphql({ schema, source: `mutation { addProjectTaskComment(input: { projectId: "project_1", taskId: "project_task_1", text: "Looks good" }) {
      taskId comments { id createdAt text } } }` });
    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ addProjectTaskComment: { taskId: "project_task_1", comments: taskView.comments } });
    expect(mockProjectTaskService.addComment).toHaveBeenCalledWith(expect.objectContaining({ projectId: "project_1", taskId: "project_task_1", text: "Looks good" }));
    mockProjectTaskService.addComment.mockRejectedValue(new ProjectError("TASK_COMMENT_INVALID", "Comment text is required."));
    const refused = await graphql({ schema, source: `mutation { addProjectTaskComment(input: { projectId: "p", taskId: "t", text: " " }) { taskId } }` });
    expect(refused.errors?.[0]?.extensions).toMatchObject({ code: "TASK_COMMENT_INVALID" });
  });

  it.each([
    ["TASK_DESCRIPTION_REQUIRED"],
    ["TASK_NOT_FOUND"],
    ["PROJECT_NOT_FOUND"],
    ["TASK_DEPENDENCY_INVALID"],
    ["TASK_PARENT_INVALID"],
  ] as const)("maps %s into GraphQL error extensions", async (code) => {
    mockProjectTaskService.updateTask.mockRejectedValue(new ProjectError(code, "failed"));

    const result = await graphql({
      schema,
      source: `mutation { updateProjectTask(input: { projectId: "p", taskId: "t", title: "T", description: "" }) { taskId } }`,
    });

    expect(result.errors?.[0]?.extensions?.code).toBe(code);
  });

  it("serializes Project.openTaskCount", async () => {
    mockProjectService.listProjects.mockResolvedValue([{
      projectId: "project_1",
      name: "autobyteus",
      description: "",
      createdAt: "2026-09-26T00:00:00.000Z",
      updatedAt: "2026-09-26T00:00:00.000Z",
      workspaces: [],
      openTaskCount: 4,
    }]);

    const result = await graphql({ schema, source: `query { projects { projectId openTaskCount } }` });

    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ projects: [{ projectId: "project_1", openTaskCount: 4 }] });
  });
});
