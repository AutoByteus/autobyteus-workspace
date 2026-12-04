export default async ({ pages, shot, args }) => {
  const page = pages.find((p) => p.url().endsWith("#/chat")) ?? pages[0];
  await page.bringToFront();
  await page.locator('button[aria-label^="Model:"]').first().click();
  await page.waitForTimeout(2500);
  const popup = await page.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"], [role="listbox"], [role="menu"], .absolute, .fixed')].filter((e) => e.offsetParent && /Codex|Claude|Grok|AutoByteus/.test(e.innerText)).pop();
    return d ? { text: d.innerText.slice(0, 2500), buttons: [...d.querySelectorAll("button, [role=option], [role=tab], li")].map((b) => (b.getAttribute("data-testid") ?? "") + " | " + b.innerText.trim().slice(0, 40)).slice(0, 60) } : null; });
  return { popup, file: await shot(page, "model-picker") };
};
