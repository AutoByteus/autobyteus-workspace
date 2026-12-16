# API/E2E test progress
See api-e2e-execution-coverage-report.md and api-e2e-coverage-investigation.md.

UTC | Case | Event | Result | Note
---|---|---|---|---
2026-12-16T19:09:39Z | API-01 | Started |  |
2026-12-16T19:09:39Z | API-01 | Completed | Pass | Reused per plan; see implementation-handoff.md Checks Run
2026-12-16T19:09:49Z | API-02 | Started |  | ticket cycles and affected callers
2026-12-16T19:10:35Z | API-02 | Completed | Pass | Core callers since CR-001; pnpm check:module-cycles --ticket cdd8c92b0b
2026-12-16T19:10:35Z | API-03 | Started |  |
2026-12-16T19:11:52Z | API-03 | Checkpoint |  | server smoke done; integration prepare
2026-12-16T19:13:54Z | API-03 | Checkpoint |  | 161 pass, NAS-80 guard red; isolate failure; continue web
2026-12-16T19:16:24Z | API-03 | Completed | Fail | Build, integration prep, others and voice route diagnostics (excerpt)
2026-12-16T19:16:24Z | API-04 | Started |  |
2026-12-16T19:17:33Z | API-04 | Checkpoint |  | RS-09 passed; MS-05 needs ordered fixture; SB in progress
2026-12-16T19:17:56Z | API-04 | Checkpoint |  | All SB passed; MS in full
2026-12-16T19:18:30Z | API-04 | Completed | Pass | Scripted AGY + LM Studio endpoints, built server, temporary restart variants
2026-12-16T19:18:30Z | API-03V | Started |  |
2026-12-16T19:18:50Z | API-03V | Completed | Fail | Worker plugin A/B; exact script in evidence
2026-12-16T19:48:25Z | API-03 | Started |  | IR-003 rebuild and harness regression
2026-12-16T19:49:26Z | API-03 | Checkpoint |  | Status CLI invokes another build, invalidated core dist during first tsc. Serialize using status build once.
2026-12-16T19:50:41Z | API-09 | Started |  | Live preflight
2026-12-16T19:50:41Z | API-09 | Completed | Not Tested | Live OpenAI / Gemini preflight
2026-12-16T19:51:50Z | API-03 | Completed | Pass | IR-003 rebuild; conversation-order and ticket cycles (HEAD 6c8ca14ac4, TESTING only since 5ae20e14f3)
2026-12-16T19:51:50Z | API-03V | Started |  | Review IR-003 Vite receipts
2026-12-16T19:51:50Z | API-03V | Completed | Pass | Reused IMP-28 (final code)
2026-12-16T19:51:50Z | API-01 | Started |  | Final worker and type gate receipts
2026-12-16T19:51:50Z | API-01 | Completed | Pass | Reused IMP-30..36 (implementation handoff; final code)
2026-12-16T19:51:50Z | API-05 | Started |  | Linux ARM64 fresh build-only
2026-12-16T19:53:33Z | API-05 | Checkpoint |  | Fresh checkout ready; frozen install and release steps in order, cached Electron/node headers
2026-12-16T19:56:25Z | API-05 | Checkpoint |  | 84 packaging units and Go tests passed; typecheck/build in progress
2026-12-16T19:59:57Z | API-05 | Completed | Pass | Fresh checkout through packaged server startup, build only
2026-12-16T19:59:57Z | API-06 | Started |  | S1 synthetic 31 images, real provider and second send
2026-12-16T20:00:31Z | API-06 | Completed | Pass | S1 synthetic 31 images, real provider and second send
2026-12-16T20:00:31Z | API-07 | Started |  | S2 restore a copy of refused base turn and Continue
2026-12-16T20:01:01Z | API-07 | Completed | Pass | S2 restored copy of base stuck-pristine
2026-12-16T20:01:01Z | API-08 | Started |  | E/G, mixed product path live
2026-12-16T20:01:33Z | API-08 | Completed | Pass | Assembler + SDK E, G and mixed unreadable & wrong MIME
2026-12-16T20:01:33Z | API-09L | Started |  | SDK loopback POST original 1440x3200, shared live probe
2026-12-16T20:02:45Z | API-09L | Completed | Pass | Loopback transport (DEC-013)
2026-12-16T20:02:59Z | API-10 | Started |  | Built base, native agent tool turn + 18 seeded images + 400 + copy + built fix Continue
2026-12-16T20:03:56Z | API-10 | Checkpoint |  | Base tool cycle 3 full images, adaptive thinking retained, marker persisted, stopped
2026-12-16T20:04:11Z | API-10 | Checkpoint |  | Base 400 image_dimensions_too_large. Seeding lost thinking at next preparation: separate AC-005 probe required
2026-12-16T20:11:22Z | API-10 | Completed | Pass | Base GQL + WS live 3, seed 18, real refusal, copied snapshot to fix, Continue
2026-12-16T20:11:22Z | API-09A | Started |  | Founder authorized container test vault import and one live probe; no Mac
2026-12-16T20:12:25Z | API-09A | Completed | Pass | Live OpenAI in Linux container via user-authorized test vault
2026-12-16T20:12:25Z | API-10K | Started |  | Same-process live retained thinking; fixture turn without limits, 18 additional on measured turn
2026-12-16T20:12:59Z | API-10K | Completed | Pass | In-process upgrade fixture: 3 full-size images + live adaptive tool cycle; 18 new images
2026-12-16T20:13:46Z | API-10R | Started |  | Strengthen AC-004: run_metadata.memoryDir is absolute; API-10 sent via the stopped base folder. Keep source offline, map original paths to independent copy; require stored answer.
2026-12-16T20:14:55Z | API-10R | Completed | Pass | Offline original, map original memoryDir to identical isolated copy, Continue from built fix
2026-12-16T20:14:55Z | API-05X | Started |  | Platform boundaries, tools inventory
2026-12-16T20:14:55Z | API-05X | Completed | Not Tested | Other platforms, production signing/notarization and Docker image stages
