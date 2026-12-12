# API/E2E Test Progress — autobyteus-781 iOS release fix (SR-017)

| Time | Case | Event | Result | Notes |
| --- | --- | --- | --- | --- |
| 2026-12-12 00:32 | API-S0 | Started | | fresh clone of the tag 7a2d6fab58, the job's steps, my simulator |
| 2026-12-12 00:40 | API-S0 | Completed | Pass (reproduced) | smoke exit 2, 4 ApplicationsRealNodeUITests skips, as on the runner; contract check exit 0. My own name-list patch run after it was stopped: SR-017 had chosen the suffix rule |
| 2026-12-12 00:42 | R-S1 | Completed | Pass | light reruns on the fix tree: contract check passed, bash -n ok, derivation under /bin/bash 3.2.57 = 2 fixed + Applications/NativeMedia/NativeVideo RealNodeUITests, no class name in the script |
| 2026-12-12 00:43 | API-S1, API-S2 | Started | | fresh clone of 123da58dc4, the job's steps, smoke; then the throwaway class. Load 282 (another agent's VM, 60% CPU idle); light work done first |
| 2026-12-12 00:52 | API-S1 | Completed | Pass | every job step exit 0; smoke 9 passed, no skips, leaves out the 3 real-node classes |
| 2026-12-12 00:52 | API-S2 | Completed | Pass | ZzzRealNodeUITests compiled into the target, left out, exit 0; file removed |
| 2026-12-12 00:54 | cleanup | Completed | Pass | simulator, clones, DerivedData, temp root removed |
