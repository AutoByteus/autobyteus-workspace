import { isDeepStrictEqual } from "node:util";
import type { AgentContext } from "autobyteus-ts/agent/context/agent-context.js";
import { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { ToolArgumentsError } from "autobyteus-ts/tools/tool-arguments-error.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import type { ParameterSchema } from "autobyteus-ts/utils/parameter-schema.js";
import type { DeclaredAgentToolResult } from "../../../declared-agent-tools/declared-agent-tool-payload.js";
import type { DeclaredAgentToolSnapshot } from "../../../declared-agent-tools/declared-agent-tool.js";
import {
  getProcessExtensionAgentKits, getProcessExtensionToolGateway,
} from "../../../extensions/agent-kits/extension-agent-kits-process-binding.js";
import type { AgentKitRunKind } from "../../../extensions/domain/extension-agent-kit.js";
import { ExtensionToolError } from "../../../extensions/agent-kits/extension-tool-gateway.js";
import type { AutoByteusAgentToolResolution } from "./autobyteus-agent-tool-resolver.js";
import { DeclaredAgentToolNativeSchemaProjector } from "./declared-agent-tool-native-schema.js";

/** The `ToolDefinition` category of an extension's tool; the library does not know extensions. */
const EXTENSION_TOOL_CATEGORY = "Extension";

/** The text of an answer that says it failed, so the call is shown and recorded as failed. */
const failureTextOf = (result: DeclaredAgentToolResult, toolName: string): string =>
  result.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("\n") || `${toolName} failed.`;

/** What the native model reads of a successful answer: its text, or the whole answer. */
type ExtensionAgentToolOutput = DeclaredAgentToolResult | string;

/**
 * An answer whose one text block is its `structuredContent` written as JSON says the same thing twice: the model gets
 * that text alone, once, as it gets a platform tool's JSON (autobyteus-961). Anything else goes on whole.
 */
const readOnce = (result: DeclaredAgentToolResult): ExtensionAgentToolOutput => {
  const [block, ...more] = result.content;
  if (block?.type !== "text" || more.length > 0 || result.structuredContent === undefined) return result;
  try {
    return isDeepStrictEqual(JSON.parse(block.text), result.structuredContent) ? block.text : result;
  } catch {
    return result;
  }
};

/**
 * The native runtime's adapter of one extension tool for one run. It carries its own `definition` (the extension's
 * declaration, which no registry holds) and keeps `BaseTool`'s conversion of argument types: a model that writes a
 * number as text still calls with a number.
 */
export class ExtensionAgentTool extends BaseTool<AgentContext, Record<string, unknown>, ExtensionAgentToolOutput> {
  constructor(
    private readonly extensionId: string,
    private readonly tool: DeclaredAgentToolSnapshot,
    private readonly runId: string,
    private readonly argumentSchema: ParameterSchema,
  ) {
    super();
    this.definition = new ToolDefinition(
      this.getName(),
      this.getDescription(),
      ToolOrigin.LOCAL,
      EXTENSION_TOOL_CATEGORY,
      () => this.argumentSchema,
      () => null,
      { customFactory: () => this },
    );
  }

  public override getName(): string {
    return this.tool.declaration.name;
  }

  public getDescription(): string {
    return this.tool.declaration.description;
  }

  public override getArgumentSchema(): ParameterSchema {
    return this.argumentSchema;
  }

  protected override async _execute(_context: AgentContext, args: Record<string, unknown> = {}): Promise<ExtensionAgentToolOutput> {
    let result: DeclaredAgentToolResult;
    try {
      result = await getProcessExtensionToolGateway().invoke({
        extensionId: this.extensionId, toolName: this.getName(), runId: this.runId, arguments: args,
      });
    } catch (error) {
      if (error instanceof ExtensionToolError && error.kind === "arguments") throw new ToolArgumentsError(error.message, { cause: error });
      throw error;
    }
    if (result.isError) throw new Error(failureTextOf(result, this.getName()));
    return readOnce(result);
  }
}

/**
 * A run's own tools and, after them, those its kind of run gets from its ticked extensions whose names none of them has.
 */
export const withExtensionAgentTools = (
  own: AutoByteusAgentToolResolution, extensionIds: readonly string[], runId: string, run: AgentKitRunKind,
): AutoByteusAgentToolResolution => {
  if (extensionIds.length === 0) return own;
  const projector = new DeclaredAgentToolNativeSchemaProjector();
  const added = getProcessExtensionAgentKits().toolsFor(extensionIds, new Set(own.actualToolNames), run);
  return {
    tools: [...own.tools, ...added.map(({ extensionId, tool }) =>
      new ExtensionAgentTool(extensionId, tool, runId, projector.project(tool.declaration.inputSchema)))],
    actualToolNames: [...own.actualToolNames, ...added.map(({ tool }) => tool.declaration.name)],
  };
};
