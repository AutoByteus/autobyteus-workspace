# Execution coverage · 110 / Round 15
b2185d41a4 vs 243af4955b. Commands from ticket worktree root. Evidence relative to evidence/; IMP-methods.md defines isolated Linux aarch64 Node 22.23.5 environments and commands, exact invocations in each named log header.

## Cases
| ID | Execution | Result | Evidence and observations |
|---|---|---|---|
| API-01 | Reused root Vitest and mutants | Pass | IMP-04a/b one failure each → IMP-06b 52 passed; IMP-07 M4/M5 46 of 47, IMP-07b M1/M2 4 of 5. M7 survives (no sibling write normally); IMP-08b BOUNDARY confirms exact refusal, sibling, restore and only two false overrides. |
| API-02 | Reused Vitest uid 65534, ordinary node separately | Pass | IMP-08 A-user zero effective and bounding, false and spy 0; IMP-10b 52 passed; IMP-09c 5 passed. |
| API-03 | autobyteus-server-ts, clean env, local Vitest with setpriv and preload as logged, temporary HOME/TMPDIR | Pass | API-03.log: both workers uid 65534 CapEff 2 rewrite 0400 successfully; both cases pass, 52/52. |
| API-04 | Reused root Vitest folders and test:unit differential, diff and gates | Pass differential, suite red | IMP-11 13 each policy/service; IMP-05/12/12b 10900 total, failures 6→4: offline web-generated-graphql-current, user-file-routes F11 and F14 both runs, intermittent F9 before vs F3 after (prior isolated repeats linked IMP-methods). Only target files changed status; final schema replaced by API-01 per isolation. IMP-16 RESULT all checks pass; IMP-14a/b production 0 and test baselines 848/85, IMP-15d–f exit 0. |
| API-05 | Clean HOME pnpm 10.28.2, commands in API-05.log | Pass | Ticket mode origin/personal and base 243af4955b → b2185d41a4, 0 new pairs, no graph warnings; web guards and audit exit 0. Node module-type performance warning only. |

## Acceptance-Criteria Proof
- AC-001 Proven API-01/03: IMP-04a,06b,07b M1 and API-03.log show failure on image without override and 5/5 with it.
- AC-002 Proven API-01/03: IMP-04b,06b,07 M4 and API-03.log show failure absent refusal then 47/47 even with nonroot mode bypass.
- AC-003 Proven API-02: IMP-08 A-user and IMP-10b show real chmod path, 52/52.
- AC-004 Proven API-04/05: IMP-16 zero source/assertion edits, IMP-11 both 13/13, IMP-12b only two file fixes, API-05.log no new pairs. F3 also failed twice in prior ticket's isolated IMP-11c-etag-flake-alone.log; not attributed to this change.

## Repository and final confidence
| Category | Score | Basis and limits |
|---|---|---|
| Requirements | 100% | Four direct proofs including controlled removals |
| Changed boundary | 100% | Actual Vitest files and workers under three privilege configurations |
| Integration realism | 95% | Real documents, resolver and filesystem; injected policy and refusal cross-checked against real image and ordinary uid, not live transport |
| Environment | 95% | Real capability split on Linux; other OS not sampled |
| Failure and recovery | 95% | Mutants, refusal, sibling and restoration verified; teardown fallback inspected rather than injected initialization crash |
| UI / shell | N/A | No application change |
| Durable coverage | 95% | Assertions intact; broad refusal mutant needs temporary sibling check, not part of real case |

**Pass, 96.7%** (mean). Broader validation Not Required: live UI or transport would bypass these test-only fixtures. Other operating systems could add portability evidence but no platform behavior was changed. No user-only or blocked cases. No new follow-ups. Scratch directories and preload removed; no live services or user data touched. Existing untracked SDK dist outputs left alone.

Small / Low. No API-owned durable edits. Implementation updated autobyteus-server-ts/tests/unit/config/app-config.test.ts and autobyteus-server-ts/tests/unit/api/graphql/updates/update-notifications-schema.test.ts, reviewed CRR-001. Further test review Not Required.
