import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DESKTOP_EMBEDDED_NODE_ENV, resetDesktopEmbeddedNodeForTests } from "../../../../src/config/desktop-embedded-node.js";
import {
  agentRuntimeInstallMode, checksAgentRuntimes, installsAgentRuntimesByDefault, isTemporaryComputer, setAgentRuntimeNodeFactsForTests,
} from "../../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js";
import { prepareAgentRuntimeNodeInstalls } from "../../../../src/runtime-management/agent-runtime-installs/prepare-agent-runtime-node-installs.js";

const startPath = process.env.PATH;
afterEach(() => {
  setAgentRuntimeNodeFactsForTests(null);
  resetDesktopEmbeddedNodeForTests();
  vi.unstubAllEnvs();
  process.env.PATH = startPath;
});

describe("AgentRuntimeNodePolicy (C-8)", () => {
  it.each([
    [{ mode: "user", temporary: false }, false, false, false],
    [{ mode: "user", temporary: false }, true, true, false],
    [{ mode: "node", temporary: false }, false, true, true],
    [{ mode: "node", temporary: true }, false, false, false],
    [{ mode: "node", temporary: true }, true, true, false],
  ] as const)("%o on the desktop's own node %s: checks %s, installs by default %s", (facts, embedded, checks, installs) => {
    vi.stubEnv(DESKTOP_EMBEDDED_NODE_ENV, embedded ? "1" : "");
    setAgentRuntimeNodeFactsForTests(facts);
    expect(agentRuntimeInstallMode()).toBe(facts.mode);
    expect(isTemporaryComputer()).toBe(facts.temporary);
    expect(checksAgentRuntimes()).toBe(checks);
    expect(installsAgentRuntimesByDefault()).toBe(installs);
  });

  it("reads node installs from the image marker, here absent: user installs", () => {
    setAgentRuntimeNodeFactsForTests(null);
    expect(agentRuntimeInstallMode()).toBe(fs.existsSync("/opt/autobyteus/system-level") ? "node" : "user");
  });
});

describe("prepareAgentRuntimeNodeInstalls (DS-001)", () => {
  it("does nothing on user installs", () => {
    setAgentRuntimeNodeFactsForTests({ mode: "user", temporary: false });
    expect(prepareAgentRuntimeNodeInstalls({ dataDir: "/nonexistent", isAutomatic: () => true })).toBeNull();
    expect(process.env.PATH).toBe(startPath);
  });

  it("on node installs writes the shims and puts the store's bin first on PATH", async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "prepare-node-installs-"));
    try {
      setAgentRuntimeNodeFactsForTests({ mode: "node", temporary: false });
      process.env.PATH = ["/usr/bin", "/bin"].join(path.delimiter);
      const installs = prepareAgentRuntimeNodeInstalls({ dataDir, isAutomatic: () => false });
      expect(installs).not.toBeNull();
      const bin = path.join(dataDir, "agent-runtimes", "bin");
      expect(process.env.PATH).toBe([bin, "/usr/bin", "/bin"].join(path.delimiter));
      expect(fs.readdirSync(bin).sort()).toEqual(["agy", "claude", "codex", "dsh", "grok"]);
      await installs!.reconcile();
    } finally {
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  });
});
