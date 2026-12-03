export default async ({ main, shot }) => {
  const code = main.getByTestId("add-node-code");
  // mask the code in the field for the screenshot (the field keeps its real value afterwards for nothing: it is cleared next)
  await code.evaluate((e) => { e.type = "password"; });
  await main.getByText("must join your private network first").first().scrollIntoViewIfNeeded();
  const refusal = await main.evaluate(() => [...document.querySelectorAll("p, div, span")].map((e) => e.innerText).find((t) => t?.startsWith("This access code is for a node on your private network")) ?? null);
  const disabled = await main.getByTestId("add-node-submit").isDisabled();
  const file = await shot(main, "API-09-d2-tailscale-code-needs-private-network");
  await code.fill(""); await main.getByTestId("add-node-address").fill(""); await main.getByTestId("add-node-name").fill("");
  await code.evaluate((e) => { e.type = "text"; });
  return { refusal, addDisabled: disabled, file };
};
