// What B's rows on A's page say right now, with their buttons.
import { listText } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  for (const list of ["private-network", "local-network"]) {
    const buttons = [];
    for (const kind of ["pair", "control", "cancel", "pair-again", "declined"]) if (await page.getByTestId(`${list}-${kind}-computer-b`).count()) buttons.push(kind);
    console.log(`${app.computer} ${list} row computer-b: ${await listText(page, `${list}-found-computer-b`)}  [${buttons.join(",")}]`);
  }
  if (args[0]) await shot(args[0]);
};
