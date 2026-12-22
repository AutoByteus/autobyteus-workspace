import { defaultAccount } from "../../../helpers/runtime-account-fixtures.js";
import { parseGrokAccountUsage } from "../../../../src/runtime-management/agent-runtimes/usage-limits/grok-usage-limits.js";
import fs from "node:fs";
import path from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { createGrokAgentRuntimeStrategy } from "../../../../src/runtime-management/agent-runtimes/strategies/grok-agent-runtime-strategy.js";
import { runAcpExtensionRequest } from "../../../../src/runtime-management/acp/acp-discovery-handshake.js";
import { grokBuildLaunchProfile } from "../../../../src/runtime-management/grok/grok-build-launch-profile.js";
import { createReadDeadline, isDeadlineExceeded } from "../../../../src/runtime-management/read-deadline.js";
import { FAKE_GROK_CLI, makeTestTempDir, readFixture, removeTestTempDirs, writeCustomFixture, type FixtureRow } from "../../agent-execution/backends/acp/acp-fake-agent-harness.js";

/** Grok billing and account usage over a short ACP process, against the fake ACP agent (no real Grok, no account). */
const ENV_KEYS = ["GROK_BUILD_COMMAND", "FAKE_ACP_FIXTURE", "FAKE_ACP_RECORD"] as const;
let saved: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> = {};

const INITIALIZE: FixtureRow[] = readFixture("handshake").slice(0, 2);
const usageFixture = (name: string) => JSON.parse(fs.readFileSync(
  new URL(`../../../fixtures/usage-limits/${name}.json`, import.meta.url), "utf8")) as Record<string, unknown>;

const fakeCommand = (): string => {
  const file = path.join(makeTestTempDir("fake-grok-"), "grok");
  fs.writeFileSync(file, `#!/bin/sh\nexec "${process.execPath}" "${FAKE_GROK_CLI}" "$@"\n`, { mode: 0o755 });
  return file;
};

beforeEach(() => {
  saved = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
  process.env.GROK_BUILD_COMMAND = fakeCommand();
});
afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key];
  }
});

afterAll(removeTestTempDirs);

describe("Grok usage limits over ACP", () => {
  it("sends initialize then _x.ai/billing, opens no session, and maps the answer (AC-006)", async () => {
    const record = path.join(makeTestTempDir("acp-record-"), "client.jsonl");
    process.env.FAKE_ACP_RECORD = record;
    process.env.FAKE_ACP_FIXTURE = writeCustomFixture([
      ...INITIALIZE,
      { dir: "out", msg: { jsonrpc: "2.0", id: 2, method: "_x.ai/billing", params: {} } },
      { dir: "in", msg: { jsonrpc: "2.0", id: 2, result: usageFixture("grok-billing") } },
    ]);
    const reading = await createGrokAgentRuntimeStrategy().readUsageLimits("grok", "/w", { account: defaultAccount, deadline: createReadDeadline(15_000) });
    expect(reading).toEqual({
      state: "read",
      limits: [{ name: "Billing period", remainingPercent: null, resetsAt: "2026-10-29T00:00:00.000Z", exhausted: false, appliesTo: { kind: "runtime" } }],
      note: "Grok does not report how much of the period is used.",
    });
    const methods = fs.readFileSync(record, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line).method);
    expect(methods).toEqual(["initialize", "_x.ai/billing"]);
  }, 20_000);

  it("does not claim a number for non-plan or unknown account usage", () => {
    for (const kind of ["modelEndpoint", "apiKey", "managedByTeam", "noBillingData"]) {
      expect(parseGrokAccountUsage({ kind })).toEqual({ state: "not_reported" });
    }
    for (const kind of ["planUsage", "unknown"]) expect(() => parseGrokAccountUsage({ kind })).toThrow();
  });

  it("requests account usage on the same connection only for method-not-found", async () => {
    const record = path.join(makeTestTempDir("acp-record-"), "client.jsonl");
    process.env.FAKE_ACP_RECORD = record;
    const methods = () => fs.readFileSync(record, "utf8").trim().split("\n").map((line) => JSON.parse(line).method);
    const read = (code: number, result: Record<string, unknown> = { kind: "modelEndpoint" }) => {
      process.env.FAKE_ACP_FIXTURE = writeCustomFixture([
        ...INITIALIZE,
        { dir: "out", msg: { jsonrpc: "2.0", id: 2, method: "_x.ai/billing", params: {} } },
        { dir: "in", msg: { jsonrpc: "2.0", id: 2, error: { code, message: "no billing" } } },
        { dir: "out", msg: { jsonrpc: "2.0", id: 3, method: "_x.ai/account/usage", params: {} } },
        { dir: "in", msg: { jsonrpc: "2.0", id: 3, result } },
      ]);
      return createGrokAgentRuntimeStrategy().readUsageLimits("grok", "/w", { account: defaultAccount, deadline: createReadDeadline(15_000) });
    };
    await expect(read(-32601)).resolves.toEqual({ state: "not_reported" });
    expect(methods()).toEqual(["initialize", "_x.ai/billing", "_x.ai/account/usage"]);
    fs.writeFileSync(record, "");
    await expect(read(-32601, usageFixture("grok-plan-usage"))).resolves.toMatchObject({
      state: "read", limits: [{ name: "Weekly", remainingPercent: 62, resetsAt: "2027-02-05T13:14:15.876Z" }],
    });
    expect(methods()).toEqual(["initialize", "_x.ai/billing", "_x.ai/account/usage"]);
    fs.writeFileSync(record, "");
    await expect(read(-32000)).rejects.toMatchObject({ kind: "failed" });
    expect(methods()).toEqual(["initialize", "_x.ai/billing"]);
  });

  it("ends a request that never answers at the step deadline", async () => {
    process.env.FAKE_ACP_FIXTURE = writeCustomFixture([
      ...INITIALIZE,
      { dir: "out", msg: { jsonrpc: "2.0", id: 2, method: "_x.ai/billing", params: {} } },
      { dir: "out", msg: { jsonrpc: "2.0", id: 3, method: "never/sent", params: {} } },
    ]);
    const started = Date.now();
    await expect(runAcpExtensionRequest(grokBuildLaunchProfile, ["_x.ai/billing", "_x.ai/account/usage"], { deadline: createReadDeadline(1_500) }))
      .rejects.toMatchObject({ kind: "timeout" });
    expect(Date.now() - started).toBeLessThan(4_000);
    const error = await createGrokAgentRuntimeStrategy().readUsageLimits("grok", "/w", { account: defaultAccount, deadline: createReadDeadline(1_000) })
      .catch((value: unknown) => value);
    expect(isDeadlineExceeded(error)).toBe(true);
  }, 20_000);
});
