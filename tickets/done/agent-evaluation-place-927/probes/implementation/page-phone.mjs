// The phone still lists the conversations of the Agent Builder (it has no page of its own): Phone Access of the test
// instance is turned on, a headless Chrome with a phone's window pairs with it as a phone does, and its run list is
// compared with the titles below the desktop's menu item. No pairing code or credential is printed.
//   node page-phone.mjs <start.json> <checkout> <shots dir>
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { started, by, check, say, menu, credential } = app;

await menu("Agent Builder");
await by("builder-work-rows").waitFor();
if (await by("builder-work-earlier").count()) await by("builder-work-earlier").click();
const titles = (await by("builder-work-name").allInnerTexts()).map((t) => t.trim());
say("desktop, below Agent Builder:", titles);

const owner = (route, method, body) => fetch(`${started.backendUrl}/rest/remote-access/${route}`, {
  method, headers: { authorization: `Bearer ${credential}`, "content-type": "application/json" }, body: JSON.stringify(body) });
check("Phone Access on (test instance)", (await owner("settings", "PUT", { phoneAccessEnabled: true })).ok);
// A phone never reaches a loopback address: this computer's own address on the local network, as a phone would use.
const address = Object.values(os.networkInterfaces()).flat().find((n) => n && n.family === "IPv4" && !n.internal)?.address;
const serverBaseUrl = `http://${address}:${new URL(started.backendUrl).port}`;
const answer = await owner("pairing-sessions", "POST", { serverBaseUrl, connectionWay: "local_network", trustedPrivateHttpAcknowledged: true });
const session = await answer.json();
check("a pairing session", answer.status === 201, answer.status);
if (!session.mobileUrl) throw new Error("No phone address in the pairing session");

const { chromium } = createRequire(path.join(checkout, "autobyteus-web/package.json"))("playwright-core");
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-mock-keychain", "--password-store=basic"] });
try {
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  await phone.goto(session.mobileUrl);
  await sleep(5000);
  const text = async () => (await phone.locator("body").innerText()).replace(/\s+/g, " ");
  say("phone after opening the pairing link:", (await text()).slice(0, 200));
  await phone.getByRole("button", { name: "Connect to AutoByteus Desktop" }).click();
  await sleep(8000);
  // The phone folds older conversations behind its own button.
  const older = phone.getByRole("button", { name: /^Show older/ });
  if (await older.count()) { await older.first().click(); await sleep(1000); }
  const listed = await text();
  for (const title of titles) check(`the phone lists “${title.slice(0, 40)}”`, listed.includes(title.slice(0, 30)), listed.slice(0, 700));
  check("the phone is connected", !listed.includes("Connect this phone"), listed.slice(0, 500));
  check("the phone has no Agent Builder entry", !/Agent Builder(?! needs)/.test(listed.replace(/Agent Package Creator[^·]*/g, "")), listed.slice(0, 300));
  await phone.screenshot({ path: path.join(shots, "phone-lists-conversations.png") });
  say("phone buttons:", await phone.locator("button, a").evaluateAll((l) => l.filter((e) => e.offsetParent).map((e) => (e.getAttribute("aria-label") || e.textContent.trim()).slice(0, 30)).filter(Boolean).slice(0, 30)));
} finally {
  await browser.close();
}
await owner("settings", "PUT", { phoneAccessEnabled: false });
await app.done();
