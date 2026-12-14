p='autobyteus-web/tests/e2e/conversation-view/notice-row-presentation-probe.mjs'
s=open(p).read()
needle="  page.on('console', (message) => { if (message.type() === 'error') evidence.browserErrors.push(`console: ${message.text()}`); });"
assert needle in s
add = r"""
  page.on('requestfailed', (r) => console.log('REQFAILED', r.method(), r.url().replace(/:\d+\//, ':PORT/'), r.failure()?.errorText, (r.postData() || '').match(/"operationName":"[^"]*"/)?.[0]));"""
s=s.replace(needle, needle+add)
open(p,'w').write(s)
