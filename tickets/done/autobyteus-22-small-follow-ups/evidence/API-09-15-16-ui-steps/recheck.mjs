export default async ({ pages, shot, args }) => {
  const [index, tab, label] = args;
  const page = pages[Number(index)];
  await page.bringToFront();
  const node = await page.evaluate(() => /connect a phone to (.+?)\./.exec(document.body.innerText)?.[1] ?? null);
  // leave and reopen the tab, as a user does, so the facts are read again
  await page.getByTestId("node-manager-tab-manage").click(); await page.waitForTimeout(800);
  await page.getByTestId("node-manager-tab-phoneSetup").click(); await page.waitForTimeout(4000);
  await page.getByRole("tab", { name: tab }).first().click().catch(async () => { await page.getByText(tab, { exact: true }).first().click(); });
  await page.waitForTimeout(1500);
  const again = page.getByText("Check again", { exact: true });
  if (await again.count()) { await again.first().click(); await page.waitForTimeout(5000); }
  const panel = await page.evaluate(() => (document.querySelector('[id="node-manager-panel-phoneSetup"]') ?? document.body).innerText.slice(0, 1400));
  return { node, tab, panel, file: await shot(page, label) };
};
