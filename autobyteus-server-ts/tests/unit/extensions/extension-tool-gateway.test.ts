/** The one way a run's call reaches an extension's tool: who may call, what is checked and what the model hears. */
import { describe, expect, it, vi } from "vitest";
import { createDeclaredAgentToolSnapshot, readDeclaredAgentTools } from "../../../src/declared-agent-tools/declared-agent-tool.js";
import { ExtensionToolError, ExtensionToolGateway } from "../../../src/extensions/agent-kits/extension-tool-gateway.js";
import { ExtensionError } from "../../../src/extensions/domain/extension-error.js";

const tool = createDeclaredAgentToolSnapshot(readDeclaredAgentTools([{
  name: "probe_say", description: "Says the words.",
  inputSchema: { type: "object", required: ["text"], properties: { text: { type: "string" } } },
}])[0]!);
const answer = { content: [{ type: "text" as const, text: "said" }] };

const gatewayWith = (overrides: Partial<ConstructorParameters<typeof ExtensionToolGateway>[0]> = {}) => {
  const callAgentTool = vi.fn(async (): Promise<unknown> => answer);
  const gateway = new ExtensionToolGateway({
    kits: { tool: (id, name) => (id === "probe" && name === "probe_say" ? tool : null), servesApplications: () => false },
    calls: { callAgentTool },
    isApplicationRun: (runId) => runId === "application-run",
    agentNameOf: async () => "Writer",
    ...overrides,
  });
  return { gateway, callAgentTool };
};
const call = (gateway: ExtensionToolGateway, overrides: Partial<Parameters<ExtensionToolGateway["invoke"]>[0]> = {}) =>
  gateway.invoke({ extensionId: "probe", toolName: "probe_say", runId: "run-1", arguments: { text: "hi" }, ...overrides });
const refusal = async (promise: Promise<unknown>): Promise<ExtensionToolError> => {
  const error = await promise.then(() => null, (caught: unknown) => caught);
  expect(error).toBeInstanceOf(ExtensionToolError);
  return error as ExtensionToolError;
};

describe("ExtensionToolGateway", () => {
  it("gives the extension the run, the agent's name and the checked arguments, and the model its answer", async () => {
    const { gateway, callAgentTool } = gatewayWith();
    await expect(call(gateway)).resolves.toEqual(answer);
    expect(callAgentTool).toHaveBeenCalledWith("probe", "probe_say", { run: { id: "run-1", agentName: "Writer" }, arguments: { text: "hi" } });
  });

  it("calls with a null name when the agent's definition cannot be read", async () => {
    const { gateway, callAgentTool } = gatewayWith({ agentNameOf: async () => null });
    await call(gateway);
    expect(callAgentTool).toHaveBeenCalledWith("probe", "probe_say", expect.objectContaining({ run: { id: "run-1", agentName: null } }));
  });

  it("refuses an application's run without asking the extension", async () => {
    const { gateway, callAgentTool } = gatewayWith();
    expect((await refusal(call(gateway, { runId: "application-run" }))).message)
      .toBe("Extensions' tools are not available to an application's agents.");
    expect(callAgentTool).not.toHaveBeenCalled();
  });

  it("says what to do for a tool that no kit gives any more, as for an extension that is off, busy or gone", async () => {
    const text = "The tool probe_say is not available now. Ask the user to open Settings → Extensions, install or turn on the "
      + "extension probe there, and then try again.";
    const gone = await refusal(call(gatewayWith({ kits: { tool: () => null, servesApplications: () => false } }).gateway));
    expect([gone.kind, gone.message]).toEqual(["call", text]);
    for (const code of ["EXTENSION_OFF", "EXTENSION_BUSY", "EXTENSION_NOT_INSTALLED"] as const) {
      const { gateway } = gatewayWith({ calls: { callAgentTool: async () => { throw new ExtensionError(code, "no"); } } });
      expect((await refusal(call(gateway))).message).toBe(text);
    }
  });

  it("refuses arguments that do not fit the declaration as arguments to send again", async () => {
    const { gateway, callAgentTool } = gatewayWith();
    const error = await refusal(call(gateway, { arguments: { text: 1 } }));
    expect(error.kind).toBe("arguments");
    expect(error.message).toMatch(/^Invalid arguments for tool 'probe_say': data\/text must be string/);
    expect(callAgentTool).not.toHaveBeenCalled();
  });

  it("refuses an answer in another form, and passes on what the extension says when it fails", async () => {
    const badAnswer = await refusal(call(gatewayWith({ calls: { callAgentTool: async () => "done" } }).gateway));
    expect(badAnswer.kind).toBe("call");
    expect(badAnswer.message).toMatch(/^probe_say answered in a form this server does not read: /);
    const failed = await refusal(call(gatewayWith({ calls: { callAgentTool: async () => { throw new Error("The screen is locked."); } } }).gateway));
    expect([failed.kind, failed.message]).toEqual(["call", "The screen is locked."]);
  });
});
