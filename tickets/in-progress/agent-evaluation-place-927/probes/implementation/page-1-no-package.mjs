// AC-015 / UXJ-106 on a fresh test instance: without a builder the page names the package, installs nothing, and after
// the user has imported it in Settings the message field is there without a restart. AC-001: the place is in the menu.
//   node page-1-no-package.mjs <start.json> <checkout> <shots dir>
import { attach, sleep } from "./page-app.mjs";

const app = await attach(...process.argv.slice(2, 5));
const { page, gql, check, by, shot, menu, until, size, say } = app;
const PACKAGE_URL = "https://github.com/AutoByteus/autobyteus-agents";
const packages = async () => (await gql("{agentPackages{packageId sourceKind}}")).agentPackages.map((p) => p.sourceKind).sort();

await size(1440, 900);
const before = await packages();
say("packages before:", before);
await menu("Agent Builder");
await by("builder-package").waitFor();
check("no builder: one sentence names the package", (await by("builder-package").innerText()).includes("Agent Builder needs the AutoByteus agent package."), await by("builder-package").innerText());
check("the link to the package is its GitHub page", (await by("builder-package-github").getAttribute("href")) === PACKAGE_URL);
check("no message field", (await by("chat-composer").count()) === 0);
check("no tab Builder, the right tools are closed at first", (await by("builder-list").count()) === 0 && !(await page.getByRole("tab", { name: "Builder" }).count()));
await shot("101-no-builder");
await sleep(3000);
check("opening the page installs nothing", JSON.stringify(await packages()) === JSON.stringify(before), await packages());

await by("builder-package-settings").click();
const input = page.locator('[data-testid="agent-package-source-input"]');
await input.waitFor();
await sleep(800);
check("Add it in Settings: Agent Packages with the address filled in", (await input.inputValue()) === PACKAGE_URL, await input.inputValue());
check("the field has the cursor", await input.evaluate((el) => document.activeElement === el));
check("following the link installs nothing", JSON.stringify(await packages()) === JSON.stringify(before), await packages());
await shot("107-agent-packages-address-filled-in");

await page.locator('[data-testid="agent-package-import-button"]').click();
const imported = await until(async () => (await packages()).includes("GITHUB_REPOSITORY"), 180_000, 1000);
check("Import Package imports it", Boolean(imported), await packages());
// Settings has its own navigation; its back button leads to the app's menu again.
await page.locator('[data-testid="settings-nav-back"]').click();
await menu("Agent Builder");
await by("chat-composer").waitFor({ timeout: 60_000 });
check("back on the page the message field is there, without a restart", (await by("builder-package").count()) === 0);
check("the builder is named below the title", (await by("builder-current").innerText()).includes("Agent Package Creator"), await by("builder-current").innerText());
check("one builder: no choice of a builder (AC-011)", (await by("builder-choice").count()) === 0);
await by("builder-list").waitFor();
check("the tab Builder is there, first and open", (await page.getByRole("tab", { name: "Builder" }).getAttribute("aria-selected")) === "true");
const info = (await by("builder-info").innerText()).replace(/\s+/g, " ");
check("AC-001: the page says how to create and how to improve", /Create .*task .*Improve .*Drag and drop/.test(info), info);
await shot("101-main-page");
await app.done();
