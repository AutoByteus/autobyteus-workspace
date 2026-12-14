# Code Review Report — autobyteus-106 / Task 98 Round 11 `module-dependency-r11-node-visibility-settings`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `Implementation Review`, round 1.
- Scope: `Full Review` of `5b7bc71aea..949d4ea220` outside `tickets/`: two paths under `autobyteus-server-ts`. The commits are `3ea53532c4` (the tests, run against the unchanged module) and `e846f0ec03` (the type change, the only commit that touches `src`).
- Trigger: the user's standing rule DEC-004 requires an independent code review before merge. The user chose this review; it is not a reclassification.
- Reviewed:
  - Documents: `requirements-doc.md`, `design-spec.md` (SR-002), `design-review-report.md` (ARCH-REV-001 Pass), `implementation-handoff.md` (IR-001), `follow-ups.md` (FU-001).
  - Evidence: IMP-03/04/05 (unit runs and emit comparison), IMP-06 (11 mutants), IMP-07 (3 drift probes), IMP-08 (cycles and the comparison with SD-01).
  - Code:
    - `node-visibility.ts` as it stands now, and its diff
    - `ServerSettingsService.getBooleanSetting` and `setBooleanSetting` (`services/server-settings-service.ts:505,514`)
    - every `new NodeVisibility(` site: the composition root, `node-info.test.ts` and `local-network.test.ts`
    - every import from `private-network/` into `services/`
    - the test diff and the existing test next to it
- Classification: Small / Low. Confirmed: one import removed and one parameter type narrowed, plus four tests.

### Use Cases And Behavior Basis

- **The change only affects types.** `NodeVisibility`'s body is the same as before: the `=== true` reads, the refusal before any write, the `typeof … === "boolean"` write guards and the announcement after each change. IMP-05 hashes all 4756 emitted files before and after. None of the JavaScript files differ; only `node-visibility.d.ts` does.
- **The narrow type states exactly what the module uses.** `VisibilitySettings` lists `getBooleanSetting(key): boolean | null` and `setBooleanSetting(key, enabled): void`. These are the two signatures the service declares and the only two calls in the file. The type is not exported, so no caller has to name it.
- **The caller is unchanged.** `compositions/private-network-composition.ts:142` passes `getServerSettingsService()`. The composition root is the place that binds the concrete service. IMP-07 checks that the narrow type cannot drift unnoticed: a `Promise<void>` setter, a getter that returns a plain `boolean`, and an extra method each break the `src` build.
- **Direction.** `src/private-network/` no longer imports anything from `services/` (`grep` finds nothing).
- **Behavior is pinned (REQ-005, REQ-018).** The four new cases check:
  - each switch reads `null` as off on its own, the state is read fresh, and it is frozen
  - a `null` or missing switch is not written, and the unchanged state is still announced
  - a refused local switch writes nothing, not even the private switch sent with it, and announces nothing
  - the local network check is asked only when the local switch is being turned on

  The cases pass against the old module (IMP-04: 112 passed, from 108) and after the change (IMP-05).

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | Case (a)'s "stored null" reaches the module the same way as the existing test's absent value: the fake returns `null` for both | Reject | The implementer flagged this overlap. The case still adds three things: each switch is read on its own, the state is read fresh after the store changes, and the state is frozen. M5 fails only on the frozen check. This is test code that pins real behavior |
| C-2 | A setter's return type is checked by TypeScript's `void` rule, so a future `async` service setter would still be accepted | Reject | Nothing like that is planned or supported. The base's `Pick<…>` would accept it the same way, so this change adds no new exposure |
| C-3 | Two NAS-08 tests in `private-network-resolver.test.ts` fail | Reject (this ticket) | The same two tests fail with the same output on the base code (IMP-03) and after (IMP-05). They read the container's real VPN detection. Already FU-001, sent to the Solution Designer |

### Structural Checks

- **Runtime correctness (category 1):** Pass. The emitted JavaScript is identical.
- **Data contract (category 2):** Pass. The settings contract now says exactly which two methods the module needs.
- **Spines (category 3):** Pass. The visibility read, set and announce paths are unchanged.
- **Ownership (category 4):** Pass. The private-network module owns the visibility switches and declares what it needs. `services/` provides it, and the composition root connects the two. The private-network layer no longer reaches into the services layer for a type.
- **Dependencies (category 5, Principle 11):** Pass.
  - IMP-08 (`--ticket`, exit 0) shows server `src` going from 77/114/134 to 76/113/133 pairs at depths 1/2/3, and the totals going from 91/226/260 to 90/225/259.
  - `private-network <-> services` is gone at each depth; `new reciprocal folder pairs: 0`.
  - The counts are the same as SD-01's.
- **Interfaces, files, naming (categories 6–8):** Pass. The type's name says what it is, and the file grew by four lines.
- **Legacy and cleanup (categories 9–10):** Pass. The import is gone and nothing is left in its place.
- **Tests and readiness (category 11):** Pass.
  - IMP-06: each of the 11 mutants of `node-visibility.ts` fails at least one case and is reverted. They include writing a `null` switch, reading `null` as on, an unfrozen state, writing before the check, announcing on refusal, and asking the check too early or too often.
  - Typechecks match the baseline: server 848 errors in 275 test files, web 85 in 35, and 0 production errors in both.
  - The catalog, licensing, hygiene, secret gate and scope oracle checks pass.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (the NAS-08 container detection) was already recorded and sent.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
