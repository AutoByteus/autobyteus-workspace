# Diagnostic patch (never committed): GetExtensions answered + scenario R7D (differential render of the moved module's users)
p='autobyteus-web/tests/e2e/run-settings/fresh-run-auto-approval-probe.mjs'
s=open(p).read()
needle="    default: throw new Error(`Unexpected GraphQL operation ${name}`)"
assert needle in s
s=s.replace(needle,"    case 'GetExtensions': return { extensions: { catalog: 'verified', platform: 'linux-arm64', extensions: [] } }\n"+needle)
anchor="  assert(evidence.browserEvents.length === 0, 'Unexpected browser page errors', evidence.browserEvents)"
assert anchor in s
scenario = r"""
  await scenario('R7D', 'Differential render: initials and filters served by the moved module, in the rendered web app', async () => {
    const out = {}
    // 1. RunTargetSwitcher (New chat heading): option initials from initialsFor(definition|team name)
    await open('agent')
    await page.locator(sel('run-target-switcher-trigger')).click()
    await page.locator(sel('run-target-switcher-menu')).waitFor({ timeout: timeoutMs })
    const options = await page.locator('[data-test^="run-target-switcher-option-"]').evaluateAll(els => els.map(e => ({ id: e.getAttribute('data-test'), text: e.innerText.replace(/\s+/g, ' ').trim() })))
    out.targetSwitcherOptions = options
    const byId = Object.fromEntries(options.map(o => [o.id, o.text]))
    assert(/^AA\b/.test(byId['run-target-switcher-option-approval-agent'] ?? ''), 'Agent option reads AA (Approval Agent)', options)
    assert(/^AT\b/.test(byId['run-target-switcher-option-approval-team'] ?? ''), 'Team option reads AT (Approval Team)', options)
    // 2. ChatWorkspaceMenu: filterWorkspaceOptions by name, by path only, blank, and no match
    await open('agent')
    await composer().locator(sel('chat-workspace-trigger')).click()
    await page.locator(sel('chat-workspace-menu')).waitFor({ timeout: timeoutMs })
    const search = page.locator(sel('chat-workspace-search'))
    await search.waitFor({ timeout: timeoutMs })
    const visible = async () => page.locator('[data-test^="chat-workspace-option-"]').evaluateAll(els => els.map(e => e.getAttribute('data-test').replace('chat-workspace-option-', '')))
    const queries = {}
    for (const q of ['', 'TEMP', '  temp  ', 'workspace/te', 'zzz']) {
      await search.fill(q); await delay(250)
      queries[JSON.stringify(q)] = { options: await visible(), emptyShown: (await page.locator(sel('chat-workspace-search-empty')).count()) > 0 }
    }
    out.workspaceMenu = queries
    assert(queries['""'].options.includes('temp'), 'Blank query lists the Temp workspace', queries)
    assert(queries['"TEMP"'].options.includes('temp'), 'Temp workspace found case-insensitively', queries)
    assert(queries['"  temp  "'].options.includes('temp'), 'Query is trimmed', queries)
    assert(queries['"zzz"'].options.length === 0 && queries['"zzz"'].emptyShown, 'No match shows the empty state', queries)
    // 3. RunMemberRow (members drawer of a Team): initials of the member names
    await open('team')
    await page.locator(sel('run-members-open')).click()
    const drawer = page.locator(sel('run-member-settings-drawer'))
    await drawer.waitFor({ timeout: timeoutMs })
    const rows = await drawer.locator('[data-test^="run-member-/"]').evaluateAll(els => els.filter(e => /^run-member-\/[^-]*$/.test(e.getAttribute('data-test'))).map(e => ({ id: e.getAttribute('data-test'), firstText: e.innerText.split('\n').map(t => t.trim()).filter(Boolean).slice(0, 2) })))
    out.memberRows = rows
    const lead = rows.find(r => r.id === 'run-member-/lead'), reviewer = rows.find(r => r.id === 'run-member-/reviewer')
    assert(lead && lead.firstText[0] === 'L' && lead.firstText[1] === 'lead', 'Lead member avatar reads L', rows)
    assert(reviewer && reviewer.firstText[0] === 'R' && reviewer.firstText[1] === 'reviewer', 'Reviewer member avatar reads R', rows)
    await page.screenshot({ path: path.join(outputDir, 'R7D-members.png'), fullPage: true })
    return out
  })
"""
s=s.replace(anchor, scenario+anchor)
open(p,'w').write(s)
