// The Add node form on a computer with no private network. args: <codeFile>
import fs from "node:fs";
import { goNodes, listText } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  const code = fs.readFileSync(args[0], "utf8").trim();
  await goNodes(page);
  await page.waitForTimeout(6000);
  const address = page.getByTestId("add-node-address");
  const codeField = page.getByTestId("add-node-code");
  const form = async (label, file) => {
    await page.waitForTimeout(700);
    const join = await listText(page, "node-join-first");
    console.log(`${label}: address="${await address.inputValue()}" | code read: ${await listText(page, "add-node-code-read")} | join first: ${join === "(absent)" ? "(absent)" : join.slice(0, 160)} | error: ${await listText(page, "add-node-address-error")} / ${await listText(page, "add-node-code-error")} | Add enabled: ${await page.getByTestId("add-node-submit").isEnabled()}`);
    if (file) { const kept = await codeField.inputValue(); await codeField.evaluate((el) => { el.style.filter = "blur(6px)"; }); await shot(file); await codeField.evaluate((el) => { el.style.filter = ""; }); }
  };
  const clear = async () => { await codeField.fill(""); await address.fill(""); };
  console.log(`lists on this computer: ${JSON.stringify({ local: (await listText(page, "local-network-found-card")).slice(-90), private: (await listText(page, "private-network-found-card")).slice(0, 80) })}`);
  await codeField.fill(code); await form("1. nothing typed, code pasted", "J-09-default-join-first.png");
  await clear(); await address.fill("http://10.77.0.12:29695"); await codeField.fill(code); await form("2. local address typed first, then the code", "J-09-typed-first.png");
  await clear(); await codeField.fill(code); await address.fill("10.77.0.12:29695"); await form("3. code first, then the local address typed over the default");
  await clear(); await address.fill("http://10.77.0.14:29695"); await codeField.fill(code); await form("4. an address the code does not name");
  await page.getByTestId("add-node-submit").click().catch(() => undefined); await page.waitForTimeout(3000); await form("4b. after pressing Add", "J-09-unnamed-refused.png");
  await address.fill(""); await form("5. the field cleared again");
  await clear(); await address.fill("http://10.77.0.12:29695"); await codeField.fill(code);
  await page.getByTestId("add-node-submit").click(); await page.waitForTimeout(10_000);
  console.log(`6. Add with the typed local address -> controlled nodes: ${(await listText(page, "node-list-card")).split("Add node")[1]?.slice(-260)}`);
  console.log(`6. errors: ${await listText(page, "add-node-address-error")} / ${await listText(page, "add-node-code-error")}`);
  await shot("J-09-added.png");
};
