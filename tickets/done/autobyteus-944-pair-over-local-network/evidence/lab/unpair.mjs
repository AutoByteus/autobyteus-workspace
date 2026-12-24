// The owner removes the pairing on his side (Unpair, then confirm), when there is one.
import { goNodes, peers } from "./lib.mjs";
export default async ({ page, app }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  await page.waitForTimeout(3000);
  const unpair = page.locator('[data-testid^="node-unpair-"]:not([data-testid^="node-unpair-confirm-"]):not([data-testid^="node-unpair-yes-"])');
  if (await unpair.count()) {
    await unpair.first().click();
    await page.locator('[data-testid^="node-unpair-yes-"]').first().click();
    // The other node is told once, and the send can take a while to fail when it is not there.
    const started = Date.now();
    while ((await peers(page)).length && Date.now() - started < 90_000) await page.waitForTimeout(500);
    console.log(`${app.computer} unpair finished after ${Date.now() - started} ms`);
  }
  console.log(`${app.computer} after unpair: peers=${JSON.stringify(await peers(page))}`);
};
