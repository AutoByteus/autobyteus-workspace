/**
 * Reproduction probe (runtime-switch-delegated-restore, investigation PRB-01). Not committed as a suite test.
 *
 * Copies a real delegated run folder (read-only on the source) into a temp memory root and runs the production
 * inspector and the production refusal builder on the copy. Run from autobyteus-server-ts after copying this file
 * into tests/unit/ (vitest only collects tests/**):
 *
 *   PROBE_RUN_DIR=~/.autobyteus/server-data/memory/agents/data_engineer_c79da3f95f464297a13096539fe7c6fe \
 *     corepack pnpm exec vitest run tests/unit/task-only-delegated-run-refusal.probe.test.ts
 *
 * Without PROBE_RUN_DIR it uses a synthesized fixture with the same two records (system_instruction + the delegation
 * work packet, sender system.task_delegation), so it runs anywhere.
 */
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { AgentConversationActivityInspector } from "../../src/agent-memory/services/agent-conversation-activity-inspector.js";
import { createRunConversationAvailability } from "../../src/agent-collaboration/execution/task/run-conversation-availability.js";
import { DelegatedRunRestorability } from "../../src/agent-collaboration/execution/task/delegated-run-restorability.js";

const RUN_ID = "data_engineer_c79da3f95f464297a13096539fe7c6fe";
const tmpRoots: string[] = [];

const prepareMemoryRoot = async (): Promise<string> => {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "rsdr-probe-"));
  tmpRoots.push(root);
  const target = path.join(root, "agents", RUN_ID);
  await fsp.mkdir(target, { recursive: true });
  const source = process.env.PROBE_RUN_DIR?.replace(/^~/, os.homedir());
  if (source) {
    for (const name of ["raw_traces_active.jsonl", "run_metadata.json"]) {
      await fsp.copyFile(path.join(source, name), path.join(target, name), fs.constants.COPYFILE_EXCL);
    }
  } else {
    const rows = [
      { id: "rt_1", ts: 1, trace_type: "system_instruction", content: "## Agent Identity", source_event: "SYSTEM_INSTRUCTIONS_SUPPLIED" },
      { id: "rt_2", ts: 2, turn_id: "t-1", seq: 1, trace_type: "system_task_notification",
        content: "You have a new task from the agent with sender address \"/project_task_manager\" ...\nTask: deutch-lernproject-439 ...",
        source_event: "SYSTEM_TASK_NOTIFICATION", sender_id: "system.task_delegation", message_id: "m-1" },
    ];
    await fsp.writeFile(path.join(target, "raw_traces_active.jsonl"), `${rows.map((r) => JSON.stringify(r)).join("\n")}\n`);
  }
  return root;
};

describe("PRB-01: a delegated run whose saved records are its Task (work packet) only", () => {
  afterAll(async () => { await Promise.all(tmpRoots.map((r) => fsp.rm(r, { recursive: true, force: true }))); });

  it("is classified none and refused with 'no saved conversation' (current behavior)", async () => {
    const root = await prepareMemoryRoot();
    const runDir = path.join(root, "agents", RUN_ID);
    const before = await fsp.readFile(path.join(runDir, "raw_traces_active.jsonl"), "utf8");
    const inspector = new AgentConversationActivityInspector();
    expect(inspector.inspect({ agentRunId: RUN_ID, memoryDir: runDir })).toEqual({ kind: "none" });

    const restorability = new DelegatedRunRestorability({
      tree: () => ({ tasksOf: () => [{ entryAgentRunId: RUN_ID, recipientAddress: "/data_engineer", linkedAt: "2026-12-03T16:55:05.000Z" }] as never }),
      ownDelegations: { of: async () => null },
      conversationOf: createRunConversationAvailability({ memoryDir: root, inspector,
        liveAgents: () => ({ runAgentStatuses: () => [] }), teamMembers: { findAgent: async () => null } as never }),
    });
    await expect(restorability.refusal({ rootSubjectKind: "agent", rootRunId: RUN_ID })).resolves.toEqual({
      accepted: false, code: "TASK_EXECUTION_CONTEXT_UNAVAILABLE",
      message: "The delegated Agent at '/data_engineer' cannot be restored: it has no saved conversation to continue. Start a new delegation for this work.",
    });
    expect(await fsp.readFile(path.join(runDir, "raw_traces_active.jsonl"), "utf8")).toBe(before);
  });
});
