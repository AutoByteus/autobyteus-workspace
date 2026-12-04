import type { AgentContext } from "autobyteus-ts/agent/context/agent-context.js";
import {
  BaseTool,
  type ToolExecutionOptions,
  type ToolExecutionPreparation,
  type ToolResultExecutionMode,
} from "autobyteus-ts/tools/base-tool.js";
import { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { ToolArgumentsError } from "autobyteus-ts/tools/tool-arguments-error.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import type { ParameterSchema } from "autobyteus-ts/utils/parameter-schema.js";
import type { ApplicationAgentToolResult } from "@autobyteus/application-sdk-contracts";
import { ApplicationAgentToolError } from "../../../../application-agent-tools/domain/application-agent-tool-errors.js";
import type { ApplicationAgentToolRoute } from "../../../../application-agent-tools/domain/application-agent-tool-route.js";
import type { ApplicationAgentToolCapability } from "../../../../application-agent-tools/services/application-agent-tool-capability.js";

const normalizeApplicationAgentToolResultMode = (
  mode: ToolResultExecutionMode,
  toolName: string,
): ToolResultExecutionMode => {
  if (mode === "in_process" || mode === "external_result") return mode;
  throw new Error(`Invalid tool result execution mode for tool '${toolName}': ${String(mode)}`);
};

/** The `ToolDefinition` category of an application tool; the library does not know application tools. */
const APPLICATION_TOOL_CATEGORY = "Application";

/**
 * The native runtime's adapter of one application tool for one run. It carries its own
 * `definition` (the application's declaration, which no registry holds), so the agent's tool
 * search describes it, and it turns the shared gateway's refusal of unfitting arguments into a
 * `ToolArgumentsError` that names the validation problems.
 */
export class ApplicationAgentTool extends BaseTool<
  AgentContext,
  Record<string, unknown>,
  ApplicationAgentToolResult
> {
  constructor(
    private readonly route: ApplicationAgentToolRoute,
    private readonly capability: ApplicationAgentToolCapability,
    private readonly argumentSchema: ParameterSchema,
  ) {
    super();
    this.definition = new ToolDefinition(
      this.getName(),
      this.getDescription(),
      ToolOrigin.LOCAL,
      APPLICATION_TOOL_CATEGORY,
      () => this.argumentSchema,
      () => null,
      { customFactory: () => this },
    );
  }

  public override getName(): string {
    return this.route.declarationSnapshot.declaration.name;
  }

  public getDescription(): string {
    return this.route.declarationSnapshot.declaration.description;
  }

  public override getArgumentSchema(): ParameterSchema {
    return this.argumentSchema;
  }

  public override async prepareExecution(
    context: AgentContext,
    args: Record<string, unknown> = {},
    options: ToolExecutionOptions = {},
  ): Promise<ToolExecutionPreparation<Record<string, unknown>>> {
    const toolName = this.getName();
    if (this.agentId === null && typeof context?.agentId === "string") {
      this.setAgentId(context.agentId);
    }
    if (options.signal?.aborted) {
      throw new Error(`Tool '${toolName}' execution aborted before start.`);
    }
    const resultExecutionMode = normalizeApplicationAgentToolResultMode(
      await this.getToolResultExecutionMode(context, args, options),
      toolName,
    );
    return { toolName, args, resultExecutionMode };
  }

  protected override async _execute(
    _context: AgentContext,
    args: Record<string, unknown> = {},
    _options: ToolExecutionOptions = {},
  ): Promise<ApplicationAgentToolResult> {
    try {
      return await this.capability.invoke({ route: this.route, arguments: args });
    } catch (error) {
      if (error instanceof ApplicationAgentToolError && error.code === "APPLICATION_TOOL_INVALID_INPUT") {
        const problems = error.cause instanceof Error ? error.cause.message : error.message;
        throw new ToolArgumentsError(
          `Invalid arguments for tool '${this.getName()}': ${problems}`,
          { cause: error },
        );
      }
      throw error;
    }
  }
}
