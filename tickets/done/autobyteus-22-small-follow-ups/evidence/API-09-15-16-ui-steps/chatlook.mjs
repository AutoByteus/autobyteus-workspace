export default async ({ pages, shot }) => {
  const page = pages.find((p) => p.url().endsWith("#/settings")) ?? pages[0];
  await page.bringToFront();
  if (page.url().includes("#/settings")) { await page.getByTestId("settings-nav-back").click(); await page.waitForTimeout(1200); }
  await page.getByText("Chat", { exact: true }).first().click(); await page.waitForTimeout(1500);
  const controls = await page.evaluate(() => [...document.querySelectorAll("button, input, textarea, select, [role=combobox]")].filter((e) => e.offsetParent)
    .map((e) => `${e.tagName} ${e.getAttribute("data-testid") ?? ""} ${e.getAttribute("aria-label") ?? ""} ${e.getAttribute("placeholder") ?? ""} | ${(e.innerText || e.value || "").trim().slice(0, 40)}`));
  return { url: page.url(), controls, file: await shot(page, "chat") };
};
