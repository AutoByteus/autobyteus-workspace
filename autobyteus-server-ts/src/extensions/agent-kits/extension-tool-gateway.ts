/**
 * The one way a run's call reaches an extension's tool (design DS-002). It takes the tool from the kits as they are now
 * (so a route from before an update cannot reach a tool that is gone), refuses an application's run unless the extension
 * serves applications, reads lists and objects written as JSON text, checks the arguments against the declaration, names
 * the agent, calls the server part, which must be installed, on and not busy, and checks the answer. Every failure is a
 * message for the model.
 */
import { valueOrJsonText } from "autobyteus-ts/tools/tool-argument-json-text.js";
import type { DeclaredAgentToolSnapshot } from "../../declared-agent-tools/declared-agent-tool.js";
import {
  DeclaredAgentToolPayloadError,
  DeclaredAgentToolPayloadValidator,
  type DeclaredAgentToolResult,
} from "../../declared-agent-tools/declared-agent-tool-payload.js";
import { errorMessage, ExtensionError, type ExtensionErrorCode } from "../domain/extension-error.js";
import type { ExtensionCalls } from "../services/extension-calls.js";
import type { ExtensionAgentKitSource } from "./extension-agent-kits.js";

/** `arguments`: they do not fit the declared form, so the model can call again with better ones. */
export class ExtensionToolError extends Error {
  constructor(readonly kind: "arguments" | "call", message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ExtensionToolError";
  }
}

export type ExtensionToolInvocation = Readonly<{
  extensionId: string;
  toolName: string;
  runId: string;
  arguments: Record<string, unknown>;
}>;

/** The call failures that mean the extension cannot be used now. */
const NOT_USABLE: ReadonlySet<ExtensionErrorCode> = new Set(["EXTENSION_BUSY", "EXTENSION_OFF", "EXTENSION_NOT_INSTALLED"]);

const notAvailable = (extensionId: string, toolName: string, cause?: unknown) => new ExtensionToolError("call",
  `The tool ${toolName} is not available now. Ask the user to open Settings → Extensions, install or turn on the extension `
  + `${extensionId} there, and then try again.`, { cause });

/**
 * A top-level argument declared as a list or an object that the model wrote as JSON text is the list or object it spells
 * (autobyteus-88), for every extension; other text stays and is refused by the check.
 */
const readJsonTexts = (tool: DeclaredAgentToolSnapshot, args: Record<string, unknown>): Record<string, unknown> => {
  const properties = tool.declaration.inputSchema.properties ?? {};
  return Object.fromEntries(Object.entries(args).map(([name, value]) => {
    const type = Object.hasOwn(properties, name) ? properties[name]!.type : null;
    return [name, type === "array" || type === "object" ? valueOrJsonText(value, type) : value];
  }));
};

export class ExtensionToolGateway {
  private readonly payloads = new DeclaredAgentToolPayloadValidator();

  constructor(private readonly deps: Readonly<{
    kits: Pick<ExtensionAgentKitSource, "tool" | "servesApplications">;
    calls: Pick<ExtensionCalls, "callAgentTool">;
    isApplicationRun(runId: string): boolean;
    /** The name of a live run's agent; `null` only when its definition cannot be read. */
    agentNameOf(runId: string): Promise<string | null>;
  }>) {}

  async invoke(input: ExtensionToolInvocation): Promise<DeclaredAgentToolResult> {
    const { extensionId, toolName, runId } = input;
    const tool = this.deps.kits.tool(extensionId, toolName);
    if (!tool) throw notAvailable(extensionId, toolName);
    if (this.deps.isApplicationRun(runId) && !this.deps.kits.servesApplications(extensionId)) {
      throw new ExtensionToolError("call", "Extensions' tools are not available to an application's agents.");
    }
    try {
      const args = readJsonTexts(tool, input.arguments);
      this.payloads.validateInput(tool, args);
      const run = Object.freeze({ id: runId, agentName: await this.deps.agentNameOf(runId) });
      return this.payloads.validateResult(
        await this.deps.calls.callAgentTool(extensionId, toolName, { run, arguments: args }));
    } catch (error) {
      if (error instanceof DeclaredAgentToolPayloadError) {
        throw error.kind === "input"
          ? new ExtensionToolError("arguments", `Invalid arguments for tool '${toolName}': ${error.problems}`, { cause: error })
          : new ExtensionToolError("call", `${toolName} answered in a form this server does not read: ${error.problems}`,
            { cause: error });
      }
      if (error instanceof ExtensionError && NOT_USABLE.has(error.code)) throw notAvailable(extensionId, toolName, error);
      throw new ExtensionToolError("call", errorMessage(error), { cause: error });
    }
  }
}
