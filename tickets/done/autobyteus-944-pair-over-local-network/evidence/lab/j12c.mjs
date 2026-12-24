// J-12c: open Nodes and leave it while the looks are still running.
import fs from "node:fs";
export default async ({ page }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(3000);
  const started = Date.now();
  fs.writeFileSync("/tmp/j12c-open", String(started));
  await page.getByRole("button", { name: /^\s*(Nodes|节点)\s*$/ }).first().click();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  console.log(`page left ${Date.now() - started} ms after it was opened`);
};
