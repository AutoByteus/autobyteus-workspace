// This node's owner presses "Create access code". The code goes to a file only the lab user reads; only its addresses
// are printed. args: [file]
import fs from "node:fs";
import { goNodes } from "./lib.mjs";
export default async ({ page, app, args }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  if ((await page.getByTestId("this-node-control-toggle").getAttribute("aria-expanded")) !== "true") await page.getByTestId("this-node-control-toggle").click();
  await page.getByTestId("node-code-make").click();
  await page.getByTestId("node-code-text").waitFor({ timeout: 30_000 });
  const field = page.getByTestId("node-code-text");
  const code = ((await field.inputValue().catch(() => null)) ?? (await field.innerText())).trim();
  fs.writeFileSync(args[0], code, { mode: 0o600 });
  const body = JSON.parse(Buffer.from(code.replace(/^abps_/, ""), "base64url").toString("utf8"));
  console.log(`${app.computer} access code addresses:`, JSON.stringify({ address: body.address, otherAddresses: body.otherAddresses ?? null, expiresAt: body.expiresAt }), "fields:", Object.keys(body).sort().join(","));
  await page.getByTestId("node-code-done").click().catch(() => undefined);
};
