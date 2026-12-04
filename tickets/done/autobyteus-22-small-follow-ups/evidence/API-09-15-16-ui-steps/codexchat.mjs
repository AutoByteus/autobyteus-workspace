const SHARED = "Codex isn't signed in on the node this agent runs on. Sign in to Codex in Settings → Agent Runtimes for that node.";
export default async ({ pages, shot, args }) => {
  const page = pages.find((p) => p.url().includes("#/chat") || p.url().includes("#/workspace")) ?? pages[0];
  await page.bringToFront();
  const count = (t, s) => t.split(s).length - 1;
  const conv = async () => page.evaluate(() => (document.querySelector("main") ?? document.body).innerText);
  const out = { steps: [] };
  if (args[0] === "pick") {
    await page.getByText("GPT-6.1 Terra", { exact: false }).first().click();
    await page.waitForTimeout(1500);
    out.model = await page.locator('button[aria-label^="Model:"]').first().getAttribute("aria-label");
  }
  for (const [i, message] of [["1", "Say hi."], ["2", "Say hi again."]]) {
    const box = page.getByPlaceholder("Ask anything", { exact: false }).first();
    const t0 = Date.now();
    await box.fill(message);
    await page.getByRole("button", { name: "Send message" }).click();
    let firstSeenMs = null;
    for (let k = 0; k < 60; k++) { await page.waitForTimeout(500); const t = await conv(); if (count(t, SHARED) >= Number(i)) { firstSeenMs = Date.now() - t0; break; } }
    await page.waitForTimeout(25000); // quiet window: anything else for this turn would arrive here
    const t = await conv();
    out.steps.push({ message, firstSeenMs, sharedTextCount: count(t, SHARED), reconnecting: count(t, "Reconnecting"), errorOccurred: count(t, "An Error Occurred"),
      unauthorized401: count(t, "401"), authUrl: /https:\/\/(auth|chatgpt)\.openai\.com/.test(t), composerEnabled: await box.isEnabled(), file: await shot(page, `API-15-codex-turn-${i}`) });
  }
  out.conversation = (await conv()).slice(0, 4000);
  return out;
};
