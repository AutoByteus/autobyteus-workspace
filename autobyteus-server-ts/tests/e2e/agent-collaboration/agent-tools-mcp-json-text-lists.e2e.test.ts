// The Agent Tools MCP surface (what Codex, Claude, Grok and DeepSeek-harness runs call) accepts a list or object written as JSON
// text for `send_message_to`'s `reference_files`, exactly as the native tool does (autobyteus-88: SR-004, DEC-004; REQ-001,
// UC-001, UC-004; AC-001 on the MCP surface), and for a list or object parameter of an extension's tool, which the gateway reads
// for every extension (autobyteus-961 AC-004: the computer tools' `argv`, `sharedFolders` and `autobyteus` are an extension's now).
//
// Real: the in-process Studio server, its default Agent Tools MCP host and a session for a run (`tools/call` over HTTP); for
// AMJ-E2E-002 also the Agent Kits and the extension tool gateway, over a test extension whose handler answers with what it got.
// Nothing is delivered and nothing is run: the recipient does not exist, so a call that passes the argument stage gets the tool's
// own domain answer (`COLLABORATION_CONTEXT_REQUIRED`), and a call refused at the argument stage gets the argument error.
//   AMJ-E2E-001 send_message_to: reference_files as JSON text gets the answer the real list gets; text that is not JSON of a list is
//               refused as `INVALID_REFERENCE_FILES`.
//   AMJ-E2E-002 an extension's tool: `argv`, `sharedFolders` and `autobyteus` as JSON text reach the handler as the list and object
//               they spell; other text is refused with the parameter it names, and the handler is not asked.
// Run: env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//        pnpm -C autobyteus-server-ts exec vitest run tests/e2e/agent-collaboration/agent-tools-mcp-json-text-lists.e2e.test.ts --no-watch
import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../helpers/studio-runtime-test-server.js";
import { buildAgentRunMessageSenderContext } from "../../../src/agent-communication/domain/agent-run-message-sender.js";
import { buildRuntimeAgentToolExposure } from "../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import type { ScopedAgentToolMcpSessionAuthority } from "../../../src/agent-tools/mcp/agent-tool-mcp-session-authority.js";
import {
  setProcessExtensionAgentKits, setProcessExtensionToolGateway,
} from "../../../src/extensions/agent-kits/extension-agent-kits-process-binding.js";
import { ExtensionToolGateway } from "../../../src/extensions/agent-kits/extension-tool-gateway.js";
import { loadedExtensionAgentKits } from "../../fixtures/loaded-extension-agent-kits.js";

type Answer = { isError: boolean; structured: Record<string, any> | null; text: string };

const PROBE_EXTENSION = "json-text-probe";
const PROBE_TOOL = "json_text_probe_run";
const PROBE_INPUT = { type: "object", required: ["argv"], properties: {
  argv: { type: "array", items: { type: "string" } },
  sharedFolders: { type: "array", items: { type: "object", required: ["name"], properties: { name: { type: "string" } } } },
  autobyteus: { type: "object", required: ["agentPackages"], properties: { agentPackages: { type: "array", items: { type: "string" } } } },
} };

describe("Agent Tools MCP surface: a list or object written as JSON text (autobyteus-88, autobyteus-961)", () => {
  let root = "", mcpUrl = "", app: FastifyInstance, authority: ScopedAgentToolMcpSessionAuthority;
  /** The arguments the test extension's handler was given, one entry per call that reached it. */
  const handled: Record<string, unknown>[] = [];

  const call = async (name: string, args: Record<string, unknown>): Promise<Answer> => {
    const response = await fetch(mcpUrl, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });
    expect(response.status).toBe(200);
    const body = await response.json() as any;
    expect(body.error, JSON.stringify(body.error)).toBeUndefined();
    return { isError: body.result.isError === true, structured: body.result.structuredContent ?? null, text: body.result.content?.[0]?.text ?? "" };
  };
  /** What tells the stage apart: the tool's own answer, as the agent reads it. */
  const answerOf = (answer: Answer) => JSON.stringify(answer.structured ?? answer.text);

  beforeAll(async () => {
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "agent-tools-mcp-json-text-")));
    await fs.writeFile(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
    appConfigProvider.resetForTests(); appConfigProvider.config.setCustomAppDataDir(root);
    const started = await startStudioE2eRuntimeServer(); app = started.fastify;
    // The node's own kits and gateway are replaced by these over one test extension; closing the server releases them.
    const kits = await loadedExtensionAgentKits([{ id: PROBE_EXTENSION, tools: [{ name: PROBE_TOOL, inputSchema: PROBE_INPUT }] }]);
    setProcessExtensionAgentKits(kits);
    setProcessExtensionToolGateway(new ExtensionToolGateway({
      kits, isApplicationRun: () => false, agentNameOf: async () => "mcp_json_text",
      calls: { callAgentTool: async (_extensionId, _toolName, input) => {
        const { arguments: args } = input as { arguments: Record<string, unknown> };
        handled.push(args);
        return { content: [{ type: "text", text: JSON.stringify(args) }] };
      } },
    }));
    authority = started.agentToolsMcpHost.sessionAuthorities.begin({ scopeIdentity: "agent-tools-mcp-json-text" }).complete({
      executionCapabilities: { publishedArtifactPublisher: { publishManyForRun: async () => { throw new Error("Unexpected publication"); } }, applicationAgentTools: null },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const session = authority.runSessions.activateForRun({ owner: { runId: "mcp-json-text-run" },
      sender: buildAgentRunMessageSenderContext({ senderRunId: "mcp-json-text-run", senderName: "mcp_json_text" }),
      runtimeExposure: buildRuntimeAgentToolExposure(["send_message_to"], null, [PROBE_EXTENSION]) });
    if (session.kind !== "active") throw new Error("The run's Agent Tools MCP session is absent");
    mcpUrl = session.descriptor.serverUrl;
  }, 120_000);

  afterAll(async () => {
    authority?.close();
    if (app) await app.close();
    appConfigProvider.resetForTests();
    if (root) await fs.rm(root, { recursive: true, force: true });
  }, 30_000);

  it("AMJ-E2E-001: send_message_to reference_files as JSON text gets the answer the real list gets; other text is refused", async () => {
    const file = path.join(root, "notes.md");
    await fs.writeFile(file, "notes\n");
    const base = { recipient_address: "/mcp_json_text_no_such_agent", content: "Please read the notes." };

    const real = await call("send_message_to", { ...base, reference_files: [file] });
    const asText = await call("send_message_to", { ...base, reference_files: JSON.stringify([file]) });
    const bareName = await call("send_message_to", { ...base, reference_files: "notes.md" });
    const cutOff = await call("send_message_to", { ...base, reference_files: JSON.stringify([file]).slice(0, -1) });

    // The real list passes the argument stage (the recipient does not exist, so the domain answers); the text gets the same answer.
    expect(real.structured?.code, answerOf(real)).not.toBe("INVALID_REFERENCE_FILES");
    expect(answerOf(asText)).toBe(answerOf(real));
    // Text that is not JSON of a list is refused at the argument stage, with the argument's own code.
    for (const refused of [bareName, cutOff]) {
      expect(refused.isError).toBe(true);
      expect(refused.structured?.code, answerOf(refused)).toBe("INVALID_REFERENCE_FILES");
    }
  });

  it("AMJ-E2E-002: an extension's tool gets a list or object written as JSON text as the value it spells; other text is refused", async () => {
    const real = { argv: ["echo", "hi"], sharedFolders: [{ name: "articles" }], autobyteus: { agentPackages: ["/pkg/writer"] } };
    const asText = Object.fromEntries(Object.entries(real).map(([name, value]) => [name, JSON.stringify(value)]));

    const fromValues = await call(PROBE_TOOL, real);
    const fromText = await call(PROBE_TOOL, asText);
    expect(fromValues.isError, answerOf(fromValues)).toBe(false);
    expect(answerOf(fromText)).toBe(answerOf(fromValues));
    expect(handled).toEqual([real, real]);

    for (const [name, text, type] of [
      ["argv", "echo hi", "array"], ["argv", "", "array"], ["argv", "{}", "array"],
      ["sharedFolders", "articles", "array"], ["autobyteus", '["/pkg/writer"]', "object"],
    ] as const) {
      const refused = await call(PROBE_TOOL, { argv: ["ls"], [name]: text });
      expect(refused.isError, `${name} ${JSON.stringify(text)}`).toBe(true);
      expect(refused.text).toContain(`Invalid arguments for tool '${PROBE_TOOL}': data/${name} must be ${type}`);
    }
    expect(handled).toHaveLength(2);
  });
});
