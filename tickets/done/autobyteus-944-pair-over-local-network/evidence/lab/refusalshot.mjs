// Control on the local row with a code that does not name its address; capture the refusal (the code field blurred).
import fs from "node:fs";
import { goNodes, listText } from "./lib.mjs";
export default async ({ page, args, app }) => {
  await page.setViewportSize({ width: 1200, height: 3000 });
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  await page.waitForTimeout(9000);
  await page.getByTestId("local-network-control-computer-b").click();
  const field = page.getByTestId("local-network-control-code-computer-b");
  await field.fill(fs.readFileSync(args[0], "utf8"));
  await field.evaluate((el) => { el.style.filter = "blur(8px)"; });
  await page.getByTestId("local-network-control-form-computer-b").locator('button[type="submit"]').click();
  await page.getByTestId("local-network-control-error-computer-b").waitFor({ timeout: 20_000 });
  await page.getByTestId("local-network-found-card").screenshot({ path: `/home/labuser/lab/evidence/${args[1]}` });
  console.log(`${app.computer} refusal: ${await listText(page, "local-network-control-error-computer-b")}`);
  if (await field.count()) await field.fill("");
};
