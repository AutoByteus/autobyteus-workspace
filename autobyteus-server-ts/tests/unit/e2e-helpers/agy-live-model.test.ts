import { afterEach, describe, expect, it, vi } from "vitest";
import { agentRunLaunch, expectAgyLaunch, pickOfferedAgyModel, requireOfferedAgyModel } from "../../e2e/helpers/agy-live-model.js";

const OFFERED = ["gemini-4-neon-medium", "gemini-4-hydrogen-medium", "gemini-4-carbon-high"];
const catalog = (models: string[]) => async () => ({ providerModelCatalogSnapshots: [{ llmModels: models.map((modelIdentifier) => ({ modelIdentifier })) }] });

describe("the shared live AGY model (autobyteus-706)", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

  it("defaults to gemini-4-hydrogen-medium and takes AGY_E2E_MODEL as its only override", async () => {
    vi.stubEnv("AGY_E2E_MODEL", "");
    expect((await import("../../e2e/helpers/agy-live-model.js")).AGY_LIVE_MODEL).toBe("gemini-4-hydrogen-medium");
    vi.resetModules();
    vi.stubEnv("AGY_E2E_MODEL", " gemini-4-neon-medium ");
    expect((await import("../../e2e/helpers/agy-live-model.js")).AGY_LIVE_MODEL).toBe("gemini-4-neon-medium");
  });

  it("picks the model only when the installed agy offers it, and otherwise fails saying what to do", async () => {
    expect(pickOfferedAgyModel(OFFERED, "gemini-4-hydrogen-medium")).toBe("gemini-4-hydrogen-medium");
    expect(() => pickOfferedAgyModel(OFFERED, "gemini-3.8-flash-high")).toThrow(
      "The live AGY model 'gemini-3.8-flash-high' is not offered by the installed agy (offered: gemini-4-neon-medium, "
      + "gemini-4-hydrogen-medium, gemini-4-carbon-high). Run `agy models` and set AGY_E2E_MODEL to an offered model.");
    await expect(requireOfferedAgyModel(catalog(OFFERED), "gemini-4-carbon-high")).resolves.toBe("gemini-4-carbon-high");
    await expect(requireOfferedAgyModel(catalog([]), "gemini-4-carbon-high")).rejects.toThrow("(offered: none)");
  });

  it("asks the server's Antigravity catalog for the offered models", async () => {
    const graphql = vi.fn(catalog(OFFERED));
    await requireOfferedAgyModel(graphql, "gemini-4-hydrogen-medium");
    expect(graphql).toHaveBeenCalledWith(expect.stringContaining("providerModelCatalogSnapshots"), { runtimeKind: "antigravity_cli" });
  });

  it("passes a launch on antigravity_cli with the model", () => {
    expect(() => expectAgyLaunch({ runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-4-hydrogen-medium" }, "the run",
      "gemini-4-hydrogen-medium")).not.toThrow();
  });

  it("fails a delegated copy that fell back to another runtime, naming the fallback (701 IMP-03's record)", () => {
    // The tree row of 701 IMP-03's copy: its default was not offered, so it ran on its delegator's Claude launch.
    const launch = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "haiku", source: { origin: "inherited", fallbacks: [
      { layer: "agent_default", runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-3.8-flash-high", reason: "model_unavailable",
        detail: "'gemini-3.8-flash-high' is no longer offered by Antigravity CLI." }] } };
    expect(() => expectAgyLaunch(launch, "the copy of delegated-worker", "gemini-3.8-flash-high")).toThrow(
      "the copy of delegated-worker runs on claude_agent_sdk haiku, not antigravity_cli gemini-3.8-flash-high: agent_default "
      + "antigravity_cli gemini-3.8-flash-high was not used (model_unavailable: 'gemini-3.8-flash-high' is no longer offered by "
      + "Antigravity CLI.). Run `agy models` and set AGY_E2E_MODEL to an offered model.");
  });

  it("fails a launch on antigravity_cli with another model, and a missing launch", () => {
    expect(() => expectAgyLaunch({ runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-4-neon-medium" }, "the member /alpha",
      "gemini-4-hydrogen-medium")).toThrow("the member /alpha runs on antigravity_cli gemini-4-neon-medium, not antigravity_cli "
      + "gemini-4-hydrogen-medium: no fallback recorded.");
    expect(() => expectAgyLaunch(null, "the run", "gemini-4-hydrogen-medium")).toThrow("the run runs on nothing , not antigravity_cli");
  });

  it("reads a standalone run's launch from its resume config", async () => {
    const graphql = vi.fn(async () => ({ getAgentRunResumeConfig: { metadataConfig: { runtimeKind: "antigravity_cli", llmModelIdentifier: "m" } } }));
    await expect(agentRunLaunch(graphql, "run-1")).resolves.toEqual({ runtimeKind: "antigravity_cli", llmModelIdentifier: "m" });
    expect(graphql).toHaveBeenCalledWith(expect.stringContaining("getAgentRunResumeConfig"), { runId: "run-1" });
  });
});
