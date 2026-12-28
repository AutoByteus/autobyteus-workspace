import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseCodexUsageLimits } from "../../../../../src/runtime-management/agent-runtimes/usage-limits/codex-usage-limits.js";
import { parseClaudeUsageLimits } from "../../../../../src/runtime-management/agent-runtimes/usage-limits/claude-usage-limits.js";
import { parseAntigravityUsageLimits } from "../../../../../src/runtime-management/agent-runtimes/usage-limits/antigravity-usage-limits.js";
import { parseGrokAccountUsage, parseGrokUsageLimits } from "../../../../../src/runtime-management/agent-runtimes/usage-limits/grok-usage-limits.js";
import { UsageLimitsUnreadableError } from "../../../../../src/runtime-management/agent-runtimes/usage-limits/usage-limits-reading.js";

/** An answer a parser cannot use throws, with one short classified reason (SR-007). */
const UNREADABLE = new UsageLimitsUnreadableError("the answer was not in the expected form");

const FIXTURES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../fixtures/usage-limits");
const text = (name: string) => fs.readFileSync(path.join(FIXTURES, name), "utf8");
const json = (name: string) => JSON.parse(text(name)) as Record<string, unknown>;

describe("usage-limit parsers (recorded answers)", () => {
  it("Codex: a used-up weekly window without credits is exhausted for the whole runtime, with no note (AC-003)", () => {
    expect(parseCodexUsageLimits(json("codex-rate-limits-exhausted.json"))).toEqual({
      state: "read",
      limits: [{
        name: "Weekly", remainingPercent: 0, resetsAt: "2026-10-30T19:57:53.000Z", exhausted: true,
        appliesTo: { kind: "runtime" },
      }],
    });
  });

  it("Codex: with credits a used-up window does not block (DEC-007)", () => {
    const answer = json("codex-rate-limits-exhausted.json");
    const entry = (answer.rateLimitsByLimitId as Record<string, Record<string, unknown>>).codex!;
    entry.credits = { hasCredits: true, unlimited: false, balance: "12" };
    const reading = parseCodexUsageLimits(answer);
    expect(reading).toMatchObject({
      state: "read",
      limits: [{ name: "Weekly", remainingPercent: 0, exhausted: false }],
      note: "Weekly limit used up; running on paid credits.",
    });
    expect(JSON.stringify(reading)).not.toContain("12");
  });

  it("Codex: 5-hour and weekly windows, and a model-specific entry named and scoped by its model", () => {
    const reading = parseCodexUsageLimits({ rateLimitsByLimitId: {
      codex: { primary: { usedPercent: 40, windowDurationMins: 300, resetsAt: 1793390273 },
        secondary: { usedPercent: 12.4, windowDurationMins: 10080, resetsAt: 1793390273 }, credits: null },
      spark: { normalModelSlug: "gpt-5.6-spark", limitName: null,
        primary: { usedPercent: 100, windowDurationMins: 10080, resetsAt: null }, credits: { hasCredits: false } },
    } });
    expect(reading).toEqual({ state: "read", limits: [
      expect.objectContaining({ name: "5-hour", remainingPercent: 60, exhausted: false, appliesTo: { kind: "runtime" } }),
      expect.objectContaining({ name: "Weekly", remainingPercent: 87, exhausted: false }),
      expect.objectContaining({ name: "Weekly · gpt-5.6-spark", remainingPercent: 0, resetsAt: null, exhausted: true,
        appliesTo: { kind: "models", modelIds: ["gpt-5.6-spark"] } }),
    ] });
  });

  it("Codex: an answer without windows is not reported; an unrecognised answer throws", () => {
    expect(parseCodexUsageLimits({ rateLimitsByLimitId: { codex: { primary: null, secondary: null } } }))
      .toEqual({ state: "not_reported" });
    expect(() => parseCodexUsageLimits({ something: true })).toThrow(UNREADABLE);
  });

  it("Claude: session and weekly limits with reset times, the scoped weekly limit on its model; none blocks (AC-005)", () => {
    expect(parseClaudeUsageLimits(json("claude-get-usage.json"))).toEqual({ state: "read", limits: [
      { name: "5-hour", remainingPercent: 13, resetsAt: "2026-10-24T21:10:00.354Z", exhausted: false, appliesTo: { kind: "runtime" } },
      { name: "Weekly", remainingPercent: 78, resetsAt: "2026-10-31T16:00:00.354Z", exhausted: false, appliesTo: { kind: "runtime" } },
      { name: "Weekly · Fable", remainingPercent: 100, resetsAt: "2026-10-31T16:00:00.000Z", exhausted: false,
        appliesTo: { kind: "modelFamilies", families: ["Fable"] } },
    ] });
  });

  it("Claude: API-key auth has no plan limits → not reported", () => {
    expect(parseClaudeUsageLimits({ subscription_type: null, rate_limits_available: false, rate_limits: null }))
      .toEqual({ state: "not_reported" });
    expect(() => parseClaudeUsageLimits({ rate_limits_available: true, rate_limits: {} })).toThrow(UNREADABLE);
  });

  it("Antigravity: a limit per enabled bucket, named by group and window, scoped to the group's families (AC-004)", () => {
    const reading = parseAntigravityUsageLimits(text("antigravity-usage.json"));
    expect(reading).toEqual({ state: "read", limits: [
      { name: "Gemini Models · weekly", remainingPercent: 99, resetsAt: "2026-10-31T04:59:08.000Z", exhausted: false,
        appliesTo: { kind: "modelFamilies", families: ["Gemini Flash", "Gemini Pro", "Gemini Models"] } },
      { name: "Gemini Models · 5-hour", remainingPercent: 98, resetsAt: "2026-10-24T21:45:12.000Z", exhausted: false,
        appliesTo: { kind: "modelFamilies", families: ["Gemini Flash", "Gemini Pro", "Gemini Models"] } },
      { name: "Claude and GPT models · weekly", remainingPercent: 0, resetsAt: "2026-10-26T10:22:39.000Z", exhausted: true,
        appliesTo: { kind: "modelFamilies", families: ["Claude Opus", "Claude Sonnet", "GPT-OSS", "Claude and GPT models"] } },
      { name: "Gemini 4 Argon · weekly", remainingPercent: 40, resetsAt: "2026-10-26T12:35:29.000Z", exhausted: false,
        appliesTo: { kind: "modelFamilies", families: ["Gemini 4 Argon"] } },
    ] });
  });

  it("rounds remaining percent down, never showing more than is left; exhaustion uses the raw value (O-1)", () => {
    const agy = (fraction: number) => parseAntigravityUsageLimits(JSON.stringify({ command: { data: { groups: [{
      name: "G", buckets: [{ window: "weekly", remaining_fraction: fraction, reset_time: null }] }] } } }));
    expect(agy(0.9968)).toMatchObject({ limits: [{ remainingPercent: 99, exhausted: false }] });
    expect(agy(0.29)).toMatchObject({ limits: [{ remainingPercent: 29 }] });
    expect(agy(0.004)).toMatchObject({ limits: [{ remainingPercent: 0, exhausted: false }] });
    expect(agy(0)).toMatchObject({ limits: [{ remainingPercent: 0, exhausted: true }] });
    expect(parseClaudeUsageLimits({ rate_limits_available: true, rate_limits: { limits: [{ kind: "session", percent: 99.6 }] } }))
      .toMatchObject({ limits: [{ remainingPercent: 0, exhausted: false }] });
    const grok = (used: number) => parseGrokUsageLimits({ config: { currentPeriod: { end: "2026-10-29T00:00:00Z" }, creditUsagePercent: used } });
    expect(grok(99.5)).toMatchObject({ limits: [{ remainingPercent: 0, exhausted: false }] });
    expect(grok(100)).toMatchObject({ limits: [{ remainingPercent: 0, exhausted: true }] });
  });

  it("Antigravity: output that is not the usage JSON throws", () => {
    expect(() => parseAntigravityUsageLimits("Please sign in")).toThrow(UNREADABLE);
    expect(() => parseAntigravityUsageLimits(JSON.stringify({ status: "SUCCESS" }))).toThrow(UNREADABLE);
  });

  it("Grok: one billing-period limit with the period end; without creditUsagePercent, remaining null and a note (AC-006)", () => {
    expect(parseGrokUsageLimits(json("grok-billing.json"))).toEqual({ state: "read", limits: [{
      name: "Billing period", remainingPercent: null, resetsAt: "2026-10-29T00:00:00.000Z", exhausted: false,
      appliesTo: { kind: "runtime" },
    }], note: "Grok does not report how much of the period is used." });
    const used = json("grok-billing.json");
    (used.config as Record<string, unknown>).creditUsagePercent = "100";
    const reading = parseGrokUsageLimits(used);
    expect(reading).toMatchObject({ state: "read", limits: [{ remainingPercent: 0, exhausted: true }] });
    expect(reading).not.toHaveProperty("note");
    expect(() => parseGrokUsageLimits({})).toThrow(UNREADABLE);
  });

  it("Grok 2.x: one weekly limit, whole percent left and an epoch-millisecond reset (AC-025)", () => {
    expect(parseGrokAccountUsage(json("grok-plan-usage.json"))).toEqual({ state: "read", limits: [{
      name: "Weekly", remainingPercent: 62, resetsAt: "2027-02-05T13:14:15.876Z", exhausted: false,
      appliesTo: { kind: "runtime" },
    }] });
  });

  it.each([
    [0, 100, false],
    [99.5, 0, false],
    [100, 0, true],
    [101, 0, true],
  ] as const)("Grok 2.x: monthly plan with %s percent used and pay-as-you-go enabled", (usedPercent, remainingPercent, exhausted) => {
    const answer = { ...json("grok-plan-usage.json"), period: "monthly", usedPercent };
    expect(parseGrokAccountUsage(answer)).toMatchObject({
      limits: [{ name: "Monthly", remainingPercent, exhausted, appliesTo: { kind: "runtime" } }],
    });
  });

  it.each(["kind", "period", "usedPercent", "resetsAtMs", "partialFailure"])(
    "Grok 2.x: missing %s is unreadable", (field) => {
      const answer = json("grok-plan-usage.json");
      delete answer[field];
      expect(() => parseGrokAccountUsage(answer)).toThrow(UNREADABLE);
    });

  it("Grok 2.x: rejects partial, unknown and malformed limits instead of showing a placeholder", () => {
    for (const change of [
      { partialFailure: "onDemandOnly", usedPercent: 0 }, { period: "daily" },
      { usedPercent: "37.5" }, { usedPercent: NaN }, { usedPercent: null },
      { resetsAtMs: "1801833255876" }, { resetsAtMs: Infinity }, { resetsAtMs: Number.MAX_VALUE },
    ]) {
      expect(() => parseGrokAccountUsage({ ...json("grok-plan-usage.json"), ...change })).toThrow(UNREADABLE);
    }
  });

  it("drops plans, credits, spend and vendor texts: only names, percentages, times and scopes remain (REQ-004)", () => {
    const serialized = JSON.stringify([
      parseCodexUsageLimits(json("codex-rate-limits-exhausted.json")),
      parseClaudeUsageLimits(json("claude-get-usage.json")),
      parseAntigravityUsageLimits(text("antigravity-usage.json")),
      parseGrokUsageLimits(json("grok-billing.json")),
      parseGrokAccountUsage(json("grok-plan-usage.json")),
    ]);
    for (const dropped of ["pro", "max", "credits", "spend", "disclaimer", "refresh", "tier", "balance", "Ultra", "example-plan", "onDemand", "usedCents"]) {
      expect(serialized).not.toContain(dropped);
    }
  });
});
