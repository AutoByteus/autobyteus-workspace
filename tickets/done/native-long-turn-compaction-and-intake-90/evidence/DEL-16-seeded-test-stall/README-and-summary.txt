# DEL-16: the seeded size-refusal loop test stalls in a loaded run; cause: duplicate raw-trace ID
# commit: 479c19d9c0 (merged state); 2026-12-11; Linux arm64 container, root, Node 22, pnpm 10.28.2
# script: repro.sh (copied here). The test file is a scratch copy of agent-loop-event-sequence.test.ts whose turnEnded() dumps the agent state (diag-copy.diff); the copy was removed from the worktree afterwards.
# look for: churn 5 exit=1; in churn-5-dump.json: ok false, status error, recovery.state awaiting_user, heldTurnId turn_0004, error 'Active raw traces contain duplicate ID'

batch 1 exit=1
batch 2 exit=1
batch 3 exit=0
churn 1 exit=0
churn 2 exit=0
churn 3 exit=0
churn 4 exit=0
churn 5 exit=1
churn 6 exit=0
churn 7 exit=0
churn 8 exit=0
churn 9 exit=0
churn 10 exit=0
churn 11 exit=0
churn 12 exit=0
churn 13 exit=0
churn 14 exit=0
churn 15 exit=0
