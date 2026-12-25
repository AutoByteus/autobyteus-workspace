import { gql, rest, goNodes, listText } from "./lib.mjs";
export default async ({ page, app, shot }) => {
  await page.setViewportSize({ width: 1440, height: 1000 }).catch(() => undefined);
  console.log(app.computer, "installed:", JSON.stringify((await gql(page, 'mutation{ installExtension(id: "pn-standin"){ id state } }')).installExtension));
  console.log(app.computer, "network:", JSON.stringify((await rest(page, "/rest/remote-access/network")).body.network));
  console.log(app.computer, "visibility:", JSON.stringify((await gql(page, "query{ nodeVisibility{ privateNetwork localNetwork } }")).nodeVisibility));
  await goNodes(page);
  console.log(app.computer, "this node:", await listText(page, "this-node-card"));
  await shot(`setup-${app.computer}.png`);
};
