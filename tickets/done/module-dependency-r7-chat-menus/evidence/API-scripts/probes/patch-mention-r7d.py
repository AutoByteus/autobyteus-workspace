# Diagnostic patch (never committed): B03's stale assertion reads the pending tray; new case R7D records and asserts the @ menu
fx='autobyteus-web/tests/e2e/fixtures/composer-mention-discoverability.page.vue'
pr='autobyteus-web/tests/e2e/composer/composer-mention-discoverability-probe.mjs'
f=open(fx).read()
a="messages: ctx.value.state.conversation.messages,"
assert a in f
open(fx,'w').write(f.replace(a, a+" pending: ctx.value.state.pendingMessages,"))
s=open(pr).read()
old="accepted.messages.length === 1 && accepted.messages[0].mentionNames[0] === 'Product Team'"
assert old in s
s=s.replace(old,"accepted.messages.length === 0 && accepted.pending.length === 1 && accepted.pending[0].mentionNames[0] === 'Product Team'")
tail="\n} catch (error) {\n  evidence.failure = "
assert tail in s
case = r"""
  await runCase('R7D', 'differential: the @ menu rows (initials, names) and its filter by name, by id only, case, and no match', async () => {
    await click('scope-agent'); await click('english'); await ta.fill('')
    const menu = page.locator('[data-test="run-mention-menu"]')
    const read = async (query) => {
      await ta.fill(''); await ta.pressSequentially(query)
      await poll('menu for ' + query, async () => (await menu.count()) > 0 && (await menu.isVisible()))
      await pause(400)
      const options = await menu.locator('[data-test^="run-mention-option-"]').evaluateAll(els => els.map(e => ({ id: e.getAttribute('data-test').replace('run-mention-option-', ''), initials: e.querySelector('span[aria-hidden="true"]')?.textContent?.trim(), name: e.querySelector('span.truncate')?.textContent?.trim() })))
      return { query, options, emptyShown: (await page.locator('[data-test="run-mention-menu-empty"]').count()) > 0 }
    }
    const res = { all: await read('@'), byName: await read('@pro'), byNameUpper: await read('@PRO'), byIdOnly: await read('@product-team'), none: await read('@zzz') }
    const ids = r => r.options.map(o => o.id).join(',')
    assert(ids(res.all) === 'code-reviewer,product-team', 'All candidates, agents before teams', res.all)
    assert(res.all.options[0].initials === 'CR' && res.all.options[0].name === 'Code Reviewer', 'Code Reviewer reads CR', res.all)
    assert(res.all.options[1].initials === 'PT' && res.all.options[1].name === 'Product Team', 'Product Team reads PT', res.all)
    assert(ids(res.byName) === 'product-team' && ids(res.byNameUpper) === 'product-team', 'Filter by name, case-insensitive', res)
    assert(ids(res.byIdOnly) === 'product-team', 'Filter by id only (the name has a space, not a hyphen)', res.byIdOnly)
    assert(res.none.options.length === 0 && res.none.emptyShown, 'No match shows the empty state', res.none)
    await page.locator('[data-test="probe-composer"]').screenshot({ path: path.join(out, 'R7D-mention-no-match.png') }).catch(() => {})
    return res
  })"""
s=s.replace(tail, case+tail,1)
open(pr,'w').write(s)
