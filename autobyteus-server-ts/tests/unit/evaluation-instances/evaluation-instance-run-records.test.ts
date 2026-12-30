import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EvaluationInstanceRunRecords } from "../../../src/evaluation-instances/evaluation-instance-run-records.js";

/** When an instance's run records last changed. */

let memory: string;
beforeEach(() => { memory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "evaluation-records-test-"))); });
afterEach(() => fs.rmSync(memory, { recursive: true, force: true }));

describe("the newest change of an instance's run records", () => {
  const at = (relative: string, seconds: number) => {
    const file = path.join(memory, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "x");
    fs.utimesSync(file, seconds, seconds);
  };

  it("is the latest write below the run folders of agents, teams and organizations", async () => {
    const records = new EvaluationInstanceRunRecords();
    expect(await records.newestChange(memory)).toBe(0);
    at("agents/run/raw_traces.jsonl", 1_000);
    at("agent_teams/team/member/raw_traces.jsonl", 2_000);
    expect(await records.newestChange(memory)).toBe(2_000_000);
    at("agent_orgs/org/org_run.json", 3_000);
    expect(await records.newestChange(memory)).toBe(3_000_000);
  });

  it("does not move with writes that are no run records", async () => {
    at("agents/run/raw_traces.jsonl", 1_000);
    at("episodic/checker/index.md", 9_000);
    at("semantic-global/note.md", 9_000);
    expect(await new EvaluationInstanceRunRecords().newestChange(memory)).toBe(1_000_000);
  });
});
