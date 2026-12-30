# Docs sync — autobyteus-926

DR-001 · Medium / Low · direct (independent reviews not applicable). API-REV-001 passed.
Bootstrap `9ed7d842ee`; checked against `origin/personal` at `64adb0d798`
in `15f8b09ef2`. See [integration and verification](release-deployment-report.md).

## Long-lived documents

The four module docs under `autobyteus-server-ts/docs/modules/` changed
with the implementation. I compared them to the integrated lookup, composer,
backend call sites and runtime receipts. No changes to the approved wording.

| Document | Result | What readers need to know |
| --- | --- | --- |
| prompt_engineering.md | Updated | Approved text and order (REQ-001, DEC-005), both homes and six runtimes. Clarified when a newly written catalog can affect instructions. |
| agent_execution.md | Updated | Optional Project → optional Episodic → Semantic → Global Semantic; only the semantic folders receive the existing write configuration. |
| agent_memory.md | Updated | The prompt names the run's own catalog, never falls back to another home, and grants no access (DEC-003/004). |
| agent_episodic_catalog.md | Updated | Writer and lookup share one path; lookup failures omit the section, with a warning for unexpected errors. No refresh or contents in the prompt (DS-001). |
| GLOSSARY.md, DESIGN.md | No change | Same definition of catalog, home and Work Journal. No new project-wide rule or persisted contract. |
| TESTING.md | No change | Existing prompt-reader, load and integration rules apply. FU-001 tracks web compiler headroom, not a new suite or command. |
| RELEASE.md | No change | Normal finalization only. No release mechanism, launcher or deployment change. |

The former assumption that Project goes straight to Semantic Memory now
applies only without a catalog. No catalog format was retired. The unused
private Claude bootstrapper singleton getter removed in IR-001 had no reference
in the module docs; the backend still constructs the bootstrapper.

**Pass.** Proceed to archive and finalize. No documentation blocker.
