import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RouterRequestLog } from "../../../src/model-routing/stores/router-request-log.js";
import type { RouterRequestRecord } from "../../../src/model-routing/domain/router-request.js";

const now = "2026-12-16T13:00:00.000Z";
const launch = { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" };
const record = (requestId: string): RouterRequestRecord => ({
  requestId, openedAt: now, endedAt: now, routerRunId: null, routerLaunch: launch, agents: [{ agent: "Writer", agentDefinitionId: "w" }],
  kind: "usage_limit", subject: { kind: "usage_limit", from: launch },
  outcome: "failed", outcomeReason: { code: "BUSY", detail: null }, choices: [],
});
let dir: string;
beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), "requests-")); });
afterEach(async () => { vi.restoreAllMocks(); await fs.rm(dir, { recursive: true, force: true }); });

it("filters before paging across seals, including tied end times; skips cancelled and inactive for status", async () => {
  const log = new RouterRequestLog({ dir, now: () => new Date(now), rotationLimitBytes: 1 });
  await log.append(record("rq_00000001"));
  await log.append(record("rq_00000002"));
  await log.append({ ...record("rq_00000003"), kind: "start", subject: { kind: "start", taskTitle: "Edit", taskKey: null, target: "Editor" },
    outcomeReason: { code: "NOT_ACTIVE", detail: "Not signed in" } });
  await log.append({ ...record("rq_00000004"), outcome: "cancelled", outcomeReason: { code: "TURNED_OFF", detail: null } });
  const filter = { kind: "usage_limit", outcome: "failed", limit: 1 } as const;
  const first = await log.page(filter);
  expect(first.requests).toEqual([record("rq_00000002")]);
  expect(first.nextBefore).toBeTruthy();
  expect(await log.page({ ...filter, before: first.nextBefore })).toEqual({ requests: [record("rq_00000001")], nextBefore: null });
  expect(await log.latestCounting()).toEqual(record("rq_00000002"));
});

it("ignores expired and malformed rows without losing the next good row", async () => {
  const log = new RouterRequestLog({ dir, now: () => new Date(now) });
  await fs.writeFile(path.join(dir, "router-requests_active.jsonl"), "garbage\n{}\n");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await log.append({ ...record("rq_00000001"), endedAt: "2026-01-01T00:00:00.000Z" });
  await log.append(record("rq_00000002"));
  expect((await log.page({ limit: 12 })).requests).toEqual([record("rq_00000002")]);
});
