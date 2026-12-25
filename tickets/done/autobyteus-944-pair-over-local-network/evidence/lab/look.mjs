export default async ({ page, args, shot }) => {
  await page.setViewportSize({ width: 1440, height: 1000 }).catch(() => undefined);
  console.log("url", page.url().split("#")[1]);
  const links = await page.locator("a[href], nav button").evaluateAll((els) => els.slice(0, 40).map((e) => `${e.tagName} ${e.getAttribute("href") ?? ""} ${e.textContent.trim().slice(0, 30)} ${e.getAttribute("data-testid") ?? ""}`));
  console.log(links.join("\n"));
  if (args[0]) await shot(args[0]);
};
