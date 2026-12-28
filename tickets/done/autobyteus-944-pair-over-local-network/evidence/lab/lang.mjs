export default async ({ page, args }) => {
  await page.evaluate((mode) => window.localStorage.setItem("autobyteus.localization.preference-mode", mode), args[0]);
  await page.reload(); await page.waitForTimeout(4000);
  console.log("language", args[0]);
};
