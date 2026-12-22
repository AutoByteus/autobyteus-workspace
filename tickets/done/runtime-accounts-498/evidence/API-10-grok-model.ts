// The Grok lines' scripted model (tests/support/grok-local-model.ts) behind the journey's LocalModel.
const grokModel = (model: Awaited<ReturnType<typeof startGrokLocalModel>>, held: Array<() => void>): LocalModel => ({
  get requests() { return model.requests.map((request) => JSON.stringify(request)); },
  closed: () => null,
  push: (...steps) => model.steps.push(...steps.map((step) => async (request: Parameters<typeof offeredTools>[0]) => {
    const tools = offeredTools(request) as string[];
    if (model.requests.length === 1) say("tools", tools);
    const reply = step(JSON.stringify(request));
    if ("text" in reply) return reply.text;
    if ("hold" in reply) { await new Promise<void>((resolve) => held.push(resolve)); return reply.hold; }
    const terminal = tools.find((name) => /terminal|shell|bash/i.test(name))!;
    return "read" in reply
      ? { name: tools.find((name) => /^read(_file)?$/i.test(name))!, args: { target_file: reply.read, path: reply.read, file_path: reply.read } }
      : { name: terminal, args: { command: reply.command, description: "wait", timeout: 600_000 } };
  })),
});
