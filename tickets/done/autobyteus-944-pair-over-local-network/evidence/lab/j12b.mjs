// J-12b: open Nodes once and watch both lists without touching anything, then leave the page. args: <B address> <shot>
import fs from "node:fs";
import { listText } from "./lib.mjs";
export default async ({ page, args, app, shot }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: /^\s*(Nodes|节点)\s*$/ }).first().click();
  const opened = Date.now();
  fs.writeFileSync("/tmp/j12-open", String(opened));
  let privateAt = 0, localAt = 0;
  while (Date.now() - opened < 10_000) {
    if (!privateAt && (await listText(page, "private-network-found-card")).includes("computer-b")) privateAt = Date.now() - opened;
    if (!localAt && (await listText(page, "local-network-found-card")).includes(args[0])) localAt = Date.now() - opened;
    await page.waitForTimeout(200);
  }
  console.log(`${app.computer} private list showed computer-b after ${privateAt} ms; local list showed it at ${args[0]} after ${localAt} ms (no click)`);
  await shot(args[1]);
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  fs.writeFileSync("/tmp/j12-left", String(Date.now()));
};
