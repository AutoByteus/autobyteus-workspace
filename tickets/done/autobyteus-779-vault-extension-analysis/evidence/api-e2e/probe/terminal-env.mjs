// API-05 J7: open the Terminal tab and run a command that writes only variable NAMES and counts to a file.
export default async (page, [outFile, shot]) => {
  await page.locator('button', { hasText: /^\s*Terminal\s*$/ }).first().click();
  const term = page.locator('.xterm-helper-textarea').first();
  await term.waitFor({ state: 'attached', timeout: 30000 });
  await page.waitForTimeout(2500);
  await term.focus();
  const cmd = `{ echo "shell_pid=$$"; echo "edit_setting_count=$(env | grep -c '^AUTOBYTEUS_EDIT_TEST_VAULT=')"; echo "autobyteus_names:"; env | grep -oE '^AUTOBYTEUS_[A-Z_]+' | sort; } > ${outFile}`;
  await page.keyboard.type(cmd, { delay: 2 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2500);
  if (shot) await page.screenshot({ path: shot });
  return { typed: true };
};
