const R = "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES", T = "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS";
export default async ({ pages, shot }) => {
  const page = pages.find((p) => p.url().endsWith("#/settings"));
  await page.bringToFront();
  const out = [];
  const toasts = async () => page.evaluate(() => [...document.querySelectorAll('[role="alert"], [class*="notification"], [class*="toast"], .text-red-600')]
    .filter((e) => e.offsetParent).map((e) => e.innerText.trim()).filter(Boolean));
  const reopen = async () => { await page.getByTestId("settings-nav-display").click(); await page.waitForTimeout(800);
    await page.getByTestId("settings-nav-server-settings").click(); await page.waitForTimeout(1200);
    await page.getByText("Advanced", { exact: true }).first().click(); await page.waitForTimeout(1500); };
  const row = async (key) => page.evaluate((k) => { const v = document.querySelector(`[data-testid="server-setting-value-${k}"]`);
    const d = document.querySelector(`[data-testid="server-setting-description-${k}"]`); return v ? { value: v.value, description: d?.innerText ?? null } : null; }, key);
  const add = async (key, value, label) => {
    await page.getByPlaceholder("Enter new setting key").fill(key);
    await page.getByPlaceholder("Enter value").last().fill(value);
    await page.getByRole("button", { name: "Save", exact: true }).last().click();
    await page.waitForTimeout(2000);
    const shown = await toasts();
    const file = await shot(page, label);
    await reopen();
    out.push({ step: `add ${key} = ${JSON.stringify(value)}`, shown, savedRow: await row(key), file });
  };
  const edit = async (key, value, label) => {
    await page.getByTestId(`server-setting-value-${key}`).fill(value);
    await page.getByTestId(`server-setting-save-${key}`).click();
    await page.waitForTimeout(2000);
    const shown = await toasts();
    const file = await shot(page, label);
    await reopen();
    out.push({ step: `edit ${key} = ${JSON.stringify(value)}`, shown, savedRow: await row(key), file });
  };
  await add(R, " codex_app_server , claude_agent_sdk ", "API-16-a1-runtimes-saved");
  await add(T, "TRUE", "API-16-a1-tokens-saved");
  await edit(R, "codex_app_server,codex", "API-16-a1-runtimes-unknown-refused");
  await edit(T, "yes", "API-16-a1-tokens-yes-refused");
  await add("CUSTOM_ACCESS_TOKEN", "abc", "API-16-a2-custom-access-token-refused");
  const keys = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="server-setting-value-"]')].map((e) => e.getAttribute("data-testid").replace("server-setting-value-", "")));
  out.push({ step: "final listed keys", keys, file: await shot(page, "API-16-final-list") });
  return out;
};
