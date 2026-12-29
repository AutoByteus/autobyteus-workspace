// autobyteus-1029: a completed conversation. Only the history is scripted: the real
// application client loads it, and the page receives its language through startup.
import assert from 'node:assert/strict';

export const serveGardenChat = page => {
  const turn = { at: null, turnId: 'survey' };
  const entries = [
    { ...turn, entryId: 'ask', kind: 'USER_MESSAGE', text: 'Which beds need water?' },
    ...Array.from({ length: 4 }, (_, n) => ({
      ...turn, entryId: 'step' + n, kind: 'TOOL_CALL', invocationId: 'read' + n, toolName: 'readBed',
      arguments: { bed: n + 1 }, outcome: 'SUCCEEDED', error: null,
    })),
    ...Array.from({ length: 32 }, (_, n) => ({
      ...turn, entryId: 'sensor' + n, kind: 'AGENT_TEXT', text: 'Sensor ' + n + ': ' + (40 + n) + '%',
    })),
  ];
  return page.route(url => url.pathname.endsWith('/agent-conversations/garden'), route => route.fulfill({
    headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
    json: { address: { bindingId: 'garden', memberAddress: null }, earlier: null, working: false, ended: true, entries },
  }));
};

export const startReading = async frame => {
  await frame.getByRole('button', { name: 'Chat with the agent', exact: true }).click();
  await frame.getByTestId('agent-chat-input').fill('Water tomorrow?');
  await frame.locator('.abc-activity-toggle').click();
  await frame.locator('.abc-agent').nth(8).evaluate(row => {
    const log = row.parentElement;
    log.scrollTop += row.getBoundingClientRect().top - log.getBoundingClientRect().top + 6;
  });
  return checkReading(frame, 'en');
};

export const checkReading = async (frame, tag, before) => {
  const reading = await frame.locator('.abc-log').evaluate(log => {
    const top = log.getBoundingClientRect().top;
    const first = Array.from(log.children).find(row => row.getBoundingClientRect().bottom > top);
    const step = log.querySelector('.abc-step-label');
    const box = document.querySelector('.abc-panel textarea');
    return {
      first: first.textContent, offset: first.getBoundingClientRect().top - top, scroll: log.scrollTop,
      step: step.textContent, lines: Math.round(step.getBoundingClientRect().height / parseFloat(getComputedStyle(step).lineHeight)),
      replies: Array.from(log.querySelectorAll('.abc-agent'), row => row.textContent),
      steps: log.querySelector('.abc-activity-toggle').textContent, draft: box.value, placeholder: box.placeholder,
    };
  });
  const zh = tag === 'zh-CN';
  assert.equal(reading.placeholder, zh ? '给智能体发消息' : 'Message the agent');
  assert.equal(reading.steps, zh ? '4 个步骤' : '4 steps');
  assert.equal(reading.draft, 'Water tomorrow?');
  assert.equal(reading.first, 'Sensor 8: 48%');
  assert.equal(reading.replies.length, 32);
  assert.match(reading.step, zh ? /^读取/ : /^Read/);
  assert(zh ? reading.lines === 1 : reading.lines > 1, JSON.stringify(reading));
  if (before) {
    assert.deepEqual(reading.replies, before.replies);
    // Each switch rounds its new scrollTop to the nearest pixel. Two half-pixel
    // ties can round the same way, so compare to the entry just before this switch.
    assert(Math.abs(reading.offset - before.offset) <= 0.5, JSON.stringify(reading));
    assert((zh ? before.scroll - reading.scroll : reading.scroll - before.scroll) > 40, 'step reflow must actually move the scroll offset');
  }
  return reading;
};
