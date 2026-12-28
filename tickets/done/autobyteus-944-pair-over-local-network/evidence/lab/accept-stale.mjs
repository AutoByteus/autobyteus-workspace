// B's owner presses Accept on a request that is still on his open page.
import { listText, peers } from "./lib.mjs";
export default async ({ page, shot }) => {
  await page.getByTestId("private-network-accept-computer-a").click();
  await page.waitForTimeout(8000);
  console.log("b requests card after Accept:", await listText(page, "private-network-requests"));
  console.log("b peers:", JSON.stringify(await peers(page)));
  await shot("J-03-b-accept-after-cancel.png");
};
