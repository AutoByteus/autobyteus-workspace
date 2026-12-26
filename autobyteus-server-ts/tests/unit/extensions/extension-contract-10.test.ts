/**
 * The Computer Engine's description and `ctx.computers` at contract 10, read and served by the production code from the
 * fixed files in `tests/fixtures/extensions/contract-10/` (see its README). Released packages look like that: a change
 * that breaks a case here would break an installed engine, so fix the node, not the fixture.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { DeclaredAgentToolNativeSchemaProjector } from "../../../src/agent-execution/backends/autobyteus/declared-agent-tool-native-schema.js";
import { computersContextOf } from "../../../src/compositions/computer-composition.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";
import { createDeclaredAgentToolSnapshot } from "../../../src/declared-agent-tools/declared-agent-tool.js";
import {
  DeclaredAgentToolPayloadError,
  DeclaredAgentToolPayloadValidator,
} from "../../../src/declared-agent-tools/declared-agent-tool-payload.js";
import { readExtensionDescription } from "../../../src/extensions/domain/extension-description.js";
import type { ComputersContext } from "../../../src/extensions/server-parts/server-part-host.js";

const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../fixtures/extensions/contract-10");
const fixture = <T>(name: string): T => JSON.parse(fs.readFileSync(path.join(FIXTURES, name), "utf8")) as T;

type Case = { why: string; arguments: Record<string, unknown> };
type Call = { why: string; method: keyof ComputersContext; manager: string; call: unknown[] };
const description = fixture<Record<string, unknown>>("description.json");
const read = fixture<{ contractVersion: number; agentTools: { name: string }[] }>("description-read.json");
const args = fixture<Record<string, { accepted: Case[]; refused: Case[] }>>("arguments.json");
const calls = fixture<Call[]>("computers.json");

const payloads = new DeclaredAgentToolPayloadValidator();
const toolOf = (name: string) => createDeclaredAgentToolSnapshot(
  readExtensionDescription(description).agentTools.find((tool) => tool.name === name)!);
const argumentCases = (kind: "accepted" | "refused") =>
  Object.entries(args).flatMap(([tool, cases]) => cases[kind].map((each) => ({ tool, ...each })));

type Manager = Parameters<typeof computersContextOf>[0];
const managerAnswering = (answer: (...received: unknown[]) => Promise<unknown>) => Object.fromEntries(
  ["create", "runIn", "stopIn", "destroy", "listUsable"].map((name) => [name, vi.fn(answer)])) as unknown as Manager;

describe("the Computer Engine at contract 10", () => {
  it("reads its five tools and its role as released", () => {
    const { id, contractVersion, provides, needsThisComputer, agentTools } = readExtensionDescription(description);
    expect(JSON.parse(JSON.stringify({ id, contractVersion, provides, needsThisComputer, agentTools }))).toEqual(read);
    expect(Object.keys(args)).toEqual(agentTools.map((tool) => tool.name));
  });

  it("can give every declared form to the AutoByteus runtime as it is declared", () => {
    const projector = new DeclaredAgentToolNativeSchemaProjector();
    for (const tool of readExtensionDescription(description).agentTools) {
      expect(() => projector.project(tool.inputSchema), tool.name).not.toThrow();
    }
  });

  it.each(argumentCases("accepted"))("accepts $tool arguments: $why", ({ tool, arguments: value }) => {
    expect(() => payloads.validateInput(toolOf(tool), value)).not.toThrow();
  });

  it.each(argumentCases("refused"))("refuses $tool arguments: $why", ({ tool, arguments: value }) => {
    expect(() => payloads.validateInput(toolOf(tool), value)).toThrow(DeclaredAgentToolPayloadError);
  });

  it.each(calls)("serves ctx.computers.$method: $why", async ({ method, manager: name, call }) => {
    const manager = managerAnswering(async () => ({ answered: name }));
    const computers = computersContextOf(manager) as unknown as Record<string, (...given: unknown[]) => Promise<unknown>>;
    await expect(computers[method]!(...call)).resolves.toEqual({ answered: name });
    const [runId, ...rest] = call;
    expect((manager as unknown as Record<string, ReturnType<typeof vi.fn>>)[name]!.mock.calls)
      .toEqual([[{ kind: "run", runId }, ...rest]]);
  });

  it("gives every error of a call a code: a refusal its own, anything else COMPUTER_TOOL_FAILED", async () => {
    const refusing = computersContextOf(managerAnswering(async () => {
      throw new ComputerRefusal("COMPUTER_LIMIT_REACHED", "four computers run");
    }));
    await expect(refusing.list("run-1")).rejects.toMatchObject({ code: "COMPUTER_LIMIT_REACHED", message: "four computers run" });
    const failing = computersContextOf(managerAnswering(async () => { throw new Error("disk full"); }));
    await expect(failing.list("run-1")).rejects.toMatchObject({ code: "COMPUTER_TOOL_FAILED", message: "disk full" });
  });
});
