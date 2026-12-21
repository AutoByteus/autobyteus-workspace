# Implementation evidence — autobyteus-729 / IR-001

2026-12-21, macOS, Node 22.23.1. Inherited IMP-01/02: 2026-12-16. Each link has the command or procedure, HEAD and raw result; failed first attempts are retained. For reruns and scope see [Checks Run](../../../implementation-handoff.md#checks-run).

| Log | Result excerpt |
| --- | --- |
| [IMP-01-quiet-stop-red](IMP-01-quiet-stop-red.log) | `Tests  1 failed  /  45 skipped (46)` |
| [IMP-02-quiet-stop-green](IMP-02-quiet-stop-green.log) | `Tests  46 passed (46)` |
| [IMP-03-source](IMP-03-source.log) | `90 source files within size and delta limits` |
| [IMP-04-team](IMP-04-team.log) | `Tests  42 passed (42)` |
| [IMP-05-live](IMP-05-live.log) | `Tests  1 failed  /  7 passed (8)` |
| [IMP-06-live](IMP-06-live.log) | `Tests  26 passed (26)` |
| [IMP-07-delegation](IMP-07-delegation.log) | `Tests  99 passed (99)` |
| [IMP-08-focused-types](IMP-08-focused-types.log) | `69 changed TS files; 23 issues` |
| [IMP-09-catalog](IMP-09-catalog.log) | `Tests  3 failed  /  37 passed (40)` |
| [IMP-10-catalog](IMP-10-catalog.log) | `Tests  67 passed (67)` |
| [IMP-11-tools](IMP-11-tools.log) | `Tests  29 passed (29)` |
| [IMP-12-lanes](IMP-12-lanes.log) | `Tests  80 passed (80)` |
| [IMP-13-focused-types](IMP-13-focused-types.log) | `73 changed TS files; 47 issues` |
| [IMP-14-focused-types](IMP-14-focused-types.log) | `73 changed TS files; 4 issues` |
| [IMP-15-bindings](IMP-15-bindings.log) | `Tests  1 passed (1)` |
| [IMP-16-focused-types](IMP-16-focused-types.log) | `73 changed TS files; 0 issues` |
| [IMP-17-server](IMP-17-server.log) | `Tests  129 passed (129)` |
| [IMP-18-draft](IMP-18-draft.log) | `Tests  10 passed (10)` |
| [IMP-19-store](IMP-19-store.log) | `Tests  5 failed  /  30 passed (35)` |
| [IMP-20-store](IMP-20-store.log) | `Tests  36 passed (36)` |
| [IMP-21-copies](IMP-21-copies.log) | `Tests  25 passed (25)` |
| [IMP-22-desktop](IMP-22-desktop.log) | `Tests  12 failed  /  42 passed (54)` |
| [IMP-23-mobile](IMP-23-mobile.log) | `Tests  21 passed (21)` |
| [IMP-24-desktop](IMP-24-desktop.log) | `Tests  1 failed  /  54 passed (55)` |
| [IMP-25-refresh](IMP-25-refresh.log) | `Tests  1 failed  /  14 skipped (15)` |
| [IMP-26-focused-types](IMP-26-focused-types.log) | `exit=2` |
| [IMP-27-sequence](IMP-27-sequence.log) | `Tests  1 failed  /  65 passed (66)` |
| [IMP-28-settings](IMP-28-settings.log) | `Tests  1 failed  /  77 passed (78)` |
| [IMP-29-mobile-demo](IMP-29-mobile-demo.log) | `Tests  79 passed (79)` |
| [IMP-30-focused-types](IMP-30-focused-types.log) | `exit=0` |
| [IMP-31-render](IMP-31-render.log) | `Tests  1 passed (1)` |
| [IMP-32-render](IMP-32-render.log) | `Tests  1 passed (1)` |
| [IMP-33-manager](IMP-33-manager.log) | `Tests  18 passed (18)` |
| [IMP-34-demo-history](IMP-34-demo-history.log) | `Tests  118 passed (118)` |
| [IMP-35-focused-types](IMP-35-focused-types.log) | `exit=0` |
| [IMP-36-related](IMP-36-related.log) | `Tests  35 passed (35)` |
| [IMP-37-server-types](IMP-37-server-types.log) | `[typecheck] production errors: 0; test-file errors: 773 in 265 files (baseline 840 in 272 files)` |
| [IMP-38-server-baseline](IMP-38-server-baseline.log) | `[typecheck] production errors: 0; test-file errors: 773 in 265 files (baseline 840 in 272 files); [typecheck] baseline written: 773 errors in 265 files (was 840 in 272)` |
| [IMP-39-web-types](IMP-39-web-types.log) | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files); [typecheck] PASS` |
| [IMP-40-settings](IMP-40-settings.log) | `Tests  159 passed (159)` |
| [IMP-41-guards](IMP-41-guards.log) | `check:test-catalog: 3669 test files in 65 groups, 717 folder lines; OK` |
| [IMP-42-cycles](IMP-42-cycles.log) | `new reciprocal folder pairs: 0; review: 13 finding(s) above need a recorded disposition; they do not change the exit status` |
| [IMP-43-contracts](IMP-43-contracts.log) | `[check:contract-dist] PASS: the tracked dist/ of 3 contract packages matches their source.` |
| [IMP-44-server-types](IMP-44-server-types.log) | `[typecheck] production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files); [typecheck] PASS` |
| [IMP-45-routing](IMP-45-routing.log) | `Tests  118 passed (118)` |
| [IMP-46-settings](IMP-46-settings.log) | `Tests  160 passed (160)` |
| [IMP-47-web-types](IMP-47-web-types.log) | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files); [typecheck] PASS` |
| [IMP-48-status-contracts](IMP-48-status-contracts.log) | `# pass 8; # fail 0` |
| [IMP-49-status-readers](IMP-49-status-readers.log) | `Tests  12 passed (12)` |
| [IMP-50-cycles](IMP-50-cycles.log) | `new reciprocal folder pairs: 0; review: 12 finding(s) above need a recorded disposition; they do not change the exit status` |
