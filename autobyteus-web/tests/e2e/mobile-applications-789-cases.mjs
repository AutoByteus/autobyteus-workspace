// Phone Configure for an application's settings (autobyteus-789 UC-014, REQ-013..REQ-017, AC-013): every setting is the
// phone's one row, with its help text; a choice and a multi-choice open the phone's sheets; a text or number setting opens
// a sheet with a real field; Save shows only after a change, and a refusal shows at the setting. Cases of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-applications-781-cases.mjs` on its stack (the node apps781
// and the phone paired to it at 390×844), after MSP-781-6 (`--cases=MSP-789-1,MSP-789-2` runs only these).
//
// Phone Radar: a test application with Lead Radar 1.2.0's own settings (its `application.json` configurationFields, copied
// below: two long labels, help text, a three-way choice, the nine sites, a number from 1 to 20 and a required key).
//
//   MSP-789-1 AC-013 (REQ-013..REQ-016) Phone Radar (its key set on the computer) open → ⋮ › Configure: every setting a
//                  row; no label of the rows wraps past two lines at 390 px, and none at 360 px is cut; the help text
//                  under "Your name in the disclosure line" and "Tavily API key" as written; no Save before a change;
//                  Draft tone opens the choice sheet with its three choices (Friendly current) and one tap picks and
//                  closes; Sites to search reads "All 9" and opens the check-box sheet: the nine sites, all checked,
//                  "9 of 9 chosen", a tap turns one off and the sheet stays ("7 of 9 chosen"), Done keeps it ("7 of 9");
//                  the name opens a sheet with a focused bordered field, Done shows it in the row; Maximum leads 30:
//                  Save is refused at that setting; 10: Save, the bar goes, and the owner's read holds every change;
//                  the key is its state only ("Saved", a lock). No sideways scroll at 390 or 360 px.
//   MSP-789-2 REQ-017  Another application (Phone Probe): the same rows (its text setting opens the same sheet; its key
//                  the same locked state row), no Save before a change.
export const MOBILE_APPLICATIONS_789_CASE_IDS = ['MSP-789-1', 'MSP-789-2'];

/** Lead Radar 1.2.0's settings (lead-radar `application.json`, configurationFields). */
export const LEAD_RADAR_FIELDS = [
  { key: 'disclosureName', kind: 'text', label: 'Your name in the disclosure line', description: 'Used in each draft\'s disclosure, for example "disclosure: I\'m Ryan and I work on Cal.com". Leave empty to write "disclosure: I work on <product>".', required: false, maxLength: 120 },
  { key: 'draftTone', kind: 'choice', label: 'Draft tone', required: true, default: 'friendly', options: [{ value: 'friendly', label: 'Friendly' }, { value: 'professional', label: 'Professional' }, { value: 'short', label: 'Short' }] },
  { key: 'platforms', kind: 'multiChoice', label: 'Sites to search', required: true,
    default: ['reddit', 'hackernews', 'indiehackers', 'stackoverflow', 'quora', 'x', 'linkedin', 'devto', 'medium'],
    options: [{ value: 'reddit', label: 'Reddit' }, { value: 'hackernews', label: 'Hacker News' }, { value: 'indiehackers', label: 'Indie Hackers' }, { value: 'stackoverflow', label: 'Stack Overflow' }, { value: 'quora', label: 'Quora' }, { value: 'x', label: 'X' }, { value: 'linkedin', label: 'LinkedIn' }, { value: 'devto', label: 'dev.to' }, { value: 'medium', label: 'Medium' }] },
  { key: 'maxLeads', kind: 'number', label: 'Maximum leads per search', required: true, default: 20, min: 1, max: 20, integer: true },
  { key: 'tavilyApiKey', kind: 'secret', label: 'Tavily API key', description: 'Lead Radar reads the product and finds posts and companies through Tavily. Get a free key at tavily.com (1,000 credits a month, about 40 searches). The key stays in AutoByteus\'s vault.', required: true },
];

/**
 * @param ctx the 781 stack: `runCase`, `selected`, `page`, `node`, `importApplications(specs)` (→ `{ app }`), `probeId`
 *   (Phone Probe's application ID), `shot`, `text`, `waitFor`, `assert`, `sleep`, `toApplications`, `waitState`, `layout`,
 *   `setCase`.
 */
export const runMobileApplications789Cases = async (ctx) => {
  const { runCase, selected, page, node, importApplications, probeId, shot, text, waitFor, assert, sleep, toApplications, waitState, layout, setCase } = ctx;
  if (selected && !MOBILE_APPLICATIONS_789_CASE_IDS.some(id => selected.has(id))) return;
  const sel = id => `[data-testid="${id}"]`;
  const row = key => `mobile-application-setting-${key}`;

  /** Opens an application from the list, then ⋮ › Configure. */
  const openConfigure = async (id, name) => {
    await toApplications();
    await page.locator(sel(`mobile-application-row-${id}`)).click();
    await waitFor(`the screen of ${name}`, async () => (await text('mobile-application-title')) === name, 20_000);
    await waitState(`${name} open`, ['open'], 90_000);
    await page.locator(sel('mobile-application-menu-button')).click();
    await page.locator(sel('mobile-application-configure-item')).click();
    await page.locator(sel('mobile-application-configure')).waitFor({ timeout: 30_000 });
    await page.locator(sel('mobile-application-settings')).waitFor({ timeout: 30_000 });
    // The agent rows above the settings load after them: the screen as a person reads it.
    await page.locator('[data-testid^="mobile-application-slot-"]').first().waitFor({ timeout: 30_000 });
    await sleep(300);
  };
  /** Each setting row: its label's lines (by its line height), whether the label or value is cut, help, value, parts. */
  const rows = () => page.evaluate(() => [...document.querySelectorAll('[data-testid="mobile-application-settings"] section[data-testid^="mobile-application-setting-"]')].map((section) => {
    const id = section.getAttribute('data-testid');
    const label = section.querySelector('button span, div > span');
    const style = label ? getComputedStyle(label) : null;
    const lines = label && style ? Math.round(label.getBoundingClientRect().height / parseFloat(style.lineHeight)) : null;
    const value = section.querySelector(`[data-testid="${id}-value"]`);
    return { id, label: label?.textContent?.trim() ?? null, lines, labelCut: label ? label.scrollWidth > label.clientWidth + 1 : null,
      value: value?.textContent?.trim() ?? null, help: section.querySelector(`[data-testid="${id}-help"]`)?.textContent?.trim() ?? null,
      toggle: Boolean(section.querySelector(`[data-testid="${id}-toggle"]`)), switch: Boolean(section.querySelector(`[data-testid="${id}-switch"]`)),
      lock: Boolean(section.querySelector('[aria-label="Changed on your computer"]')), input: Boolean(section.querySelector('input')) };
  }));
  const saveBar = () => page.locator(sel('mobile-application-configure-save-bar')).count();

  await runCase('MSP-789-1', async () => {
    setCase('MSP-789-1');
    const { app } = await importApplications([{ localId: 'phone-radar', name: 'Phone Radar', fields: LEAD_RADAR_FIELDS }]);
    const id = app['phone-radar'];
    assert(Boolean(id), 'Phone Radar imported', { app });
    // The key is set on the computer (keys never change on the phone, DEC-017).
    const keySet = await node.rest('PUT', `/applications/${encodeURIComponent(id)}/configuration`, { changes: [{ key: 'tavilyApiKey', action: 'SET_SECRET', secret: `tvly-msp789-${Date.now().toString(36)}-synthetic` }] });
    assert(keySet.status === 200, 'the owner sets Phone Radar\'s key', { status: keySet.status });
    await openConfigure(id, 'Phone Radar');
    const at390 = await rows();
    const layout390 = await layout();
    const saveBefore = await saveBar();
    await shot('MSP-789-1-configure-390');
    await page.setViewportSize({ width: 360, height: 800 });
    await sleep(500);
    const at360 = await rows();
    const layout360 = await layout();
    await shot('MSP-789-1-configure-360');
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(500);

    // Draft tone: the choice sheet; one tap picks and closes.
    await page.locator(sel(`${row('draftTone')}-toggle`)).click();
    await page.locator(sel(`${row('draftTone')}-sheet`)).waitFor();
    const tone = await page.evaluate(() => [...document.querySelectorAll('[data-testid="mobile-application-setting-draftTone-option"]')].map(el => ({ text: el.textContent.replace(/\s+/g, ' ').trim(), current: el.getAttribute('aria-current') === 'true' })));
    await shot('MSP-789-1-choice-sheet');
    await page.locator(sel(`${row('draftTone')}-option`), { hasText: 'Professional' }).click();
    await page.locator(sel(`${row('draftTone')}-sheet`)).waitFor({ state: 'detached' });
    const toneAfter = await text(`${row('draftTone')}-value`);
    const saveAfterTone = await saveBar();

    // Sites to search: the check-box sheet, all nine; two off; Done keeps them.
    const sitesBefore = await text(`${row('platforms')}-value`);
    await page.locator(sel(`${row('platforms')}-toggle`)).click();
    await page.locator(sel(`${row('platforms')}-sheet`)).waitFor();
    const sites = () => page.evaluate(() => [...document.querySelectorAll('[data-testid="mobile-application-setting-platforms-option"]')].map(el => ({ text: el.textContent.trim(), checked: el.getAttribute('aria-checked') === 'true', visible: el.getBoundingClientRect().height > 0 })));
    const sitesOpen = await sites();
    const countOpen = await text(`${row('platforms')}-count`);
    await shot('MSP-789-1-multi-choice-sheet');
    await page.locator(sel(`${row('platforms')}-option`), { hasText: 'Quora' }).click();
    await page.locator(sel(`${row('platforms')}-option`), { hasText: 'Medium' }).click();
    const sitesAfterTaps = await sites();
    const countAfter = await text(`${row('platforms')}-count`);
    const sheetStayed = await page.locator(sel(`${row('platforms')}-sheet`)).count();
    await shot('MSP-789-1-multi-choice-two-off');
    await page.locator(sel(`${row('platforms')}-done`)).click();
    await page.locator(sel(`${row('platforms')}-sheet`)).waitFor({ state: 'detached' });
    const sitesAfter = await text(`${row('platforms')}-value`);

    // The name: a sheet with a real field, focused; Done shows it in the row.
    const nameBefore = await text(`${row('disclosureName')}-value`);
    await page.locator(sel(`${row('disclosureName')}-toggle`)).click();
    const input = page.locator(sel(`${row('disclosureName')}-input`));
    await input.waitFor();
    await sleep(400);
    const field = await page.evaluate(() => { const el = document.querySelector('[data-testid="mobile-application-setting-disclosureName-input"]'); const s = getComputedStyle(el); return { focused: document.activeElement === el, border: s.borderTopWidth, borderStyle: s.borderTopStyle, height: Math.round(el.getBoundingClientRect().height) }; });
    await input.fill('Ryan');
    await shot('MSP-789-1-text-sheet');
    await page.locator(sel(`${row('disclosureName')}-done`)).click();
    await page.locator(sel(`${row('disclosureName')}-sheet`)).waitFor({ state: 'detached' });
    const nameAfter = await text(`${row('disclosureName')}-value`);

    // Maximum leads: 30 is refused at that setting; 10 saves.
    const openNumber = async (value) => {
      await page.locator(sel(`${row('maxLeads')}-toggle`)).click();
      await page.locator(sel(`${row('maxLeads')}-input`)).fill(value);
      await page.locator(sel(`${row('maxLeads')}-done`)).click();
      await page.locator(sel(`${row('maxLeads')}-sheet`)).waitFor({ state: 'detached' });
    };
    await openNumber('30');
    await page.locator(sel('mobile-application-configure-save')).click();
    await page.locator(sel(`${row('maxLeads')}-error`)).waitFor({ timeout: 20_000 }).catch(() => undefined);
    const refusal = { error: await text(`${row('maxLeads')}-error`), saveBar: await saveBar(), configureOpen: await page.locator(sel('mobile-application-configure')).count() };
    await page.locator(sel(`${row('maxLeads')}-error`)).scrollIntoViewIfNeeded().catch(() => undefined);
    await shot('MSP-789-1-refused-at-the-setting');
    const ownerAfterRefusal = (await node.rest('GET', `/applications/${encodeURIComponent(id)}/configuration`)).body;
    await openNumber('10');
    await page.locator(sel('mobile-application-configure-save')).click();
    await waitFor('the save to finish', async () => (await saveBar()) === 0 || (await page.locator(sel('mobile-application-configure')).count()) === 0, 30_000).catch(() => undefined);
    const afterSave = { saveBar: await saveBar(), configureOpen: await page.locator(sel('mobile-application-configure')).count(), error: await text(`${row('maxLeads')}-error`) };
    await shot('MSP-789-1-saved');
    const owner = (await node.rest('GET', `/applications/${encodeURIComponent(id)}/configuration`)).body;
    const valueOf = (config, key) => config?.fields?.find(entry => entry.field.key === key)?.state?.value ?? null;
    const saved = Object.fromEntries(['disclosureName', 'draftTone', 'platforms', 'maxLeads'].map(key => [key, valueOf(owner, key)]));
    const savedBeforeFix = valueOf(ownerAfterRefusal, 'maxLeads');

    const facts = { at390, at360, layout390, layout360, saveBefore, tone, toneAfter, saveAfterTone, sitesBefore, sitesOpen, countOpen, sitesAfterTaps, countAfter, sheetStayed, sitesAfter,
      nameBefore, field, nameAfter, refusal, savedBeforeFix, afterSave, saved };
    const label = (list, key) => list.find(entry => entry.id === row(key));
    assert(LEAD_RADAR_FIELDS.every(f => label(at390, f.key)), 'AC-013 every setting is a row', facts);
    assert(at390.every(entry => entry.lines !== null && entry.lines <= 2) && at390.every(entry => entry.labelCut === false) && at360.every(entry => entry.labelCut === false),
      'REQ-013 the labels are readable: at most two lines at 390 px, none cut at 360 px', facts);
    assert(label(at390, 'disclosureName').help === LEAD_RADAR_FIELDS[0].description && label(at390, 'tavilyApiKey').help === LEAD_RADAR_FIELDS[4].description,
      'REQ-013 each setting\'s help text under it, as written', facts);
    assert(['disclosureName', 'draftTone', 'platforms', 'maxLeads'].every(key => label(at390, key).toggle && !label(at390, key).input), 'REQ-015 the rows are one style: a row that opens its sheet, no inline field', facts);
    assert(label(at390, 'tavilyApiKey').value === 'Saved' && label(at390, 'tavilyApiKey').lock && !label(at390, 'tavilyApiKey').toggle, 'DEC-017 the key: its state only, with a lock', facts);
    assert(saveBefore === 0, 'REQ-016 no Save before a change (it never looks broken)', facts);
    assert(tone.length === 3 && tone.find(entry => entry.current)?.text === 'Friendly' && toneAfter === 'Professional' && saveAfterTone === 1, 'REQ-014 the choice sheet: three choices, the current one marked; one tap picks and closes; Save shows', facts);
    assert(sitesBefore === 'All 9' && sitesOpen.length === 9 && sitesOpen.every(entry => entry.checked && entry.visible) && countOpen === '9 of 9 chosen',
      'REQ-014 the multi-choice: "All 9", every site shown and checked, "9 of 9 chosen"', facts);
    assert(sitesAfterTaps.filter(entry => entry.checked).length === 7 && countAfter === '7 of 9 chosen' && sheetStayed === 1 && sitesAfter === '7 of 9', 'REQ-014 a tap turns a site off and the sheet stays; Done keeps it ("7 of 9")', facts);
    assert(nameBefore === 'Not set' && field.focused && parseFloat(field.border) >= 1 && field.borderStyle === 'solid' && field.height >= 44 && nameAfter === 'Ryan', 'REQ-015 a text setting opens a real field (bordered, focused); Done shows it in the row', facts);
    assert(Boolean(refusal.error) && refusal.saveBar === 1 && refusal.configureOpen === 1, 'AC-013 Save refused: the reason at the setting, the bar stays', facts);
    assert(afterSave.saveBar === 0 && !afterSave.error, 'REQ-016 after Save the bar goes', facts);
    assert(layout390.scrollWidth <= layout390.clientWidth && layout360.scrollWidth <= layout360.clientWidth, 'no sideways scroll at 390 or 360 px', facts);
    assert(saved.draftTone === 'professional' && saved.disclosureName === 'Ryan' && saved.maxLeads === 10
      && JSON.stringify(saved.platforms) === JSON.stringify(['reddit', 'hackernews', 'indiehackers', 'stackoverflow', 'x', 'linkedin', 'devto']) && savedBeforeFix !== 30,
      'the owner reads every change the phone saved (and the refused 30 was not saved)', facts);
    return facts;
  });

  await runCase('MSP-789-2', async () => {
    setCase('MSP-789-2');
    await openConfigure(probeId, 'Phone Probe');
    const all = await rows();
    const saveBefore = await saveBar();
    await page.locator(sel(`${row('greeting')}-toggle`)).click();
    await page.locator(sel(`${row('greeting')}-input`)).waitFor();
    const sheet = { input: await page.locator(sel(`${row('greeting')}-input`)).count(), done: await page.locator(sel(`${row('greeting')}-done`)).count() };
    await shot('MSP-789-2-another-app');
    await page.keyboard.press('Escape');
    await sleep(400);
    await toApplications();
    const facts = { all, saveBefore, sheet };
    const greeting = all.find(entry => entry.id === row('greeting'));
    const key = all.find(entry => entry.id === row('apiKey'));
    assert(greeting?.toggle && !greeting.input && sheet.input === 1 && sheet.done === 1, 'REQ-017 another application\'s text setting: the same row and sheet', facts);
    assert(key?.lock && !key.toggle && saveBefore === 0, 'REQ-017 its key: the same locked state row; no Save before a change', facts);
    return facts;
  });
};
