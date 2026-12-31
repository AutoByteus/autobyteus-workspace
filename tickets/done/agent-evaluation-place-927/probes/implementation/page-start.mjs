// Starts one conversation of the Agent Builder with a real model, from the draft as the page shows it, and reports
// where it stands (its row below the menu item, not under Workspaces) and which model each member got.
//   node page-start.mjs <start.json> <checkout> <shots dir> <shot name> <words or ""> [subject to put into the field]
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots, name, words, subject] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { page, by, gql, say, check, shot, menu, until, size } = app;
const HISTORY = "{listWorkspaceRunHistory{workspaceName teamDefinitions{runs{teamRunId summary startedInAgentBuilder}} agentDefinitions{runs{runId summary startedInAgentBuilder}}}}";
const runs = async () => (await gql(HISTORY)).listWorkspaceRunHistory.flatMap((w) => [
  ...w.teamDefinitions.flatMap((t) => t.runs.map((r) => ({ id: r.teamRunId, kind: "team", summary: r.summary, builder: r.startedInAgentBuilder }))),
  ...w.agentDefinitions.flatMap((a) => a.runs.map((r) => ({ id: r.runId, kind: "agent", summary: r.summary, builder: r.startedInAgentBuilder }))),
]);
const before = new Set((await runs()).map((r) => r.id));

await size(1440, 900);
await menu("Agent Builder");
await by("chat-composer").waitFor();
if (subject) {
  await by("builder-list").locator('[data-test^="builder-subject-"]').filter({ hasText: subject }).first().click();
  await sleep(300);
}
await by("chat-message-input").fill(words);
await shot(`${name}-before-send`);
await by("chat-primary-action").click();
const made = await until(async () => (await runs()).find((r) => !before.has(r.id)), 90_000, 1000);
check("sending starts one run, marked as the Agent Builder's", Boolean(made) && made.builder === true, made);
await sleep(4000);
await shot(`${name}-just-started`);
const titles = await by("builder-work-name").allInnerTexts();
say("rows below Agent Builder:", titles);
say("Workspaces section:", (await page.locator('[data-test="app-left-panel-run-history"]').innerText()).replace(/\s+/g, " ").slice(0, 300));
if (made?.kind === "team") {
  const resume = await gql("query($id: String!){getTeamRunResumeConfig(teamRunId: $id){executionTree}}", { id: made.id });
  const found = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    const launch = node.launch_configuration;
    if (launch && node.agent_run_id) {
      found.push({ member: node.address, model: launch.llm_model_identifier, runtime: launch.runtime_kind, started: Boolean(node.platform_agent_run_id) });
    }
    Object.values(node).forEach(walk);
  };
  walk(resume.getTeamRunResumeConfig.executionTree);
  say("members:", found);
}
await app.done();
