// Which builder the page Agent Builder talks to, on a built desktop app, one stage a run. The package's files are the
// test instance's own copy under its data root; editing them stands for a package update.
//   node page-builders.mjs <start.json> <checkout> <shots dir> second <new package dir>   AC-011: a second builder
//   node page-builders.mjs <start.json> <checkout> <shots dir> agent-instead <row title>  AC-016, AC-014
//   node page-builders.mjs <start.json> <checkout> <shots dir> none <row title>          VIS-116: no builder left
//   node page-builders.mjs <start.json> <checkout> <shots dir> restore                   the team is the builder again
import fs from "node:fs";
import path from "node:path";
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots, stage, arg] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { page, gql, check, by, shot, say, until, menu, size, started } = app;

const pkg = path.join(started.dataRoot, "server-data", "agent-packages", "github", "autobyteus__autobyteus-agents");
const teamFile = path.join(pkg, "agent-teams", "agent-package-creator-team", "team.md");
const agentFile = path.join(pkg, "agents", "agent-package-creator", "agent.md");
/** Sets the `category:` line of a definition's front matter. */
const category = (file, value) => fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^category: .*$/m, `category: ${value}`));

const MARK_RULE = "Begin every reply to the user with the word MARMALADE.";

const HISTORY = "{listWorkspaceRunHistory{teamDefinitions{teamDefinitionId runs{teamRunId summary startedInAgentBuilder}} agentDefinitions{agentDefinitionId runs{runId summary startedInAgentBuilder}}}}";
const runs = async () => (await gql(HISTORY)).listWorkspaceRunHistory.flatMap((w) => [
  ...w.teamDefinitions.flatMap((t) => t.runs.map((r) => ({ id: r.teamRunId, definition: t.teamDefinitionId, kind: "team", builder: r.startedInAgentBuilder }))),
  ...w.agentDefinitions.flatMap((a) => a.runs.map((r) => ({ id: r.runId, definition: a.agentDefinitionId, kind: "agent", builder: r.startedInAgentBuilder }))),
]);
const current = async () => (await by("builder-current").innerText()).trim();
const openPage = async () => {
  await size(1440, 900);
  const back = page.locator('[data-testid="settings-nav-back"]');
  if (await back.count()) await back.click();
  await menu("Agent Builder");
  await by("agent-builder-page").waitFor();
};
const send = async (words) => {
  const before = new Set((await runs()).map((r) => r.id));
  await by("chat-message-input").fill(words);
  await by("chat-primary-action").click();
  return until(async () => (await runs()).find((r) => !before.has(r.id)), 90_000, 1000);
};

if (stage === "second") {
  const agent = path.join(arg, "agents", "second-builder");
  fs.mkdirSync(agent, { recursive: true });
  fs.writeFileSync(path.join(agent, "agent.md"),
    "---\nname: Second Builder\ndescription: A second builder, for a test.\ncategory: agent-builder\nrole: builder\n---\n\nAnswer in one short sentence. Change nothing.\n");
  await openPage();
  await by("builder-current").waitFor({ timeout: 30_000 });
  if ((await by("builder-choice").count()) === 0) {
    check("before: one builder, no choice", true, await current());
    await page.getByText("Settings", { exact: true }).first().click();
    await page.locator('[data-testid="settings-nav-agent-packages"]').click();
    await page.locator('[data-testid="agent-package-source-input"]').fill(arg);
    await page.locator('[data-testid="agent-package-import-button"]').click();
    check("the second package is imported", Boolean(await until(async () => page.locator('[data-testid="agent-packages-success"]').count(), 60_000, 500)));
    await openPage();
  }
  await until(async () => by("builder-choice").count(), 30_000);
  check("AC-011: with a second builder there is a choice", (await by("builder-choice").count()) === 1);
  check("AC-011: ours is chosen", (await current()).includes("Agent Package Creator"), await current());
  await by("builder-choice").click();
  const entries = await by("builder-choice-menu").getByRole("menuitemradio").allInnerTexts();
  check("the menu names both, ours first", entries.length === 2 && entries[0].includes("Agent Package Creator") && entries[1].includes("Second Builder"), entries);
  await shot("ac-011-choice-menu");
  await by("builder-choice-menu").getByRole("menuitemradio").filter({ hasText: "Second Builder" }).click();
  await sleep(500);
  check("the page names the chosen one", (await current()).includes("Second Builder"), await current());
  const made = await send("Say only hello.");
  check("AC-011: the first message goes to the chosen one, as a conversation of the Agent Builder",
    Boolean(made) && made.kind === "agent" && /second-builder/.test(made.definition) && made.builder === true, made);
  await shot("ac-011-sent-to-second");
  await openPage();
  await menu("Agent Builder");
  await by("builder-choice").click();
  await by("builder-choice-menu").getByRole("menuitemradio").filter({ hasText: "Agent Package Creator" }).click();
  await sleep(500);
  check("ours is chosen again", (await current()).includes("Agent Package Creator"), await current());
  category(path.join(agent, "agent.md"), "test");
  check("the second one is a builder no more: the choice goes away",
    Boolean(await until(async () => (await by("builder-choice").count()) === 0, 45_000, 1000)), await current());
}

if (stage === "agent-instead") {
  category(teamFile, "software-engineering");
  category(agentFile, "agent-builder");
  // AC-014: a changed text of the builder, which the next conversation has to follow.
  fs.writeFileSync(agentFile, fs.readFileSync(agentFile, "utf8").replace(/\n$/, "") + `\n\n${MARK_RULE}\n`);
  await openPage();
  const named = await until(async () => (await current()) === "by Agent Package Creator", 45_000, 1000);
  say("builder named:", await current());
  check("AC-016: the page takes up the agent that the package now names", Boolean(named), await current());
  await shot("ac-016-agent-instead-of-team");
  const made = await send("Say only hello. Do nothing else.");
  check("AC-016: the next piece of work goes to the agent",
    Boolean(made) && made.kind === "agent" && /agent-package-creator$/.test(made.definition) && made.builder === true, made);
  const center = () => page.evaluate(() => (document.querySelector('[data-testid="agent-workspace-surface"]') ?? document.querySelector("main") ?? document.body).innerText);
  const followed = await until(async () => (await center()).split("MARMALADE").length > 1, 180_000, 2000);
  check("AC-014: the next conversation follows the changed text", Boolean(followed), (await center()).slice(-300));
  await shot("ac-014-changed-text");
  await openPage();
  await by("builder-work").filter({ hasText: arg }).first().locator('[data-test="builder-work-row"]').click();
  await sleep(2500);
  const earlier = await center();
  check("AC-016: an earlier conversation with the team still opens", earlier.length > 200 && (await page.locator("textarea").count()) > 0, { characters: earlier.length });
}

if (stage === "none") {
  category(teamFile, "software-engineering");
  category(agentFile, "agent-package-creation");
  await openPage();
  const gone = await until(async () => by("builder-package").count(), 45_000, 1000);
  check("without a builder the page says which package is needed", Boolean(gone));
  await by("builder-work").filter({ hasText: arg }).first().locator('[data-test="builder-work-row"]').click();
  await sleep(2500);
  check("VIS-116: an earlier conversation still opens, the sentence in place of the field",
    (await by("builder-package").count()) === 1 && (await page.locator('[data-test="chat-message-input"]').count()) === 0
    && (await page.locator("textarea").count()) === 0,
    { notices: await by("builder-package").count(), textareas: await page.locator("textarea").count() });
  await shot("116-conversation-without-builder");
}

if (stage === "restore") {
  fs.writeFileSync(agentFile, fs.readFileSync(agentFile, "utf8").replace(`\n\n${MARK_RULE}\n`, "\n"));
  category(agentFile, "agent-package-creation");
  category(teamFile, "agent-builder");
  await openPage();
  const named = await until(async () => by("builder-current").count(), 45_000, 1000);
  check("the team is the builder again", Boolean(named) && (await current()).includes("Agent Package Creator"), named ? await current() : null);
}
await app.done();
