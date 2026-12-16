# Solution Revision Record

The current requirements, investigation notes, design spec and supplements are authoritative; this record indexes their changes and approval impact.

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-127, screenshots, probes) | N/A | N/A | Approved | UC-001..UC-011, REQ-001..REQ-009, AC-001..AC-011, DEC-001..DEC-009 | Approved within the direction; user informed |
| SR-002 | Requirements (evidence + user decision) | Founder in my conversation, 2026-12-16: Claude Agent SDK comparison; "let's just do the shrink. Do not do automatic compact" | N/A | Approved (SR-001) | Approved | DEC-001 (now the founder's), Non-Goals; FU-003 | Intended behavior unchanged; approval confirmed by the founder |
| SR-003 | Requirements (found in design) + Design | Architecture investigation: `probes/mislabel-probe.ts` (Measured), reducer measurements | N/A | Approved (SR-002) | Approved; design `Ready` | UC-008 (64 MP), UC-012, REQ-010, AC-012, DEC-010, DEC-011 | Approved within the direction; user informed; design spec written |
| SR-004 | Requirements (gap from review) + Design Impact | ARCH-REV-001 (Fail): AR-001 Requirement Gap, AR-002/AR-003 Design Impact; residual suggestions | AR-001, AR-002, AR-003 | Approved (SR-003); design Ready | Approved; design `Ready` | UC-013, REQ-011, AC-013, DEC-012; design § Dependency Rules, Ownership Map, Change Scope, Guidance, Risks, Walk | Approved within the direction; user informed; design revised for re-review |
| SR-005 | Design (evidence-only wording) | Implementation IR-002 design deviation note; API/E2E message | N/A | Design `Ready` | Design `Ready` | design § Data Contract (fit result), Interface Boundary Mapping, Ownership Map | Refusal is `{ ok: false }` with no reason text (nothing read it); no behavior or requirement change |
| SR-006 | Evidence Decision | API/E2E request for AC-009 (`evidence/API-09.log`: only the Anthropic key in the test vault) | N/A | Approved | Approved | AC-009, REQ-007, DEC-013 | Loopback OpenAI-compatible endpoint with the real SDK proves unchanged bytes; real external acceptance accepted as untested (low, unchanged by this ticket) |
| SR-007 | Evidence | The founder's live OpenAI test: key imported into the container's test vault by him; probe PASS (`evidence/API-09A.log`) | N/A | Approved | Approved | AC-009, DEC-013 | DEC-013's untested scope closed by live evidence; the Mac path cancelled |
| SR-008 | Evidence (record) | Delivery DR-001: base refresh to origin/personal d14d61cc60 conflicted in `docs/design-cases.md` (autobyteus-314 added Cases 57–59) | N/A | Approved | Approved | none | Our AR-002 case renumbered to Case 60 with its old number named; design spec reference updated; no requirement or design change |
| SR-009 | Requirements (user decision) | The founder in my conversation, 2026-12-16: "This ticket needs to do a beta release, okay? Add this in the requirement." | N/A | Approved | Approved | DEC-009, REQ-012, AC-014, Non-Goals | A beta release is now in scope (next unused beta per RELEASE.md); no design change |
| SR-010 | Requirements (user decision) | The founder in my conversation, 2026-12-16: "there's no need to release just finalize the tickets … another agent team … will do the release after you finalize" | N/A | Approved (SR-009) | Approved | DEC-009; REQ-012 and AC-014 removed; Non-Goals | No release; finalize only |

## Revision Entries

### SR-010 — The founder withdraws the beta release

- Trigger: the founder, 2026-12-16, in my conversation: "wait a moment there's no need to release just finalize the tickets yeah finalize the reason is that there's another agent team which is will do the release after you finalize".
- Change: DEC-009 back to no release (finalize only); REQ-012 and AC-014 (SR-009) removed; Non-Goals: a release.
- Approval: the founder. No design or source change.

### SR-009 — The founder asks for a beta release

- Trigger: the founder, 2026-12-16, in my conversation: "This ticket needs to do a beta release, okay? Add this in the requirement." The Task allows exactly this: "if he does, the delivery engineer cuts the next unused beta per RELEASE.md".
- Change: DEC-009 (release: the next unused beta after the merge), REQ-012, AC-014; Non-Goals now exclude only a stable release.
- Approval: the founder. No design or source change; the delivery engineer owns the release.

### SR-008 — Design case renumbered at the base refresh

- Trigger: the delivery engineer's DR-001: `git merge origin/personal` (5063272bc2 → d14d61cc60) conflicted in `docs/design-cases.md`; autobyteus-314 merged its own Cases 57–59.
- Change: incoming Cases 57–59 kept unchanged; this ticket's AR-002 case appended as Case 60, its heading naming the old number ("Cited as Case 57 …"), as the file's own numbering rule says. `design-spec.md` Change Scope cites Case 60. Earlier records (SR-004 entry, `handoff-solution-design.md`, the architecture review records) keep "case 57" as history; the case's note links them.
- No requirement, design or source change.

### SR-007 — AC-009 live evidence; DEC-013 closed

- Trigger: the founder asked for a live OpenAI test, first understood as on his Mac, then clarified: the container's own test vault. He imported the key himself ("Okay, now I put it there …"); the Mac launch and Mac probe were cancelled through `/project_task_manager` before anything ran.
- Evidence: `evidence/API-09A.log`: `probes/openai-image-probe.mjs --live` at a6870f526d on Linux arm64, Node 22.23.5: PASS, 1 request, HTTP 200, original and wire sha256 equal.
- Effect: DEC-013's accepted untested scope (real non-Anthropic acceptance) is now verified; no requirement or design change.

### SR-006 — Evidence decision DEC-013 (AC-009)

- Trigger: the API/E2E engineer's evidence request; `pnpm test-vault status`: READY, only `provider.anthropic.api-key` configured.
- Decision: DEC-013 option (b): a loopback OpenAI-compatible endpoint through `LLMFactory`'s endpoint option, real OpenAI SDK and renderer, asserting the outgoing image payload's sha256 equals the original image (> 3000 px). Untested scope: a real non-Anthropic provider accepting that request; low, because the bytes equal the base's. Not taken: obtaining another provider's key (a credential, would need the user).
- Decided by: Solution Designer (low, bounded risk); user informed. No requirement or design change; no follow-up.

### SR-005 — Design wording synced to IR-002

- Trigger: `implementation-handoff.md` § CR-001 cleanup and design sync (IR-002); the API/E2E engineer's note.
- Change: the fit result and `ImageFitter.prepare` refusal are `{ ok: false }` (the reason text had no production reader and was removed under Principles 3 and 17, DESIGN.md rule 11); the fitter decides whether to refuse. `SanitizedMediaInput.diagnostics` became one message string per omission (same messages). No requirement, behavior or structure change; approval unaffected.

### SR-004 — Architecture review ARCH-REV-001 resolved

- Phase and classification: `Requirement Gap` (AR-001) resolved within the direction; `Design Impact` (AR-002, AR-003).
- Triggering evidence: `design-review-report.md` (ARCH-REV-001, Fail, commit 4d3e196bc1); probe `evidence/unreadable-image-probe-base.json` (an HTML page under `.jpg`: 400 "Could not process image"; a truncated and a damaged JPEG with readable headers: accepted).
- AR-001: the requirements said both "sent as today" and "left out" for an image whose bytes cannot be identified. Settled: UC-013, REQ-011, AC-013, DEC-012: left out with the "invalid" diagnostic; a within-limit image with a readable header but damaged data is sent unchanged (out of scope, measured accepted).
- AR-002: `ImageSendLimits` moved to `llm/utils/image-fit/image-send-limits.ts`; the Claude value stays with the Claude rows; `ModelMediaFacts` is structural (no edge to `models.ts`); every planned import listed; `pnpm check:module-cycles` named. Design case 57 added to `docs/design-cases.md`.
- AR-003: `GLOSSARY.md` added to the Change Scope (send limits, prepared image, reduced copy).
- Residual suggestions adopted: worker ref'd while a job runs; the file-identity cache key from the sanitizer's `stat` before the read; deterministic refusals cached; zlib note in R-003; latency and Stop accepted as R-006, with the S1 first request after a restart in QR-001 evidence.
- Prior / current status: requirements `Approved` (SR-003) / `Approved` (SR-004); design `Ready` (revised).
- Intended behavior changed: `Yes` (UC-013), within the Task's direction; approval: Solution Designer, user informed in my conversation, 2026-12-16.
- Next action: architecture re-review.
- Re-review: ARCH-REV-002 Pass (2026-12-16), informational; the reviewer handed off to `/implementation_engineer`. Its writing-only Low AR-004 (UC-013 missing from the spine inventory rows; the old `prepare` signature in the DS-003 chain) corrected in `design-spec.md` by the Solution Designer; no design change.


### SR-003 — Mislabelled images join the fix; the design

- Phase and classification: Requirements gap found in design (within the direction) and the first design.
- Triggering evidence: AF-003/AF-004 (Claude refuses an image whose `media_type` differs from its bytes; the renderer labels by extension, or JPEG for every non-path source); AF-009..AF-011 (reducer speed, determinism, synchronous CPU).
- Prior / current status: requirements `Approved` (SR-002) / `Approved` (SR-003); design `Ready`.
- IDs affected: UC-008 (adds "over 64 megapixels"), UC-012, REQ-010, AC-012, DEC-010, DEC-011; Scope Guardrail In Scope adds UC-012.
- Intended behavior changed: `Yes`, within the Task's direction ("fix for the whole class: a long run must never end in a state where every request fails because of an image the provider refuses"); no `Needs user` decision.
- Approval: Solution Designer within the direction; user informed in my conversation, 2026-12-16.
- Design: `design-spec.md` (this round).
- Next action: classification and handoff.

### SR-002 — The founder confirms shrinking only; automatic compaction is a later ticket

- Phase and classification: Requirements, `Evidence-only clarification` plus a user decision that confirms the approved behavior.
- Triggering evidence: the founder asked why the Claude Agent SDK never shows this error. Read in the shipped `@anthropic-ai/claude-agent-sdk-linux-arm64@0.3.280` binary: it bounds images to 2000 × 2000 px and 5 MB base64 at intake (Read tool, pasted images), per-model `image_limits` override, and on the many-image refusal only suggests `/compact` (investigation notes, External Contracts). I proposed shrinking plus automatic compaction on a refusal; the founder decided: "let's just do the shrink. Do not do automatic compact … if we still experience problem in the future … our next ticket will do automatic compact".
- Prior / current authoritative status: requirements `Approved` / `Approved`.
- IDs affected: DEC-001 (owner now the founder), Scope Guardrail Non-Goals (no automatic compaction), FU-003 added.
- Intended behavior changed: `No` (SR-001 already chose prevention only).
- Approval: the founder, 2026-12-16, in my conversation.
- Design/review basis: design not yet written; it covers shrinking only.
- Next action: architecture design.

### SR-001 — Claude requests never carry an image over the send limits; stuck runs recover

- Phase and classification: Requirements, `Initial Baseline`.
- Triggering evidence: the Task and its four screenshots; code reading; the provider's vision docs; probes `provider-rule-probe.ts` (cases A–H, Measured) and `stuck-run-probe.ts` (S1, S2, Reproduced) on the base `5063272bc2`.
- Triggering finding IDs: N/A.
- Prior authoritative status: N/A.
- Current authoritative status: requirements `Approved`; design not yet written.
- IDs affected: UC-001..UC-011, REQ-001..REQ-009, AC-001..AC-011, QR-001..QR-003, DEC-001..DEC-009; follow-ups FU-001, FU-002.
- Scenario basis: the founder's error (from the screenshots only) and its synthetic reproduction; rejected and unclear scenarios recorded (total request size, a future lower limit, other runtimes, unreadable headers).
- Why recorded: first coherent baseline.
- Canonical sections: all of `requirements-doc.md`; `investigation-notes.md` (all sections except Architecture Investigation Findings).
- Supplements: `probes/synthetic-png.ts`, `probes/provider-rule-probe.ts`, `probes/stuck-run-probe.ts`, `evidence/provider-rule-probe-base.json`, `evidence/stuck-run-probe-base-red.json`, `evidence/stuck-run-restore-continue-base-red.json`.
- Product design evidence: N/A.
- Intended behavior changed: `Yes` (new baseline).
- Approval: Solution Designer within the direction (the Task: "Decide the design yourselves"; no `Needs user` decision; no release, DEC-009); the user informed in my conversation on 2026-12-16.
- Behavior-defining supplement versions: none.
- Design/review basis: N/A (no design yet).
- Classification: N/A before design.
- Handoff: none yet.
- Downstream impact: architecture design next.
- Remaining gaps: R-001 and R-002 go to the design.
- Next action: architecture design.
