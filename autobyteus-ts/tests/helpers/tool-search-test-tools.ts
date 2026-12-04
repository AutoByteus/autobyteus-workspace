import { BaseTool } from '../../src/tools/base-tool.js';
import { defaultToolRegistry } from '../../src/tools/registry/tool-registry.js';
import { ToolDefinition } from '../../src/tools/registry/tool-definition.js';
import { ToolOrigin } from '../../src/tools/tool-origin.js';
import { ParameterDefinition, ParameterSchema, ParameterType } from '../../src/utils/parameter-schema.js';

export type TestToolSpec = { name: string; description: string; parameters?: string[]; run?: (args: Record<string, unknown>) => unknown };

/** A registered tool class with string parameters (all required); its instance runs `spec.run`. */
export const registerTestTool = (spec: TestToolSpec): BaseTool => {
  const schema = () => new ParameterSchema((spec.parameters ?? []).map((name) => new ParameterDefinition({
    name, type: ParameterType.STRING, description: `The ${name}.`, required: true,
  })));
  class TestTool extends BaseTool {
    static getName(): string { return spec.name; }
    static getDescription(): string { return spec.description; }
    static getArgumentSchema(): ParameterSchema { return schema(); }
    protected async _execute(_context: unknown, args: Record<string, unknown> = {}): Promise<unknown> {
      return spec.run ? spec.run(args) : `${spec.name} ran`;
    }
  }
  defaultToolRegistry.registerTool(new ToolDefinition(
    spec.name, spec.description, ToolOrigin.LOCAL, 'test', schema, () => null, { toolClass: TestTool },
  ));
  return new TestTool();
};

/** A Project Task Manager-like tool set: four base tools and searchable Task/Project tools. */
export const PM_TOOLS: TestToolSpec[] = [
  { name: 'run_bash', description: 'Run a shell command.', parameters: ['command'] },
  { name: 'read_file', description: 'Read a file.', parameters: ['path'] },
  { name: 'edit_file', description: 'Edit a file.', parameters: ['path', 'patch'] },
  { name: 'write_file', description: 'Write a file.', parameters: ['path', 'content'] },
  { name: 'list_projects', description: 'List the Projects on this node.' },
  { name: 'update_task', description: 'Change a Task: its status (e.g. DONE), title or a comment.', parameters: ['task_id', 'status', 'comment'] },
  { name: 'create_task', description: 'Create a Task in a Project.', parameters: ['project_id', 'title'] },
  { name: 'search_memory', description: 'Search the memory of earlier agent runs.', parameters: ['query'] },
];

export const BASE_TOOL_NAMES = ['run_bash', 'read_file', 'edit_file', 'write_file'];

/** Instances the agent has for `names`; they carry no definition, so the search takes theirs from the registry. */
export const instancesOf = (names: readonly string[]): Record<string, BaseTool> => {
  class BareTool extends BaseTool {
    static getName(): string { return 'bare_tool'; }
    static getDescription(): string { return 'A tool instance without its own definition.'; }
    static getArgumentSchema(): ParameterSchema | null { return null; }
    protected async _execute(): Promise<unknown> { return 'ran'; }
  }
  return Object.fromEntries(names.map((name) => [name, new BareTool()]));
};

/** A per-run tool: not in the registry, it carries its own definition (as an application tool does). */
export const perRunTool = (spec: TestToolSpec & { required?: boolean }): BaseTool => {
  const schema = () => new ParameterSchema((spec.parameters ?? []).map((name) => new ParameterDefinition({
    name, type: ParameterType.STRING, description: `The ${name}.`, required: spec.required ?? true,
  })));
  class PerRunTool extends BaseTool {
    static getName(): string { return spec.name; }
    static getDescription(): string { return spec.description; }
    static getArgumentSchema(): ParameterSchema { return schema(); }
    protected async _execute(_context: unknown, args: Record<string, unknown> = {}): Promise<unknown> {
      return spec.run ? spec.run(args) : `${spec.name} ran`;
    }
  }
  const tool = new PerRunTool();
  tool.definition = new ToolDefinition(
    spec.name, spec.description, ToolOrigin.LOCAL, 'Application', schema, () => null, { customFactory: () => tool },
  );
  return tool;
};
