# Where AutoByteus depends on itself
**autobyteus-98 · 12 Dec 2026 · origin/personal a8d348cd22** · historical measurement; see the adoption decision below

**Start with two small changes, then tackle the live/history boundary.** Three active server files outside orchestration import a type through a module that only re-exports it. Using its actual owner removes two top-level pairs in the graph model. On web, one utility imports the Apollo plugin just for its binding key; moving that key to a leaf eliminates a pair at every depth. Neither change needs a new service. The higher-value structural problem is that asking history about a run can take us back to live execution, and execution itself depends on history.

## Has this already been done?
**Partly.** Dec 9's [80 FU-006](../../done/application-runs-delete-and-status-80/follow-ups.md) proposed the same prevention check and its review measured 83 → 82 server pairs. [752](../../done/computers-for-applications-752/follow-ups.md) added a specific directional test after a file-level check missed a module cycle (design case 45). [83](../../done/turn-failure-error-and-continue/follow-ups.md) compared two server depths; [781](../../done/autobyteus-781-applications-on-phone/follow-ups.md) flagged a longer cycle. No repository-wide baseline or new-pair check turned up. Keep those targeted checks. The July application framework work addressed object construction; the October dependency cleanup covered installed packages. Neither answers this question.

## What was measured
A folder pair means at least one source import in **each direction**, not necessarily by the same two files. Count a pair once per depth. A strongly connected component (SCC) is a set in which every member can reach every other by some path; it is **not** a single cycle. Depth 1 takes the first directory below the source root, 2 the first two, 3 the first three. Files closer to the root stay in their own directory; root files use ".". Same-folder edges aren't module edges.

| Source | Files | Pairs at depths 1 / 2 / 3 | Largest cyclic group at 1 / 2 / 3 | Largest file group excluding explicit type imports |
|---|---:|---|---|---:|
| Server | 2,339 | 79 / 114 / 134 | 77 / 240 / 273 | 17 |
| Web including Electron and phone | 1,587 | 12 / 73 / 82 | 7 / 92 / 94 | 51 |
| Core (autobyteus-ts) | 466 | 3 / 42 / 47 | 3 / 36 / 40 | 4 |
| Application devkit | 41 | 2 / 2 / 2 | 3 / 3 / 3 | — |
| Application frontend SDK | 23 | 1 / 1 / 1 | 2 / 2 / 2 | — |
| Other 12 roots, listed below | 220 | 0 / 0 / 0 | — | — |
| **Total** | **4,676** | **97 / 232 / 266** | | |

Zero folder pairs at all three depths: application backend SDK, application SDK contracts, agent presentation, collaboration stream and team stream contracts, all three applications, message gateway, Wechaty sidecar, basic devkit template and Docker starter. Not necessarily zero file cycles: the SDK contracts have two reciprocal file pairs and the gateway has one, each with a type-only direction, all inside one folder per pair. The SDK frontend's root entry re-exports a coordinator that uses root clients; no file cycle there.

**Do not add the columns as unique problems.** There are 595 observations, 382 different (root, left path, right path) keys ignoring depth. Even those keys can represent the same underlying cause. Do not add old ticket counts either. Between packages, 1,003 explicit imports/re-exports give 23 distinct directed edges and no cycles. The concentration is **inside** packages.

The historic 83 script gives 81 / 114 on this revision (82 / 114 on 5fb7eccc55). It splits api and services at depth 1 only. Applying that convention to the new data also gives 745 edges and 81 pairs. Using one convention everywhere gives 670 edges and 79 pairs on server at depth 1. This difference is measurement, not improvement.

See [all 51 measurements](evidence/summary.tsv), [pairs with source witnesses](evidence/pairs.tsv), [edges](evidence/edges.tsv), [SCC members](evidence/components.json), [package graph](evidence/packages.tsv), [unresolved and asset sites](evidence/exceptions.tsv) and [reproduction and qualifications](investigation-notes.md).

## What's holding the pairs together?

| First cause to investigate | Depth 1 | 2 | 3 | All observations |
|---|---:|---:|---:|---:|
| T — one or both directions entirely explicit types | 22 | 94 | 109 | 225 |
| L — shared fact, helper or presentation primitive appears on wrong side | 22 | 52 | 47 | 121 |
| C — construction, plugin access, registration or factory wiring reaches back | 11 | 12 | 17 | 40 |
| M — concrete needs in both directions; separate policy from use | 41 | 63 | 65 | 169 |
| P — parent combines entrypoints and primitives, or historical snapshots | 1 | 11 | 28 | 40 |

**T is measured, not an instruction to relocate every type.** Of 19 top-level T pairs on the server, 10 have a side with only one type reference. One is a re-export of ApplicationExecutionContext; another involves a binding record actually defined by orchestration. The fixes differ. For the other rows, [reviewed assessments](evidence/assessments.tsv) give a primary engineering hypothesis keyed by the two paths with witnesses in pairs.tsv. Choose the most specific actionable cause: assembly, a named reusable piece, parent grouping, or substantive mutual use. M is not proof of mutually recursive calls. P prevents prescribing new layers to fix mere folder geometry. Recheck all occurrences before moving anything; a broad folder can carry several causes.

Counts in each direction are T / V / D (explicit type-only / other static including require / literal dynamic import). A mixed declaration counts once as V. The valueLinked flag is 1 only if an actual file SCC without T contains an import in **each** direction for that pair. Only 40 of 595 observations have that stronger witness. A zero does not rule out a longer loop. Across the roots there are 54 nontrivial file SCCs including type imports; 17 remain without explicit types. This is source syntax, **not** proof of which imports survive bundling or execute eagerly.

## Where ownership should sit — proposal for DESIGN.md, not an edit

At depth 1 execution, history, collaboration and memory have 16, 11, 10 and 8 partners respectively. All six possible pairs among the four exist. A single linear order on the four current folders cannot represent their responsibilities. Separate making decisions, obtaining live facts, and reading stored ones first.

| Pair (server) | Left → right / reverse occurrences | Proposed direction after separating responsibilities |
|---|---:|---|
| collaboration / execution | 79 / 42 | Collaboration coordinates members and uses execution. Pure member identity/address below both, not via a task orchestrator. Execution owns turn events and admission facts. |
| collaboration / history | 30 / 85 | A member location reader over persisted trees serves both. History's projections should not drive collaboration. |
| collaboration / memory | 10 / 10 | Collaboration supplies root and member identities; memory maps placements to directories. Neither infers membership from liveness. |
| execution / history | 40 / 25 | Execution uses stored records, not history's live projections. A history mutation asks a required liveness question; assembly supplies the actual execution and root handles. |
| execution / memory | 17 / 19 | Execution writes trace records through memory; both use the same event/trace contracts. Memory must not instantiate a backend. |
| memory / history | 15 / 22 | History asks for summaries; a browse use case combines catalog and storage. Low-level memory access does not query the history UI projection. |

Proposed dependency directions (arrows are imports, not event flow):
~~~
transport / top-level composition → run commands and history queries
composition → concrete execution, roots, catalog, storage (required wiring)
collaboration coordination → execution capabilities → trace writer
history query / mutation → stored catalog + liveness contract it asks for
root enumerators → tree readers + memory placement → memory layout
implementations → their narrowly owned facts (address, event, trace)
~~~
Do not add a generic common folder, copy a type, replace an import with a lazy lookup, or grant access to the composition root from inside a resolver. Runtime callbacks can return information without a reverse dependency on their receiver. Keep contracts local to the fact or question; use an existing type when one is already canonical. No package extraction implied.

**Concrete consequence.** AgentRunManager → AgentRun → event processing → token usage → history catalog → standalone liveness → dynamic AgentRunManager lookup is a real file path. Omitting both dynamic manager lookups in the model reduces the largest server file SCC without T from 17 to 12, but deletes **no folder pair**. Preserve refusal when the host is active and closure of a lingering root before mutation. The improvement is a clearer dependency, not just a smaller number. On web, stores alone have 30 partners at depth 2. Start at the run-owner read and run-open paths, not by forbidding every store import. In core the 4-file LLM base/extension/models SCC warrants examining factory registration, not a blanket ban on plugins.

## Ranked plan (independent approvals, not a work order)
Each row identifies a first cut, not permission to fix the entire category. Split unrelated causes into distinct Tasks. Recompute file and folder graphs before and after each; retain existing tests and check the named functional guarantees. See [structure register](structure-register.md) for all merged items and [follow-ups](follow-ups.md) for routing.

| Rank | Proposed stage and reason | Expected value / risk | Proof before landing |
|---|---|---|---|
| 1 | Import ApplicationExecutionContext from the SDK contract in the three active server consumers outside orchestration, not through application-orchestration/domain/models. Leave frozen migrations alone. | Two fewer D1 pairs (79 → 77), no D2/D3 pair reduction; low. | Both typechecks, architecture and affected suites; no wire/export change. |
| 2 | Move the Apollo binding key out of the web plugin to a dependency-free binding definition used by writer and reader. | Removes plugins ↔ utils at each depth; low. | Same client per window, loud unbound failure, desktop/phone startup. |
| 3 | One trace fact at a time: use the existing operation-boundary constant; separately reuse the raw-trace ID generator. | Removes format drift without changing stored names; low. | Old/new trace and journal examples, supplied ID preserved. |
| 4 | Extract chat menu filtering from components for the two composables. Then consider other T/L leaves, including core endpoint policy, devkit process lifetime and same-folder contract/gateway type cycles. | Two fewer D2 and D3 web pairs in a cut model; D1 still has type imports. Low–medium. | Menu, keyboard and mention parity; package-specific tests separately. |
| 5 | Consolidate shared agent config mapping; separately align the running-applications message at an internal contract boundary. | Removes two drift sources, medium; avoid public SDK expansion just for internal use. | Both definition sources, malformed config, app ownership, feed transitions and validation. |
| 6 | History liveness: inject existing lookup capabilities at construction; separately uncouple live projections from stored metadata. | Cuts the demonstrated long loop; medium–high (startup, cancellation and delete). | Active vs dormant, shutdown failure, restore and stop, studio and standalone host. |
| 7 | Consolidate status enumeration per root, starting at Team; separately unify Org input admission within that kind. | Prevents recurrence of 83 drift; high (identity, ordering, double admission). | Agent/Team/Org, remote, live/stopped, member, Continue vs message, refusal and race cases. |
| 8 | Move cross-root construction out of execution, one collaborator at a time. Address 752's availability registry and engine boundary separately. Supply private network access to GraphQL rather than importing its composer. | Fewer assembly back edges and pressure on supervisor; high. | Startup/close order and refusal, application lifecycle, existing scoped guards. |
| 9 | Isolate one web state/command loop at a time, beginning with application-owner selection. Separately inspect the core LLM extension loop. | Targets 51- and 4-file components; high (reactivity, initialization). | Selection, reopen and reconnect on both form factors; core registration and provider selection, no reliance on loading order. |
| 10 | Remaining size-only, grouping and multi-hop cases: review on touch. Start with RootTeamRun if stage 7 hasn't addressed it. Do not churn frozen or generated sources. | Prioritize a specific responsibility, not line shaving; risk varies, low benefit from size alone. | Named file's existing API and applicable suites, graph diff, no accidental public changes. |

The impact numbers are edge-removal experiments, not tests of unbuilt changes. New destinations must also be checked. This report grants no approval. Subsequent user decision DEC-007 authorizes rank 1 only; see requirements-doc.md.

## Prevention decision

**Recommend a required, standalone repository check during change review, not a new packaging/release step.** Run it against the integrated candidate and target revision with the same trusted parser and grouping. Compare exact (source root, depth, ordered folder pair) keys at all three depths including T and D. Also report package, file and SCC changes. Preserve existing targeted forbidden-direction tests; do not make a check of folder names the sole authority.

- Unchanged pairs pass. Removed pairs pass and are no longer allowed once merged. A new pair fails even if another disappears, or if both endpoints were already in the same SCC. Show the new and reverse imports with lines. A rename is a changed identity: require review of a verified one-to-one rename, never an arbitrary count exemption.
- Show a **review warning** for a new or enlarged SCC, a new value direction inside an old pair, or an added internal cyclic edge. Compare member sets, not just sizes. A → B → C → A can have zero direct pairs. A reviewer still owns the longer-loop and ownership decision. A change adding an unreviewed loop is not justified by a green pair check.
- Do not let a candidate edit its own allowance. Recompute the target at comparison time (the archived snapshot is explanatory, not a permanent allowlist); show base SHA. Refuse missing base, unclassified roots, parser failures and unresolved code literals. Inventory non-code assets and computed sites separately and require review for new ones. Do not execute candidate modules. A policy or scanner change needs independent review and both sides remeasured.
- The alternative is report-only (same findings, no blocking check). Declining leaves all checks as they are. Enforcing every new edge in an existing SCC would make ordinary forward dependencies in 77 server folders look like regressions, so I would not start there.

**Decision, SR-004:** the user accepted mandatory enforcement in this ticket. Use the existing review checks, not a packaging step. See requirements-doc.md and design-spec.md for the authorized delta; this report is evidence and options, not a live allowance. No approval of unrelated rules or release.
