export default async ({ browser, main, shot, args }) => {
  const [name] = args;
  const info = await main.evaluate((n) => {
    const label = [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === `Click to rename: ${n}`);
    let row = label; for (let i = 0; i < 8 && row; i++) { row = row.parentElement; if (row && row.querySelectorAll("button").length > 2) break; }
    return [...(row?.querySelectorAll("button, a") ?? [])].map((b) => ({ testid: b.getAttribute("data-testid"), title: b.getAttribute("title"), aria: b.getAttribute("aria-label"), text: b.innerText.trim().slice(0, 30) }));
  }, name);
  const open = info.find((b) => /open/i.test(`${b.title} ${b.aria} ${b.testid}`));
  if (!open || args[1] !== "click") return { info };
  const before = browser.contexts().flatMap((c) => c.pages()).length;
  await main.locator(open.testid ? `[data-testid="${open.testid}"]` : `[aria-label="${open.aria}"]`).first().click();
  for (let i = 0; i < 40 && browser.contexts().flatMap((c) => c.pages()).length <= before; i++) await main.waitForTimeout(500);
  const pages = browser.contexts().flatMap((c) => c.pages());
  return { clicked: open, pages: pages.map((p) => p.url()) };
};
