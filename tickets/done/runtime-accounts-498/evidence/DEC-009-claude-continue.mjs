// DEC-009, steps 1 to 5 of "The Check On Real Accounts" for one runtime: node journey.mjs <kind> <model>
// The user did every sign-in. This presses the page's own Switch, and talks to new test agents in throwaway folders.
import fs from "node:fs"; import path from "node:path";
import { connect } from "./lib.mjs";
const [kind, model] = process.argv.slice(2);
const data = "/private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/autobyteus-isolated-root-c5bYoR/server-data";
const a = await connect(); let failed = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const check = (ok, what, seen = "") => { if (!ok) failed++; console.log(ok ? "  ok  " : "  FAIL", what, seen === "" ? "" : JSON.stringify(seen)); return ok; };
const until = async (test, what, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await test(); if (v) return v; await wait(300); } console.log("  time-out:", what); return null; };
const row = async () => (await a.gql("{agentRuntimes{runtimeKind runningAgentCount accounts{own active state}}}")).agentRuntimes.find((r) => r.runtimeKind === kind);
const using = async () => { const one = (await row()).accounts.find((x) => x.active); return one.own ? "own" : "second"; };
const openPage = async () => {
  await a.page(async () => { location.hash = "#/settings?section=agent-runtimes"; });
  await until(() => a.page(async (k) => !!document.querySelector(`[data-testid="runtime-${k}-accounts"] li [data-testid="account-switch"]:not([disabled])`), kind), "the page shows Switch", 60_000);
};
/** Presses Switch on the line not in use; answers the page's note and how long it took. */
const pressSwitch = () => a.page(async (k) => {
  const list = document.querySelector(`[data-testid="runtime-${k}-accounts"]`);
  const line = list.querySelector('li[data-active="false"]'), id = line.dataset.testid, from = performance.now();
  line.querySelector('[data-testid="account-switch"]').click();
  while (list.querySelector(`[data-testid="${id}"]`)?.dataset.active !== "true" || !list.querySelector('[data-testid="account-note"]')) {
    if (performance.now() - from > 60000) return { ms: null, note: list.querySelector('[data-testid="account-note"]')?.innerText ?? null };
    await new Promise((r) => setTimeout(r, 20));
  }
  return { ms: Math.round(performance.now() - from), note: list.querySelector('[data-testid="account-note"]').innerText };
}, kind);
const makeUse = async (which) => { if (await using() !== which) { await openPage(); const s = await pressSwitch(); console.log("  switched to", which, JSON.stringify(s)); } check(await using() === which, "in use: " + which); };
let n = 0;
const newAgent = async (name) => {
  const folder = path.join("/tmp/api498.d0P8fX/real/work", kind + "-c" + Date.now() + "-" + ++n); fs.mkdirSync(folder, { recursive: true });
  const { createAgentDefinition: { id } } = await a.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: { name: `Check ${kind} ${name} ${Date.now()}`, role: "assistant", description: "Account check", instructions: "You are a helpful assistant. Do what is asked, answer in one or two short sentences.", toolNames: [] } });
  const { createAgentRun: made } = await a.gql("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: { agentDefinitionId: id, workspaceRootPath: fs.realpathSync(folder), runtimeKind: kind, llmModelIdentifier: model, autoExecuteTools: true } });
  if (!made.success) throw new Error(made.message);
  const runId = made.runId;
  await a.page(async (run) => {
    const t = (window.__check498 ??= {}); const s = new WebSocket("ws://127.0.0.1:55052/ws/agent/" + run); t[run] = { s, frames: [] };
    s.onmessage = (m) => t[run].frames.push(JSON.parse(m.data));
    const end = Date.now() + 20000; while (!t[run].frames.some((f) => f.type === "CONNECTED")) { if (Date.now() > end) throw new Error("no connection " + s.readyState); await new Promise((r) => setTimeout(r, 50)); }
  }, runId);
  return { runId, folder, name };
};
const look = (agent, from = 0) => a.page(async (run, from) => { const f = window.__check498[run].frames; return { count: f.length, status: f.filter((x) => x.type === "AGENT_STATUS").at(-1)?.payload.status ?? null,
  ends: f.slice(from).filter((x) => ["TURN_COMPLETED", "TURN_FAILED", "TURN_INTERRUPTED", "ERROR"].includes(x.type)).map((x) => ({ type: x.type, why: JSON.stringify(x.payload.error ?? x.payload.message ?? x.payload.reason ?? "").slice(0, 300) })) }; }, agent.runId, from);
const send = async (agent, words) => { const { count } = await look(agent); const id = "check-" + Date.now();
  await a.page(async (run, payload) => window.__check498[run].s.send(JSON.stringify({ type: "SEND_MESSAGE", payload })), agent.runId, { message_id: id, dedupe_key: "agent_run_input:check:" + id, context_file_paths: [], image_urls: [], agent_run_id: agent.runId, content: words }); return count; };
const chat = async (agent) => (await a.gql("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: agent.runId })).agentRunHistoryPage.frames;
/** The agent's words since its last person's message, from the stored chat. */
const reply = async (agent) => { const all = JSON.stringify((await a.page(async (run, from) => window.__check498[run].frames.slice(from), agent.runId, agent.from ?? 0)).filter((f) => /CONTENT|DELTA|SEGMENT/.test(f.type)).flatMap((f) => f.payload.items ?? [f.payload]).map((p) => p.delta ?? "").join("")); return all.slice(0, 900); };
const ask = async (agent, words) => {
  agent.from = await send(agent, words); const began = Date.now();
  const done = await until(async () => { const s = await look(agent, agent.from); return s.ends.length && s.status !== "running" ? s : null; }, words, 240_000);
  const text = await reply(agent);
  check(done?.ends.every((e) => e.type === "TURN_COMPLETED"), agent.name + " answered in " + Math.round((Date.now() - began) / 1000) + " s", { ends: done?.ends, reply: text.slice(0, 260) });
  return text;
};
const record = (agent) => { try { return JSON.parse(fs.readFileSync(path.join(data, "memory/agents", agent.runId, "conversation_account.json"), "utf8")); } catch { return null; } };
const conversationOf = (agent, account) => { const r = record(agent); check(r && (r.accountId === "default") === (account === "own"), `${agent.name}'s conversation is recorded on the ${account} account`); return r?.conversationId; };
const lines = async (agent) => (await chat(agent)).filter((f) => !f.type.startsWith("TOOL_") && JSON.stringify(f).includes("account changed, so a new session continues")).length;


// Three times: a command runs for a few seconds, Switch, then the page's own advice: "Send a message to continue."
console.log(`DEC-009 Claude, continue after a Switch | ${kind} | ${model} | ${new Date().toString()}`);
for (const how of ["Switch", "Switch", "Switch"]) {
  const agent = await newAgent("runner"); const ticks = () => { try { return fs.readFileSync(path.join(agent.folder, "ticks.txt"), "utf8").trim().split("\n").length; } catch { return 0; } };
  agent.from = await send(agent, "Run exactly this shell command in the current folder, in the foreground, and tell me when it has ended: for i in $(seq 1 20); do echo tick $i >> ticks.txt; sleep 1; done");
  if (!await until(() => ticks() >= 4, "the command runs", 60_000)) continue;
  if (how === "Switch") { await openPage(); console.log(how, JSON.stringify((await pressSwitch()).ms), "ms"); }
  else { await a.page(async (run) => window.__check498[run].s.send(JSON.stringify({ type: "INTERRUPT_GENERATION", payload: { command_id: "stop-" + Date.now() } })), agent.runId); await until(async () => (await look(agent, agent.from)).ends.length, "stopped", 30_000); console.log(how); }
  await wait(1500); console.log("  ticks written before the stop:", ticks());
  const journal = () => { const d = path.join(data, "memory/agents", agent.runId, "work_journal"); return fs.readdirSync(d).map((f) => fs.readFileSync(path.join(d, f), "utf8")).join("\n").split("\n").filter((l) => /Command: for i/.test(l)).map((l) => l.replace(/^.*done/, "").replace(/\[.*$/, "").trim()); };
  const said = await ask(agent, "Please continue."); console.log("  journal says of the stopped command:", JSON.stringify(journal().slice(0, 1))); console.log("  blames the person:", /reject|declin|denied|don.t want|didn.t want/i.test(said), "| ticks now:", ticks());
}
a.close();
