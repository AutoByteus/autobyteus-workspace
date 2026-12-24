// Open Nodes with a tall viewport, so the whole page is in one shot, and capture the two Found lists. args: <name>
import { goNodes, listText } from "./lib.mjs";
export default async ({ page, args, app, shot }) => {
  await page.setViewportSize({ width: 1200, height: 3000 });
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  await page.waitForTimeout(9000);
  const lists = [page.getByTestId("private-network-found-card"), page.getByTestId("local-network-found-card")];
  const boxes = await Promise.all(lists.map((list) => list.boundingBox()));
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  await page.screenshot({ path: `/home/labuser/lab/evidence/${args[0]}`, clip: { x, y, width: Math.max(...boxes.map((b) => b.x + b.width)) - x, height: Math.max(...boxes.map((b) => b.y + b.height)) - y } });
  console.log(`${app.computer} shot ${args[0]}: private=${(await listText(page, "private-network-found-card")).slice(-200)} || local=${(await listText(page, "local-network-found-card")).slice(-120)}`);
};
