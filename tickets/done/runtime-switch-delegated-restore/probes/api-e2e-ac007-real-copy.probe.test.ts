/**
 * Temporary API/E2E probe (runtime-switch-delegated-restore, AC-007, REQ-007). NOT committed: copies a real
 * delegated run folder (read-only on the source) into a temp memory root and runs the production inspector and
 * the production refusal builder on the copy, post-fix. PRB-01 proved the defect on the same shape pre-fix
 * (tickets/in-progress/runtime-switch-delegated-restore/probes/task-only-delegated-run-refusal.probe.test.ts,
 * evidence/PRB-01-real-copy.log); this probe is PRB-01 inverted, run directly against the user's two affected
 * real run folders instead of a synthesized fixture, to close the one gap the implementation round left for
 * AC-007 (its own coverage used a synthesized fixture shaped like the real run, not the real file).
 *
 *   TEST_PROBE_RUN_DIR=~/.autobyteus/server-data/memory/agents/data_engineer_c79da3f95f464297a13096539fe7c6fe \
 *   TEST_PROBE_RUN_ID=data_engineer_c79da3f95f464297a13096539fe7c6fe \
 *     corepack pnpm exec vitest run tests/unit/api-e2e-ac007-real-copy.probe.test.ts --no-watch
 *
 * (The server unit suite's environment isolation, `tests/setup/test-environment-isolation.ts`, keeps only
 * `TEST_*`-prefixed and other allowlisted variables, so this probe's inputs use that prefix.)
 *
 * Run once per real affected run (data_engineer_c79da3f95f464297a13096539fe7c6fe,
 * data_engineer_a490c796166d495f928700ad083f0f50), copied into autobyteus-server-ts/tests/unit/ and deleted after
 * (evidence/API-08-ac007-real-copy-c79da3.log, evidence/API-08-ac007-real-copy-a490c7.log). Never commit this
 * file into tests/unit/ (QR-001: never the user's real run folders in committed tests) — kept here, under the
 * ticket folder, as evidence only.
 */
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { AgentConversationActivityInspector } from "../../src/agent-memory/services/agent-conversation-activity-inspector.js";
import { createRunConversationAvailability } from "../../src/agent-collaboration/execution/task/run-conversation-availability.js";
import { DelegatedRunRestorability } from "../../src/agent-collaboration/execution/task/delegated-run-restorability.js";

const RUN_ID = process.env.TEST_PROBE_RUN_ID ?? "data_engineer_c79da3f95f464297a13096539fe7c6fe";
const tmpRoots: string[] = [];

const prepareMemoryRoot = async (): Promise<string> => {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "rsdr-api-e2e-ac007-probe-"));
  tmpRoots.push(root);
  const target = path.join(root, "agents", RUN_ID);
  await fsp.mkdir(target, { recursive: true });
  const source = process.env.TEST_PROBE_RUN_DIR?.replace(/^~/, os.homedir());
  if (!source) throw new Error("TEST_PROBE_RUN_DIR is required for this probe (no synthesized fallback: it exists to prove the real file).");
  for (const name of ["raw_traces_active.jsonl", "run_metadata.json"]) {
    await fsp.copyFile(path.join(source, name), path.join(target, name), fs.constants.COPYFILE_EXCL);
  }
  return root;
};

describe(`API/E2E AC-007: a real copy of ${RUN_ID} is classified present and not refused, post-fix`, () => {
  afterAll(async () => { await Promise.all(tmpRoots.map((r) => fsp.rm(r, { recursive: true, force: true }))); });

  it("is classified present and not refused; the copy's file is unchanged byte for byte", async () => {
    const root = await prepareMemoryRoot();
    const runDir = path.join(root, "agents", RUN_ID);
    const tracesPath = path.join(runDir, "raw_traces_active.jsonl");
    const before = await fsp.readFile(tracesPath, "utf8");

    const inspector = new AgentConversationActivityInspector();
    expect(inspector.inspect({ agentRunId: RUN_ID, memoryDir: runDir })).toEqual({ kind: "present" });

    const restorability = new DelegatedRunRestorability({
      tree: () => ({ tasksOf: () => [{ entryAgentRunId: RUN_ID, recipientAddress: "/data_engineer", linkedAt: "2026-12-03T16:55:05.000Z" }] as never }),
      ownDelegations: { of: async () => null },
      conversationOf: createRunConversationAvailability({ memoryDir: root, inspector,
        liveAgents: () => ({ runAgentStatuses: () => [] }), teamMembers: { findAgent: async () => null } as never }),
    });
    await expect(restorability.refusal({ rootSubjectKind: "agent", rootRunId: RUN_ID })).resolves.toBeNull();

    expect(await fsp.readFile(tracesPath, "utf8")).toBe(before);
  });
});
