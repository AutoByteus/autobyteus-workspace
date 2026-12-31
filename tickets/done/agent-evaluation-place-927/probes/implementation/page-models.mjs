// AC-019: on the Agent Builder's page the creator gets one model and the reviewer another, before the first message.
// Also the setup of the live conversations (Claude Agent SDK: creator Sonnet, reviewer Haiku).
//   node page-models.mjs <start.json> <checkout> <shots dir>
import { attach, sleep } from "./page-app.mjs";

const app = await attach(...process.argv.slice(2, 5));
const { page, by, check, shot, say, size, menu } = app;

await size(1440, 900);
await menu("Agent Builder");
await by("chat-composer").waitFor();
await by("chat-model-trigger").click();
await by("chat-runtime-claude_agent_sdk").click();
await by("chat-model-option-sonnet").click();
await sleep(800);
await page.getByText("Customize members", { exact: true }).click();
const member = page.locator('[data-test="run-member-/agent_package_reviewer"]');
await member.locator('[data-test="run-member-toggle"]').click();
await member.locator('[data-test="chat-model-trigger"]').click();
await by("chat-runtime-claude_agent_sdk").last().click();
await by("chat-model-option-haiku").click();
await sleep(800);
const summary = (await member.locator('[data-test="run-member-summary"]').innerText()).replace(/\s+/g, " ");
await shot("111-reviewer-with-another-model");
await by("run-member-settings-done").click();
await sleep(800);
const composer = (await by("chat-composer").innerText()).replace(/\s+/g, " ");
const line = (await by("run-members-line").innerText()).replace(/\s+/g, " ");
say("composer:", composer);
say("members line:", line);
check("AC-019: the creator's model stands in the field, the reviewer's in the members' settings, and the page says they differ",
  composer.includes("claude-sonnet") && summary.includes("haiku") && line.includes("Not all members"), { composer, summary, line });
await app.done();
