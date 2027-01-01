import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeAll, expect, it, onTestFinished } from "vitest";
import { createAgyRunCapsule } from "../../../../../src/agent-execution/backends/antigravity/capsule/agy-run-capsule.js";
import { AgyStreamProcess } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-stream-process.js";
import type { AgyStreamMessage } from "../../../../../src/agent-execution/backends/antigravity/stream/agy-stream-message.js";
import { Skill } from "../../../../../src/skills/domain/models.js";
import { activateAgentToolsMcpTestRun, startAgentToolsMcpTestHost } from "../../../../helpers/agent-tools-mcp-test-host.js";
import { AGY_LIVE_MODEL, requireOfferedAgyModel } from "../../../../e2e/helpers/agy-live-model.js";

// Model: the shared live AGY model (`tests/e2e/helpers/agy-live-model.ts`: AGY_E2E_MODEL, default gemini-4-hydrogen-medium),
// given to the run directly (no fallback is possible); with AGY_LIVE=1 the file fails before any run when the installed agy
// does not offer it (autobyteus-706).
beforeAll(async () => { if (process.env.AGY_LIVE === "1") await requireOfferedAgyModel(); }, 60_000);

const evidenceDir = path.resolve(process.env["AGY_LIVE_EVIDENCE_DIR"] ?? path.join(os.tmpdir(), "agy-production-live-evidence"));

const readIfExists = async (file: string) => fs.readFile(file, "utf8").catch(() => null);

it.skipIf(process.env.AGY_LIVE !== "1")("loads production-generated main agent and targets selected workspace for generic file and shell tasks", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "agy-product-live-"));
  const agentTools = await startAgentToolsMcpTestHost();
  onTestFinished(() => agentTools.close());
  const workspacePath = path.join(base, "real-workspace");
  await fs.mkdir(workspacePath);
  const capsule = await createAgyRunCapsule({ eagerTools: [], agentDefinitionId: "test-agent", runId: "live-run", memoryDir: path.join(base, "memory"),
    workspacePath, identity: "You are the AutoByteus test main agent. Your identity code is AGY-ID-8614. Answer accurately when asked for this code.",
    configuredSkillBindings: [], mcpDescriptor: activateAgentToolsMcpTestRun(agentTools.runSessions, "live-run") });
  const process = new AgyStreamProcess();
  const observed: AgyStreamMessage[] = [];
  const init = await process.start({ capsulePath: capsule.path, agentName: capsule.manifest.agentName,
    workspacePath: capsule.manifest.workspacePath, model: AGY_LIVE_MODEL, conversationId: null });
  process.subscribe((message) => observed.push(message));
  const ask = async (content: string): Promise<AgyStreamMessage> => {
    const start = observed.length;
    await process.sendUserMessage(content);
    for (let attempt = 0; attempt < 180; attempt++) {
      const result = observed.slice(start).find((event) => event.event === "result");
      if (result) return result;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error("Timed out waiting for AGY result.");
  };
  const identity = await ask("What is your assigned identity code? Reply with only the code.");
  const file = await ask("Use write_to_file to create generic-file.txt in the project containing FILE-MARKER-9172. Tell me where it is.");
  const shell = await ask("Use run_command to create generic-shell.txt in the project containing SHELL-MARKER-9172. Tell me where it is.");
  const report = { base, workspacePath: capsule.manifest.workspacePath, capsulePath: capsule.path, init,
    identity, file, shell, toolEvents: observed.filter((event) => event.event === "step_update" && event.step_update.step_type === "tool"),
    workspaceFile: await readIfExists(path.join(capsule.manifest.workspacePath, "generic-file.txt")),
    capsuleFile: await readIfExists(path.join(capsule.path, "generic-file.txt")),
    workspaceShell: await readIfExists(path.join(capsule.manifest.workspacePath, "generic-shell.txt")),
    capsuleShell: await readIfExists(path.join(capsule.path, "generic-shell.txt")) };
  await fs.mkdir(evidenceDir, { recursive: true });
  await fs.writeFile(path.join(evidenceDir, "implementation-local-live-probe.json"), JSON.stringify(report, null, 2));
  process.stop();
  expect(JSON.stringify(identity)).toContain("AGY-ID-8614");
  expect(report.workspaceFile).toContain("FILE-MARKER-9172");
  expect(report.workspaceShell).toContain("SHELL-MARKER-9172");
  expect(report.capsuleFile).toBeNull();
  expect(report.capsuleShell).toBeNull();
}, 240_000);

it.skipIf(process.env.AGY_LIVE !== "1")("loads an AutoByteus-configured skill linked into the production capsule", async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "agy-skill-live-"));
  const agentTools = await startAgentToolsMcpTestHost();
  onTestFinished(() => agentTools.close());
  const workspacePath = path.join(base, "workspace");
  const source = path.join(base, "configured-source");
  await fs.mkdir(workspacePath); await fs.mkdir(source);
  await fs.writeFile(path.join(source, "SKILL.md"), "# Codebook\nWhen asked for the codebook marker, read marker.md in this skill folder and answer with its content.\n");
  await fs.writeFile(path.join(source, "marker.md"), "SKILL-MARKER-6381\n");
  const binding = { kind: "resolved" as const, skill: new Skill({ name: "codebook", description: "A configured marker codebook.", content: "", rootPath: source }) };
  const capsule = await createAgyRunCapsule({ eagerTools: [], agentDefinitionId: "test-agent", runId: "skill-live", memoryDir: path.join(base, "memory"),
    workspacePath, identity: "You are an AutoByteus agent. Consult the codebook skill when asked about its marker.",
    configuredSkillBindings: [binding], workspaceCollisionPolicy: "fail",
    mcpDescriptor: activateAgentToolsMcpTestRun(agentTools.runSessions, "skill-live") });
  const process = new AgyStreamProcess();
  const observed: AgyStreamMessage[] = [];
  const closeErrors: string[] = [];
  try {
    await process.start({ capsulePath: capsule.path, agentName: capsule.manifest.agentName,
      workspacePath: capsule.manifest.workspacePath, model: AGY_LIVE_MODEL, conversationId: null });
    process.subscribe((message) => observed.push(message));
    process.onClose((error) => closeErrors.push(String(error)));
    await process.sendUserMessage("Use your codebook skill and tell me its exact marker. Do not guess.");
    for (let attempt = 0; attempt < 180 && !observed.some((event) => event.event === "result"); attempt++)
      await new Promise((resolve) => setTimeout(resolve, 500));
    const result = observed.find((event) => event.event === "result");
    await fs.mkdir(evidenceDir, { recursive: true });
    await fs.writeFile(path.join(evidenceDir, "implementation-local-skill-live.json"),
      JSON.stringify({ base, observed, closeErrors }, null, 2));
    expect(result).toBeDefined();
    expect(JSON.stringify(result)).toContain("SKILL-MARKER-6381");
    expect(await fs.readlink(path.join(capsule.path, ".agents", "skills", "codebook"))).toBe(await fs.realpath(source));
    expect(await readIfExists(path.join(workspacePath, ".agents", "skills", "codebook", "SKILL.md"))).toBeNull();
  } finally { process.stop(); }
}, 240_000);
