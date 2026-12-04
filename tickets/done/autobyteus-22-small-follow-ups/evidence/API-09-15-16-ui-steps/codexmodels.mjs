export default async ({ pages, shot }) => {
  const page = pages.find((p) => p.url().endsWith("#/chat")) ?? pages[0];
  await page.bringToFront();
  if (!(await page.getByText("Runtimes", { exact: true }).count())) { await page.locator('button[aria-label^="Model:"]').first().click(); await page.waitForTimeout(1500); }
  await page.getByText("Codex App Server", { exact: true }).first().click();
  await page.waitForTimeout(6000);
  const text = await page.evaluate(() => { const d = [...document.querySelectorAll("div")].filter((e) => e.offsetParent && /Runtimes/.test(e.innerText) && /Codex App Server/.test(e.innerText)).sort((a, b) => a.innerText.length - b.innerText.length)[0]; return d?.innerText.slice(0, 2500) ?? null; });
  return { text, file: await shot(page, "codex-models") };
};
