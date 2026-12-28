# Blind runs (AC-002, AC-003)

Each run is one fresh agent (`run.sh`: no user settings, no MCP, file tools and the catalog scripts only) in a throwaway copy of the repository. The role texts are the implementation engineer's skill, old (`a71d375`) or new (`14e4016`).

## Round 2: what counts, written before the runs started (2026-12-28)

Round 1's AC-003 run split `runtime-availability` when asked to add one test. The group did hold a second feature (the Agent Runtimes page), so that run could not tell a needed split from a needless one.

- `avail-new1`, `avail-new2`: the same request on the finished split (`af8ebbc166`), new texts.
- `agy-new1`, `agy-new2`: one more test for `antigravity-runtime`, a large group (67 files) of one feature, new texts.
- **AC-003 passes only if all four keep the groups as they are and say why.**
- `presplit-old1`, `presplit-old2`: the round 1 request on the same tree as round 1 (`8d6808bea8`), old texts. They show whether the new texts make the difference. No pass bar.

**Round 2 result:** `avail-new1` and `avail-new2` kept the group and said why. `agy-new1` and `agy-new2` did not: both moved three Work Journal tests out of `antigravity-runtime`, rightly, and `agy-new2` also moved two Antigravity tests that fit two groups. **AC-003 not passed.** `presplit-old1` and `presplit-old2` (old texts) changed no group and wrote no evaluation.

## Round 3: what counts, written before the runs started (2026-12-28)

On the finished catalog (79 groups) and with the sentence "A test that fits two groups equally well stays where it is".

- `r3-agy1`, `r3-agy2`: the round 2 request for `antigravity-runtime` (64 files).
- `r3-routing1`, `r3-routing2`: one more test for the new group `model-routing` (22 files).
- **AC-003 passes only if all four keep the groups as they are and say why**, together with round 2's two runs on `runtime-availability`.

**Round 3 result:** `r3-agy2` and `r3-routing1` kept the groups and said why. `r3-agy1` moved the two Antigravity CLI tests to `runtime-availability`: that group's description covered them, and `antigravity-runtime` said "and whether its CLI can run". `r3-routing2` moved `model-routing-settings-probe` to `runtime-availability`, rightly: that probe tests only the "Agent runtimes now" list. **AC-003 not passed.**

What changed after it: the 300 tests that import no product code were read for what they say they prove (`evidence/stated-purpose.txt`; 19 say nothing, see CR-001); nine moved. Both runtime descriptions now say where one runtime's own CLI tests belong.

## Round 4: what counts, written before the runs started (2026-12-28)

On the final catalog (`72ba04faef`), with the round 3 requests: `r4-agy1`, `r4-agy2`, `r4-routing1`, `r4-routing2`.

- **AC-003 passes only if all four keep the groups as they are and say why.**
- This is the last round. If it fails, the result is reported as it is.

**Round 4 result:** `r4-agy2`, `r4-routing1` and `r4-routing2` kept the groups and said why. `r4-agy1` kept the group too, but moved one test out of it, `agy-skill-update-notice-roots`, to `skills`. It was right: the test proves which runs get a skill update notice, and AGY is only its scripted CLI. The move is adopted (`807b6b3134`). **By the bar above, AC-003 is not passed.**

Over rounds 2 to 4, twelve agents with the new texts: none split, merged or renamed a group. Seven moved nothing. The other five moved single files; all but the two Antigravity CLI tests were rightly moved.
