// Implementation probe (autobyteus-925, IR-005, AC-016): on Antigravity a Stop of a Team member keeps what waits for
// it, the user's message and a teammate's. Real Studio server and Team, the scripted agy (`linked_skills`, HOLD_TURN).
// Run: copy to autobyteus-server-ts/tests/e2e/agent-run/impl-agy-stop-team.e2e.test.ts; from autobyteus-server-ts run
//   env -i PATH="$PATH" HOME=<empty folder> ANTIGRAVITY_CLI_COMMAND="$PWD/tests/fixtures/agy-failure-cli.mjs" \
//     pnpm exec vitest run tests/e2e/agent-run/impl-agy-stop-team.e2e.test.ts
// then delete the copy.
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, expect, it } from "vitest";
import { callTool, startCollaborationHarness, type CollaborationHarness, type Rec } from "../helpers/collaboration-root-harness.js";
import { until } from "../helpers/agy-runtime-error-fixture.js";

let harness: CollaborationHarness;
beforeAll(async () => { harness = await startCollaborationHarness("ab925-team-stop"); }, 120_000);
afterAll(async () => { await harness?.close(); }, 60_000);

it("keeps a Team member's waiting messages, the user's and a teammate's, at Stop", async () => {
  const manager = await harness.agentDefinition("StopManager");
  const mate = await harness.agentDefinition("StopMate");
  const team = await harness.teamDefinition("StopTeam", [["manager", manager], ["mate", mate]], "manager");
  const root = await harness.startRoot("team", { team, manager, mate });
  const member = root.members["/manager"]!;
  const socket = new WebSocket(`ws://${harness.url.host}/ws/agent-team/${root.rootId}`);
  const frames: Array<{ type: string; payload: Rec }> = [];
  socket.on("message", (raw) => frames.push(JSON.parse(String(raw))));
  await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
  // The member's status as its Team's view reports it, and its stored trace (each message and reply with its turn).
  const statuses = () => frames.filter((frame) => frame.type === "AGENT_STATUS" && JSON.stringify(frame.payload).includes(member))
    .map((frame) => String(frame.payload.status)).filter((status, index, all) => status !== all[index - 1]);
  const stored = async () => {
    const [file] = (await fs.readdir(path.join(harness.dataDir, "memory"), { recursive: true }))
      .filter((name) => name.endsWith(path.join(member, "raw_traces_active.jsonl")));
    if (!file) return [];
    return (await fs.readFile(path.join(harness.dataDir, "memory", file), "utf8")).split("\n").filter(Boolean)
      .map((line) => JSON.parse(line) as Rec).filter((record) => record.trace_type === "user" || record.trace_type === "assistant")
      .map((record) => ({ kind: String(record.trace_type), turn: String(record.turn_id), text: String(record.content) }));
  };
  const show = (rows: Array<{ kind: string; turn: string; text: string }>) => {
    const ids = [...new Set(rows.map((row) => row.turn))];
    return rows.map((row) => `turn${ids.indexOf(row.turn) + 1} ${row.kind}: ${row.text.replace(/\s+/g, " ").slice(0, 120)}`).join(" | ");
  };

  await root.sendTo(member, "HOLD_TURN first");
  await until(() => statuses().includes("running"), "the member's held turn starts", 30_000);
  await root.sendTo(member, "second waits");
  const sent = await root.calls(root.members["/mate"]!, "/mate",
    callTool("send_message_to", { recipient_address: "/manager", content: "third from the mate" }));
  console.log("TEAMMATE SEND", JSON.stringify(sent));
  await new Promise((resolve) => setTimeout(resolve, 1_000));
  console.log("BEFORE STOP", statuses().join(" "), "::", show(await stored()));
  expect((await stored()).map((row) => row.text)).toEqual(["HOLD_TURN first"]);
  expect(statuses().at(-1)).toBe("running");

  const beforeStop = statuses().length;
  socket.send(JSON.stringify({ type: "INTERRUPT_GENERATION", payload: { command_id: randomUUID(), agent_run_id: member } }));
  await until(async () => (await stored()).filter((row) => row.kind === "assistant").length >= 2, "both waiting messages are answered", 60_000);
  await until(() => statuses().at(-1) === "idle", "the member is idle again", 30_000);
  const rows = await stored();
  console.log("AFTER STOP", statuses().slice(beforeStop - 1).join(" "), "::", show(rows));
  expect(rows.map((row) => row.kind)).toEqual(["user", "user", "assistant", "user", "assistant"]);
  expect(rows[1]!.text).toContain("second waits");
  expect(rows[2]!.text).toBe("OK");
  expect(rows[3]!.text).toContain("third from the mate");
  expect(rows[4]!.text).toBe("OK");
  expect(new Set(rows.map((row) => row.turn)).size).toBe(3);
  expect(rows[1]!.turn).toBe(rows[2]!.turn);
  expect(rows[3]!.turn).toBe(rows[4]!.turn);

  await root.sendTo(member, "fourth afterwards");
  await until(async () => (await stored()).some((row) => row.kind === "user" && row.text === "fourth afterwards") && (await stored()).filter((row) => row.kind === "assistant").length >= 3,
    "the member answers afterwards", 60_000);
  expect(statuses()).not.toContain("offline");
  expect(statuses()).not.toContain("error");
  expect(frames.filter((frame) => frame.type === "ERROR")).toEqual([]);
  console.log("RESULT kept", statuses().join(" "));
  socket.close();
}, 180_000);
