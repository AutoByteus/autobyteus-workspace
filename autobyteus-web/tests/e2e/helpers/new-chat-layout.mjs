// The visible landmarks of a fresh Daily Assistant draft, not the DOM structure of the spacers.
// See autobyteus-1068 AC-006. Measure at the top even if autofocus scrolled the composer into view.
import assert from 'node:assert/strict'

export async function checkNewChatLayout(page) {
  const root = page.locator('[data-test="chat-new"]')
  await root.locator('[data-test="chat-package-hint"]').waitFor()
  await root.locator('[data-test="chat-composer"]').waitFor()
  const layout = await root.evaluate((area) => {
    area.scrollTop = 0
    const box = (selector) => {
      const r = area.querySelector(selector).getBoundingClientRect()
      const origin = area.getBoundingClientRect().top
      return { top: r.top - origin, bottom: r.bottom - origin }
    }
    const hint = box('[data-test="chat-package-hint"] p:last-child')
    const title = box('[data-test="chat-new-target"]')
    const subtitle = box('[data-test="chat-new-subtitle"]')
    const composer = box('[data-test="chat-composer"]')
    const offset = innerWidth < 640 ? 24 : 40
    const blockHeight = composer.bottom - title.top - offset
    // Equal shares of the surplus after 14vh above and 40px below. On short pages
    // keep the words plus 72px above the unshifted title, even when that means scrolling.
    const above = Math.max(innerHeight * 0.14, (area.clientHeight - blockHeight + innerHeight * 0.14 - 40) / 2, hint.bottom + 72)
    const expectedScroll = Math.max(0, above + blockHeight + 40 - area.clientHeight)
    return { hint, title, subtitle, composer, expectedTop: above - offset, expectedScroll,
      scroll: area.scrollHeight - area.clientHeight, height: area.clientHeight }
  })
  const { hint, title, subtitle, composer, expectedTop, expectedScroll, scroll, height } = layout
  const details = JSON.stringify(layout)
  assert(hint.top >= 0 && title.top >= hint.bottom + 32 && subtitle.top >= title.bottom && composer.top >= subtitle.bottom,
    'Overlapping New chat content: ' + details)
  assert(Math.abs(title.top - expectedTop) < 1 && Math.abs(scroll - expectedScroll) <= 1,
    'New chat is not centered or does not reserve the required space: ' + details)
  if (scroll > 0) {
    await root.evaluate(area => { area.scrollTop = area.scrollHeight })
    const visible = await root.evaluate(area =>
      area.querySelector('[data-test="chat-composer"]').getBoundingClientRect().bottom <= area.getBoundingClientRect().bottom)
    assert(visible, 'Cannot scroll to composer: ' + details)
    await root.evaluate(area => { area.scrollTop = 0 })
  } else {
    assert(composer.bottom <= height, 'Composer clipped: ' + details)
  }
  return layout
}
