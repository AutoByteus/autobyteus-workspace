// ARCH-REV-001 (autobyteus-902): opening Accounts starts a check of every runtime; the lines keep their Switch meanwhile.
// What does the node answer to a Switch pressed before that check has read the installed version? Stand-ins only.
import { expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { RuntimeAccounts } from "../../../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import { AgentRuntimeStatusService } from "../../../../src/runtime-management/agent-runtimes/agent-runtime-status-service.js";
import { UserInstalls } from "../../../../src/runtime-management/agent-runtimes/user-installs.js";
import { CODEX, deferred, settle, strategy } from "./agent-runtime-status-fixtures.js";

const setup = async () => {
  const home = fs.mkdtempSync(path.join(tmpdir(), "archrev-"));
  vi.stubEnv("CODEX_HOME", path.join(home, "codex"));
  const accounts = new RuntimeAccounts(path.join(home, "server"), home, "darwin");
  const add = accounts.beginAdd(CODEX); accounts.finishAdd(add, { email: "work@example.test" });
  let version = async () => "1.0.0";
  const read = vi.fn(async () => { await new Promise((r) => setTimeout(r, 40)); return { state: "signedIn" } as never; });
  const stopOutdatedRuns = vi.fn(async () => ({ workingStopped: 0, notStopped: 0 }));
  const createProcess = vi.fn() as never;
  const service = new AgentRuntimeStatusService({
    accounts, stopOutdatedRuns, strategies: [strategy(CODEX, { readVersion: () => version() })],
    signInReader: { readKey: async () => null, read }, countRunningAgents: () => 0, homeDirectory: home,
    installer: new UserInstalls(createProcess), createProcess, signInBrowserAvailable: true,
  } as never);
  await service.checkAll(); await new Promise((r) => setTimeout(r, 80));
  return { service, accounts, id: add.accountId, setVersion: (next: () => Promise<string>) => { version = next; }, read };
};

it("Switch pressed after the check has begun to read the sign-ins: accepted", async () => {
  const { service, id } = await setup();
  await service.checkAll(); await settle();
  await expect(service.useAccount(CODEX, id)).resolves.toBeDefined();
});
it("Switch pressed while the check still reads the version, which ends during the switch's own sign-in check", async () => {
  const { service, id, setVersion, accounts } = await setup();
  const slow = deferred<string>(); setVersion(() => slow.promise);
  const check = service.checkAll();
  const answer = service.useAccount(CODEX, id).then(() => "switched", (e) => e.code);
  setTimeout(() => slow.resolve("1.0.0"), 10);
  await check;
  const result = await answer;
  console.log("RESULT", result, "| in use:", accounts.activeEnvironment(CODEX).accountId === id ? "chosen" : "the old one");
  await new Promise((r) => setTimeout(r, 80));
  console.log("STATE after the check:", service.list()[0]!.accounts.map((a) => `${a.id === id ? "chosen" : "old"} ${a.state}`).join(", "));
});
