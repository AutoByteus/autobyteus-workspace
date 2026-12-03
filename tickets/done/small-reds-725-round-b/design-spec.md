# Design Spec — small-reds-725 Round B

- SR-001 · Requirements approved (Solution Designer within the direction) · Status `Ready` · Authorities: architecture-design, design-principles, `DESIGN.md`, `TESTING.md`, `RELEASE.md` (for B2)
- Size / risk: `Medium` / `Low` — test code in three areas (server E2E samplers, release-script tests and one Windows smoke step, live-model constants and web probes) plus one small shared test-support module; no product source; no rule file.
- Escalation: a product defect (stop, report); a needed rule-file change (proposal only).

## Method Per Item

- **B1:** unpack with `agentStreamFramesOf` (`tests/e2e/helpers/agent-stream-frames.ts`); search `SEGMENT_CONTENT"` readers in `autobyteus-server-ts/tests` and `autobyteus-web/tests` that do not unpack batches (gated files included); fix same-cause readers; live lifecycle run. Grok: check usage cheaply first; never wait.
- **B2a:** tests only: each fixture's temp root resolved once at creation. **B2b:** read RELEASE.md (pre-tag list, Workflow Reference), the release helper scripts, the workflows that run these tests, and the beta.8 record; answer per test file. **B2c:** reproduce the shape (`Get-NetIPConfiguration` returning several entries) by reading; select deterministically; prove on the Windows runner as TESTING.md Rule 11 says (if a branch run needs a push the project does not allow, the proof is the push-triggered run after merge: delivery names it).
- **B3a:** one read-only list call with the vault's Gemini/Vertex key (`pnpm test-vault status` to confirm the key exists, without values); if the model is gone, a shared constant with one env override in the server test helpers, used by the three suites. **B3b:** one shared default for the live AGY model readable by both packages (`test-support/agy-live-model.mjs`, imported by `tests/e2e/helpers/agy-live-model.ts` and the three probes); each probe calls the same preflight against its own server's catalog and fails when the model is not offered; remove `AGY_E2E_TOOL_MODEL` and `models[0]` picks.

## Change Scope

- Test code and `test-support/` only; no product source, no rule file. Rule-file wording drafts in `evidence/proposals/` (DEC-B1).

## Guidance

One committed tree; one result; stop background tasks before routing; evidence in `evidence/`; delete only your own files by exact name; no Docker against the real daemon; never touch the vault (read-only use of the Gemini/Vertex and Anthropic keys through the test vault is allowed).
