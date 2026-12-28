export default async ({ page }) => {
  await page.getByTestId("private-network-reject-computer-a").click();
  await page.waitForTimeout(2000);
  console.log("b rejected; request card left:", await page.getByTestId("private-network-reject-computer-a").count());
};
