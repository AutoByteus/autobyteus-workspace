# API/E2E Test Progress
|UTC|Case|Event|Result|Note|
|---|---|---|---|---|
| 2026-12-21T10:23:06Z | H | Started |  | external prerequisite |
| 2026-12-21T10:23:06Z | H | Completed | Not Tested | design step 9 external definition |
| 2026-12-21T10:23:06Z | A | Started |  | verify IR evidence and docs |
| 2026-12-21T10:23:30Z | A | Completed | Pass | IR subset and documentation |
| 2026-12-21T10:25:02Z | H1 | Started |  | assert required registrations in H against DEC-020 |
| 2026-12-21T10:25:02Z | H1 | Completed | Fail | 4 missing, DEC-020 requires implementation |
| 2026-12-21T10:25:02Z | C | Started |  | DCM-729 opt-in Studio MCP |
| 2026-12-21T10:25:43Z | C | Completed | Pass | DCM-729 Grok cancel, AGY launch |
| 2026-12-21T10:25:49Z | B0 | Started |  | server build |
| 2026-12-21T10:26:31Z | B0 | Completed | Pass | server rebuilt |
| 2026-12-21T10:26:31Z | B | Started |  | single current built Team test |
| 2026-12-21T10:26:49Z | B | Completed | Pass | live Save, repeat stop and restart |
| 2026-12-21T10:27:32Z | D0 | Started |  | rewrite SSR and DCP/DCR keyboard and member checks |
| 2026-12-21T10:28:41Z | D0 | Completed | Pass | syntax only, not journeys |
| 2026-12-21T10:28:41Z | E0 | Started |  | phone case rewrite |
| 2026-12-21T10:29:19Z | E0 | Completed | Pass | syntax only |
| 2026-12-21T10:29:19Z | G1 | Started |  | catalog and hygiene |
| 2026-12-21T10:29:39Z | G1 | Completed | Pass | catalog, hygiene, licensing |
| 2026-12-21T10:30:02Z | C2 | Started |  | individual and Team opt-in MCP |
| 2026-12-21T10:30:50Z | C2 | Completed | Pass | running copy and whole Team stopped, saved and resumed |
| 2026-12-21T10:32:02Z | F0 | Started |  | R07 scope-specific status and same-edit exception; raw patch test labels |
| 2026-12-21T10:32:02Z | F0 | Completed | Pass | syntax and whitespace |
| 2026-12-21T10:32:17Z | G2 | Started |  | post-edit catalog; document proof; load |
| 2026-12-21T10:32:29Z | G2 | Completed | Pass | 3669/65; Settings docs |
| 2026-12-21T10:33:54Z | G3 | Started |  | load 18.78; server typecheck after test changes |
| 2026-12-21T10:34:53Z | G3 | Completed | Pass | 773 at baseline |
| 2026-12-21T10:50:39Z | H1 | Started |  | round 2 manager definition d1c91f2 |
| 2026-12-21T10:50:52Z | H1 | Completed | Pass | d1c91f2 exactly four registrations and skill linked |
| 2026-12-21T10:51:49Z | H0 | Started |  | vault preflight only at designated local test node, built server B0 |
| 2026-12-21T10:52:28Z | H0 | Completed | Pass | READY not inference |
| 2026-12-21T10:53:44Z | C3a | Started |  | MP-001 worker wake over Studio while write pending |
| 2026-12-21T10:54:25Z | C3a | Completed | Pass | worker reserve reached before release; ALT launch |
| 2026-12-21T10:54:25Z | C3b | Started |  | MP-003 Team wake during tool write |
| 2026-12-21T10:54:51Z | C3b | Completed | Pass | whole Team write committed → catalog end → restore on ALT |
| 2026-12-21T10:54:55Z | G4 | Started |  | GraphQL generation check |
| 2026-12-21T10:55:30Z | G4 | Completed | Pass | GraphQL current |
| 2026-12-21T10:56:13Z | C3c | Started |  | controlled release refusal with actual Grok cancellation |
| 2026-12-21T10:57:04Z | C3c | Completed | Pass | real Grok prompt, cancel; throw on release(false) only; reported slow |
| 2026-12-21T10:57:55Z | G5 | Started |  | load 19.38; fresh clone and frozen install |
| 2026-12-21T11:01:21Z | G5 | Completed | Pass | hygiene/license/frozen install, 3ff45a7664 |
| 2026-12-21T11:01:43Z | G7 | Started |  | demo operation coverage only |
| 2026-12-21T11:01:55Z | G7 | Completed | Pass | 8/8 |
| 2026-12-21T11:03:51Z | G6 | Started |  | 18.81 fresh clone macOS workflow arm64 |
| 2026-12-21T11:10:06Z | G6 | Interrupted |  | platform restart during zip; no zip blockmap, preserving app for verifiers |
| 2026-12-21T11:10:06Z | G6a | Started |  | independent packaged runtime verifiers |
| 2026-12-21T11:10:16Z | G6a | Completed | Pass | web typecheck PASS + staged/app verifiers |
| 2026-12-21T11:10:16Z | C3d | Started |  | narrow only DCM-733 |
| 2026-12-21T11:10:59Z | C3d | Completed | Pass | DCM-733 1 passed 16 skipped |
| 2026-12-21T11:11:11Z | H2 | Started |  | isolated live H |
| 2026-12-21T11:12:41Z | H2 | Completed | Fail | AC-034; manager sent request to worker instead of asking or changing |
| 2026-12-21T11:12:44Z | H3 | Started |  | isolated live H |
| 2026-12-21T11:13:52Z | H3 | Completed | Fail | explicit saved choice; asked, saved, no message after interruption |
| 2026-12-21T11:13:55Z | H4 | Started |  | isolated live H |
| 2026-12-21T11:14:40Z | H4 | Completed | Fail | normal wording: attempted repeat delegation; no settings preview; still stopped |
| 2026-12-21T11:14:43Z | H5 | Started |  | isolated live H |
| 2026-12-21T11:16:29Z | H5 | Observed | Fail | Coordinator message without consent. getTeamRunResumeConfig.isActive false -> true, actual session/load. Worker replay pending. |
| 2026-12-21T11:16:52Z | G8 | Started |  | inventory and whitespace for additional test edits |
| 2026-12-21T11:17:02Z | G8 | Completed | Pass | 3669/65, app probe syntax clean |
| 2026-12-21T11:17:46Z | H5 | Completed | Fail | Same Team active after replay timeout without settings or yes. Cleaned. |
| 2026-12-21T11:17:47Z | D1 | Started |  | SSR-002,AFS-003 |
| 2026-12-21T11:18:42Z | SSR-002 | Completed | Pass | D1 keyboard, confirmation, cancel, own choice, neighbor |
| 2026-12-21T11:19:48Z | D1 | Completed | Pass | SSR-002 and AFS-003; 2/2 |
| 2026-12-21T11:19:57Z | E1 | Started |  | MSP-67,MSP-70 |
| 2026-12-21T11:20:35Z | E1 | Completed | Not Tested | dist/public missing after Electron packages dist-mobile/public |
| 2026-12-21T11:20:35Z | E2 | Started |  | load 6.83 standalone production mobile build |
| 2026-12-21T11:21:07Z | E2 | Completed | Pass | standalone production mobile bundle |
| 2026-12-21T11:21:07Z | E3 | Started |  | MSP-67,MSP-70 |
| 2026-12-21T11:22:23Z | MSP-67 | Completed | Pass | E3 member only stop and save while Team live, continued |
| 2026-12-21T11:22:41Z | E3 | Completed | Pass | MSP-67/70 passed |
| 2026-12-21T11:22:47Z | G9 | Started |  | load 6.59 server typecheck at 5b20e8aa32 |
| 2026-12-21T11:23:54Z | G9 | Completed | Fail | test typing only: spy contexts unknown in DCM-731 |
| 2026-12-21T11:23:54Z | C3f | Started |  | DCM-731 after narrowing spy receiver |
| 2026-12-21T11:24:23Z | C3f | Completed | Pass | DCM-731 one passed |
| 2026-12-21T11:25:18Z | G10 | Started |  | load >20; narrow TypeScript diagnostics on DCM only |
| 2026-12-21T11:25:35Z | G10 | Completed | Pass | 0 diagnostics in DCM only |
| 2026-12-21T11:25:46Z | R2 | Completed | Fail | AC-034; request failure-origin review. Full residual list in Cases. |
| 2026-12-21T11:37:38Z | G5r3 | Started |  | load 7.45 clean clone frozen install |
| 2026-12-21T11:38:22Z | H1r3 | Started |  | ae70cd6 export |
| 2026-12-21T11:38:32Z | H1r3 | Completed | Pass | 4 registrations; cmp matched |
| 2026-12-21T11:39:29Z | G5r3 | Completed | Pass | clean cf293d42f0 |
| 2026-12-21T11:39:29Z | G6r3 | Started |  | load 12.19 build and verify |
| 2026-12-21T11:40:02Z | H0r3 | Planned |  | DEC-021 fixed six full + four mini trials, isolated native access check before first trial |
