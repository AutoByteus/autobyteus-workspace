// pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-848-1 --output-dir=<fresh>
// Production phone layout (DEC-008/009/011). The node and draft are real; only readiness and the
// recording shell are fixtures. The native journeys, not this case, prove capture and transcription.
export async function runDictationCases({
  runCase, stack, alpha, openPhone, paired, startFromRunList, openRow, composerSend, assert, shot,
}) {
  await runCase('MSP-848-1', async () => {
    const { context, page } = await openPhone({ storageState: paired, label: 'dictation' });
    const conversation = page.getByTestId('mobile-run-conversation');
    const box = conversation.locator('textarea').last();
    const button = name => conversation.getByRole('button', { name, exact: true });
    const draft = 'A long line of editable text beside the action buttons. '.repeat(8);
    async function measure(labels) {
      await box.fill(draft);
      const positions = [];
      for (const label of labels) {
        const rect = await button(label).boundingBox();
        assert(rect?.width === 44 && rect.height === 44, label + ' has a 44px touch target', rect);
        positions.push(rect);
      }
      const text = await box.evaluate(el => ({
        right: el.getBoundingClientRect().right, padding: parseFloat(getComputedStyle(el).paddingRight),
        wrapped: el.scrollHeight > parseFloat(getComputedStyle(el).lineHeight),
      }));
      const [left, right] = positions;
      assert(text.wrapped && text.padding === (right ? 120 : 64) && text.right - text.padding <= left.x - 12,
        'wrapped text stops before the first button', { text, positions });
      if (right) assert(right.x - left.x === 56 && right.y === left.y, 'voice sits left of Send, gap 12', positions);
      return { labels, positions, text };
    }

    let runId;
    try {
      const result = await alpha.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
        { i: { agentDefinitionId: stack.ids.checker, ...stack.runConfig } });
      assert(result.createAgentRun.success, result.createAgentRun.message);
      runId = result.createAgentRun.runId;
      await page.route('**/rest/voice-input', route => route.fulfill({ json: { available: true } }));
      const open = async () => {
        await startFromRunList(page);
        await openRow(page, 'agent:' + runId);
      };
      await open();
      const plain = await measure(['Send message']);
      assert(await button('Start voice input').count() === 0, 'a browser has no microphone');
      await box.fill('');

      await page.addInitScript(() => {
        const shell = new EventTarget();
        const reply = data => queueMicrotask(() => shell.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(data) })));
        shell.postMessage = raw => {
          const { type, id } = JSON.parse(raw);
          if (type === 'hello') reply({ type: 'shell', recording: true });
          if (type === 'startRecording') reply({ type: 'recordingStarted', id });
        };
        window.AutoByteusShell = shell;
      });
      await open();
      const ready = await measure(['Start voice input', 'Send message']);
      await shot(page, 'MSP-848-1-ready');
      await box.fill('');
      await composerSend(page, 'HOLD_TURN phone dictation');
      await button('Stop generation').waitFor();
      await box.fill(draft);
      await button('Start voice input').tap();
      await button('Stop recording').waitFor();
      assert(await box.inputValue() === draft, 'recording leaves the draft in place');
      // With a draft the working agent's button is Send (autobyteus-925 REQ-011).
      const recording = await measure(['Stop recording', 'Send message']);
      await shot(page, 'MSP-848-1-recording');
      return { plain, ready, recording };
    } finally {
      await context.close();
      if (runId) await alpha.gql('mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}', { id: runId });
    }
  });
}
