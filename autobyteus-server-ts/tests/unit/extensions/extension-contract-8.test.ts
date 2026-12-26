/**
 * The form of an extension's agent tools at contract 8, read by the production readers from the fixed files in
 * `tests/fixtures/extensions/contract-8/` (see its README). Released packages look like that: a change to the shared
 * declaration code that breaks a case here needs an extension copy of the changed part, not an edited fixture.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DeclaredAgentToolNativeSchemaProjector } from "../../../src/agent-execution/backends/autobyteus/declared-agent-tool-native-schema.js";
import { createDeclaredAgentToolSnapshot } from "../../../src/declared-agent-tools/declared-agent-tool.js";
import {
  DECLARED_AGENT_TOOL_PAYLOAD_LIMIT_BYTES,
  DeclaredAgentToolPayloadError,
  DeclaredAgentToolPayloadValidator,
} from "../../../src/declared-agent-tools/declared-agent-tool-payload.js";
import { readExtensionDescription } from "../../../src/extensions/domain/extension-description.js";

const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../fixtures/extensions/contract-8");
const fixture = <T>(name: string): T => JSON.parse(fs.readFileSync(path.join(FIXTURES, name), "utf8")) as T;

type Why<T> = T & { why: string };
const description = fixture<Record<string, unknown>>("description.json");
const read = fixture<{ contractVersion: number; needsThisComputer: boolean; agentTools: unknown[] }>("description-read.json");
const refused = fixture<Why<{ agentTools: unknown }>[]>("refused-descriptions.json");
const args = fixture<Record<"accepted" | "refused", Why<{ arguments: Record<string, unknown> }>[]>>("arguments.json");
const answers = fixture<Record<"accepted" | "refused", Why<{ answer: unknown }>[]>>("handler-answers.json");

const payloads = new DeclaredAgentToolPayloadValidator();
const everyType = () => createDeclaredAgentToolSnapshot(readExtensionDescription(description).agentTools[0]!);

describe("an extension's agent tools at contract 8", () => {
  it("reads the three fields of each tool, with every type and keyword, and ignores a field it does not know", () => {
    const { contractVersion, needsThisComputer, agentTools } = readExtensionDescription(description);
    expect(JSON.parse(JSON.stringify({ contractVersion, needsThisComputer, agentTools }))).toEqual(read);
  });

  it("can give every declared form to the AutoByteus runtime as it is declared", () => {
    const projector = new DeclaredAgentToolNativeSchemaProjector();
    for (const tool of readExtensionDescription(description).agentTools) {
      expect(() => projector.project(tool.inputSchema), tool.name).not.toThrow();
    }
  });

  it("reads none of it below contract 8", () => {
    const earlier = readExtensionDescription({ ...description, contractVersion: 7 });
    expect([earlier.agentTools, earlier.needsThisComputer]).toEqual([[], false]);
  });

  it.each(refused)("refuses a description with $why", ({ agentTools }) => {
    expect(() => readExtensionDescription({ ...description, agentTools })).toThrow(/its agentTools is invalid: /);
  });

  it.each(args.accepted)("accepts arguments: $why", ({ arguments: value }) => {
    expect(() => payloads.validateInput(everyType(), value)).not.toThrow();
  });

  it.each(args.refused)("refuses arguments: $why", ({ arguments: value }) => {
    expect(() => payloads.validateInput(everyType(), value)).toThrow(DeclaredAgentToolPayloadError);
  });

  it.each(answers.accepted)("accepts an answer with $why", ({ answer }) => {
    expect(payloads.validateResult(answer)).toEqual(answer);
  });

  it.each(answers.refused)("refuses an answer with $why", ({ answer }) => {
    expect(() => payloads.validateResult(answer)).toThrow(DeclaredAgentToolPayloadError);
  });

  it("refuses an answer of more than 1 MiB", () => {
    expect(DECLARED_AGENT_TOOL_PAYLOAD_LIMIT_BYTES).toBe(1024 * 1024);
    const answer = { content: [{ type: "text", text: "a".repeat(DECLARED_AGENT_TOOL_PAYLOAD_LIMIT_BYTES) }] };
    expect(() => payloads.validateResult(answer)).toThrow(/1048576-byte/);
  });
});
