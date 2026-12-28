export default async ({ page }) => {
  const prompt = page.getByTestId("local-allow-prompt");
  if (await prompt.count()) await prompt.getByRole("button", { name: /^(Cancel|取消)$/ }).click();
  await page.waitForTimeout(2000);
  console.log("prompt after Cancel:", await prompt.count(), "waiting rows:", await page.getByTestId("local-network-cancel-computer-b").count());
};
