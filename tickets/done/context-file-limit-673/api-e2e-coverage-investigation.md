# API/E2E Coverage Investigation

## Package

- Ticket: autobyteus-673 (context-file-limit-673). Worktree `autobyteus-worktrees/context-file-limit-673`, branch
  `codex/context-file-limit-673`, base `8625dd2787`, code head `7d1dc4bd50`, review docs `7871afa77f`.
- Upstream: requirements SR-003 (REQ-001…006, AC-001…006, DEC-001…004), design SR-003, IR-001, code review CRR-001 Pass
  (held: BS-11 is macOS-only).
- Route: the handoff's Medium / High, reviewed. A Pass goes to `/code_reviewer` for test-code review; a Fail to
  `/code_reviewer` for failure-origin review.
- Working root: `/tmp/api673` (mine). The architecture reviewer's untracked `design-review-report.md` and
  `architecture-review-revision-record.md` are left as they are.

## Existing Coverage Found

| Area | Existing coverage | Gap |
| --- | --- | --- |
| Settings, policy, writer (S-1…S-3) | unit specs, the integration spec with a failing write stream | none at unit level |
| Composer route on the built server | BS-01…BS-11 (BS-10 large files, BS-11 a real full disk, gated) | none |
| **Project Task upload route on the built server** | none: the integration spec covers it with `project-task-context-drafts` **mocked**, so the real store is never between the writer and the route | default settings through the real composition (AR-001 on this route); **a real full disk through the real store** |
| Project Task tools' local copies (S-5) | unit specs | a real `create_task` call under default and set limits, and the agent-facing text |
| Desktop composer | CF-013 (set limits), CF-014 (Settings page, saved empty) | large files under the default settings; the rendered disk-full line |
| Task editor | web specs for the 507 mapping | the rendered disk-full line |
| Phone | MSP-53…55, MSP-122 | none |

## Coverage Plan

| Criteria | Case | Durable? |
| --- | --- | --- |
| AC-001 (REST, memory) | BS-08, BS-10 (gated) | existing |
| AC-001 (desktop composer) | **CF-015**: a 600 MiB `.pptx` and a 3 GiB `.mp4` picked on a delegated agent's composer; node RSS sampled | new, run when named |
| AC-001 (phone) | MSP-122 | existing |
| AC-001, AC-002 (Project Task route) | **BS-12**: 40 MiB stored whole by default; a set limit refuses in the route's envelope; saved empty accepts | new |
| AC-002 (Settings page) | CF-014; BS-09 | existing |
| AC-002, AC-004 (tools) | **MSP-123**: `create_task` copies a local 600 MiB `.pptx` by default; a 10 MiB limit refuses 11 MiB with "Settings → Server Settings"; saved empty copies | new |
| AC-003, AC-004 | specs; CF-013, CF-014, MSP-54 (en and zh-CN lines) | existing |
| AC-005 (composer) | BS-11 (gated, macOS) | existing |
| AC-005 (Project Task route) | **BS-13**: the same 64 MiB volume, a Project Task draft | new, gated |
| AC-005 (rendered) | **CF-016**: images mounted over the composer's draft root and a Project's drafts; the composer (en, zh-CN) and the Task editor lines | new, run when named, macOS |
| AC-006 | doc check | — |
| Suites | server unit and integration, web, typechecks | — |

## Fresh-start build rule

No changed path is a build input (TESTING.md "Fresh-start build"): server and web sources, specs, probes and docs only.
