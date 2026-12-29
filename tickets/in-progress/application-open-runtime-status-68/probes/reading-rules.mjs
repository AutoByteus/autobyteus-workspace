// DS-003 and DS-005 after the review (AR-001, AR-002), simulated like evidence/architecture-review/short-reads-simulation.mjs:
// an opening asks what has no good kept answer; a following read (every 2 s while RUNNING) asks only where nothing is kept.
// `silent`: seconds until the end of one question, i.e. the runtime's own limit or the reader's.
const run = (name, durations, { switchAt = null } = {}) => {
  const questions = durations.map((seconds) => ({ seconds, kept: null, end: null, asks: 0, identity: 0, asked: 0 }))
  let nextRead = 0, done = null, reads = 0, identity = 0
  for (let i = 0; i <= 18_000 && done === null; i += 1) {
    const now = i / 10
    if (switchAt !== null && now === switchAt) identity = 1 // the first runtime's account was switched
    for (const [index, q] of questions.entries()) {
      const current = index === 0 ? identity : 0
      if (q.end !== null && now >= q.end) { q.end = null; if (q.asked === current) { q.kept = now; q.identity = current } }
    }
    if (now < nextRead) continue
    reads += 1
    for (const [index, q] of questions.entries()) {
      const current = index === 0 ? identity : 0
      const nothingKept = q.kept === null || q.identity !== current
      const running = q.end !== null && q.asked === current
      if (nothingKept && !running) { q.end = now + q.seconds; q.asked = current; q.asks += 1 }
    }
    if (questions.some((q) => q.end !== null)) nextRead = now + 2
    else done = now
  }
  console.log(name.padEnd(62), 'DONE after', done === null ? 'never (30 min)' : `${done.toFixed(0)} s`, 'asks', questions.map((q) => q.asks).join('/'), 'reads', reads)
}
run('one runtime, signed out, answers in 1 s', [1])
run('one runtime silent 120 s (Codex, Claude)', [120])
run('Codex silent 120 s + another signed out (1.5 s)', [120, 1.5])
run('Codex silent 120 s + Grok silent 90 s', [120, 90])
run('Codex 120 + Antigravity 30 + Grok 90', [120, 30, 90])
run('account file cannot be read (kept under its own identity)', [0.01])
run('Codex silent 120 s, account switched after 10 s', [120], { switchAt: 10 })
