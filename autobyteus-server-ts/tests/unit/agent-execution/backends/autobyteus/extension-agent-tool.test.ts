/**
 * What the native AutoByteus runtime gets from an extension's tool (autobyteus-961 SR-007): an answer that only repeats
 * its `structuredContent` as JSON text is handed on as that text, once; every other answer goes on whole.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { withExtensionAgentTools } from "../../../../../src/agent-execution/backends/autobyteus/extension-agent-tool.js";
import {
  setProcessExtensionAgentKits, setProcessExtensionToolGateway,
} from "../../../../../src/extensions/agent-kits/extension-agent-kits-process-binding.js";
import type { ExtensionToolGateway } from "../../../../../src/extensions/agent-kits/extension-tool-gateway.js";
import { loadedExtensionAgentKits } from "../../../../fixtures/loaded-extension-agent-kits.js";

const created = { computerId: "cmp_0123456789", temporary: true, folders: ["tax"] };
const asText = (value: unknown) => ({ type: "text" as const, text: JSON.stringify(value) });
const image = { type: "image" as const, data: "AAAA", mimeType: "image/png" };

/** The native tool `probe` of a ticked extension whose handler answers `answer`, called once. */
const call = async (answer: unknown): Promise<unknown> => {
  setProcessExtensionAgentKits(await loadedExtensionAgentKits([{ id: "probe-extension", tools: ["probe"] }]));
  setProcessExtensionToolGateway({ invoke: vi.fn(async () => answer) } as unknown as ExtensionToolGateway);
  const { tools } = withExtensionAgentTools({ tools: [], actualToolNames: [] }, ["probe-extension"], "run-1", "general");
  return tools[0]!.execute({ agentId: "run-1" } as never, {});
};

afterEach(() => {
  setProcessExtensionAgentKits(null);
  setProcessExtensionToolGateway(null);
});

describe("an extension's answer on the native runtime", () => {
  it("is its text alone when its one text block is its structured content as JSON", async () => {
    await expect(call({ content: [asText(created)], structuredContent: created })).resolves.toBe(JSON.stringify(created));
  });

  it("compares the values: another key order and spacing is the same answer, and its own text is handed on", async () => {
    const text = JSON.stringify({ folders: ["tax"], temporary: true, computerId: "cmp_0123456789" }, null, 2);
    await expect(call({ content: [{ type: "text", text }], structuredContent: created })).resolves.toBe(text);
  });

  it.each([
    ["an image", { content: [image], structuredContent: created }],
    ["an image beside the JSON text", { content: [asText(created), image], structuredContent: created }],
    ["two text blocks", { content: [asText(created), asText(created)], structuredContent: created }],
    ["a text that says something else", { content: [{ type: "text", text: "Created." }], structuredContent: created }],
    ["a text with other values", { content: [asText({ ...created, temporary: false })], structuredContent: created }],
    ["a text with fewer fields", { content: [asText({ computerId: created.computerId })], structuredContent: created }],
    ["no structured content", { content: [asText(created)] }],
  ])("goes on whole with %s", async (_what, answer) => {
    await expect(call(answer)).resolves.toEqual(answer);
  });

  it("stays a failure with its text when it says it failed", async () => {
    const error = { error: { code: "COMPUTER_NOT_FOUND", message: "Gone." } };
    await expect(call({ content: [asText(error)], structuredContent: error, isError: true })).rejects.toThrow(JSON.stringify(error));
  });
});
