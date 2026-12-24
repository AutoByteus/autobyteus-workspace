// Reopen Nodes until the local list shows args[0] and not args[1]; args[2]: epoch ms of the change. args[3]: shot.
import { goNodes, listText } from "./lib.mjs";
export default async ({ page, args, app, shot }) => {
  const [want, gone, since, name] = args;
  const at = () => `${((Date.now() - Number(since)) / 1000).toFixed(0)} s after the change`;
  for (let i = 0; i < 14; i += 1) {
    await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
    await page.waitForTimeout(500);
    await goNodes(page);
    await page.waitForTimeout(7000);
    const local = await listText(page, "local-network-found-card");
    const entries = local.match(/computer-\w+ \| at [0-9.:]+/g) ?? local.match(/computer-\w+[^|]*\|?[^|]*at [0-9.:]+/g) ?? [];
    console.log(`${app.computer} ${at()}: ${JSON.stringify(entries)}`);
    if (local.includes(want) && !local.includes(gone)) { console.log(`${app.computer} local list full: ${local}`); if (name) await shot(name); return; }
    await page.waitForTimeout(8000);
  }
  throw new Error(`local list never showed ${want} without ${gone}: ${await listText(page, "local-network-found-card")}`);
};
