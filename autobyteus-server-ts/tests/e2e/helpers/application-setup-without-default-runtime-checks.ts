import { expect } from "vitest";

/**
 * The checks that an application whose bundled default (Codex App Server, signed out) cannot run is set up as any other
 * (autobyteus-55, autobyteus-68), shared by the startup case and the import/reload case: its setup is served and reads
 * runnable, the user's other choice saves without a restart, and reading, saving and resetting ask no runtime.
 */

export type SetupRest = (method: "GET" | "POST" | "PUT" | "DELETE", route: string, body?: unknown) => Promise<{ status: number; body: any }>;

type LaunchView = {
  readiness: { status: string; issues: unknown[] };
  slots: Array<{ slot: { slotKey: string; defaultExecutionResourceRef: unknown }; resourceName: string; effectiveConfiguration: { leaves: Array<{ memberAddress: string; displayName: string; agentDefinitionId: string; runtimeKind: string }> } }>;
};

export const CODEX = "codex_app_server";
export const CLAUDE = "claude_agent_sdk";
export const CLAUDE_MODEL = "claude-fake-sonnet";

/** Every start of a scripted runtime program that is more than a version read, as `<runtime> <args>` (cli-calls.log). */
export const runtimeAsks = (cliCallsLog: string | null): string[] => (cliCallsLog ?? "").split("\n").filter(Boolean)
  .map((line) => line.split(" ").slice(2).join(" ")).filter((call) => !call.endsWith("--version"));

export const createSetupChecks = (input: Readonly<{
  rest: SetupRest;
  applicationId: string;
  setAccount: (runtime: "codex" | "claude", state: "signedIn" | "signedOut") => void;
  /** What runtimes were asked so far (`runtimeAsks`). */
  asked: () => string[];
}>) => {
  const id = encodeURIComponent(input.applicationId);
  const base = `/applications/${id}`;
  const brief = (value: unknown) => JSON.stringify(value).slice(0, 1500);

  const view = async (): Promise<LaunchView> => {
    const response = await input.rest("GET", `${base}/execution-resource-configurations`);
    expect(response.status, brief(response.body)).toBe(200);
    return response.body as LaunchView;
  };

  /** The signed-out default reads as runnable: whether Codex can run it is for the start and the turn to say. */
  const expectRunnableDefaultView = async (label: string): Promise<LaunchView> => {
    const current = await view();
    expect(current.readiness, label).toEqual({ status: "RUNNABLE", issues: [] });
    expect(current.slots[0]!.effectiveConfiguration.leaves.map((leaf) => leaf.runtimeKind), label).toEqual([CODEX, CODEX]);
    return current;
  };

  /** The user's other choice for the application's own team: one runtime and model for the team and each member. */
  const putChoice = async (current: LaunchView, runtimeKind: string, llmModelIdentifier: string) => {
    const leaves = current.slots[0]!.effectiveConfiguration.leaves;
    return input.rest("PUT", `${base}/execution-resource-configurations/${current.slots[0]!.slot.slotKey}`, {
      launchOverride: {
        kind: "AGENT_TEAM",
        defaults: { runtimeKind, llmModelIdentifier },
        memberProfiles: leaves.map((leaf) => ({
          memberAddress: leaf.memberAddress, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId,
          runtimeKind, llmModelIdentifier,
        })),
      },
    });
  };
  const putClaude = (current: LaunchView) => putChoice(current, CLAUDE, CLAUDE_MODEL);

  /** The application's setup works, another choice saves and a reset returns to the default: no restart, no runtime asked. */
  const expectSetupServedWithoutDefaultRuntime = async (): Promise<void> => {
    const before = input.asked();
    // The application is available: its setup is read (before autobyteus-55: 503 QUARANTINED).
    const signedOut = await expectRunnableDefaultView("signed-out default");
    const status = await input.rest("GET", `${base}/backend/status`);
    expect(status.status, brief(status.body)).toBe(200);

    // Another runtime saves, signed out too, and is what the setup shows.
    input.setAccount("claude", "signedOut");
    const saved = await putClaude(signedOut);
    expect(saved.status, brief(saved.body)).toBe(200);
    expect(saved.body.readiness, brief(saved.body)).toEqual({ status: "RUNNABLE", issues: [] });
    expect((await view()).slots[0]!.effectiveConfiguration.leaves.map((leaf) => leaf.runtimeKind)).toEqual([CLAUDE, CLAUDE]);

    // Reset to package defaults: back to the Codex default.
    const removed = await input.rest("DELETE", `${base}/execution-resource-configurations/${signedOut.slots[0]!.slot.slotKey}`);
    expect(removed.status, brief(removed.body)).toBe(200);
    await expectRunnableDefaultView("after reset");

    expect(input.asked(), "reading, saving and resetting the setup ask no runtime").toEqual(before);
    input.setAccount("claude", "signedIn");
  };

  /** A drafting run launched as Brief Studio's own UI launches it: a brief, then `launchDraftRun` on its backend. */
  const launchDraft = async (title: string): Promise<any> => {
    expect((await input.rest("POST", `${base}/backend/ensure-ready`)).status).toBe(200);
    const { pagePath } = (await input.rest("GET", `${base}/page`)).body as { pagePath: string };
    const appGraphql = (query: string, variables: Record<string, unknown>) => input.rest("POST", `${pagePath}/backend/graphql`,
      { requestContext: { applicationId: input.applicationId }, request: { query, variables } });
    const created = await appGraphql(`mutation($input: CreateBriefInput!) { createBrief(input: $input) { briefId } }`, { input: { title } });
    expect(created.status, brief(created.body)).toBe(200);
    return (await appGraphql(`mutation($input: LaunchDraftRunInput!) { launchDraftRun(input: $input) { runId status } }`,
      { input: { briefId: created.body.result.data.createBrief.briefId } })).body;
  };

  return { view, putChoice, launchDraft, expectRunnableDefaultView, expectSetupServedWithoutDefaultRuntime };
};
