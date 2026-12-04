export default async ({ pages, shot }) => {
  const page = pages.find((p) => p.url().includes("#/chat") || p.url().includes("#/workspace")) ?? pages[0];
  await page.bringToFront();
  await page.getByText("Show Details", { exact: true }).last().click();
  await page.waitForTimeout(1200);
  const t = await page.evaluate(() => (document.querySelector("main") ?? document.body).innerText);
  const at = t.lastIndexOf("An Error Occurred");
  return { segment: t.slice(at, at + 1200).replace(/cf-ray: [^,\s]+/g, "cf-ray: <redacted>"), file: await shot(page, "API-15-codex-error-details") };
};
