# Handoff — Solution Design (autobyteus-127, `anthropic-many-image-limit`)

- Result: `Architecture Design Complete`
- Solution revision: SR-004 (revision after ARCH-REV-001 Fail; earlier handoff: SR-003)
- Task: Project Task autobyteus-127 in Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`, requested by `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`) for the founder.
- Workspace: worktree `/home/autobyteus/workspace/autobyteus-127`, branch `autobyteus-127-anthropic-many-image-limit` (local, not pushed), base `origin/personal` `5063272bc2`; finalization target `origin/personal`. No release (DEC-009) unless the founder asks in my conversation.
- Classification: `task_size: Medium`, `architectural_risk: High` (new runtime dependencies shipped on every platform and a new worker thread; changes the bytes of Claude requests that hold oversized or mislabelled images). Evidence and escalation trigger: `design-spec.md` § Task Size And Architectural Risk.

## Original request and goal

The founder's native-runtime agent on Claude Sonnet 5.5 stopped for good with `400 … image dimensions exceed max allowed size for many-image requests: 3000 pixels`, and Continue repeated it. Find the cause, fix the whole class ("a long run must never end in a state where every request fails because of an image the provider refuses"), recover runs already stuck (proved on a copy), keep neighbours working. Full Task text: `get_project_task` autobyteus-127.

## Cause (plain words, with evidence)

The native runtime resends every image of a run's history at its original size on every request. Claude refuses any image over 3000 px once a request holds more than 20 images, any image over 8000 px, and any image over 10 MB base64 (measured: `evidence/provider-rule-probe-base.json`). The image never leaves the history, so every later request, Continue, a restart and compaction's summary are the same refused request (reproduced: `evidence/stuck-run-probe-base-red.json`, `evidence/stuck-run-restore-continue-base-red.json`). Found in design: Claude also refuses an image whose declared type differs from its bytes, which our renderer causes for a JPEG named `.png` and for every non-path PNG (`evidence/mislabel-probe-base.json`).

## Decided solution (summary)

Claude models declare send limits (2576 px longer side, 5 MB base64). The outbound-media sanitizer prepares each kept image of a Claude request as a data URI labelled from its bytes; images within limits keep their bytes; oversized ones are reduced once per process in a worker thread (jimp 2.3.1 modules, pure JS + WebAssembly WebP, deterministic, measured) and cached (LRU 128 MB); undecodable or > 64 MP images are left out with the existing "invalid" diagnostic. Stored history, pinned media and what the user sees are unchanged; other providers unchanged. No automatic compaction (the founder, SR-002; FU-003 if the problem returns).

## Approval basis

Requirements SR-001 and SR-003: Solution Designer within the Task's direction ("Decide the design yourselves"), user informed in my conversation 2026-12-16. SR-002: the founder's own words, 2026-12-16: "let's just do the shrink. Do not do automatic compact … if we still experience problem in the future … our next ticket will do automatic compact". Design approval by the user: not required.

## Artifacts (absolute paths)

- Requirements: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/requirements-doc.md`
- Investigation notes (AF-001..AF-017 architecture rows): `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/investigation-notes.md`
- Design spec: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/design-spec.md`
- Solution revision record: `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/solution-revision-record.md`
- Follow-ups (FU-001..FU-003, none sent yet): `/home/autobyteus/workspace/autobyteus-127/tickets/in-progress/anthropic-many-image-limit/follow-ups.md`
- Probes: `probes/stuck-run-probe.ts`, `probes/provider-rule-probe.ts`, `probes/mislabel-probe.ts`, `probes/synthetic-png.ts`, `probes/library/*`; evidence: `evidence/*.json` (same folder).

## Open risks

R-001 (one-time prompt-cache restart and possible kept-thinking recovery via 102 on the first request after the upgrade, AC-005), R-002 (platforms, AC-010), R-003 (library upgrade changes reduced bytes once), R-004 (EXIF orientation applied to reduced copies), R-005 (oversized animated GIF reduced to its first frame). No evidence decision has accepted a risk.

## Expected next step

Independent architecture review of the design (configured route), then implementation from the reproduction (`probes/stuck-run-probe.ts`) with a failing unit test first.

## Route

Recorded after `get_handoff_rules`: see the end of this file.

## Route (recorded)

`get_handoff_rules` 2026-12-16: the rule "Architecture Design Complete with task_size=Large or architectural_risk=High" matches (Medium / High) → `/architecture_reviewer`. No other rule matches.

## SR-004 revision (after ARCH-REV-001)

- AR-001 settled in the requirements: UC-013 / REQ-011 / AC-013 / DEC-012 (probe `evidence/unreadable-image-probe-base.json`): non-image bytes are left out with "invalid"; a readable within-limit header with damaged data is sent unchanged (Claude accepts it).
- AR-002: `ImageSendLimits` in `llm/utils/image-fit/image-send-limits.ts`; Claude value with the Claude rows; `ModelMediaFacts` structural; every planned import listed (design § Dependency Rules); `pnpm check:module-cycles` named. Design case 57 in `docs/design-cases.md`.
- AR-003: `GLOSSARY.md` in the Change Scope.
- Residual suggestions adopted (worker ref'd while busy, stat-before-read key, cached deterministic refusals, R-003 zlib, R-006 latency/Stop).
- Route: same rule (Medium / High) → `/architecture_reviewer` for re-review.
