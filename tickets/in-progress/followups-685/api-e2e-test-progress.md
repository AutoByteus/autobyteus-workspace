# API/E2E Test Progress

Ticket autobyteus-685 (followups-685), Round A, head `5b0a723b0d`. Working root `/tmp/api685` (mine). Every run under
`env -i` with an allowlist.

| Time (2026-12-01) | Case | Event | Note |
| --- | --- | --- | --- |
| 07:54 | — | Checkpoint | the machine's load 233/337/347; no burners added |
| 07:55 | API-001 | Completed: Pass | `languageDetector.spec.ts` 38/38 at load 222 |
| 07:55 | API-002 | Checkpoint | PRS plain: 2/2. PRS with the delayed CLI copy in `/tmp`: both fail at `delegate_task` (×2; the copy's location) |
| 08:00 | API-002 | Completed: Pass | the delayed copy beside the original: 2/2 (PRS-01 3320 ms); the base's test file with it: PRS-01 fails at `:359`; copies removed, `git status` clean |
| 08:01 | API-003 | Checkpoint | first RC run stopped (wrong receipt variable); its orphaned load sampler stopped; restarted |
| 08:14 | API-003 | Completed: Pass | the RC file 62/62 (743.6 s), load 82 → 18; RC-50 ties 46 and 36 |
| 08:14 | API-001 | Completed: Pass | 38/38 at load 54 |
| 08:15 | API-004 | Completed: Pass | the diff from the base: three test files |

## Round B (head `5ea653f641`, my clone `/tmp/api685/clone-b`)

| Time (2026-12-01) | Case | Event | Note |
| --- | --- | --- | --- |
| 09:36 | — | Checkpoint | clone, frozen install, `prepare:source`, `build`, `test:integration:prepare` done; load 45 |
| 10:03 | API-B01 | Completed: Pass | the five files: 22 passed, 2 skipped (09:38–10:03, load 18–92) |
| 10:04 | API-B02 | Checkpoint | found: §5.3's header check searched every agent; changed it to the named receiver; §5.3 passes |
| 10:07 | API-B02 | Completed: Pass | NC-1 and the new-check NC-2 fail as they should; the old-check NC-2 passes (the weakness); NC-3 fails as it should; each control reverted |
| 10:08 | API-B03 | Completed: Pass | without the fix: the "Agent Org root" journey times out and the unit spec fails 2; restored: green |
| 10:32 | API-B05 | Checkpoint | the whole unit suite: 9382 passed |
| 10:34 | API-B05 | Completed: Pass | typecheck PASS (969 = baseline) |
| 10:37 | API-B04 | Checkpoint | live suites on the vault: 22 passed; CLIs wrote only to their throwaway config |
| 10:58 | API-B04 | Completed: Pass | no vault or no gate: 21 skipped; fake key: 21 failed; no key: 21 failed (OBS-B1); direct CLI check; no new `~/.claude/projects` folder |

## Round C (head `700ed967d8`, my clone `/tmp/api685/clone-c`; the PM's load rule)

| Time (2026-12-01) | Case | Event | Note |
| --- | --- | --- | --- |
| 11:49 | — | Checkpoint | asked the Solution Designer for an evidence decision on AC-C1's load clause; DEC-C2 received: option (a) |
| 11:56 | API-C02 | Checkpoint | web typecheck PASS at baseline (start load 18) |
| 11:59 | API-C01 | Completed: Pass | 7 spec files green 148; with the product undone 13 red; restored |
| 12:16 | API-C02 | Completed: Pass | `test:nuxt --maxWorkers=2` 6515 passed (11:59–12:16); guards pass |
| 12:38 | API-C03 | Completed: Pass | nodes probe 15/15 with NP-C2; pictures looked at |
| 12:40 | API-C04 | Completed: Pass | projects probe 17/17, PT-E2E-008 0 background reads |
| 12:43 | API-C05 | Checkpoint | desktop stop probe 7/8: SGD-06 (b) sampled after a 263 ms rebind; 3 solo reruns pass |
| 13:26 | API-C06 | Checkpoint | phone bundle built; MSP-105 and MSP-82 pass |
| 13:28 | API-C06 | Completed: Pass | MSP-82 with a temporary wire-log dump: 160 root events, type and kind only; dump reverted |
| 13:30 | API-C05 | Completed: Pass | desktop stop probe 8/8 |

## Round D1 (head `3fabaf9827`, fresh clone `/tmp/api685/fresh-d1`; the PM's load rule)

| Time (2026-12-01) | Case | Event | Note |
| --- | --- | --- | --- |
| 13:33 | API-D01 | Checkpoint | D1 changes `generated/graphql.ts` → fresh-start build; Round B's `typecheck-baseline.json` also qualifies (missed then) |
| 13:44 | API-D01 | Completed: Pass | fresh-start build and the verify steps |
| 13:47 | API-D02 | Checkpoint | D1 tests green (23 + 26); red with the product undone (8 + 2) |
| 13:51 | API-D03 | Checkpoint | MSP-102 and MSP-685-1 pass; pictures looked at |
| 13:57 | API-D03 | Completed: Pass | MSP-685-1 red with only the web change undone; restored and phone bundle rebuilt |
| 14:00 | API-D02 | Completed: Pass | my feed case for the background-task notice: green, red without the feed change |
| 14:10 | API-D04 | Checkpoint | both typechecks at baseline; codegen current; guards pass |
| 14:31 | API-D04 | Checkpoint | server unit 9406 passed |
| 14:54 | API-D04 | Completed: Pass | web 6520 passed |

## Round D2 (head `863bc94abd`, my clone `/tmp/api685/clone-d2`; the PM's load rule)

| Time (2026-12-01) | Case | Event | Note |
| --- | --- | --- | --- |
| 15:30 | — | Checkpoint | clone built (server, phone bundle); MSP-685-3 written for the two "Still Required" items |
| 15:37 | API-E02 | Checkpoint | run 1: MSP-124, MSP-685-2 pass; MSP-685-3 fails after the Stop (the Stop ends the scripted run and cancels the queue: wrong expectation) |
| 15:41 | API-E02 | Checkpoint | run 2: queued rows missing after a reload while still held |
| 15:47 | API-E02 | Checkpoint | diagnostic: alpha's peer-run snapshot has no `input_state` (OBS-D2-1); diagnostic removed |
| 15:54 | API-E02 | Checkpoint | run 3: all three pass (reload recorded, not asserted) |
| 15:58 | API-E01 | Completed: Pass | specs 35 green; 6 red with D2 undone |
| 16:04 | API-E02 | Completed: Pass | MSP-685-2 and MSP-685-3 red with D2 undone; restored, phone bundle rebuilt |
| 16:18 | API-E03 | Completed: Pass | RC file 62/62 with RC-35 |
| 16:32 | API-E04 | Completed: Pass | web typecheck, guards, `test:nuxt` 6525 |

## Round E (pinned `960a28f887` and `c4fbff6be3`; my clone `/tmp/api685/clone-e`; no wait loops)

| Time | Case | Event | Note |
| --- | --- | --- | --- |
| 12-01 16:38 | — | Checkpoint | machine restart wiped `/tmp`; the clone and the control vaults recreated |
| 12-01 20:51 | API-F04 | Checkpoint | live suites at `71851cea6e`: no key, no vault and no gate skip; strict still skips (OBS-E1); real vault 22/22; fake-key control interrupted, not repeated |
| 12-02 05:17 | API-F01 | Completed: Pass | `ps` cause and retry specs 33 green, 10 red (`960a28f887`) |
| 05:18 | API-F03 | Completed: Pass | trace rerun: alpha's `fetch` failed 3 of 18 blocked trials; sent to the Solution Designer → SR-014 (E-9) |
| 05:21 | API-F02 | Checkpoint | the RC run at `960a28f887` stopped (E-9 decided; the heavy file runs once, at E-9) |
| 05:20–05:29 | API-F05 | Completed: Pass | wire spec 12/12; stop probe 8/8 ×3; the judge on real and mutated recordings |
| 05:44 | API-F07 | Completed: Pass | E-9 spec 7 green, 4 red; trace with the connector 0 of 24 blocked (`c4fbff6be3`) |
| 05:59 | API-F02 | Completed: Pass | RC file 61/61 at `c4fbff6be3` |
| 06:04 | API-F04, API-F05 | Completed: Pass | at `c4fbff6be3`: live suites skip with the reason, 22/22; stop probe 8/8 |
| 06:19 | API-F06 | Completed | server unit 9522 passed, 1 base failure (BASE-E1, sent to the Solution Designer); both typechecks PASS |

## Round E2 (head `770cc00f6f`; my clone `/tmp/api685/clone-e`; no wait loops)

| Time (2026-12-02) | Case | Event | Note |
| --- | --- | --- | --- |
| 06:23 | — | Checkpoint | clone at `1d7b13c589`: install (`CI=true`), server build, phone bundle |
| 06:24 | API-G01, API-G02 | Completed: Pass | sandbox 10/10 ×5; liveness spec 5/5 under the minimal PATH |
| 06:25 | API-G05 | Checkpoint | registry test at `1d7b13c589` 7/7; old file 1 failed; future entry 1 passed |
| 06:27 | API-G04 | Completed: Pass | 18 citations checked (load 42: the light check first) |
| 06:43 | API-G07 | Checkpoint | server unit at `1d7b13c589`: 9529 passed, 0 failed |
| 06:44 | API-G05, API-G06 | Completed: Pass | head moved to `770cc00f6f`: registry 6/6 and future 1/1; strict 21 failed with the capability, not strict 21 skipped, strict without the line 21 skipped, spec 2/2 |
| 07:04 | API-G07 | Completed: Pass | server unit 9530 passed; typecheck PASS (969) |
| 07:11 | API-G03 | Completed: Pass | 661's selection 5/5 |
| 07:12 | API-G02b | Completed: Pass (Reused) | IMP-E2-2-02; E2's commit file lists: no product source, no rule file |

## Round E3 (`8754accb99`; clones `/tmp/api685/clone-e` and `/tmp/api685/clone-desk`)

| Time (2026-12-02) | Case | Event | Note |
| --- | --- | --- | --- |
| 07:15 | API-H01 | Completed: Pass | specs green 81/22/13; red 9/9/2 with the product undone |
| 07:20 | API-H02 | Completed: Pass | nodes probe 11/11 |
| 07:30 | — | Checkpoint | packaged desktop built; isolated instance started |
| 07:36–07:55 | API-H03 | Checkpoint | run 1 stopped at the pair step (no timeout set); its stale nodeb used for the unreachable removal |
| 08:03 | API-H03 | Checkpoint | run 2: removal clean, but no step lines captured (dialog closes on success) |
| 08:04 | API-H03 | Completed: Pass | run 3 with an in-page observer: no step lines rendered on success (OBS-E3-1); B's peers and credential rows empty; desktop peers empty |
| 09:04–09:37 | API-H04 | Completed: Pass | web 6617 (started at load 100: my slip), electron 576, server 9533, typechecks, guards |
| 09:40 | API-H03 | Completed: Pass | packaged embedded server answers version 1.5.15-beta.7; instance stopped |

## Round H (`c63eb934eb`; my clone `/tmp/api685h/clone`; one heavy run at a time)

| Time (2026-12-07) | Case | Event | Note |
| --- | --- | --- | --- |
| 13:56 | API-I04 | Completed: Pass | guards and the audit |
| 13:56 | API-I01 | Completed: Pass | spec fix 8/8; base 1 failed |
| 13:57 | API-I02 | Checkpoint | X1, X2: a pick is never released (OBS-H-1) |
| 13:59–14:08 | API-I03 | Environment | probe-h, h2, h3: Vite cold optimize; a strict-mode locator in my B-009 (fixed with `:not([inert])`); Chrome for Testing refuses every `/ws` (OBS-H-2) |
| 14:08–14:15 | API-I03 | Checkpoint | system Chrome: B-008 alone 4/4 Pass; after B-003 1 Pass, 2 Fail (loads 160, 144); B-009 Pass |
| 14:18 | API-I02 | Checkpoint | X3 (pick after the token is cleared, before the scope): Fail on the fix |
| 14:19–14:33 | — | Held | another agent's phone probe running |
| 14:33–14:35 | API-I03 | Completed: **Fail** | d1 Pass (pick after the scope); d2 Fail with the trace: token cleared at 83 ms, pick at 84, scope at 93, default at 119 |
| 14:36 | API-I05 | Started | whole web suite |
| 14:48 | API-I05 | Completed: Pass | 860 files passed, 1 failed (`projectStore.spec.ts`, unrelated; passes alone 3/3; OBS-H-3) |
| 14:49 | API-I06 | Started | `build:mobile-web` in my clone, then the whole phone probe with the system Chrome |
| 15:51 | API-I06 | Completed: Pass | whole phone probe: 131 cases Pass |
| 15:53 | — | Result | **Fail** (AC-H1, Local Fix) → `/code_reviewer` |

## Round H, round 2 (`577287feed`; my clone at that commit)

| Time (2026-12-07) | Case | Event | Note |
| --- | --- | --- | --- |
| 16:07 | API-J02 | Completed: **Fail** | X1–X3 ✓; X4, X5 × at the fix (base ✓) |
| 16:08–16:09 | API-J01 | Completed: Pass | 11 files, 131 tests; the two new cases red at `19d57ba0d5` |
| 16:09–16:11 | API-J04 | Completed: **Fail** | B-010: Back to the Org keeps Artifacts at the fix; the base gives the Org tab |
| 16:11–16:14 | API-J03 | Checkpoint | B-003, B-008, B-009 ×3: Pass (load 7–24) |
| 16:15–16:16 | API-J03 | Completed: Pass | forced gap pick: holds at the fix, lost at `19d57ba0d5` |
| 16:17–16:18 | API-J05 | Completed: Pass | web typecheck |
| 16:22 | — | Result | **Fail** (Local Fix) → `/code_reviewer` |

## Round H, round 3 (`34ecd8c636`; my clone at that commit)

| Time (2026-12-07) | Case | Event | Note |
| --- | --- | --- | --- |
| 16:42 | API-K01 | Completed: Pass | contextual-default 14/14 (base: 4 failed); X1–X5 5/5; 11 files 135/135 |
| 16:43 | API-K03 | Completed: Pass | web typecheck |
| 16:44–16:49 | API-K02 | Checkpoint | B-003/B-008/B-009 ×2 Pass; forced gap holds; Back → the Org's default |
| 16:49–16:51 | API-K02 | Checkpoint | durable B-010: Pass at the fix, Fail with `79b4426c67`'s composable |
| 16:51–16:53 | API-K02 | Completed: Pass | the whole owner-scoped probe, 11/11 |
| 16:55 | — | Result | Pass → `/code_reviewer` (test-code review of B-009, B-010) |
| 16:57–16:59 | API-K04 | Completed: Pass | CR-T-001: B-010 reworked; Pass ×2 at `53e3884c3e`, Fail with `79b4426c67`'s composable |
