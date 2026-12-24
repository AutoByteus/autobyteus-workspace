// A's owner opens Nodes: when do the Found lists show which computer, and with which address.
import { goNodes, listText, gql } from "./lib.mjs";
export default async ({ page, args, shot }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(1000);
  const t0 = Date.now();
  await goNodes(page);
  const first = {};
  while (Date.now() - t0 < 9000) {
    for (const [list, name] of [["private-network", "computer-b"], ["private-network", "computer-c"], ["private-network", "computer-d"], ["local-network", "computer-b"], ["local-network", "computer-c"], ["local-network", "computer-d"]]) {
      const key = `${list}:${name}`;
      if (!(key in first) && await page.getByTestId(`${list}-found-${name}`).count()) first[key] = Date.now() - t0;
    }
    await page.waitForTimeout(50);
  }
  console.log("first shown (ms after opening):", JSON.stringify(first));
  console.log("PRIVATE:", await listText(page, "private-network-found-card"));
  console.log("LOCAL:", await listText(page, "local-network-found-card"));
  for (const list of ["private-network", "local-network"]) for (const name of ["computer-b", "computer-c", "computer-d"]) {
    if (!(await page.getByTestId(`${list}-found-${name}`).count())) continue;
    const buttons = [];
    for (const kind of ["pair", "control"]) if (await page.getByTestId(`${list}-${kind}-${name}`).count()) buttons.push(kind);
    console.log(`${list} row ${name}: ${await listText(page, `${list}-found-${name}`)}  [buttons: ${buttons.join(",")}]`);
  }
  console.log("queries:", JSON.stringify(await gql(page, "query{ foundOnPrivateNetwork{ state nodes{ name address mine } } foundOnLocalNetwork{ name address } }")));
  await shot(args[0]);
};
