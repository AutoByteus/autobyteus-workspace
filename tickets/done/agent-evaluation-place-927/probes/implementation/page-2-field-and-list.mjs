// The page with the package, before anything is sent: the list (AC-003), what a click and a drag do (nothing runs), the
// sample sentences (AC-021), the right side (AC-022), and the states of the approved pictures.
//   node page-2-field-and-list.mjs <start.json> <checkout> <shots dir>
import { attach, sleep } from "./page-app.mjs";

const app = await attach(...process.argv.slice(2, 5));
const { page, gql, check, by, shot, menu, size, say } = app;

const field = () => by("chat-message-input");
const value = () => field().inputValue();
const chip = async () => ((await by("builder-chip").count()) ? (await by("builder-chip").innerText()).trim() : null);
const sendEnabled = async () => by("chat-primary-action").isEnabled();
const shownIdeas = () => page.locator('[data-test^="builder-idea-"]').allInnerTexts();
const rowsOfHistory = async () => (await gql("{listWorkspaceRunHistory{agentDefinitions{runs{runId}} teamDefinitions{runs{teamRunId}}}}"))
  .listWorkspaceRunHistory.flatMap((w) => [...w.agentDefinitions.flatMap((a) => a.runs), ...w.teamDefinitions.flatMap((t) => t.runs)]).length;
const shared = (list) => list.filter((d) => (d.ownershipScope ?? "SHARED") === "SHARED");
const names = () => page.locator('[data-test^="builder-subject-"] [data-cut]:first-child').allInnerTexts();

await size(1440, 900);
await menu("Agent Builder");
await by("builder-list").waitFor();
await by("chat-composer").waitFor();

// The list against the node's own agents and teams.
const agents = shared((await gql("{agentDefinitions{id name ownershipScope}}")).agentDefinitions).filter((a) => a.id !== "autobyteus-daily-assistant").map((a) => a.name);
const teams = shared((await gql("{agentTeamDefinitions{id name ownershipScope}}")).agentTeamDefinitions).map((t) => t.name);
say(`node: ${agents.length} agents, ${teams.length} teams`);
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
await by("builder-tab-agent").click();
check("AC-003: every agent of the node is in the list, the Daily Assistant not", same(await names(), agents), { shown: (await names()).length, node: agents.length });
await by("builder-tab-team").click();
check("AC-003: every team of the node is in the list", same(await names(), teams), { shown: (await names()).length, node: teams.length });
await shot("103-agent-teams");
await by("builder-tab-agent").click();
await by("builder-list-search").fill("team");
await sleep(200);
if (await by("builder-list-other").count()) say("search offers the other list:", await by("builder-list-other").innerText());
await by("builder-list-search").fill("");
check("nothing has run", (await rowsOfHistory()) === 0);

// Sentences with nothing in the field.
const create = await shownIdeas();
check("AC-021: four sentences for creating", create.length === 4, create);
await by("builder-ideas").locator("button").first().click();
await sleep(200);
const first = await value();
const atEnd = await field().evaluate((el) => document.activeElement === el && el.selectionStart === el.value.length);
check("a click writes the sentence, with the cursor behind it", first === create[0].trim() && atEnd, { first, atEnd });
await shot("124-sentence-clicked");
await by("builder-ideas").locator('[data-test^="builder-idea-"]').nth(1).click();
check("another sentence replaces it while it is unchanged", (await value()) === create[1].trim(), await value());
await field().fill("It is for our sales calls.");
await by("builder-ideas").locator('[data-test^="builder-idea-"]').nth(0).click();
check("his own words stay and the sentence is added below them", (await value()) === `It is for our sales calls.\n${create[0].trim()}`, await value());
await shot("132-own-words-and-a-sentence");
await field().fill("");
await by("builder-ideas").locator('[data-test^="builder-idea-"]').nth(3).click();
check("a sentence with a colon waits for his words", /: $/.test(await value()), JSON.stringify(await value()));
await field().fill("");
check("sending is not offered with an empty field and nobody in it", !(await sendEnabled()));

// A click puts an agent in.
const row = (name) => by("builder-list").locator('[data-test^="builder-subject-"]').filter({ hasText: name }).first();
const firstAgent = [...agents].sort((a, b) => a.localeCompare(b))[0];
const secondAgent = [...agents].sort((a, b) => a.localeCompare(b))[1];
await row(firstAgent).click();
await sleep(200);
check("a click puts the agent into the field", (await chip())?.includes(firstAgent), await chip());
check("it is marked in the list", (await row(firstAgent).getAttribute("aria-pressed")) === "true");
check("AC-003: it can be sent without typing", (await value()) === "" && (await sendEnabled()));
const improve = await shownIdeas();
check("the sentences are now those for improving", JSON.stringify(improve) !== JSON.stringify(create), improve);
check("the placeholder asks what bothers him", (await field().getAttribute("placeholder")) === "What bothers you?", await field().getAttribute("placeholder"));
await shot("102-agent-in-the-field");
await by("builder-ideas").locator('[data-test^="builder-idea-"]').nth(0).click();
const sentence = await value();
await row(secondAgent).click();
check("another agent takes its place, and the unchanged sentence goes", (await chip())?.includes(secondAgent) && (await value()) === "", { chip: await chip(), sentence, value: await value() });
await by("builder-ideas").locator('[data-test^="builder-idea-"]').nth(1).click();
await field().press("End");
await field().pressSequentially(" Really.");
const changed = await value();
await by("builder-chip-remove").click();
await sleep(200);
check("a changed sentence stays when he takes the agent out", (await value()) === changed && (await chip()) === null, await value());
check("taking it out brings back the sentences for creating", JSON.stringify(await shownIdeas()) === JSON.stringify(create));
await field().fill("");
await by("builder-ideas-more").count().then(async (n) => { if (n) { await by("builder-ideas-more").click(); await shot("137-more-create"); await by("builder-ideas-more").click(); } });

// A drag with the mouse, onto the page (not the field).
await row(firstAgent).dragTo(by("builder-main"), { targetPosition: { x: 120, y: 120 } });
await sleep(400);
check("a drag onto the page puts the agent into the field", (await chip())?.includes(firstAgent), await chip());
await by("builder-ideas-more").click();
check("More shows the other sentences for improving", JSON.stringify(await shownIdeas()) !== JSON.stringify(improve), await shownIdeas());
await shot("137-more-sentences");
await by("builder-ideas-more").click();
await by("builder-tab-team").click();
const firstTeam = [...teams].sort((a, b) => a.localeCompare(b))[0];
await row(firstTeam).click();
check("a team in the field has its own sentences", (await chip())?.includes(firstTeam) && JSON.stringify(await shownIdeas()) !== JSON.stringify(improve), await shownIdeas());
await shot("125-team-in-the-field");
check("still nothing has run", (await rowsOfHistory()) === 0);
await by("builder-chip-remove").click();
await by("builder-tab-agent").click();

// The right side.
for (const tab of ["Files", "Terminal", "Activity"]) {
  if (!(await page.getByRole("tab", { name: tab }).count())) { say("no tab", tab); continue; }
  await page.getByRole("tab", { name: tab }).first().click();
  await sleep(400);
  check(`AC-022: the tab ${tab} works beside Builder`, (await page.getByRole("tab", { name: tab }).first().getAttribute("aria-selected")) === "true" && (await by("builder-list").count()) === 0);
}
await shot("133-another-tab-chosen");
await menu("Agents");
await sleep(500);
check("AC-022: no tab Builder elsewhere", (await page.getByRole("tab", { name: "Builder" }).count()) === 0);
await menu("Agent Builder");
await by("builder-list").waitFor();
check("each visit opens on the tab Builder", (await page.getByRole("tab", { name: "Builder" }).getAttribute("aria-selected")) === "true");
await app.done();
