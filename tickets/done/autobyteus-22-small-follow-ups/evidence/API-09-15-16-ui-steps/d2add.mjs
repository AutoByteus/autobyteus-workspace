import fs from "node:fs";
export default async ({ main, shot, args }) => {
  const [codeFile, name] = args;
  const code = fs.readFileSync(codeFile, "utf8").trim();
  await main.getByTestId("add-node-code").fill(code);
  await main.getByTestId("add-node-code").evaluate((e) => { e.type = "password"; });
  await main.waitForTimeout(800);
  const filledAddress = await main.getByTestId("add-node-address").inputValue();
  await main.getByTestId("add-node-name").fill(name);
  await main.getByTestId("add-node-submit").click();
  await main.waitForFunction((n) => [...document.querySelectorAll("*")].some((e) => e.children.length === 0 && e.textContent?.trim() === n), name, { timeout: 30000 }).catch(() => null);
  await main.waitForTimeout(3000);
  const rows = await main.evaluate(() => document.body.innerText.split("Controlled nodes")[1]?.split("Paired nodes")[0]?.slice(0, 2500));
  return { filledAddress, rows, file: await shot(main, args[2] ?? "API-09-d2-added") };
};
