export default async ({ pages, shot }) => {
  const page = pages.find((p) => p.url().endsWith("#/settings"));
  await page.bringToFront();
  await page.getByText("Advanced", { exact: true }).first().click();
  await page.waitForTimeout(1500);
  const controls = await page.evaluate(() => [...document.querySelectorAll("button, input, textarea")].filter((e) => e.offsetParent)
    .map((e) => `${e.tagName} ${e.getAttribute("data-testid") ?? ""} ${e.getAttribute("placeholder") ?? ""} | ${(e.innerText || e.value || "").trim().slice(0, 40)}`).filter((s) => !/settings-nav|quick-|featured|compaction|update-|auto-update|media|codex-full|claude-runtime|live-response|show-internal|applications-feature/.test(s)));
  const keys = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="server-setting-value-"]')].map((e) => e.getAttribute("data-testid").replace("server-setting-value-", "")));
  return { controls, keys, file: await shot(page, "server-settings-advanced") };
};
