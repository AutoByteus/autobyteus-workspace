// Explore: go to a hash route and list visible data-testid elements with their text (first 80 chars).
export default async ({ page, args }) => {
  const route = args[0] ?? '#/applications';
  await page.evaluate((r) => { location.hash = r; }, route);
  await page.waitForTimeout(1500);
  return await page.evaluate(() => [...document.querySelectorAll('[data-testid],[data-test]')]
    .filter((e) => e.checkVisibility?.() ?? true)
    .map((e) => `${e.getAttribute('data-testid') ?? e.getAttribute('data-test')}: ${(e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)}`)
    .slice(0, 120));
};
