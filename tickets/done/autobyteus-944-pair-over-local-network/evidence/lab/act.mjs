// One step of a journey in one window. args: <step> [name] [shot.png]
import { gql, rest, goNodes, listText, peers, until } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  const [step, name, file] = args;
  const me = app.computer;
  const click = (testid) => page.getByTestId(testid).click();
  const seen = async (testid) => (await page.getByTestId(testid).count()) > 0;
  const state = async (label) => {
    console.log(`${me} ${label}: peers=${JSON.stringify(await peers(page))}`);
    console.log(`${me} ${label}: localAllowed=${(await rest(page, "/rest/remote-access/network")).body.network.localNetwork?.allowed}`);
  };
  if (step === "nodes") { await goNodes(page); await page.waitForTimeout(6000); }
  else if (step === "state") await state(name ?? "state");
  else if (step === "click") { await click(name); await page.waitForTimeout(2500); }
  else if (step === "wait") await until(name, () => seen(name), 45_000);
  else if (step === "gone") await until(`gone ${name}`, async () => !(await seen(name)), 45_000);
  else if (step === "lists") for (const id of ["private-network-found-card", "local-network-found-card", "node-list-card", "paired-list-card", "private-network-requests"]) console.log(`${me} ${id}: ${await listText(page, id)}`);
  else if (step === "text") console.log(`${me} ${name}: ${await listText(page, name)}`);
  else if (step === "shot") {}
  else throw new Error(`unknown step ${step}`);
  if (file) await shot(file);
};
