/**
 * The one way a run's call reaches an extension's tool (design DS-002). It refuses an application's run, takes the tool
 * from the kits as they are now (so a route from before an update cannot reach a tool that is gone), checks the
 * arguments against the declaration, names the agent, calls the server part, which must be installed, on and not busy,
 * and checks the answer. Every failure is a message for the model.
 */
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

export class ExtensionToolGateway {
  private readonly payloads = new DeclaredAgentToolPayloadValidator();

  constructor(private readonly deps: Readonly<{
    kits: Pick<ExtensionAgentKitSource, "tool">;
    calls: Pick<ExtensionCalls, "callAgentTool">;
    isApplicationRun(runId: string): boolean;
    /** The name of a live run's agent; `null` only when its definition cannot be read. */
    agentNameOf(runId: string): Promise<string | null>;
  }>) {}

  async invoke(input: ExtensionToolInvocation): Promise<DeclaredAgentToolResult> {
    const { extensionId, toolName, runId } = input;
    if (this.deps.isApplicationRun(runId)) {
      throw new ExtensionToolError("call", "Extensions' tools are not available to an application's agents.");
    }
    const tool = this.deps.kits.tool(extensionId, toolName);
    if (!tool) throw notAvailable(extensionId, toolName);
    try {
      this.payloads.validateInput(tool, input.arguments);
      const run = Object.freeze({ id: runId, agentName: await this.deps.agentNameOf(runId) });
      return this.payloads.validateResult(
        await this.deps.calls.callAgentTool(extensionId, toolName, { run, arguments: input.arguments }));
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
