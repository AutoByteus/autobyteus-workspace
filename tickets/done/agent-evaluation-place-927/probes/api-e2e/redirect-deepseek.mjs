// Test-only preload (autobyteus-927, DEC-037): DeepSeek's address leads to a stand-in on this computer, so a run can be
// seen to arrive there with the key that was copied. Loaded through NODE_OPTIONS into the test node, which hands it on to
// its evaluation instance. Product code is unchanged. Only invented keys are used with it.
const stand = process.env.PROBE_DEEPSEEK_STAND_IN;
if (stand) {
  const original = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.origin !== "https://api.deepseek.com") return original(input, init);
    const next = stand + url.pathname + url.search;
    return original(input instanceof Request ? new Request(next, input) : next, init);
  };
}
