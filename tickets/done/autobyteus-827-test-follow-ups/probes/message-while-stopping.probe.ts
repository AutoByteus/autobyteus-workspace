import "reflect-metadata";
// A person presses Stop on a run and at once writes to it again, while the run is still stopping (the scripted CLI needs
// 1.5 s to end). Agent, Team and Org, through the real server's GraphQL and WebSocket. Prints what each answers.
// Copy into autobyteus-server-ts/tests/e2e/runtime/antigravity-runtime/ to run it (vitest collects only tests/).
import fs from "node:fs/promises";
import path from "node:path";
import { it, beforeAll, afterAll } from "vitest";
import { AgyRuntimeErrorFixture, until, type Scope } from "../../helpers/agy-runtime-error-fixture.js";

const fixture = new AgyRuntimeErrorFixture();
beforeAll(() => fixture.start(), 60_000);
afterAll(() => fixture.close(), 60_000);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const index = { agent: ["run_history_index.json", "runId"], team: ["team_run_history_index.json", "teamRunId"], org: ["agent_org_run_history_index.json", "orgRunId"] } as const;

for (const scope of ["agent", "team", "org"] as Scope[]) for (const [exitMs, sendAfter] of [[1500, 300], [1500, 1400], [0, 0]] as const) {
  it(`${scope}: stop takes ${exitMs} ms, message after ${sendAfter} ms`, async () => {
    process.env["AGY_FAKE_SIGTERM_EXIT_DELAY_MS"] = String(exitMs);
    const run = await fixture.create(scope, "usage_report");
    const stream = await fixture.connect(run);
    stream.send("First.");
    await until(() => stream.agentFrames.some((f) => f.type === "TURN_COMPLETED"), "first turn", 30_000);
    const from = stream.frames.length, agentFrom = stream.agentFrames.length, inputs = (await fixture.audit()).length;
    const t0 = Date.now();
    const stopping = fixture.terminate(run).then(() => Date.now() - t0, (e) => String(e));
    await sleep(sendAfter);
    stream.send("Second, sent while it stops.");
    const stopped = await stopping;
    await sleep(6000);
    const [file, id] = index[scope];
    const raw = JSON.parse(await fs.readFile(path.join(fixture.dataDir, "memory", file), "utf8").catch(() => "[]"));
    const row = (Array.isArray(raw) ? raw : raw.rows ?? []).find((r: any) => r[id] === run.rootId || r.agentOrgRunId === run.rootId);
    const seen = [...stream.frames.slice(from), ...(scope === "agent" ? [] : stream.agentFrames.slice(agentFrom))];
    console.log("RESULT " + JSON.stringify({ scope, exitMs, sendAfter, stopped, newInputs: (await fixture.audit()).length - inputs,
      turnCompleted: seen.some((f) => f.type === "TURN_COMPLETED"), row: row ? { terminatedAt: row.terminatedAt } : "no row",
      answers: seen.filter((f) => /ACK|ERROR|REJECT/.test(f.type)).map((f) => `${f.type} ${JSON.stringify(f.payload).slice(0, 1200)}`) }));
    fixture.runs.push(run);
  }, 90_000);
}
