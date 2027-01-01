// Insert in autobyteus-ts/tests/integration/agent/agent-loop-event-sequence.test.ts, describe 'messages offered to a running turn'.
// It keeps each run's memory folder; native-loop-replay.probe.ts reopens them through the server's reader (set PROBE_ROOT).
    it.each(Array.from({ length: 40 }, (_, i) => i))('PROBE batch %i', async (i) => {
      for (const [name, first] of [['A', new AgentInputUserMessage('text N\n\none', SenderType.USER, null, { platform_input_preface: { notices: [{ content: 'text N', sender_id: 'system.N', notice_id: 'n1' }], original_content: 'one' } })],
        ['B', new AgentInputUserMessage('text S', SenderType.SYSTEM, null, { present_as_notice: { sender_id: 'system.S' }, message_id: 's1' })]] as const) {
        weatherCalls.length = 0; holdSlowTool();
        const h = await startAgent([slowStep(), answer(20)]);
        await h.agent.postUserMessage(new AgentInputUserMessage('Check Slowtown.'));
        const turnId = await inSlowTool(h);
        const a = h.agent.appendToActiveTurn(turnId, first);
        await new Promise((r) => setTimeout(r, 15));
        const b = h.agent.appendToActiveTurn(turnId, fromUser('two'));
        slowTool.release();
        expect(await turnEnded(h, 1)).toBe(true);
        expect((await a).kind + (await b).kind).toBe('takentaken');
        fs.cpSync(h.dir, `/tmp/1070-review/out/clone/${name}-${i}`, { recursive: true });
        await h.agent.stop(2); fs.rmSync(h.dir, { recursive: true, force: true }); harness = null; resetAgentFactory();
      }
    });
