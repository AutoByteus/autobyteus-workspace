import { expect } from "vitest";

/**
 * The checks that an application whose bundled default (Codex App Server, signed out) cannot run is still set up-able
 * (autobyteus-55), shared by the startup case and the import/reload case: its setup is served, each host issue says in
 * `cause` what is missing, launches stay refused, and the user's other choice saves and runs without a restart.
 */

export type SetupRest = (method: "GET" | "POST" | "PUT" | "DELETE", route: string, body?: unknown) => Promise<{ status: number; body: any }>;

type LaunchView = {
  readiness: { status: string; issues: Array<{ code: string; scope: string; memberAddress?: string; message: string; cause?: unknown }> };
  slots: Array<{ slot: { slotKey: string; defaultExecutionResourceRef: unknown }; effectiveConfiguration: { leaves: Array<{ memberAddress: string; displayName: string; agentDefinitionId: string }> } }>;
};

export const CODEX = "codex_app_server";
export const CLAUDE = "claude_agent_sdk";
export const CLAUDE_MODEL = "claude-fake-sonnet";
export const CODEX_SIGNED_OUT_MESSAGE = "Codex App Server authentication is unavailable: no logged-in account.";

export const createSetupChecks = (input: Readonly<{
  rest: SetupRest;
  applicationId: string;
  setAccount: (runtime: "codex" | "claude", state: "signedIn" | "signedOut") => void;
}>) => {
  const id = encodeURIComponent(input.applicationId);
  const base = `/applications/${id}`;
  const brief = (value: unknown) => JSON.stringify(value).slice(0, 1500);

  const view = async (): Promise<LaunchView> => {
    const response = await input.rest("GET", `${base}/execution-resource-configurations`);
    expect(response.status, brief(response.body)).toBe(200);
    return response.body as LaunchView;
  };

  const expectSignedOutCodexView = async (label: string): Promise<LaunchView> => {
    const current = await view();
    expect(current.readiness.status, label).toBe("HOST_REQUIREMENT_MISSING");
    expect(current.readiness.issues.map((entry) => [entry.scope, entry.code, entry.memberAddress, entry.message, entry.cause]), label)
      .toEqual(["/", "/researcher", "/writer"].map((address) => [
        "HOST_CAPABILITY", "RUNTIME_AUTHENTICATION_UNAVAILABLE", address, CODEX_SIGNED_OUT_MESSAGE,
        { kind: "SIGN_IN_REQUIRED", runtimeKind: CODEX },
      ]));
    return current;
  };

  /** The user's other choice for the application's own team: one runtime and model for the team and each member. */
  const putChoice = async (current: LaunchView, runtimeKind: string, llmModelIdentifier: string) => {
    const leaves = current.slots[0]!.effectiveConfiguration.leaves;
    return input.rest("PUT", `${base}/execution-resource-configurations/${current.slots[0]!.slot.slotKey}`, {
      executionResourceRef: current.slots[0]!.slot.defaultExecutionResourceRef,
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

  /** The application's setup works, the choices save, launches stay refused until a slot can run, no restart. */
  const expectSetupServedWithoutDefaultRuntime = async (): Promise<void> => {
    // The application is available: its setup is read, previewed and listed (before the fix: 503 QUARANTINED).
    const signedOut = await expectSignedOutCodexView("signed-out default");
    const resources = await input.rest("GET", `${base}/available-execution-resources`);
    expect(resources.status, brief(resources.body)).toBe(200);
    const status = await input.rest("GET", `${base}/backend/status`);
    expect(status.status, brief(status.body)).toBe(200);

    // A choice that cannot run either saves, stays not runnable and says what is missing for that runtime.
    input.setAccount("claude", "signedOut");
    const unrunnable = await putClaude(signedOut);
    expect(unrunnable.status, brief(unrunnable.body)).toBe(200);
    const claudeOut = await view();
    expect(claudeOut.readiness.status).toBe("HOST_REQUIREMENT_MISSING");
    expect(new Set(claudeOut.readiness.issues.map((entry) => JSON.stringify(entry.cause))))
      .toEqual(new Set([JSON.stringify({ kind: "SIGN_IN_REQUIRED", runtimeKind: CLAUDE })]));

    // A choice the node can run: the save is accepted and the setup is runnable, with Codex still signed out.
    input.setAccount("claude", "signedIn");
    const saved = await putClaude(claudeOut);
    expect(saved.status, brief(saved.body)).toBe(200);
    expect(saved.body.readiness, brief(saved.body)).toEqual({ status: "RUNNABLE", issues: [] });
    expect((await view()).readiness).toEqual({ status: "RUNNABLE", issues: [] });

    // Reset to package defaults: back to the signed-out Codex default, then sign in (no restart): runnable.
    const removed = await input.rest("DELETE", `${base}/execution-resource-configurations/${signedOut.slots[0]!.slot.slotKey}`);
    expect(removed.status, brief(removed.body)).toBe(200);
    await expectSignedOutCodexView("after reset");
    input.setAccount("codex", "signedIn");
    expect((await view()).readiness).toEqual({ status: "RUNNABLE", issues: [] });
    input.setAccount("codex", "signedOut");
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

  return { view, putChoice, launchDraft, expectSignedOutCodexView, expectSetupServedWithoutDefaultRuntime };
};
