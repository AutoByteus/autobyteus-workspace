# Handoff SR-003 — autobyteus-22 → Architecture Review (delta)

- Classification: `Architecture Design Complete`, Medium / High (unchanged). Revises SR-002 (ARCH-REV-002 Pass) on a single path.
- Trigger: the implementation engineer reported a Design Impact (Antigravity, item B).

## The delta

A signed-out Antigravity run fails at the factory's availability check, not at agy's start refusal (E-B12, confirmed at base `4a8c53c0f4`).
- `createBackend` and `restoreBackend` call `assertAvailable` → `listAntigravityModels()` → `agy models`.
- That fails with `AgyDiscoveryError("AGY_SIGN_IN_REQUIRED")` and the fixed text "Not signed in on this node. Run `agy` to sign in."
- So the SR-002 S-B4 mapping (the start refusal, SD-B5) only applies when `agy models` passes and agy then refuses.

Decision DEC-009 (Solution Designer, within the direction; user informed):
- In the factory's `assertAvailable`, `AgyDiscoveryError` with diagnostic `AGY_SIGN_IN_REQUIRED` → `RuntimeNotSignedInStartError("antigravity", null)`. This gives the shared text with no "said" clause.
- Other diagnostics are unchanged. The capability and its rule that "provider output never becomes a user-facing error" are unchanged.
- REQ-B4/AC-B5 get this one exception.
- The start-refusal mapping stays for the second path.
- One existing factory test changes its expected text.

Changed sections:
- `design-spec.md`: S-B4 step 0, the BEH-B4 row, the Data Contract examples, the file mapping
- `requirements-doc.md`: BEH-B4, REQ-B4, AC-B5, DEC-009
- `investigation-notes.md`: E-B12
- `solution-revision-record.md`: SR-003

Documents are in `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/tickets/in-progress/autobyteus-22-small-follow-ups/`.

## State of implementation

- Commits: bbdfa40194 (A) and 642ccda7d8 (B shared error + Codex).
- Step 3 is in progress: Claude, Grok, C, D.1/D.2 and E continue.
- The Antigravity part of step 3 waits for this review.
- The merge hold applies, and D.3 still waits for DEC-005.
