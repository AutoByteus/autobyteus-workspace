// autobyteus-101 AC-003 (REQ-004): a context file of any type reaches every runtime as an absolute local path the agent
// can read; an image goes as it does today. Each case starts from the app's own `/rest/…` locators, passes the server's
// input owner (`AgentRunProviderInputNormalizer`, which every runtime's input goes through in `AgentRun`) and then the
// runtime's own input builder. Grok and DeepSeek run on the ACP backend, so the ACP case covers them.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { ContextFile } from "autobyteus-ts/agent/message/context-file.js";
import { ContextFileType } from "autobyteus-ts/agent/message/context-file-type.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { UserMessageReceivedEvent } from "autobyteus-ts/agent/events/agent-events.js";
import { buildLLMUserMessage } from "autobyteus-ts/agent/message/multimodal-message-builder.js";
import type { AgentContext } from "autobyteus-ts";
import { AgentRunProviderInputNormalizer } from "../../../../../src/agent-execution/input/agent-run-provider-input-normalizer.js";
import { ContextFileLayout } from "../../../../../src/context-files/store/context-file-layout.js";
import { ContextFileOwnerResolver } from "../../../../../src/context-files/services/context-file-owner-resolver.js";
import { ContextFileLocalPathResolver } from "../../../../../src/context-files/services/context-file-local-path-resolver.js";
import { buildClaudeUserMessage } from "../../../../../src/agent-execution/backends/claude/session/claude-user-message-builder.js";
import { toCodexUserInput } from "../../../../../src/agent-execution/backends/codex/thread/codex-user-input-mapper.js";
import { buildAcpPromptBlocks } from "../../../../../src/agent-execution/backends/acp/input/acp-prompt-builder.js";
import { buildAgyUserMessageText } from "../../../../../src/agent-execution/backends/antigravity/input/agy-user-message-text.js";
import { RootRunPackageReadinessIndex } from "../../../../../src/run-history/services/root-run-package-readiness-index.js";
import { createStoredTeamRunExecutionTreeLocationService } from "../../../../../src/run-history/services/team-run-execution-tree-location-service.js";
import { UserInputContextBuildingProcessor } from "../../../../../src/agent-customization/processors/prompt/user-input-context-building-processor.js";

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a0c60000000049454e44ae426082", "hex");
const RUN_ID = "any-type-run";
let root: string;
let logPath: string, imagePath: string, zipPath: string;
let normalizer: AgentRunProviderInputNormalizer;
const locator = (storedFilename: string) => `/rest/runs/${RUN_ID}/context-files/${storedFilename}`;

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "any-type-runtime-inputs-"));
  const memoryDir = path.join(root, "memory");
  const layout = new ContextFileLayout({ appDataDir: path.join(root, "app-data"), memoryDir });
  const store = async (storedFilename: string, bytes: string | Buffer) => {
    const filePath = layout.getFinalFilePath({ kind: "agent_final", runId: RUN_ID }, storedFilename);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, bytes);
    return filePath;
  };
  logPath = await store("ctx_a1__app.log", "2026-12-08 ERROR boom\n");
  imagePath = await store("ctx_b2__shot.png", PNG);
  zipPath = await store("ctx_c3__bundle.zip", "PK");
  await fs.writeFile(path.join(memoryDir, "agents", RUN_ID, "run_metadata.json"), JSON.stringify({ runId: RUN_ID,
    agentDefinitionId: "def", workspaceRootPath: "/workspace", memoryDir, llmModelIdentifier: "model", runtimeKind: "autobyteus" }));
  await new RootRunPackageReadinessIndex(memoryDir).rebuild();
  normalizer = new AgentRunProviderInputNormalizer(new ContextFileLocalPathResolver({
    layout, ownerResolver: new ContextFileOwnerResolver({ memoryDir, locations: createStoredTeamRunExecutionTreeLocationService(memoryDir) }),
    baseUrl: "http://localhost:8000",
  }));
});
afterAll(async () => { await fs.rm(root, { recursive: true, force: true }); });

/** The message as the app sends it (types inferred from the locators), after the server's input owner. */
const normalizedMessage = (): AgentInputUserMessage => {
  const message = new AgentInputUserMessage("look at these", SenderType.USER, [
    new ContextFile(locator("ctx_a1__app.log")), new ContextFile(locator("ctx_b2__shot.png")), new ContextFile(locator("ctx_c3__bundle.zip")),
  ]);
  expect(message.contextFiles!.map((file) => file.fileType)).toEqual([ContextFileType.UNKNOWN, ContextFileType.IMAGE, ContextFileType.UNKNOWN]);
  return normalizer.normalizeForProvider({ kind: "start_turn", message }).message;
};
const referenceSection = () => `Reference files:\n- ${logPath}\n- ${zipPath}`;

describe("a context file of any type reaches each runtime as an absolute path (autobyteus-101 AC-003)", () => {
  it("the server's input owner resolves every locator to its stored absolute path, which exists", async () => {
    const message = normalizedMessage();
    expect(message.contextFiles!.map((file) => file.uri)).toEqual([logPath, imagePath, zipPath]);
    for (const file of message.contextFiles!) expect(path.isAbsolute(file.uri) && (await fs.stat(file.uri)).isFile()).toBe(true);
  });

  it("Claude: the log and the archive as reference paths; the image as an image block", async () => {
    const built = await buildClaudeUserMessage({ uuid: "u-1", message: normalizedMessage() });
    expect(built.message.content).toEqual([
      { type: "text", text: `look at these\n\n${referenceSection()}` },
      { type: "image", source: { type: "base64", media_type: "image/png", data: PNG.toString("base64") } },
    ]);
  });

  it("Codex: every file as a reference path; the image also as a localImage (as today)", () => {
    expect(toCodexUserInput(normalizedMessage())).toEqual([
      { type: "text", text: `look at these\n\nReference files:\n- ${logPath}\n- ${imagePath}\n- ${zipPath}`, text_elements: [] },
      { type: "localImage", path: imagePath },
    ]);
  });

  it("ACP (and Grok and DeepSeek, which run on it): every file by its absolute path, the image included", () => {
    expect(buildAcpPromptBlocks(normalizedMessage())).toEqual([
      { type: "text", text: `look at these\n\nReference files:\n- ${logPath}\n- ${imagePath}\n- ${zipPath}` },
    ]);
  });

  it("Antigravity: the image under its view_file heading; the log and the archive as reference paths", () => {
    expect(buildAgyUserMessageText(normalizedMessage())).toBe(
      `look at these\n\nAttached images (open each with view_file to see it):\n- ${imagePath}\n\n${referenceSection()}`);
  });

  it("native (autobyteus): through its mandatory input processor to buildLLMUserMessage, the log as a path, never inlined", async () => {
    const context = { agentId: "native", workspaceRootPath: null, customData: {}, config: { systemPrompt: null },
      llmInstance: { model: { name: "m" }, systemMessage: "" } } as unknown as AgentContext;
    const processed = await new UserInputContextBuildingProcessor().process(normalizedMessage(), context,
      new UserMessageReceivedEvent(new AgentInputUserMessage("look at these")));
    const llmMessage = buildLLMUserMessage(processed);
    expect(llmMessage.content).toBe(`look at these\n\nReference files:\n- ${logPath}\n- ${imagePath}\n- ${zipPath}`);
    expect(llmMessage.content).not.toContain("ERROR boom");
    expect(llmMessage.image_urls).toEqual([imagePath]);
  });
});
