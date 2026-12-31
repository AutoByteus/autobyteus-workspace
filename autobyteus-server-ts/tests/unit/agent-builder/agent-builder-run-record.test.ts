import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { composeAgentBuilderRuns } from "../../../src/compositions/agent-builder-runs-composition.js";
import { isAgentBuilderRun, recordAgentBuilderRunStart } from "../../../src/run-history/domain/agent-builder-runs.js";

/** The record of the runs started in the Agent Builder, read and written as the composed server does. */
describe("the runs started in the Agent Builder", () => {
  let appDataDir: string;
  let file: string;
  const bindings: { close(): void }[] = [];

  const compose = async (): Promise<void> => {
    bindings.push(await composeAgentBuilderRuns({ appDataDir }));
  };
  const written = async (): Promise<unknown> => JSON.parse(await fs.readFile(file, "utf8"));
  const write = async (text: string): Promise<void> => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, text, "utf8");
  };

  beforeEach(async () => {
    appDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "agent-builder-runs-"));
    file = path.join(appDataDir, "agent-builder", "agent_builder_runs.json");
  });
  afterEach(async () => {
    for (const binding of bindings.splice(0)) binding.close();
    await fs.rm(appDataDir, { recursive: true, force: true });
  });

  it("records a run, and knows it after the next start", async () => {
    await compose();
    expect(isAgentBuilderRun("team-1")).toBe(false);
    await recordAgentBuilderRunStart({ kind: "agent_team", runId: "team-1" });
    await recordAgentBuilderRunStart({ kind: "agent", runId: "agent-1" });
    expect(isAgentBuilderRun("team-1")).toBe(true);
    expect(await written()).toEqual({ runs: [{ kind: "agent_team", runId: "team-1" }, { kind: "agent", runId: "agent-1" }] });

    bindings.splice(0)[0]!.close();
    expect(isAgentBuilderRun("team-1")).toBe(false);
    await compose();
    expect(isAgentBuilderRun("team-1")).toBe(true);
    expect(isAgentBuilderRun("agent-1")).toBe(true);
  });

  it("writes a run once, however often it is recorded", async () => {
    await compose();
    await recordAgentBuilderRunStart({ kind: "agent", runId: "agent-1" });
    await recordAgentBuilderRunStart({ kind: "agent", runId: "agent-1" });
    expect(await written()).toEqual({ runs: [{ kind: "agent", runId: "agent-1" }] });
  });

  it("records runs started at the same time, losing none", async () => {
    await compose();
    const runIds = Array.from({ length: 8 }, (_, index) => `agent-${index}`);
    await Promise.all(runIds.map((runId) => recordAgentBuilderRunStart({ kind: "agent", runId })));
    expect(((await written()) as { runs: { runId: string }[] }).runs.map((run) => run.runId).sort()).toEqual(runIds);
  });

  it("skips an invalid entry, keeps the others, and drops it with the next write", async () => {
    await write(JSON.stringify({ runs: [{ kind: "agent", runId: "agent-1" }, { kind: "agent_org", runId: "org-1" }, { runId: "x" }, null] }));
    await compose();
    expect(isAgentBuilderRun("agent-1")).toBe(true);
    expect(isAgentBuilderRun("org-1")).toBe(false);
    await recordAgentBuilderRunStart({ kind: "agent", runId: "agent-2" });
    expect(await written()).toEqual({ runs: [{ kind: "agent", runId: "agent-1" }, { kind: "agent", runId: "agent-2" }] });
  });

  it.each([
    ["is not JSON", "{ \"runs\": ["],
    ["holds no list of runs", "[]"],
  ])("moves a file that %s aside at the start, and records new runs again", async (_case, text) => {
    await write(text);
    await compose();
    const folder = await fs.readdir(path.dirname(file));
    expect(folder).toHaveLength(1);
    expect(folder[0]).toMatch(/^agent_builder_runs\.unreadable-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.json$/);
    expect(await fs.readFile(path.join(path.dirname(file), folder[0]!), "utf8")).toBe(text);
    await recordAgentBuilderRunStart({ kind: "agent", runId: "agent-1" });
    expect(await written()).toEqual({ runs: [{ kind: "agent", runId: "agent-1" }] });
  });

  it("refuses a start where no Agent Builder is composed, and knows no run there", async () => {
    await expect(recordAgentBuilderRunStart({ kind: "agent", runId: "agent-1" })).rejects.toThrow("The Agent Builder is not available in this process");
    expect(isAgentBuilderRun("agent-1")).toBe(false);
  });

  it("does not know a run whose record could not be written", async () => {
    await compose();
    await fs.mkdir(file, { recursive: true });
    await expect(recordAgentBuilderRunStart({ kind: "agent", runId: "agent-1" })).rejects.toThrow();
    expect(isAgentBuilderRun("agent-1")).toBe(false);
  });
});
