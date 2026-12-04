const mainOf = async (pages) => { for (const p of pages) { const t = await p.evaluate(() => document.body.innerText); if (!/connect a phone to ab22/.test(t) && !/ab22 d3/.test(t.slice(0, 200))) return p; } return pages[0]; };
export default async ({ pages, shot }) => {
  const page = pages.find((p) => p.url().endsWith("#/settings")) ?? await mainOf(pages);
  await page.bringToFront();
  await page.getByTestId("settings-nav-server-settings").click();
  await page.waitForTimeout(2000);
  const controls = await page.evaluate(() => [...document.querySelectorAll("button, input, textarea, select")].filter((e) => e.offsetParent)
    .map((e) => `${e.tagName} ${e.getAttribute("data-testid") ?? ""} ${e.getAttribute("placeholder") ?? ""} | ${(e.innerText || "").trim().slice(0, 40)}`).filter((s) => !/settings-nav/.test(s)));
  const text = await page.evaluate(() => (document.querySelector("main") ?? document.body).innerText.slice(0, 1500));
  return { url: page.url(), controls, text, file: await shot(page, "server-settings") };
};
