# Solution Handoff, round 2: one tap folds (autobyteus-836, phone-fold-composer-836)

- **Result:** `Architecture Design Complete`, SR-013, 2027-01-01. `task_size` Small, `architectural_risk` Low; direct to implementation.
- **Request, the founder's words on v1.5.24-beta.6:** "it feels weird when I have to click like two tabs and then it was collapsed to the keyboard icon ... Why not one tab, right? Whenever I click the middle". "Your current implementation is super nice ... There's like a blue dot. That was perfect." ("Tab" is "tap".)
- **Goal:** with the keyboard open, one plain tap on the conversation closes the keyboard and folds the box.
- **Requirements:** approved by the founder (UC-017, AC-004, DEC-012, REQ-REL-002).
- **Design:** `design-spec.md`, section "SR-013: What Changes". It is the whole change.
- **Scope guard:** no change to the input form, the icon, the dot, Stop or any other rule.
- **Worktree:** `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-fold-one-tap-836`, branch `codex/phone-fold-one-tap-836` (not pushed), on `origin/personal` d8564b8bde. Target: `personal`. Commit with a neutral identity (`git -c user.name=... -c user.email=...@localhost`): this checkout has no git email set, and the machine's name must not be published.
- **To prove:** AC-004 with a real software keyboard: Android app, Chrome on Android, iOS Simulator. Look at the two size changes: at the latest message it stays in view, and a reader further up keeps the place (AC-017). The steps of the first round are in `evidence/implementation/january/IMP-08-preview-steps.md`.
- **Reuse:** everything else was proved for v1.5.24-beta.6; rerun only what this change touches.
- **Records of round 1** (`implementation-handoff.md`, `api-e2e-*`, `release-deployment-report.md` and the others) stay; add to them, don't rewrite them.
- **Release:** one new beta after the merge (REQ-REL-002), on the founder's word: "remember we need to do a beta releas thanks". No stable release and no store review.
- **Open risk:** a real iPhone is checked only by the founder (DEC-007).
