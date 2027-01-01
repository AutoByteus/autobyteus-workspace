# Implementation Revision Record — autobyteus-836

The code and [implementation handoff](implementation-handoff.md) are authoritative.

## Revision Index

| Revision | Trigger | Findings | Classification | Related revisions | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, [solution-handoff.md](solution-handoff.md), January initial | N/A | Initial Baseline | SR-009, SR-010, SR-011; ARCH-REV, CRR, API-REV, DR: N/A | Implementation ready for direct API/E2E |
| IR-002 | Solution Designer, [solution-handoff-2.md](solution-handoff-2.md), founder feedback after beta.6 | N/A | Revised baseline (approved change, not a local defect) | SR-013; ARCH-REV and CRR N/A; prior API-REV-001, DR-001 | Implementation ready for direct API/E2E |

## IR-001 — Run-screen-only phone fold

- Prior authoritative result: N/A. Baseline for January's reduced scope and round 3 Product spec, not December's design. Classification confirmed Medium / Low.
- Behavior: UC-001–005, 017–022; preserved 007–009, 023. AC-001–006, 009, 011–017. No form, native, global setting, stored data or protocol change. REQ-REL-001 (AC-018/019) goes to delivery, not implementation.
- 95e30af6fe: web monitor mounts the existing form through a fold. The gesture owner guards keyboard, selection, interactive cards and dictation, restores focus in the tap and protects against a second tap. Folded controls use the target's draft and Stop. Run viewport and feed-owned resize preserve the view. Includes CSS, local icons, words and tests. 462ed975db adds an integrated draft/return case. Rule 9 baseline fixes ec0b1716a8 and cc1473d258 only isolate a shared-shell fixture and align three Org refusal checks with the current handled outcome.
- Local evidence: IMP-01, 02, 03, 04, 05, 07, 08 in [January evidence](evidence/implementation/january). 255 web files after the two fixture corrections, both type gates, project guards, catalog others units and preview builds. Direct production touch inspection, Chrome and Android app with Gboard, and the iPhone Simulator keyboard tap in the packaged demo. See Checks Run for counts and environments.
- Next: direct API/E2E validation. No independent sign-off yet. Physical iPhone remains the founder's beta check; iPhone viewport panning is browser-owned. Delivery cuts just one qualifying beta after validation and merge, and Solution Designer supplies version and steps.

## IR-002 — Fold and dismiss the keyboard with the same tap

- Prior: IR-001, API-REV-001 pass, DR-001 released v1.5.24-beta.6 with two taps by design. Trigger: the founder tried it and chose one. Solution Designer SR-013, UC-017 / AC-004 / DEC-012, Product TR-004 corrected (52b6eadf). No finding IDs or independent reviews. New scope Small / Low.
- 40bb835e09: in autobyteus-web/composables/agentInput/usePhoneComposerFold.ts, blur a focused text field and fold without branching on prior keyboard visibility. Preserve dictation, already folded, Back, repeat tap and all earlier guards. Revised composables/mobile/__tests__/usePhoneComposerFold.spec.ts and docs/remote_access.md only. Form, icon, dot, Stop, scroll owner and wrappers untouched.
- Checks: IMP-09–14 in [round 2 handoff](implementation-handoff.md) and [evidence](evidence/implementation/one-tap/). Three failures on the old behavior → 75 focused tests passing. Type gates, guards and scoped others passed. Android app and Chrome with Gboard, and paired iPhone Simulator: one tap, latest visible and reader's position kept. The iOS absolute AX coordinate comparison was invalid (identical rendered screenshots); request check passed after correcting the scratch locator. No production workaround.
- Current: ready for independent API/E2E. No physical iPhone proof (founder, DEC-007). REQ-REL-002: one qualifying beta after validation and merge, AC-018/019; no stable or store review.
