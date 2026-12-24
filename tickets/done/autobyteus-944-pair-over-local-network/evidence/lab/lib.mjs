// autobyteus-944 lab: helpers for the journey steps. Each app's own node is http://127.0.0.1:29695 in its namespace;
// calls made in the window get the desktop's owner credential from the app's main process, as the app's own do.
export const NODE = "http://127.0.0.1:29695";
export const gql = async (page, query) => {
  const body = await page.evaluate(async ([url, q]) => (await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: q }) })).json(), [`${NODE}/graphql`, query]);
  if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
  return body.data;
};
export const rest = (page, path) => page.evaluate(async (url) => { const r = await fetch(url); return { status: r.status, body: await r.json().catch(() => null) }; }, `${NODE}${path}`);
export const goNodes = async (page) => {
  await page.getByRole("button", { name: /^\s*(Nodes|节点)\s*$/ }).first().click();
  await page.getByTestId("node-manager-panel-manage").waitFor({ timeout: 30_000 });
};
/** The node's peer records, without anything secret. */
export const peers = async (page) => (await gql(page, "query{ peerNodes{ nodeId name address machine account relation paired } }")).peerNodes;
export const listText = async (page, testid) => (await page.getByTestId(testid).count())
  ? (await page.getByTestId(testid).first().innerText()).replace(/\s*\n+\s*/g, " | ") : "(absent)";
/** The two Found lists, as shown. */
export const found = async (page) => ({ private: await listText(page, "private-network-found-card"), local: await listText(page, "local-network-found-card") });
export const until = async (what, check, ms = 30_000) => {
  const end = Date.now() + ms;
  for (;;) { const value = await check().catch(() => null); if (value) return value; if (Date.now() > end) throw new Error(`timed out: ${what}`); await new Promise((r) => setTimeout(r, 250)); }
};
