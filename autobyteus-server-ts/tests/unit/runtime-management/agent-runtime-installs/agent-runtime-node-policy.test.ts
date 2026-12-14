import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  agentRuntimeInstallMode, agentRuntimeNodeFactsOf, checksAgentRuntimesOf, installsAgentRuntimesByDefaultOf, TEMPORARY_COMPUTER_ENV,
} from "../../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js";
import { prepareAgentRuntimeNodeInstalls } from "../../../../src/runtime-management/agent-runtime-installs/prepare-agent-runtime-node-installs.js";

const startPath = process.env.PATH;
afterEach(() => {
  process.env.PATH = startPath;
});

describe("AgentRuntimeNodePolicy (C-8)", () => {
  it.each([
    [false, {}, "user", false],
    [true, {}, "node", false],
    [true, { [TEMPORARY_COMPUTER_ENV]: "1" }, "node", true],
    [true, { [TEMPORARY_COMPUTER_ENV]: "true" }, "node", false],
    [false, { [TEMPORARY_COMPUTER_ENV]: "1" }, "user", true],
  ] as const)("marker %s, environment %o: mode %s, temporary %s", (markerExists, environment, mode, temporary) => {
    expect(agentRuntimeNodeFactsOf({ markerExists, environment })).toEqual({ mode, temporary });
  });

  it.each([
    [{ mode: "user", temporary: false }, false, false, false],
    [{ mode: "user", temporary: false }, true, true, false],
    [{ mode: "node", temporary: false }, false, true, true],
    [{ mode: "node", temporary: true }, false, false, false],
    [{ mode: "node", temporary: true }, true, true, false],
  ] as const)("%o on the desktop's own node %s: checks %s, installs by default %s", (facts, embedded, checks, installs) => {
    expect(checksAgentRuntimesOf(facts, embedded)).toBe(checks);
    expect(installsAgentRuntimesByDefaultOf(facts)).toBe(installs);
  });

  it("reads node installs from the image marker of this process", () => {
    expect(agentRuntimeInstallMode()).toBe(fs.existsSync("/opt/autobyteus/system-level") ? "node" : "user");
  });
});

describe("prepareAgentRuntimeNodeInstalls (DS-001)", () => {
  it("does nothing on user installs", () => {
    expect(prepareAgentRuntimeNodeInstalls({ dataDir: "/nonexistent", installMode: "user", isAutomatic: () => true })).toBeNull();
    expect(process.env.PATH).toBe(startPath);
  });

  it("on node installs writes the shims and puts the store's bin first on PATH", async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "prepare-node-installs-"));
    try {
      process.env.PATH = ["/usr/bin", "/bin"].join(path.delimiter);
      const installs = prepareAgentRuntimeNodeInstalls({ dataDir, installMode: "node", isAutomatic: () => false });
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
