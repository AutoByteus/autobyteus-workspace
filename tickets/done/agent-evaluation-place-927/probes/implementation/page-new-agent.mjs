// AC-002: the agent the builder made stands under Agents and answers in an ordinary chat. The notes it is given name a
// file in the proof folder, so nothing is written into the user's own folders.
//   node page-new-agent.mjs <start.json> <checkout> <shots dir> <agent name> <output file> [look|send]
import fs from "node:fs";
import path from "node:path";
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots, agentName, output, mode = "look"] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { page, gql, check, by, shot, say, until, menu } = app;

const agents = (await gql("{agentDefinitions{id name}}")).agentDefinitions;
check("AC-002: the new agent is one of the node's agents", agents.some((a) => a.name === agentName), agents.map((a) => a.name));
await menu("Agents");
await page.getByPlaceholder("Search agents by name or description...").fill(agentName);
await sleep(500);
await shot("ac-002-agents");
await page.getByRole("button", { name: "Run", exact: true }).first().click();
const field = by("chat-message-input");
await field.waitFor();
await by("chat-model-trigger").click();
await by("chat-runtime-claude_agent_sdk").click();
await by("chat-model-option-haiku").click();
await sleep(500);
const composer = (await by("chat-composer").innerText()).replace(/\s+/g, " ");
say("composer:", composer);
await shot("ac-002-run-form");

if (mode === "send") {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.rmSync(output, { force: true });
  await field.fill(`Write the tasks to ${output} and nowhere else. Meeting notes: Anna said "I will send you the budget by Friday". I said "I will book the room for the workshop". Ben said "I will update the website".`);
  await field.press("Enter");
  const written = await until(async () => fs.existsSync(output), 240_000, 2000);
  check("AC-002: it answered by doing its work: the file it was told to write is there", Boolean(written), output);
  await sleep(15_000);
  if (written) console.log(fs.readFileSync(output, "utf8").slice(0, 1200));
  const center = await page.evaluate(() => (document.querySelector('[data-testid="agent-workspace-surface"]') ?? document.body).innerText);
  console.log(center.slice(-900));
  await shot("ac-002-answer");
}
await app.done();
