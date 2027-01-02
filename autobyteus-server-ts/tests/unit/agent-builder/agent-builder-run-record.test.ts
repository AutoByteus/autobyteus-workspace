import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { composeBuilderPageRuns } from "../../../src/compositions/builder-page-runs-composition.js";
import { BuilderPage, builderPageOf, recordBuilderPageStart } from "../../../src/run-history/domain/builder-page-runs.js";

/** The record of the runs started in the Agent Builder, read and written as the composed server does. */
describe("the runs started in the Agent Builder", () => {
  let appDataDir: string;
  let file: string;
  const bindings: { close(): void }[] = [];

  const compose = async (): Promise<void> => {
    bindings.push(await composeBuilderPageRuns({ appDataDir }));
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
    expect(builderPageOf("team-1")).toBeNull();
    await recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent_team", runId: "team-1" });
    await recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent", runId: "agent-1" });
    expect(builderPageOf("team-1")).toBe(BuilderPage.AGENT_BUILDER);
    expect(await written()).toEqual({ runs: [{ kind: "agent_team", runId: "team-1" }, { kind: "agent", runId: "agent-1" }] });

    bindings.splice(0)[0]!.close();
    expect(builderPageOf("team-1")).toBeNull();
    await compose();
    expect(builderPageOf("team-1")).toBe(BuilderPage.AGENT_BUILDER);
    expect(builderPageOf("agent-1")).toBe(BuilderPage.AGENT_BUILDER);
  });

  it("keeps the two records independent through a restart", async () => {
    await compose();
    await recordBuilderPageStart(BuilderPage.APP_BUILDER, { kind: "agent", runId: "app" });
    await recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent", runId: "agent" });
    expect(await written()).toEqual({ runs: [{ kind: "agent", runId: "agent" }] });
    bindings.pop()!.close();
    await compose();
    expect(builderPageOf("app")).toBe(BuilderPage.APP_BUILDER);
    expect(builderPageOf("agent")).toBe(BuilderPage.AGENT_BUILDER);
  });

  it("writes a run once, however often it is recorded", async () => {
    await compose();
    await recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent", runId: "agent-1" });
    await recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent", runId: "agent-1" });
    expect(await written()).toEqual({ runs: [{ kind: "agent", runId: "agent-1" }] });
  });

  it("records runs started at the same time, losing none", async () => {
    await compose();
    const runIds = Array.from({ length: 8 }, (_, index) => `agent-${index}`);
    await Promise.all(runIds.map((runId) => recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent", runId })));
    expect(((await written()) as { runs: { runId: string }[] }).runs.map((run) => run.runId).sort()).toEqual(runIds);
  });

  it("skips an invalid entry, keeps the others, and drops it with the next write", async () => {
    await write(JSON.stringify({ runs: [{ kind: "agent", runId: "agent-1" }, { kind: "agent_org", runId: "org-1" }, { runId: "x" }, null] }));
    await compose();
    expect(builderPageOf("agent-1")).toBe(BuilderPage.AGENT_BUILDER);
    expect(builderPageOf("org-1")).toBeNull();
    await recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent", runId: "agent-2" });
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
    await recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent", runId: "agent-1" });
    expect(await written()).toEqual({ runs: [{ kind: "agent", runId: "agent-1" }] });
  });

  it("refuses a start where no Agent Builder is composed, and knows no run there", async () => {
    await expect(recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent", runId: "agent-1" })).rejects.toThrow("The builder page is not available in this process");
    expect(builderPageOf("agent-1")).toBeNull();
  });

  it("does not know a run whose record could not be written", async () => {
    await compose();
    await fs.mkdir(file, { recursive: true });
    await expect(recordBuilderPageStart(BuilderPage.AGENT_BUILDER, { kind: "agent", runId: "agent-1" })).rejects.toThrow();
    expect(builderPageOf("agent-1")).toBeNull();
  });
});
