export default async ({ pages, main, shot, args }) => {
  const [which, label] = args; // which: "node" (the other window) or "main"
  const page = pages[Number(which)];
  await page.bringToFront();
  await page.getByText("Nodes", { exact: true }).first().click();
  await page.waitForTimeout(1000);
  await page.getByTestId("node-manager-tab-phoneSetup").click();
  await page.waitForFunction(() => /Tailscale/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => null);
  await page.waitForTimeout(4000);
  const title = await page.title();
  const windowNode = await page.evaluate(() => document.body.innerText.split("\n").slice(0, 3).join(" | "));
  const panel = await page.evaluate(() => (document.querySelector('[id="node-manager-panel-phoneSetup"]') ?? document.querySelector("main") ?? document.body).innerText.slice(0, 3000));
  const tailscale = await page.evaluate(() => [...document.querySelectorAll("*")].filter((e) => e.children.length === 0)
    .map((e) => e.textContent.trim()).filter((t) => /Tailscale/.test(t)).slice(0, 12));
  return { url: page.url(), title, windowNode, tailscale, panel, file: await shot(page, label) };
};
