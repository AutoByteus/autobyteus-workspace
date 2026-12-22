// ARCH-REV-001 (autobyteus-902): the design's note table and rules 1-3, 6 read literally, on ends of a switch that the
// designer's prototype doesn't play. One line per case: what the table gives. No product code, no account.
const CODES = { ACCOUNT_NOT_SIGNED_IN: 'ended', ACCOUNT_SIGN_IN_UNREADABLE: 'unread', AGENT_RUNTIME_BUSY: 'busy' };
/** answer: 'lost' | { code } | { error: true }; accounts: the settling reading. Rows in the table's order. */
export function rowOf(answer, accounts, chosen) {
  const active = accounts.find((a) => a.active)?.id ?? null;
  if (active === chosen) return 'switched';
  if (answer === 'lost' && active) return 'answerLost';
  if (answer !== 'lost' && CODES[answer.code]) return CODES[answer.code];
  if (answer !== 'lost' && (answer.code || answer.error)) return 'failed';
  return 'NO ROW';
}
const list = (active) => ['A', 'B', 'C'].map((id) => ({ id, active: id === active }));
const cases = [
  ['known: done, B in use', { code: null }, list('B')],
  ['known: done; phone in the pocket; the desktop then chose C; phone opened', { code: null }, list('C')],
  ['known: done; phone in the pocket; the desktop went back to A', { code: null }, list('A')],
  ['lost; the node\'s accounts file can\'t be read at the settling reading (accounts: [])', 'lost', []],
  ['known: done; the accounts can\'t be read at the settling reading', { code: null }, []],
  ['lost; the runtime is gone from the list', 'lost', []],
  ['refused: busy, because the desktop was choosing the same B', { code: 'AGENT_RUNTIME_BUSY' }, list('B')],
  ['refused: signed out', { code: 'ACCOUNT_NOT_SIGNED_IN' }, list('A')],
  ['GraphQL error', { error: true }, list('A')],
];
for (const [name, answer, accounts] of cases) console.log(rowOf(answer, accounts, 'B').padEnd(11), name);
