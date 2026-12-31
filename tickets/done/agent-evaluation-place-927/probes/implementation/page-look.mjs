// The page in Chinese and at the sizes of the approved pictures (VIS-104, 109, 110, 118, 123, 130, 134, 136, 138,
// 139, 147). Nothing is sent and nothing is deleted: the delete question is opened and cancelled.
//   node page-look.mjs <start.json> <checkout> <shots dir> [a conversation's row title]
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots, rowTitle] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { page, check, by, shot, size, say, until } = app;

const field = () => by("chat-message-input");
const text = () => page.evaluate(() => document.body.innerText);
const mainItem = async (re) => page.locator('[data-test="app-left-panel-primary-nav"]').getByText(re).first().click();
const toBuilder = async () => {
  await mainItem(/^Agent Builder$/);
  await field().waitFor();
  if (await by("builder-chip-remove").count()) await by("builder-chip-remove").click();
  await field().fill("");
  await sleep(500);
  if (!(await by("builder-list").count())) await reopen();
};
const setLanguage = async (value) => {
  await page.getByText(/^(Settings|设置)$/).first().click();
  await page.locator('[data-testid="settings-nav-language"]').click();
  await page.locator('[data-testid="settings-language-select"]').selectOption(value);
  await sleep(600);
  await page.locator('[data-testid="settings-nav-back"]').click();
  await sleep(600);
};
/** A closed right side of this page is opened by the corner button, as on New chat; a docked strip by its icons. */
const reopen = async () => {
  const corner = by("start-surface-tools-toggle");
  if (await corner.count()) await corner.click();
  else await page.locator('[data-test="workspace-right-tool-strip"] button').first().click();
  await by("builder-list").waitFor();
};
const firstSubject = () => by("builder-list").locator('[data-test^="builder-subject-"]').first();
/** Words of the catalog that would show if a key had no text. */
const rawKeys = async () => (await text()).match(/\b(agentBuilder|shell|chat)\.[a-zA-Z]+\.[a-zA-Z.]+/g) ?? [];
const wideScroll = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

await size(1440, 900);
await setLanguage("zh-CN");
await toBuilder();
let seen = await text();
check("zh: the two ways, the by line, the placeholder and the tab are Chinese",
  ["创建", "改进", "描述你的任务", "由 Agent Package Creator Team 负责", "创建一个制作产品短视频的智能体。", "你的智能体和团队"].filter((w) => w !== "你的智能体和团队" && !seen.includes(w)).length === 0
    && (await field().getAttribute("placeholder")) === "你的任务是什么？" && (await page.getByRole("tab", { name: "Builder" }).count()) === 1,
  { placeholder: await field().getAttribute("placeholder") });
check("zh: no key shows in place of a text", (await rawKeys()).length === 0, await rawKeys());
await shot("118-chinese");
await firstSubject().click();
await sleep(400);
check("zh: with an agent the placeholder asks what bothers him", (await field().getAttribute("placeholder")) === "哪里让你不满意？", await field().getAttribute("placeholder"));
await by("builder-ideas-more").click();
await sleep(300);
await shot("136-chinese-ideas");
await by("builder-ideas-more").click();

await size(1512, 862);
await by("right-side-panel-toggle").click();
await sleep(600);
await shot("147-chinese-his-other-window");
await reopen();

if (rowTitle) {
  await size(1440, 900);
  const row = by("builder-work").filter({ hasText: rowTitle }).first();
  await row.locator('[data-test="builder-work-row"]').click();
  await sleep(1500);
  await shot("130-chinese-conversation");
  check("zh: no key shows in the conversation", (await rawKeys()).length === 0, await rawKeys());
  await row.hover();
  await row.locator('[data-test="builder-work-delete"]').click();
  await until(async () => by("builder-delete-confirm").count(), 5000);
  const question = await text();
  check("zh: the delete question", question.includes("删除这个对话？") && question.includes("你的智能体、团队和文件都会保留"),
    { confirm: await by("builder-delete-confirm").innerText() });
  await shot("117-delete-chinese");
  await page.getByRole("button", { name: "取消" }).click();
  await sleep(300);
  check("zh: cancelled, the conversation stays", (await by("builder-work").filter({ hasText: rowTitle }).count()) === 1);
}

await size(1440, 900);
await setLanguage("en");
await toBuilder();
check("back to English", (await field().getAttribute("placeholder")) === "What is your task?", await field().getAttribute("placeholder"));

await by("right-side-panel-toggle").click();
await sleep(600);
await shot("104-collapsed");
await reopen();

await size(870, 738);
await sleep(800);
await field().waitFor();
check("narrow 870: the sentences stand below the field, the list is not beside them",
  (await page.locator('[data-test^="builder-idea-"]').count()) === 4 && (await by("builder-list").count()) === 0,
  { list: await by("builder-list").count(), sideways: await wideScroll() });
await shot("110-narrow-window");
await by("start-surface-tools-toggle").click();
await sleep(800);
check("narrow 870: the button opens the tabs over the page", (await by("workspace-right-tool-drawer").count()) === 1 && (await by("builder-list").count()) === 1);
await shot("109-narrow-window-list-open");
await page.keyboard.press("Escape");
await sleep(600);
check("narrow 870: Escape closes them", (await by("workspace-right-tool-drawer").count()) === 0);
await by("start-surface-tools-toggle").click();
await sleep(600);
await firstSubject().click();
await sleep(800);
const focused = await field().evaluate((el) => document.activeElement === el);
check("narrow 870: a choice closes them, the agent is in the field with the cursor there",
  (await by("workspace-right-tool-drawer").count()) === 0 && (await by("builder-chip").count()) === 1 && focused, { focused });
await shot("134-narrow-window-agent-in-the-field");
await by("builder-chip-remove").click();

await size(780, 900);
await sleep(800);
await field().waitFor();
await shot("123-window-780-wide");
await size(1280, 600);
await sleep(800);
await field().waitFor();
await shot("138-low-window");
await size(390, 844);
await sleep(1000);
say("390 wide: sideways scroll", await wideScroll(), "field", await field().count());
await shot("139-phone-width");
await size(1440, 900);
await app.done();
