# Code Review Report — autobyteus-100 / Task 98 Round 7 `module-dependency-r7-chat-menus`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `Implementation Review`, round 1. Scope: `Full Review` of `4d7ac9f562..1b2e9a1686` outside `tickets/`: nine paths under `autobyteus-web`, in commits `16c2a022ad` (parity tests at the old path) and `f1c24425b7` (move and importers).
- Trigger: the user's standing rule DEC-004 requires independent code review before merge. This is a user-selected review, not a reclassification. API/E2E runs in parallel.
- Reviewed:
  - `requirements-doc.md` (DEC-001..004, incl. DEC-003 on the spec's location), `design-spec.md`, `design-review-report.md` (ARCH-REV-001 Pass)
  - `implementation-handoff.md` (IR-001), `follow-ups.md` (FU-001)
  - evidence IMP-02/04/05b/07/08/09 (m1..m4 and summary)/10a/10b/12b/12c/13a
  - the code: the moved module, all nine diffs, every remaining `chatComposerMenus` reference, the Nuxt `components` scan settings, and `docs/chat.md`
- Classification: Small / Low (confirmed: a 100% rename plus seven one-line specifier edits and one spec).

### Use Cases And Behavior Basis

- **Move only.** `git diff -M` reports `{components => utils}/chat/chatComposerMenus.ts`, similarity 100%. The content is identical: 23 lines, no imports, exporting `ChatTargetOption`, `initialsFor`, `filterTargets` and `filterWorkspaceOptions`. There is no shim at the old path.
- **Importers.** All seven product importers now import `~/utils/chat/chatComposerMenus`: two composables, two chat menus (one type-only), and three run-settings components. The spec's static and dynamic imports are repointed too.
- **No old reference left.** `git grep chatComposerMenus` outside `tickets/`, excluding the new specifier, finds only:
  - the spec's `describe` title
  - `docs/chat.md:196`, which names the bare file `chatComposerMenus.ts` and is still accurate
  - `docs/chat.md:635`, the spec's unchanged path

  IMP-13a lists exactly the nine paths.
- **Behavior unchanged.** The functions are byte-identical, and the picked web specs pass: 753 before, 760 after, the difference being the seven new cases (IMP-03c, IMP-07). The new `initialsFor` block passed against the module at its old path before the move (IMP-04, commit `16c2a022ad`), so the move preserves the behavior those cases pin.
- **Nuxt scanning.** `utils/chat/` is nested, so Nuxt does not auto-import it, the same as its neighbour `chatDefaults.ts`. Leaving `components/` removes a `.ts` file from the component scan. `.nuxt/components.d.ts` registers no `ChatComposerMenus` component, so nothing referred to it as a component.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The spec stays in `components/chat/__tests__/composer/` while the module moves to `utils/chat/` | Reject | DEC-003: it is the composer-menus spec (it also tests `utils/skills`), and the catalog folder entry stays valid. A design-reviewed choice |
| C-2 | `docs/chat.md:196` names the file without its folder | Reject | Still accurate after the move, so no docs edit is required |
| C-3 | The probe `composer-mention-discoverability` fails at case B03 | Reject (this ticket) | It fails the same way on the base source (IMP-12b vs IMP-12c). Already FU-001, a recurrence of autobyteus-774 FU-005 (Task autobyteus-784), already sent |

### Structural Checks

- **Runtime correctness (category 1):** Pass. Byte-identical module, and every importer repointed.
- **Data contract (category 2):** N/A. No data.
- **Spines (category 3):** Pass. Unchanged call paths.
- **Ownership (category 4):** Pass. The pure menu helpers now live in `utils/chat`, beside `chatDefaults`. Components and composables both depend on that shared leaf, instead of composables depending back on a components folder.
- **Dependencies (category 5, Principle 11):** Pass.
  - IMP-08: web depth 2 goes from 72 to 70 pairs and depth 3 from 81 to 79. Gone: `components/chat <-> composables/agentInput` and `components/chat <-> composables/chat` at depths 2 and 3. `new reciprocal folder pairs: 0`, `review: no finding`. This equals the design's experiment (SD-01).
  - The module has no imports, so the move cannot close a cycle.
- **Interfaces, files, naming (categories 6–8):** Pass. Names unchanged, and the location matches the owning concern.
- **Legacy and cleanup (categories 9–10):** Pass. No re-export left at the old path.
- **Tests and readiness (category 11):** Pass.
  - Seven `it.each` cases pin `initialsFor`: two words, more than two, extra whitespace, one word, lower case, empty, blank.
  - IMP-09: four mutations, each failing its named case and then reverted:
    - slice 2 → 3: "more than two words"
    - `'AI'` → `'XX'`: "empty name"
    - no `toUpperCase`: "lower-case"
    - no `.filter(Boolean)`: "extra whitespace" / "blank"
  - Web typecheck: production 0, test files 85/35, the baseline. Server typecheck: 848/275, the baseline.
  - Test catalog, licensing, hygiene and the secret gate pass.

Source size: no source file grew.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (probe case B03) was already recorded and sent.

### Recipient

`/api_e2e_engineer` (primary; its validation continues). `/implementation_engineer` (informational).
