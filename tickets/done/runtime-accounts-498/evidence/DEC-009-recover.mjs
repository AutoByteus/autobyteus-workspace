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
  const folder = path.join("/tmp/api498.d0P8fX/real/work", kind + "-" + ++n); fs.mkdirSync(folder, { recursive: true });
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


// An existing chat on a model the second account does not offer: the reason, then a model that is offered, then the word.
const old = JSON.parse(fs.readFileSync(`agents-${kind}.old.json`))[0]; const agent = { ...old, name: "first" };
console.log(`DEC-009 model not offered | ${kind} | ${new Date().toString()}`); await makeUse("second");
const o = (await a.gql("query($i:String!){agentRunModelOptions(agentRunId:$i){currentModelIdentifier modelListReadable unavailableReason replacements{llmModelIdentifier}}}", { i: agent.runId })).agentRunModelOptions;
console.log("  offered:", JSON.stringify(o)); const pick = o.replacements.find((m) => /4\.7|hydrogen-low/.test(m.llmModelIdentifier))?.llmModelIdentifier;
await a.gql("mutation($i:String!){terminateAgentRun(agentRunId:$i){success message}}", { i: agent.runId });
const r = (await a.gql("mutation($input:UpdateStoppedAgentRunSelectionInput!){updateStoppedAgentRunSelection(input:$input){success outcome message}}", { input: { agentRunId: agent.runId, runtimeKind: kind, llmModelIdentifier: pick, llmConfig: null } })).updateStoppedAgentRunSelection;
check(r.success, "another model chosen: " + pick, r); const said = await ask(agent, "Which word did I ask you to remember? Answer with the word."); check(/PINEAPPLE\d+/.test(said), "it says the word"); conversationOf(agent, "second"); console.log("  'account changed' lines:", await lines(agent)); await makeUse("own"); a.close();
