export default async ({ pages, shot, args }) => {
  const page = pages.find((p) => p.url().includes("#/")) && (await (async () => { for (const p of pages) { const t = await p.evaluate(() => document.body.innerText); if (!/connect a phone to ab22/.test(t)) return p; } return pages[0]; })());
  await page.bringToFront();
  await page.getByText("Settings", { exact: true }).last().click();
  await page.waitForTimeout(1500);
  const nav = await page.evaluate(() => [...document.querySelectorAll("button, a")].filter((e) => e.offsetParent).map((e) => `${e.getAttribute("data-testid") ?? ""} | ${e.innerText.trim().slice(0, 40)}`));
  return { url: page.url(), nav, file: await shot(page, "settings") };
};
