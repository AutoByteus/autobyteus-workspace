// AC-011, second half: the builder's agent is found as before in Agents, in New chat and by @. Nothing is sent.
//   node page-found.mjs <start.json> <checkout> <shots dir> <agent name>
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots, agentName] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { page, check, by, shot, menu } = app;

await app.size(1440, 900);
await menu("Agents");
await page.getByPlaceholder("Search agents by name or description...").fill(agentName);
await sleep(700);
check("Agents lists it", (await page.getByText(agentName, { exact: true }).count()) > 0);
await shot("ac-011-found-in-agents");

await menu("Chat");
const field = by("chat-message-input");
await field.waitFor();
await field.fill("");
await field.pressSequentially("@", { delay: 30 }); // A space would end the mention: the whole list is read.
const suggestions = by("run-mention-menu");
await suggestions.waitFor({ timeout: 10_000 });
const offered = (await suggestions.innerText()).replace(/\s+/g, " ");
check("@ in New chat offers it", offered.includes(agentName), offered.slice(0, 300));
await shot("ac-011-found-by-mention");
await field.fill("");
await app.done();
