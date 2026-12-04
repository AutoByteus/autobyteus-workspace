export default async ({ main, shot, args }) => {
  const [address, name] = args;
  await main.getByTestId("add-node-address").fill(address);
  await main.getByTestId("add-node-name").fill(name);
  await main.getByTestId("add-node-submit").click();
  await main.waitForFunction((n) => document.body.innerText.includes(`does not control ${n} yet`), name, { timeout: 30000 }).catch(() => null);
  await main.waitForTimeout(1000);
  const notice = await main.evaluate((n) => [...document.querySelectorAll("p")].map((p) => p.innerText).filter((t) => t.includes(`does not control ${n}`)), name);
  const row = main.getByText(`does not control ${name} yet`).first();
  await row.scrollIntoViewIfNeeded().catch(() => {});
  return { notice, file: await shot(main, "API-09-d1-needs-connecting") };
};
