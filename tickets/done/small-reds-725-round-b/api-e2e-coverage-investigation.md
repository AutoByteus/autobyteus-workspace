# API/E2E Coverage Investigation — small-reds-725, Round B

## Meta

- Requirements: `requirements-doc.md` (Round B; REQ-B1, B1g, B2a, B2b, B2c (moved out, SR-002), B3a, B3b, BX). Design: `design-spec.md`. Implementation: `implementation-handoff.md` (IR-001), one commit `ec86f0a7e3` on `5838dae16b` (work on `bade199959`, rebased cleanly). Follow-ups: `follow-ups.md` (FU-001 product, FU-002 stale test; both urgent).
- Design review / code review: `N/A — not applicable` (direct, Medium/Low). API/E2E revision `API-REV-001`, round 1.

## Rebase Plan Check (reusing-test-results.md)

- The base changed the work journal, the conversation-activity inspector and `agy-failure-cli.mjs` (`git diff --name-only bade199959 5838dae16b`).
- None of Round B's changed files uses that fixture or reads journal rendering.
- The implementation's meeting point: the typecheck, and the new upstream test checked as not a B1 reader. So its runs stand.

## Review Findings

- **B1 (16 server e2e files):**
  - Each switches its socket reader to the shared `agentStreamFramesOf` (a batch as its items); no assertion changed.
  - The Claude lifecycle sampler reads the status once per received message, then checks each unpacked text frame. That is the same moment as before.
  - `agy-runtime-stop-recovery-live` unpacks an Org `agent_presentation_batch` as `{ kind: "agent_presentation", …item }`. That matches the product's batch shape (`root-execution-event-sequenced-shape.ts:63`: items `{member_address, agent_run_id, message}`) and the web's handling (`agentOrgExecutionContext.ts:219-220`).
- **B2a:** both tests resolve their temp folders at creation.
- **B3b:**
  - `test-support/live-e2e/agy-live-model.mjs` holds the one model, the override, the catalog query and `pickOfferedAgyModel`. The server helper re-exports them (API unchanged).
  - The three probes call the preflight after their server is up, so the implementation's retired-model red, which lists the offered models from the server's catalog, also proves the probes' start fix (`.env` folder made; the server migrates its own database).
- **Urgent follow-ups:** FU-001 (product, Windows launcher; confirmed by the Solution Designer) and FU-002 (`skill-update-notice-live` expects the pre-320 wording; red on the base) are marked `Urgent: Yes` with Sent empty. The Solution Designer sends them.

## Planned Cases

| Case | Criteria | Kind | Steps |
| --- | --- | --- | --- |
| API-01 | AC-B2a | Rerun (cheap) | `node --test scripts/desktop-package/*.test.mjs`; `python3 -m unittest discover -s scripts/tests -p 'test_desktop_release*.py'`, both with the default `TMPDIR` |
| API-R1 | AC-B1, AC-B1g, AC-B2b, AC-B3a, AC-B3b, AC-BZ | Reused | the implementation's evidence: Claude lifecycle 4/4; transport 9/9; 16 files load; AGY unit 7/7; retired-model preflight red; B2b answer; B3a list; typecheck before and after the refresh |
| API-02 | B1 readers, B3b, follow-ups | Review | above |

## Decision

- Proceed: `Yes`. Durable coverage changed by API/E2E: `No`.
