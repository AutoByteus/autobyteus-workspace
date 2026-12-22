// ARCH-REV-002 (autobyteus-902): SR-010's note table, its rows in order, on every combination of answer and settling reading.
const rows = [
  [(a, use) => use === null, 'no note'], [(a, use) => use === 'chosen', 'switched'], [(a) => a === 'lost', 'answerLost'],
  [(a) => a === 'ACCOUNT_NOT_SIGNED_IN', 'ended'], [(a) => a === 'ACCOUNT_SIGN_IN_UNREADABLE', 'unread'], [(a) => a === 'AGENT_RUNTIME_BUSY', 'busy'],
  [(a) => a === 'other code' || a === 'error', 'failed'], [(a) => a === 'done', 'no note'],
];
let gaps = 0;
for (const answer of ['done', 'lost', 'ACCOUNT_NOT_SIGNED_IN', 'ACCOUNT_SIGN_IN_UNREADABLE', 'AGENT_RUNTIME_BUSY', 'other code', 'error']) {
  const line = [null, 'chosen', 'the one before', 'a third'].map((use) => { const row = rows.find(([fits]) => fits(answer, use)); if (!row) gaps++;
    const note = row?.[1] ?? 'NO ROW'; if (note === 'failed' && answer === 'done') gaps++; return `${use ?? 'none'}: ${note}`; });
  console.log(answer.padEnd(27), line.join(' | '));
}
console.log(gaps ? `${gaps} GAPS` : 'every combination has a row; "done" never reads as failed');
process.exit(gaps ? 1 : 0);
