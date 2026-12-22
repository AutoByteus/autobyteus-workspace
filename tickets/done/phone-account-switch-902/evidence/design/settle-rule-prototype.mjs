// Design prototype (autobyteus-902): the data contract's one new field, `accountChangeInProgress`, is enough to settle a
// switch whose answer is lost, in simulated time. The node follows AgentRuntimeStatusService.useAccount: change flag up,
// sign-in check, choice written, runs stopped, flag down, answer. Run: node settle-rule-prototype.mjs
const POLL = 3000, READ_TIMEOUT = 5000;
const CODES = { ACCOUNT_NOT_SIGNED_IN: 'ended', ACCOUNT_SIGN_IN_UNREADABLE: 'unread', AGENT_RUNTIME_BUSY: 'busy' };
/** The design's note table, its rows in order. `active`: the account in use in the settling reading, or null. */
const noteOf = (answer, active) => !active ? 'none' : active === 'B' ? 'switched' : answer === 'lost' ? `answerLost: ${active} in use`
  : answer.code ? CODES[answer.code] ?? 'failed' : 'none';

/** One case: the node's behaviour and the connection, played second by second (100 ms steps). */
function play({ refuse = null, checkMs = 1000, stopMs = 1000, down = [], requestLost = false, answerLost = false, hang = false, field = true, other = null, hidden = null, unreadable = false }) {
  const isDown = (t) => down.some(([a, b]) => t >= a && t < b);
  let active = 'A';
  const seen = [];
  const say = (t, what) => { if (seen.at(-1)?.[1] !== what) seen.push([t, what]); };
  const got = !requestLost && !isDown(0);
  const busy = other && other[0] <= 0 && other[1] > 0;
  const code = !got ? null : busy ? 'AGENT_RUNTIME_BUSY' : refuse;
  const written = got && !code ? checkMs : Infinity;
  const over = !got ? 0 : busy ? 0 : code ? checkMs : checkMs + stopMs;
  const changing = (t) => (got && !busy && t < over) || Boolean(other && t >= other[0] && t < other[1]);
  // The answer reaches the phone, or the request fails, or nothing is heard at all.
  const failsAt = !got ? 100 : down.map(([a]) => a).find((a) => a < over) ?? (answerLost ? over : null);
  let pending = { answer: undefined, quiet: 0 };
  let missed = 0, link = 'ready', next = POLL, reading = null, note = null, mustRead = false;
  for (let t = 0; t <= 120_000 && pending; t += 100) {
    if (t >= written) active = 'B';
    if (other && t >= other[1] && other[2]) active = other[2];
    if (pending.answer === undefined && !hang) {
      if (failsAt !== null && t >= failsAt) pending.answer = 'lost';
      else if (failsAt === null && t >= over) { pending.answer = { code }; mustRead = true; }
    }
    const away = hidden && t >= hidden[0] && t < hidden[1];
    if (!reading && !away && (mustRead || t >= next)) {
      mustRead = false;
      reading = { ends: isDown(t) ? t + READ_TIMEOUT : t + 200, ok: !isDown(t), answerAtStart: pending.answer, sent: true };
    }
    if (reading && t >= reading.ends) {
      const { ok, answerAtStart } = reading;
      reading = null; next = t + POLL;
      if (!ok) {
        if (++missed >= 2) { link = 'unreachable'; if (pending.answer === undefined) pending.answer = 'lost'; }
      } else {
        missed = 0; link = 'ready';
        const running = field ? changing(t) : false;
        if (answerAtStart === undefined) {
          if (pending.answer === undefined) { pending.quiet = running ? 0 : pending.quiet + 1; if (pending.quiet >= 2) pending.answer = 'lost'; }
        } else if (answerAtStart !== 'lost' || !running) {
          note = noteOf(answerAtStart, unreadable ? null : active);
          pending = null;
        }
      }
    }
    say(t, link === 'unreachable' ? (pending?.answer === 'lost' ? 'cannot reach, not known yet' : 'cannot reach') : !pending ? `note ${note}` : pending.answer === 'lost' ? 'checking which is in use' : 'switching');
  }
  const truth = active;
  return { seen, note, truth, settled: !pending };
}

const cases = [
  ['answered, switched', {}, 'switched'],
  ['refused: signed out', { refuse: 'ACCOUNT_NOT_SIGNED_IN' }, 'ended'],
  ['refused: another change runs for 20 s', { other: [0, 20_000] }, 'busy'],
  ['drops after 0.5 s for 12 s, node did it', { down: [[500, 12_500]] }, 'switched'],
  ['never reached the node', { requestLost: true }, 'answerLost: A in use'],
  ['drops, back while the node still stops agents (15 s)', { stopMs: 15_000, down: [[500, 5000]] }, 'switched'],
  ['drops, then the check fails (slow check 9 s)', { refuse: 'ACCOUNT_NOT_SIGNED_IN', checkMs: 9000, down: [[500, 4000]] }, 'answerLost: A in use'],
  ['short gap, answer lost', { answerLost: true }, 'switched'],
  ['no answer and no error (hanging request), switched', { hang: true }, 'switched'],
  ['hanging request, a long stop of 40 s is not called lost', { stopMs: 40_000 }, 'switched'],
  ['away for a minute', { down: [[500, 60_000]] }, 'switched'],
  ['lost, and the desktop then switches back', { down: [[500, 9000]], other: [9000, 14_000, 'A'] }, 'answerLost: A in use'],
  ['done, phone put away; the desktop then chooses C; phone opened', { hidden: [500, 30_000], other: [9000, 14_000, 'C'] }, 'none'],
  ['done, phone put away; the desktop goes back to A; phone opened', { hidden: [500, 30_000], other: [9000, 14_000, 'A'] }, 'none'],
  ['done, but the accounts cannot be read then', { unreadable: true }, 'none'],
  ['answer lost, and the accounts cannot be read then', { answerLost: true, unreadable: true }, 'none'],
];
let bad = 0;
for (const [name, input, expected] of cases) {
  const { seen, note, truth, settled } = play(input);
  const honest = settled && note === expected && (note !== 'switched' || truth === 'B');
  if (!honest) bad++;
  console.log(`${honest ? 'ok  ' : 'BAD '} ${name}\n       ${seen.map(([t, s]) => `${(t / 1000).toFixed(1)}s ${s}`).join(' | ')}`);
}
// The control: the same rule without the field. A gap shorter than one reading while the node still checks the sign-in (9 s).
const input = { checkMs: 9000, down: [[500, 900]] };
const show = ({ seen }) => seen.map(([t, what]) => `${(t / 1000).toFixed(1)}s ${what}`).join(' | ');
const withField = play(input);
const without = play({ ...input, field: false });
const fieldNeeded = withField.note === 'switched' && without.note !== 'switched';
console.log(`\ncontrol, short gap during a check of 9 s; the node switches at 9.0s`);
console.log(`  with the field:    ${show(withField)}`);
console.log(`  without the field: ${show(without)}`);
console.log(`  the field is ${fieldNeeded ? 'needed: without it the final note is wrong' : 'NOT shown to be needed'}`);
process.exit(bad || !fieldNeeded ? 1 : 0);
