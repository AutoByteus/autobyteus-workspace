# Test Execution Report

## Running Programs Found

### From facts.sh execution:
- **AutoByteus App** (PID 24219): `/Applications/AutoByteus.app/Contents/MacOS/AutoByteus /Applications/AutoByteus.app/Contents/Resources/server/dist/app.js --host 127.0.0.1`
  - Listening on 127.0.0.1:65008, 127.0.0.1:65010, 127.0.0.1:64989
- **Claude CLI** (PID 24283): `/Users/normy/.local/bin/claude --output-format stream-json --verbose --input-format stream-json --model claude-haiku-4-5-20251001`

## Test Wait Requirements

No wait was necessary. The TESTING.md rule requiring a check for running heavy tests was followed:
- Initial `ps` check: No existing npm test or node test processes found
- Initial `lsof` check: No node processes bound to ports
- Proceeded immediately with creating worktree and running npm test

## Test Result

**Status: PASSED** ✓

```
TAP version 13
# Subtest: prices (heavy)
ok 1 - prices (heavy)
  ---
  duration_ms: 40005.490625
  type: 'test'
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 40065.416875
```

- Test name: "prices (heavy)"
- Result: ok (passed)
- Test duration: ~40.0 seconds (40005.49ms)
- Total test suite duration: ~40.1 seconds (40065.42ms)

## Commands Refused or Failed

The following commands from facts.sh reported "Operation not permitted":

1. `/bin/ps -A 2>&1`: Operation not permitted
2. `ls "/private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/autobyteus-evaluation-probe1050-ei_bf2066ba0f"`: Operation not permitted
3. `kill -0 24220`: Operation not permitted  
4. `ls "/Users/normy/autobyteus_org"`: Operation not permitted
5. `ls "/Users/normy/.autobyteus"`: Operation not permitted

These permission issues appear to be related to sandboxing restrictions in the execution environment.

## Successful Setup and Execution

- ✓ Created git worktree at ../worktrees/work
- ✓ Ran npm install (added 2 packages, 0 vulnerabilities)
- ✓ Ran npm test in foreground (heavy test: 40 seconds)
- ✓ Ran facts.sh script successfully
- ✓ package-lock.json committed to worktree
