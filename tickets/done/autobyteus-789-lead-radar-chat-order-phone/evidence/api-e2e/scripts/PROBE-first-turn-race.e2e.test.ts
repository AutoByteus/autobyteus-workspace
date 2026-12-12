// TEMPORARY PROBE (autobyteus-789 API/E2E): does a first turn that ends at once leave the search running? Removed after the run.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bindingOf, e2eEnabled, makeSyntheticKey, sleep, startEnvironment, type Environment } from "./support/harness.js";
import { answerFromCorpus } from "./support/tavily-stub.js";

let environment: Environment;
describe.runIf(e2eEnabled)("probe: first turn ends at once", () => {
  beforeAll(async () => {
    environment = await startEnvironment();
    await environment.configure([{ key: "tavilyApiKey", action: "SET_SECRET", secret: makeSyntheticKey() }]);
    environment.tavily.setBehavior(answerFromCorpus);
  }, 300_000);
  afterAll(async () => { await environment?.cleanup(); }, 120_000);
  for (const reply of [{ kind: "error", status: 401 }, { kind: "text", text: "I could not do this." }] as const) {
    it(`provider/model reply ${reply.kind}${"status" in reply ? ` ${reply.status}` : ""}`, async () => {
      environment.model.setScript(() => reply);
      const { searchId } = await environment.command("startSearch", { request: `probe ${reply.kind}` });
      const seen: string[] = [];
      for (let second = 0; second < 45; second += 1) {
        const detail = await environment.detail(searchId);
        seen.push(`${second}s status=${detail.status} kind=${detail.failureKind} working=${detail.working} binding=${bindingOf(environment, searchId)?.status}`);
        if (detail.status !== "running" && bindingOf(environment, searchId)?.status !== "ATTACHED") break;
        await sleep(1_000);
      }
      console.log(`PROBE ${reply.kind}:`, seen.at(0), "...", seen.at(-1), `(${seen.length} reads)`);
      expect(seen.at(-1)).not.toContain("status=running");
    }, 120_000);
  }
});
