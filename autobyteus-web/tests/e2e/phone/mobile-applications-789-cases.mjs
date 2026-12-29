// Phone Configure for an application's settings (autobyteus-789 UC-014, REQ-013..REQ-017, AC-013): every setting is the
// phone's one row, with its help text; a choice and a multi-choice open the phone's sheets; a text or number setting opens
// a sheet with a real field; Save shows only after a change, and a refusal shows at the setting. Cases of
// `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-applications-781-cases.mjs` on its stack (the node apps781
// and the phone paired to it at 390×844), after MSP-781-6 (`--cases=MSP-789-1,MSP-789-2,MSP-86-1` runs only these).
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
//   MSP-86-1 autobyteus-86 (AC-004, AC-005) Configure says which conversations its agent settings reach: the sentence once,
//                  above the first agent or team, untouched, after an agent's change (Save, no note about new work), after a
//                  setting's change (the note by Save), after Save and at 360 px; below the notice of an application that
//                  cannot run; and in Simplified Chinese.
import fs from 'node:fs/promises';
import path from 'node:path';

export const MOBILE_APPLICATIONS_789_CASE_IDS = ['MSP-789-1', 'MSP-789-2', 'MSP-86-1'];

// REQ-005 of autobyteus-98 as approved; it replaced autobyteus-86's sentence.
const NEW_CONVERSATIONS_SENTENCE = 'New conversations start with the runtime, model and folder set here. When you save another runtime or model, the conversations you already have switch to it and continue; an agent that is working is stopped and goes on with the new one. A model you pick in a chat is saved here too. Existing conversations keep their folder.';
const NEW_CONVERSATIONS_SENTENCE_ZH = '新对话使用此处设置的运行时、模型和文件夹。保存其他运行时或模型后，已有的对话会切换过去并继续；正在工作的智能体会先停止，然后用新的设置继续工作。在聊天中选择的模型也会保存到这里。已有的对话保留各自的文件夹。';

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
 *   `setCase`, `outputDir`, `makeSavedTeamChoiceUnreadable({ node, applicationId, localId })`.
 */
export const runMobileApplications789Cases = async (ctx) => {
  const { runCase, selected, page, node, makeSavedTeamChoiceUnreadable, importApplications, probeId, shot, text, waitFor, assert, sleep, toApplications, waitState, layout, setCase, outputDir } = ctx;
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

  /** The sentence about new and existing conversations, and what is around it, as the phone draws Configure. */
  const sentenceFacts = (on) => on.evaluate(() => {
    const root = document.querySelector('[data-testid="mobile-application-configure"]');
    const scroll = root?.querySelector('[data-testid="mobile-application-configure-scroll"]');
    const notes = [...(root?.querySelectorAll('[data-testid="mobile-application-new-conversations-note"]') ?? [])];
    const note = notes[0];
    const slot = root?.querySelector('section[data-testid^="mobile-application-slot-"]');
    const notice = root?.querySelector('[data-testid="mobile-application-readiness-notice"]');
    const follows = (first, second) => Boolean(first && second && (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING));
    return {
      count: notes.length, text: note?.textContent?.replace(/\s+/g, ' ').trim() ?? null, visible: Boolean(note?.checkVisibility()),
      top: note && scroll ? Math.round(note.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop) : null,
      aboveFirstSlot: follows(note, slot), notice: Boolean(notice), belowNotice: follows(notice, note),
      newWorkNotes: [...(root?.querySelectorAll('[data-testid="mobile-application-configure-running-note"]') ?? [])].map(el => el.textContent.trim()),
      saveBar: Boolean(root?.querySelector('[data-testid="mobile-application-configure-save-bar"]')),
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  const shownOnce = (facts, expected) => facts.count === 1 && facts.text === expected && facts.visible && facts.aboveFirstSlot && facts.sideways <= 0;

  await runCase('MSP-86-1', async () => {
    setCase('MSP-86-1');
    const name = 'Phone Sentence';
    const { app } = await importApplications([
      { localId: 'phone-sentence', name, fields: [{ key: 'greeting', label: 'Greeting', kind: 'text', default: 'hello', maxLength: 40 }] },
      // Its saved choice can't be read, so it cannot run and Configure shows the notice.
      { localId: 'phone-sentence-blocked', name: 'Phone Sentence Blocked', fields: [], model: 'gemini-retired-86' },
    ]);
    const id = app['phone-sentence'];
    const blockedId = app['phone-sentence-blocked'];
    assert(Boolean(id) && Boolean(blockedId), 'the two test applications imported', { app });
    await makeSavedTeamChoiceUnreadable({ node, applicationId: blockedId, localId: 'phone-sentence-blocked' });
    // A list the phone already shows does not hold them yet (MSP-789-2 ends on it): leave it, so it is read again.
    await toApplications();
    await page.locator(`${sel('mobile-applications')} ${sel('mobile-screen-back')}`).click();
    await page.locator(sel('mobile-applications')).waitFor({ state: 'detached', timeout: 10_000 });

    await openConfigure(id, name);
    const untouched = await sentenceFacts(page);
    await shot('MSP-86-1-untouched');

    // An agent setting changes while the application runs: the team's folder, opened by its path.
    const folder = path.join(path.dirname(node.dataDir), 'sentence-folder');
    await fs.mkdir(folder, { recursive: true });
    await page.locator(sel('mobile-application-folder-probeTeam-toggle')).click();
    await page.locator(sel('mobile-application-folder-path-probeTeam')).fill(folder);
    await page.locator(sel('mobile-application-folder-open-probeTeam')).click();
    await waitFor('the folder on its row', async () => (await text('mobile-application-folder-probeTeam-value')) === 'sentence-folder', 30_000);
    if (await page.locator(sel('mobile-application-folder-probeTeam-sheet')).count()) await page.keyboard.press('Escape');
    await page.locator(sel('mobile-application-folder-probeTeam-sheet')).waitFor({ state: 'detached', timeout: 10_000 });
    await page.locator(sel('mobile-application-configure-save-bar')).waitFor({ timeout: 10_000 });
    await sleep(400);
    const agentChanged = await sentenceFacts(page);
    await shot('MSP-86-1-agent-changed');

    // A setting of the application's own changes too: the note is for that.
    await page.locator(sel('mobile-application-setting-greeting-toggle')).click();
    await page.locator(sel('mobile-application-setting-greeting-input')).fill('hi');
    await page.locator(sel('mobile-application-setting-greeting-done')).click();
    await page.locator(sel('mobile-application-setting-greeting-sheet')).waitFor({ state: 'detached', timeout: 10_000 });
    await sleep(400);
    const settingChanged = await sentenceFacts(page);
    await shot('MSP-86-1-setting-changed');

    await page.locator(sel('mobile-application-configure-save')).click();
    await waitFor('the save to finish', async () => (await saveBar()) === 0 || (await page.locator(sel('mobile-application-configure')).count()) === 0, 30_000);
    await openConfigure(id, name);
    const afterSave = await sentenceFacts(page);
    const savedFolder = await text('mobile-application-folder-probeTeam-value');
    await shot('MSP-86-1-after-save');

    await page.setViewportSize({ width: 360, height: 844 });
    await sleep(500);
    const at360 = await sentenceFacts(page);
    await shot('MSP-86-1-360');
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(300);

    // An application that cannot run: the notice, then the sentence, then the agents.
    await toApplications();
    await page.locator(sel(`mobile-application-row-${blockedId}`)).click();
    await page.locator(sel('mobile-application-state-configure')).click({ timeout: 60_000 });
    await page.locator(sel('mobile-application-readiness-notice')).waitFor({ timeout: 60_000 });
    await page.locator('section[data-testid^="mobile-application-slot-"]').first().waitFor({ timeout: 30_000 });
    const blocked = await sentenceFacts(page);
    await shot('MSP-86-1-cannot-run');
    await toApplications();

    // The same Configure on a phone set to Simplified Chinese: the same paired phone, its app's language chosen.
    const chinese = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
      locale: 'zh-CN', timezoneId: 'UTC', storageState: await page.context().storageState() });
    let zh;
    try {
      await chinese.addInitScript(() => { if (window === window.top) localStorage.setItem('autobyteus.localization.preference-mode', 'zh-CN'); });
      const other = await chinese.newPage();
      other.setDefaultTimeout(60_000);
      await other.goto(`${new URL(page.url()).origin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await other.locator(sel('mobile-run-list')).waitFor();
      await other.locator(sel('mobile-menu-button')).click();
      await other.locator(sel('mobile-menu-applications')).click();
      await other.locator(sel(`mobile-application-row-${id}`)).click();
      await other.locator(sel('mobile-application-menu-button')).click();
      await other.locator(sel('mobile-application-configure-item')).click();
      await other.locator('section[data-testid^="mobile-application-slot-"]').first().waitFor();
      await sleep(500);
      zh = await sentenceFacts(other);
      await other.screenshot({ path: path.join(outputDir, 'MSP-86-1-chinese.png') });
    } finally {
      await chinese.close();
    }

    const facts = { untouched, agentChanged, settingChanged, afterSave, savedFolder, at360, blocked, zh };
    assert(shownOnce(untouched, NEW_CONVERSATIONS_SENTENCE) && !untouched.saveBar && untouched.newWorkNotes.length === 0,
      'AC-004 untouched: the sentence once above the first agent or team, no Save', facts);
    assert(shownOnce(agentChanged, NEW_CONVERSATIONS_SENTENCE) && agentChanged.saveBar && agentChanged.newWorkNotes.length === 0,
      'AC-004 an agent changed while running: Save, the sentence, and no note about new work', facts);
    assert(shownOnce(settingChanged, NEW_CONVERSATIONS_SENTENCE) && settingChanged.saveBar
      && JSON.stringify(settingChanged.newWorkNotes) === JSON.stringify([`Changes apply to ${name}'s new work. Agents working now keep their current settings.`]),
      'AC-004 a setting changed too: the note by Save, for it, and the sentence', facts);
    assert(shownOnce(afterSave, NEW_CONVERSATIONS_SENTENCE) && !afterSave.saveBar && savedFolder === 'sentence-folder', 'AC-004 after Save: the sentence stays, the change is saved', facts);
    assert([agentChanged, settingChanged, afterSave].every(entry => entry.top === untouched.top), 'AC-004 the sentence does not move', facts);
    assert(shownOnce(at360, NEW_CONVERSATIONS_SENTENCE), 'at 360 px: whole, and no sideways scroll', facts);
    assert(shownOnce(blocked, NEW_CONVERSATIONS_SENTENCE) && blocked.notice && blocked.belowNotice, 'REQ-001 below the notice that the application cannot run', facts);
    assert(shownOnce(zh, NEW_CONVERSATIONS_SENTENCE_ZH), 'AC-005 the Simplified Chinese sentence', facts);
    return facts;
  });
};
