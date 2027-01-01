// test-catalog-run: --cases U07
// autobyteus-1068: real New chat → Settings and a second client changing packages.
// Uses the composer probe's isolated stack. No model or account needed. Default: import a
// local fixture. RUN_CHAT_PACKAGE_GITHUB=1 leaves the prefilled public repository in place.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'

const repository = 'https://github.com/AutoByteus/autobyteus-agents'
const sizes = [[1440, 900], [1024, 640], [390, 780]]
const draft = 'Please help me sort my mail'

async function positions(page, shot, missing) {
  const result = {}
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    // Wait for the shell to change modes and the default font to settle.
    const boxes = await page.locator('[data-test="chat-new"]').evaluate(async (area, missing) => {
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const rect = id => area.querySelector('[data-test="' + id + '"]').getBoundingClientRect().toJSON()
      if (area.scrollWidth > area.clientWidth) throw new Error('Horizontal overflow')
      if (missing) {
        const words = area.querySelectorAll('[data-test="chat-package-hint"] p')
        const toggle = document.querySelector('[data-test="start-surface-tools-toggle"]')
        // The text and tools share the top band in a low window. Check the actual
        // text fragments, not the paragraph box, which covers the entire width.
        const tools = toggle.getBoundingClientRect()
        const overlap = Array.from(words).some(line => {
          const range = document.createRange()
          range.selectNodeContents(line)
          return Array.from(range.getClientRects()).some(r => r.top < tools.bottom && r.right > tools.left)
        })
        if (words.length !== 2 || overlap ||
            words[1].getBoundingClientRect().bottom + 32 > rect('chat-new-target').top) {
          throw new Error('Package hint missing or crowding the tools or title')
        }
      } else if (area.querySelector('[data-test="chat-package-hint"]')) throw new Error('Unexpected package hint')
      return { title: rect('run-target-name'), field: rect('chat-message-input') }
    }, missing)
    result[width] = boxes
    await shot(page, 'U07-' + (missing ? 'missing-' : 'present-') + width)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  return result
}

export async function checkChatPackageHint({ openNewChat, gql, shot, ownedRoot }) {
  const live = process.env.RUN_CHAT_PACKAGE_GITHUB === '1'
  const clone = path.join(ownedRoot, 'autobyteus-agents')
  const folder = path.join(clone, 'agents', 'local-helper')
  await fs.mkdir(folder, { recursive: true })
  await fs.writeFile(path.join(folder, 'agent.md'), '---\nname: Local Helper\ndescription: Help with notes.\ncategory: notes\nrole: assistant\n---\n\nAnswer briefly.\n')
  const list = async () => (await gql('{agentPackages{packageId sourceKind source sharedAgentCount}}')).agentPackages
  const initial = await list()
  assert.deepEqual(initial.map(row => row.sourceKind), ['BUILT_IN'])
  const { page, context, pageErrors } = await openNewChat({ width: 1440, height: 900 })
  const by = id => page.locator('[data-test="' + id + '"]')
  const hint = by('chat-package-hint')
  await hint.waitFor()
  const origin = await page.evaluate(() => performance.timeOrigin)
  const before = await positions(page, shot, true)
  assert.equal(await hint.getByRole('link').count(), 2)
  assert.equal(await by('chat-package-github').getAttribute('href'), repository)
  assert.equal(await by('chat-package-github').getAttribute('target'), '_blank')
  await by('chat-message-input').fill(draft)
  await by('chat-package-import').click()
  const input = page.getByTestId('agent-package-source-input')
  await page.locator('[data-testid="agent-package-source-input"]:focus').waitFor()
  assert.equal(await input.inputValue(), repository)
  assert.deepEqual(await list(), initial)
  await shot(page, 'U07-prefilled')
  if (!live) await input.fill(clone)
  await page.getByTestId('agent-package-import-button').click()
  await page.getByTestId('agent-packages-success').waitFor({ timeout: 120000 })
  const added = (await list()).find(row => row.source === (live ? repository : clone))
  assert.equal(added?.sourceKind, live ? 'GITHUB_REPOSITORY' : 'LOCAL_PATH')
  assert(added.sharedAgentCount > 0)
  await page.getByTestId('settings-nav-back').click()
  await by('chat-draft-row').filter({ hasText: draft }).first().click()
  assert.equal(await by('chat-message-input').inputValue(), draft)
  assert.equal(await hint.count(), 0)
  const reads = []
  page.on('request', request => {
    if (request.url().endsWith('/graphql') && request.postDataJSON()?.operationName === 'GetAgentPackages') reads.push('list')
  })
  await gql('mutation($p:String!){removeAgentPackage(packageId:$p){packageId}}', { p: added.packageId })
  await hint.waitFor()
  const afterRemoval = reads.length
  assert(afterRemoval > 0)
  await gql('mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){packageId}}',
    { i: { sourceKind: 'LOCAL_PATH', source: clone } })
  await hint.waitFor({ state: 'detached' })
  assert(reads.length > afterRemoval)
  assert.equal(await by('chat-message-input').inputValue(), draft)
  await by('chat-message-input').fill('')
  const after = await positions(page, shot, false)
  assert.deepEqual(after, before)
  assert.equal(await page.evaluate(() => performance.timeOrigin), origin)
  assert.deepEqual(pageErrors, [])
  await context.close()
  return { prefill: repository, imported: added.sourceKind, agents: added.sharedAgentCount,
    draftRestored: true, afterRemoval, totalReads: reads.length, sameDocument: true, before, after }
}
