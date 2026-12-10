// The Agent Tools MCP surface (what Codex, Claude, Grok and DeepSeek-harness runs call) accepts a list written as JSON text for
// `send_message_to`'s `reference_files` and `run_in_computer`'s `argv`, exactly as the native tool does (autobyteus-88: SR-004, DEC-004;
// REQ-001, UC-001, UC-004; AC-001 on the MCP surface). Each tool's parser runs before any `BaseTool` coercion and is shared by the native
// tool and its MCP adapter, so this is the one place the MCP surface is proven over a real HTTP session.
//
// Real: the in-process Studio server, its default Agent Tools MCP host and a session for a run (`tools/call` over HTTP). Nothing is
// delivered and nothing is run: the recipient and the computer do not exist, so a call that passes the argument stage gets the tool's
// own domain answer (`COLLABORATION_CONTEXT_REQUIRED`, `COMPUTER_NOT_FOUND`), and a call refused at the argument stage gets the
// argument error. The case compares the two stages, so it holds on any host and starts nothing.
//   AMJ-E2E-001 send_message_to: reference_files as JSON text gets the answer the real list gets; text that is not JSON of a list is
//               refused as `INVALID_REFERENCE_FILES`.
//   AMJ-E2E-002 run_in_computer: argv as JSON text gets the answer the real list gets; other text (`ls`, ``, `{}`) is refused as
//               `COMPUTER_ARGUMENT_INVALID`.
// `create_computer` is left out on purpose: a call that passes its argument stage starts a container on a host with Docker Desktop;
// its parser is covered by `tests/unit/agent-tools/computers/computer-tool-contract.test.ts`.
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

type Answer = { isError: boolean; structured: Record<string, any> | null; text: string };

describe("Agent Tools MCP surface: a list written as JSON text (autobyteus-88)", () => {
  let root = "", mcpUrl = "", app: FastifyInstance, authority: ScopedAgentToolMcpSessionAuthority;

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
    authority = started.agentToolsMcpHost.sessionAuthorities.begin({ scopeIdentity: "agent-tools-mcp-json-text" }).complete({
      executionCapabilities: { publishedArtifactPublisher: { publishManyForRun: async () => { throw new Error("Unexpected publication"); } }, applicationAgentTools: null },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const session = authority.runSessions.activateForRun({ owner: { runId: "mcp-json-text-run" },
      sender: buildAgentRunMessageSenderContext({ senderRunId: "mcp-json-text-run", senderName: "mcp_json_text" }),
      runtimeExposure: buildRuntimeAgentToolExposure(["send_message_to", "run_in_computer"]) });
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

  it("AMJ-E2E-002: run_in_computer argv as JSON text gets the answer the real list gets; other text is refused", async () => {
    const base = { computerId: "cmp_mcp_json_text_no_such" };

    const real = await call("run_in_computer", { ...base, argv: ["echo", "hi"] });
    const asText = await call("run_in_computer", { ...base, argv: JSON.stringify(["echo", "hi"]) });
    expect(real.structured?.error?.code, answerOf(real)).not.toBe("COMPUTER_ARGUMENT_INVALID");
    expect(answerOf(asText)).toBe(answerOf(real));

    for (const text of ["echo hi", "", "{}"]) {
      const refused = await call("run_in_computer", { ...base, argv: text });
      expect(refused.isError, `argv ${JSON.stringify(text)}`).toBe(true);
      expect(refused.structured?.error?.code, answerOf(refused)).toBe("COMPUTER_ARGUMENT_INVALID");
    }
  });
});
