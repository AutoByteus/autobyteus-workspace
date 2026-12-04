export default async ({ pages, shot, args }) => {
  const [index, tab, label] = args;
  const page = pages[Number(index)];
  await page.bringToFront();
  const panelSel = '[id="node-manager-panel-phoneSetup"]';
  const node = await page.evaluate(() => /connect a phone to (.+?)\./.exec(document.body.innerText)?.[1] ?? null);
  await page.getByRole("tab", { name: tab, exact: false }).first().click().catch(async () => { await page.getByText(tab, { exact: true }).first().click(); });
  await page.waitForTimeout(2500);
  const panel = await page.evaluate((sel) => (document.querySelector(sel) ?? document.body).innerText.slice(0, 2000), panelSel);
  return { node, tab, panel, file: await shot(page, label) };
};
