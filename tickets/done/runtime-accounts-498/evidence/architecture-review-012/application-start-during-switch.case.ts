// Append to evidence/handover-at-switch/handover-app.case.ts
it.each(["launch", "launch and send"])("R4 an application's agent whose start is under way at Switch: %s", async mode => {
  const added = await login();
  const starts = () => lines("starts.jsonl").length, n = starts();
  state.set("release-start", "wait"); state.set("codex-start", "hold");
  const opening = open(false); let app: Awaited<ReturnType<typeof open>> | null = null;
  try {
    await until(() => starts() > n, "start entered", 10000);
    await action("use", added);
  } finally { state.set("codex-start", ""); state.set("release-start", "complete"); }
  app = await opening;
  if (mode === "launch") await new Promise(r => setTimeout(r, 1200));
  const index = turns().length; const sent = await app.post().then(() => "taken", e => "refused: " + e.message.slice(0, 200));
  await new Promise(r => setTimeout(r, 1500));
  console.info("R4", mode, sent, JSON.stringify(turns().slice(index).map(t => [t.account === added, String(t.text).includes("hand-over")])), JSON.stringify(await app.inspect()));
  await app.stop().catch(e => console.info("R4 stop", e.message)); await action("use", "default"); await action("remove", added);
}, 40_000);
