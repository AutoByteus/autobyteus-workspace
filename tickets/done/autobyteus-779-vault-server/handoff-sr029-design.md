# Handoff: revised design, autobyteus-779 part 2 (Key Vault), review round 3

- Package: `autobyteus-779-vault-server`; solution revision `SR-029`; result: `Architecture Design Complete`, after `ARCH-REV-002` (Fail, AR-010 to AR-012)
- Route: independent architecture review (`/architecture_reviewer`): `task_size` `Large`, `architectural_risk` `High`, unchanged
- Request, approval, workspace, base, finalization target and open risks: as in `handoff-sr027-design.md`. No code, no commits. Approved behavior unchanged

## What changed

| Finding | Resolution | Where |
| --- | --- | --- |
| AR-010 | `thread/unsubscribe` before every `thread/resume`, at the one place that resumes; `modelProviderNotConfigured` counts as a refusal; walk and same-process test added | `design-spec.md`: Concrete Examples (Codex), file mapping (`codex-thread-manager.ts`, `codex-missing-thread.ts`), Design Walk, Guidance |
| AR-011 | the five files lie directly in `ts/secrets/` | `design-spec.md`: Dependency Rules, folders, file mapping |
| AR-012 | writers and reader corrected | `data-contract.md`: C1, C2, C4 |

**One more case, found while closing AR-010:** from a key back to the sign-in. Today's code names no provider at resume. Codex then refuses nothing, also after the unsubscribe: it keeps the key's route and the old pass. Naming `openai` would be refused as wished, but would override a provider that a person has set in Codex. So the design checks the provider in Codex's answer instead, before any turn.

## Evidence

- `probes/codex-resume-in-running-process-probe.mjs` (C-2), Codex 0.179.0, three runs with the same result, local recorder, no real key. The sign-in is an API key login of Codex's own provider `openai`, made up; a ChatGPT account was not used
- Cycle check with the planned imports of both packages, on a throwaway clone of `160544bea6`: exit 0, 0 new reciprocal pairs
- Not run: no build, no test suite

## Documents (folder `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion/tickets/in-progress/autobyteus-779-vault-server/`)

`requirements-doc.md`, `design-spec.md`, `data-contract.md`, `investigation-notes.md` (F-43 new), `solution-revision-record.md`, `follow-ups.md`

## Next

Review round 3. On Pass, implementation follows in the two steps of the design. Release hold and "no release without the founder's word" stay.
