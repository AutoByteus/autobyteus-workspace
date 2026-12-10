// API-14 (autobyteus-88, round 2, API/E2E temporary probe): the Agent Tools MCP surface that Codex / Claude / Grok / DeepSeek
// harness runs use (a real HTTP MCP session of the in-process Studio server), for the tools whose own parser runs before
// `BaseTool`: `send_message_to` (`reference_files`), `run_in_computer` (`argv`), `create_computer` (`sharedFolders`, `autobyteus`).
// For each: the list/object written as JSON text and the real list get the same answer (the argument stage is passed: the answer
// comes from the tool's domain stage), and text that is not JSON of that type is refused at the argument stage.
// No computer is created (no Docker on this machine); the recipient does not exist.
// Run (copy into autobyteus-server-ts/tests/e2e/api88-probe/ first):
//   env -i PATH=... HOME=<temp> TMPDIR=/tmp TEST_API88_MCP_SURFACE_RECEIPT=<file> pnpm -C autobyteus-server-ts exec vitest run tests/e2e/api88-probe --no-watch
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

const RECEIPT = process.env.TEST_API88_MCP_SURFACE_RECEIPT ?? "";
const receipt: Record<string, unknown> = {};

describe("API-14 Agent Tools MCP surface: list/object parameters written as JSON text", () => {
  let root = "", mcpUrl = "", app: FastifyInstance, authority: ScopedAgentToolMcpSessionAuthority;
  const rpc = async (method: string, params: unknown = {}) => {
    const response = await fetch(mcpUrl, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
    return { status: response.status, body: await response.json() as any };
  };
  /** The tool's answer, reduced to what tells the stage apart: the error flag and the structured result or text. */
  const call = async (name: string, args: Record<string, unknown>) => {
    const r = await rpc("tools/call", { name, arguments: args });
    expect(r.status).toBe(200);
    const result = r.body.result ?? { isError: true, text: JSON.stringify(r.body.error) };
    return { isError: result.isError === true, structured: result.structuredContent ?? null, text: result.content?.[0]?.text ?? result.text ?? "" };
  };
  const stageOf = (answer: { structured: any; text: string }) => JSON.stringify(answer.structured ?? answer.text);

  beforeAll(async () => {
    root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "api14-mcp-")));
    await fs.writeFile(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
    appConfigProvider.resetForTests(); appConfigProvider.config.setCustomAppDataDir(root);
    const started = await startStudioE2eRuntimeServer(); app = started.fastify;
    authority = started.agentToolsMcpHost.sessionAuthorities.begin({ scopeIdentity: "api14" }).complete({
      executionCapabilities: { publishedArtifactPublisher: { publishManyForRun: async () => { throw new Error("Unexpected publication"); } }, applicationAgentTools: null },
      assertExecutionCapabilitiesReady: () => undefined,
    });
    const session = authority.runSessions.activateForRun({ owner: { runId: "api14-run" },
      sender: buildAgentRunMessageSenderContext({ senderRunId: "api14-run", senderName: "api14" }),
      runtimeExposure: buildRuntimeAgentToolExposure(["send_message_to", "create_computer", "run_in_computer"]) });
    if (session.kind !== "active") throw new Error("session absent");
    mcpUrl = session.descriptor.serverUrl;
  }, 120_000);
  afterAll(async () => {
    authority?.close(); if (app) await app.close(); appConfigProvider.resetForTests();
    if (RECEIPT) await fs.writeFile(RECEIPT, `${JSON.stringify(receipt, null, 2)}\n`);
    if (root) await fs.rm(root, { recursive: true, force: true });
  }, 30_000);

  it("the session offers the three tools", async () => {
    const names = (await rpc("tools/list")).body.result.tools.map((t: { name: string }) => t.name);
    receipt.tools = names;
    for (const name of ["send_message_to", "create_computer", "run_in_computer"]) expect(names).toContain(name);
  });

  it("send_message_to: reference_files as JSON text gets the answer the real list gets; other text is refused at the argument stage", async () => {
    const file = path.join(root, "notes.md"); await fs.writeFile(file, "notes\n");
    const base = { recipient_address: "/api14_no_such_agent", content: "Please read the notes." };
    const real = await call("send_message_to", { ...base, reference_files: [file] });
    const text = await call("send_message_to", { ...base, reference_files: JSON.stringify([file]) });
    const bad = await call("send_message_to", { ...base, reference_files: "notes.md" });
    const notJson = await call("send_message_to", { ...base, reference_files: JSON.stringify([file]).slice(0, -1) });
    receipt.send_message_to = { real, text, bad, notJson };
    expect(stageOf(text)).toBe(stageOf(real));
    expect(stageOf(bad)).not.toBe(stageOf(real));
    expect(stageOf(notJson)).toBe(stageOf(bad));
    expect(stageOf(bad)).toMatch(/reference_files/i);
  });

  it("run_in_computer: argv as JSON text gets the answer the real list gets; other text is refused at the argument stage", async () => {
    const base = { computerId: "api14_no_such_computer" };
    const real = await call("run_in_computer", { ...base, argv: ["echo", "hi"] });
    const text = await call("run_in_computer", { ...base, argv: JSON.stringify(["echo", "hi"]) });
    const bad = await call("run_in_computer", { ...base, argv: "echo hi" });
    const empty = await call("run_in_computer", { ...base, argv: "" });
    receipt.run_in_computer = { real, text, bad, empty };
    expect(stageOf(text)).toBe(stageOf(real));
    expect(stageOf(bad)).not.toBe(stageOf(real));
    expect(stageOf(empty)).toBe(stageOf(bad));
    expect(stageOf(bad)).toMatch(/argv must be/);
  });

  it("create_computer: sharedFolders and autobyteus as JSON text get the answer the real values get; other text is refused at the argument stage", async () => {
    // Valid values, so the real call passes the argument stage. No `docker` and no Docker socket exist on the machine, so no computer can be made.
    const folders = [{ path: root, name: "work" }];
    const autobyteus = { agentPackages: ["api14-package"] };
    const real = await call("create_computer", { sharedFolders: folders, autobyteus });
    const text = await call("create_computer", { sharedFolders: JSON.stringify(folders), autobyteus: JSON.stringify(autobyteus) });
    // The comparison is only meaningful when the real call got past the argument stage.
    expect(stageOf(real)).not.toMatch(/COMPUTER_ARGUMENT_INVALID/);
    const badFolders = await call("create_computer", { sharedFolders: "work" });
    const badObject = await call("create_computer", { autobyteus: "[1]" });
    receipt.create_computer = { real, text, badFolders, badObject };
    expect(stageOf(text)).toBe(stageOf(real));
    expect(stageOf(badFolders)).toMatch(/sharedFolders must be a list of/);
    expect(stageOf(badObject)).toMatch(/autobyteus must be an object/);
    expect(stageOf(text)).not.toMatch(/COMPUTER_ARGUMENT_INVALID/);
  });
});
