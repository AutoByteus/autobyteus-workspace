// The Add node form on a computer with no private network: the default address, then the leftover refusal. args: <codeFile>
import fs from "node:fs";
import { goNodes, listText } from "./lib.mjs";
export default async ({ page, args, app }) => {
  await page.setViewportSize({ width: 1200, height: 3000 });
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  await page.waitForTimeout(6000);
  const address = page.getByTestId("add-node-address"), field = page.getByTestId("add-node-code"), panel = page.getByTestId("add-node-panel");
  const capture = async (name) => {
    await page.waitForTimeout(700);
    await field.evaluate((el) => { el.style.filter = "blur(8px)"; });
    await panel.screenshot({ path: `/home/labuser/lab/evidence/${name}` });
    await field.evaluate((el) => { el.style.filter = ""; });
    console.log(`${app.computer} ${name}: address="${await address.inputValue()}" | join first ${await page.getByTestId("node-join-first").count()} | error: ${await listText(page, "add-node-address-error")} | Add enabled ${await page.getByTestId("add-node-submit").isEnabled()}`);
  };
  await address.fill(""); await field.fill(fs.readFileSync(args[0], "utf8").trim()); await capture("J-09-form-default-join-first.png");
  await field.fill(""); await address.fill("http://10.77.0.14:29695"); await field.fill(fs.readFileSync(args[0], "utf8").trim());
  await page.getByTestId("add-node-submit").click(); await page.waitForTimeout(3000);
  await address.fill(""); await capture("J-09-form-error-left-after-clearing.png");
  await field.fill("");
};
