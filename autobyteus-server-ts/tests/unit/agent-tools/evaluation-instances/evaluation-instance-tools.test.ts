import type { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import type { ParameterSchema } from "autobyteus-ts/utils/parameter-schema.js";
import { afterEach, describe, expect, it } from "vitest";
import { registerEvaluationInstanceTools } from "../../../../src/agent-tools/evaluation-instances/register-evaluation-instance-tools.js";
import { EvaluationInstanceToolsMcpAdapterProvider } from "../../../../src/agent-tools/mcp/providers/evaluation-instance-tools-mcp-adapter-provider.js";
import { EvaluationInstanceRefusal } from "../../../../src/evaluation-instances/evaluation-instance-calls.js";
import { setEvaluationInstances, type EvaluationInstances } from "../../../../src/evaluation-instances/evaluation-instances.js";

/** `start_evaluation_instance` and `stop_evaluation_instance` in both forms: the native tool and Agent Tools MCP. */

const NAMES = ["start_evaluation_instance", "stop_evaluation_instance"];
const STARTED = {
  instanceId: "ei_0123456789", address: "http://127.0.0.1:4100", answerFile: "/i/answer.json", appVersion: "9.8.7",
  agentPackages: ["/packages/new"], credentialFile: "/i/credential", nodeJsProgram: "/i/node",
  memoryFolder: "/i/server-data/memory", agents: [{ id: "checker", name: "Checker" }], teams: [],
  orgs: [],
};

const calls: unknown[] = [];
const bind = (overrides: Partial<Pick<EvaluationInstances, "start" | "stop">> = {}) => setEvaluationInstances({
  start: async (runId: string, packages: readonly string[]) => { calls.push({ start: runId, packages }); return STARTED; },
  stop: async (runId: string, instanceId: string) => { calls.push({ stop: runId, instanceId }); },
  ...overrides,
} as unknown as EvaluationInstances);

afterEach(() => { calls.length = 0; setEvaluationInstances(null); });

const mcp = async (name: string, rawArguments: Record<string, unknown>, senderRunId = "run_builder") => {
  const adapter = new EvaluationInstanceToolsMcpAdapterProvider().getAdapters().find((each) => each.definition.name === name)!;
  const executed = await adapter.execute({ session: { sender: { senderRunId } }, rawArguments } as never);
  return (executed as unknown as {
    result: { isError?: boolean; content: Array<{ text: string }>; structuredContent?: unknown };
  }).result;
};

const native = async (name: string, args: Record<string, unknown>, agentId = "run_builder") => {
  registerEvaluationInstanceTools();
  const tool = defaultToolRegistry.createTool(name) as BaseTool;
  return await tool.execute({ agentId }, args);
};

describe("the evaluation instance tools", () => {
  it("are offered in both forms, and both say that a stop deletes everything", () => {
    registerEvaluationInstanceTools();
    registerEvaluationInstanceTools();
    const adapters = new EvaluationInstanceToolsMcpAdapterProvider().getAdapters();
    expect(adapters.map((adapter) => adapter.definition.name)).toEqual(NAMES);
    for (const adapter of adapters) {
      const registered = defaultToolRegistry.getToolDefinition(adapter.definition.name)!;
      expect(registered.description).toBe(adapter.definition.description);
      expect(adapter.definition.description).toContain("deletes everything in the instance: copy the results and transcripts you need into your own work folder first");
      expect(adapter.definition.description).toContain("60 minutes without activity");
    }
    expect((adapters[0]!.definition.inputSchema as ParameterSchema).toJsonSchema()).toMatchObject({
      properties: { agentPackages: { type: "array", items: { type: "string" } } }, required: ["agentPackages"],
    });
  });

  it("say what the start gives a tested agent: a work folder, a sandbox, and what to do without one", () => {
    const { description } = new EvaluationInstanceToolsMcpAdapterProvider().getAdapters()[0]!.definition;
    expect(description).toContain("put a full copy (a clone, not a git worktree of yours) into a folder of its own there");
    expect(description).toContain("The instance runs in a sandbox");
    expect(description).toContain("When this computer can't make the sandbox, withoutSandbox says why");
    expect(description).toContain("run one evaluation at a time");
  });

  it("name the answer's fields a script and a report use, and what a package folder holds", () => {
    const [start] = new EvaluationInstanceToolsMcpAdapterProvider().getAdapters();
    for (const field of ["answerFile", "appVersion", "agentPackages", "orgs"]) {
      expect(start!.definition.description).toContain(field);
    }
    expect(JSON.stringify((start!.definition.inputSchema as ParameterSchema).toJsonSchema()))
      .toContain("each with an `agents/`, `agent-teams/` or `agent-orgs/` folder");
  });

  it("start for the calling run and answer where the instance is", async () => {
    bind();
    const answer = await mcp("start_evaluation_instance", { agentPackages: ["/packages/new "] });
    expect(answer.isError).toBeFalsy();
    const { teams: _noTeam, orgs: _noOrg, ...expected } = STARTED; // the platform's result rule leaves an empty list out
    expect(JSON.parse(answer.content[0]!.text)).toEqual(expected);
    expect(JSON.parse(await native("start_evaluation_instance", { agentPackages: ["/packages/new"] }, "run_native") as string)).toEqual(expected);
    expect(calls).toEqual([
      { start: "run_builder", packages: ["/packages/new"] }, { start: "run_native", packages: ["/packages/new"] },
    ]);
  });

  it("stop for the calling run", async () => {
    bind();
    expect(JSON.parse((await mcp("stop_evaluation_instance", { instanceId: "ei_1" })).content[0]!.text)).toEqual({ stopped: true });
    expect(await native("stop_evaluation_instance", { instanceId: "ei_2" })).toBe(JSON.stringify({ stopped: true }));
    expect(calls).toEqual([{ stop: "run_builder", instanceId: "ei_1" }, { stop: "run_builder", instanceId: "ei_2" }]);
  });

  it("give a refusal as an error with its code and words", async () => {
    bind({ start: async () => { throw new EvaluationInstanceRefusal("EVALUATION_INSTANCE_LIMIT_REACHED", "The node is full."); } });
    const answer = await mcp("start_evaluation_instance", { agentPackages: ["/p"] });
    expect(answer).toMatchObject({ isError: true, content: [{ type: "text", text: "EVALUATION_INSTANCE_LIMIT_REACHED: The node is full." }] });
    await expect(native("start_evaluation_instance", { agentPackages: ["/p"] })).rejects.toThrow("EVALUATION_INSTANCE_LIMIT_REACHED: The node is full.");
  });

  it("do not pass on the words of an error that is no refusal", async () => {
    bind({ stop: async () => { throw new Error("/secret/path unreadable"); } });
    const answer = await mcp("stop_evaluation_instance", { instanceId: "ei_1" });
    expect(answer.content[0]!.text).toBe("stop_evaluation_instance failed.");
  });

  it("refuse arguments that name no package folder or no instance", async () => {
    bind();
    for (const agentPackages of [undefined, "/p", [""], [1]]) {
      expect((await mcp("start_evaluation_instance", { agentPackages })).content[0]!.text).toContain("EVALUATION_INSTANCE_PACKAGE_INVALID");
    }
    expect((await mcp("stop_evaluation_instance", {})).content[0]!.text).toContain("EVALUATION_INSTANCE_NOT_FOUND");
    expect(calls).toEqual([]);
  });

  it("say that evaluation instances are not available where no node composed them", async () => {
    for (const [name, args] of [["start_evaluation_instance", { agentPackages: ["/p"] }], ["stop_evaluation_instance", { instanceId: "ei_1" }]] as const) {
      const answer = await mcp(name, args);
      expect(answer).toMatchObject({ isError: true });
      expect(answer.content[0]!.text).toContain("EVALUATION_INSTANCE_UNAVAILABLE");
      expect(answer.content[0]!.text).toContain("the Studio, which starts them, does not run on this server");
    }
  });
});
