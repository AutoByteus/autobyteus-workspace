# Handoff: revised design, autobyteus-779 part 2 (Key Vault)

- Package: `autobyteus-779-vault-server`; solution revision `SR-028`; result: `Architecture Design Complete`, round 2 after `ARCH-REV-001` (Fail, AR-001 to AR-009)
- Route: independent architecture review (`/architecture_reviewer`): `task_size` `Large`, `architectural_risk` `High`, unchanged
- Request, approval, workspace, base and finalization target: as in `handoff-sr027-design.md`. No code, no commits. Approved behavior unchanged; DEC-040 (decided by the Solution Designer) states what the accepted card already says: after a refused key a run takes the key in use now

## What changed

The table in `solution-revision-record.md`, SR-028, names for each finding the resolution and the place. All nine are accepted and resolved. In short:

- **AR-001, AR-002:** design DS-007, the owners `RunKeys` and `CodexThread`, the interface rows `noteRefused…`, the walks marked "Fixed (AR-…)"; contract C6 and C11
- **AR-003:** design, "Where `key_problem` Travels"
- **AR-004:** design, Dependency Rules; folder `autobyteus-server-ts/src/key-vault/`
- **AR-005 to AR-008:** contract C13, C4, C6, C8
- **AR-009:** design, Change / Refactor Sequence, step 1

## Evidence

- Provider refusals on the real model-call addresses (F-41): only Gemini AI Studio and xAI answer 400, the other nine 401. This closes the open point of X-2
- Cycle check with the planned imports, type-only, on a throwaway clone of `160544bea6`: exit 0, 0 new reciprocal pairs. Its review notes list `key-vault` as a new member of the existing large group at depth 1
- Not run: no build and no test suite; nothing is implemented

## Documents (folder `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/tickets/in-progress/autobyteus-779-vault-server/`)

`requirements-doc.md`, `design-spec.md`, `data-contract.md`, `investigation-notes.md` (F-41, F-42 new), `solution-revision-record.md`, `follow-ups.md` (FU-004 new)

## Open risks

Unchanged from `handoff-sr027-design.md`: Antigravity with a tool call, Docker's published port, the certificate on Windows, the overlap with autobyteus-219, the release hold (no beta or stable from `personal` until the Grok 2.x fix of autobyteus-882 is merged and confirmed). No release of this ticket without the founder's word.

## Next

Review round 2. On Pass, implementation follows in the two steps of the design.
