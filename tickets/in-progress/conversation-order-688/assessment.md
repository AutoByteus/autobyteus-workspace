# autobyteus-688 — Why conversation order bugs keep coming back

Solution Designer, 2026-12-01. Question (1) is answered separately: the screenshots' bug is the one autobyteus-681 fixed (proof: `autobyteus-web/services/runHydration/__tests__/handOverReadingMemberLoad.spec.ts` fails on v1.5.15-beta.5 and passes on personal).

How each finding was established: **Read** = from the code at personal `e11a7373a2`; **Reproduced** = by a test that was run.

## 1. Short answer

The model is not too complicated everywhere. It is too complicated in **one place**: the conversation of a **Team or Org member**.

- **A single agent's own view already has the right rule** (autobyteus-461 SR-087, Read). The node numbers every frame of the run, takes a base in one step, and sends one snapshot. A turn already stored and confirmed comes from storage; a turn not yet confirmed comes from its frames; later frames follow by number. **Each turn comes from exactly one source**, so there is nothing to merge and no time to compare. (`autobyteus-server-ts/src/services/agent-streaming/agent-stream-snapshot.ts`, `agent-stream-sequence.ts`)
- **A member's view does not use that rule** (Read). `memberLoader.ts` fetches the member's stored projection by GraphQL (`fetchExactTeamMemberProjection`), which carries **no base**. It then merges it into what the view already shows from the Team stream, using placement rules: is this tool call older or newer than the window (`placeUnstoredToolCall`), does live output continue that stored block, where does a pending input go. Those rules compare **times** and **window edges**.
- **681 C-1, C-2 and this report all happened on that member path** (Reproduced for C-1 and this report by the spec above). Each fix added one more correct rule at one meeting point.

## 2. How a member's conversation is put together today (Read)

| # | Source | Window / identity | Order it brings |
| --- | --- | --- | --- |
| S1 | Team stream frames for the member | from when the view subscribed | arrival order |
| S2 | Member's stored conversation (GraphQL) | the last 100 events, no base | trace order (with the server's preface-notice reorder, 628 D-2) |
| S3 | The browser's Activity list for the member | everything the Team stream brought since the page opened: a **different window** from S2 (correction, 2026-12-01: the *stored* Activity shares S2's window, `recent-run-projection-policy.ts`; the differing one is the browser's own list) | per tool |
| S4 | Pending inputs | by message id | placed by node time against S2 (681 S-6) |
| S5 | Live tool decisions while the Team runs | current view and Activity | live wins (`reconcileTeamMemberToolState`, only with `liveToolAuthority`) |

The rules that join these sit in `memberLoader`, `teamMemberToolStateReconciliation`, `unstoredToolCallPlacement`, `userMessageProjection`, `runProjectionConversation` and `segmentHandler`.

## 3. The bugs, mapped

| Ticket | What the founder saw | Where it went wrong |
| --- | --- | --- |
| 681 C-1, **688** | Old tool calls after the newest text, one avatar each | S2 vs S3: their windows differ, and calls only in S3 were placed by time |
| 681 C-2 | One answer split into two blocks after a load | S2 vs S1: "is the stored block finished?" guessed, not known |
| 681 C-3 | A turn's input after its output | S4 vs S2: input placed against a window that starts mid-turn |
| 628 | His message below the agent's reply | two clocks (the viewer's vs the node's) compared |
| 585, 677 | Notices and delegation packets shown as "You" | **sender**: stored as a `user` trace vs the live `sender_id`; fixed with a stored-data migration |
| 628 FU-001/4/5, 631 | Compaction row one message off; run list ordered by two clocks; hydration falling back to the viewer's clock | the viewer's clock still orders some rows; one event carries two server times (`occurred_at` live, `ts` stored) |

**Pattern:** the bugs appear wherever a view **merges two partial copies of one history by time**. Where a view takes each turn from one source (the single-agent snapshot), this family does not appear.

**Facts that shape the options (Read):**

- Every agent run, a member included, gets the same per-run stream sequence on the node (`agent-run-resource-manager.ts` attaches it to each run). The rule's server half therefore already exists for members; only the member view does not ask for it.
- The stored traces' `seq` counts **within a turn**: both writers restart it per turn (`memory-manager.ts` `nextSeq(turnId)`, `external-runtime-memory-writer.ts`). So there is no stored run-wide order number, and none is needed if turns are the unit.
- A doc is wrong: `autobyteus-web/docs/agent_execution_architecture.md` says the window reads only `raw_traces_active.jsonl`; it also reads the runtime-switch segments.

## 4. Options

| Option | What changes | Removes | Cost | Risk |
| --- | --- | --- | --- | --- |
| **A. Guard what exists** | One invariant test: the **same synthetic history** played through every entry point (single agent live and reload; member open while the Team runs, after a reload, mid-turn; earlier pages; phone) must give the **same rows in the same order**. Plus 631's three time items (no viewer clock orders anything; a hydration entry without `ts` gets no time; one server time per event) and the doc fix | Regressions at the known meeting points, before a release | Small to medium; one ticket, mostly tests | Low. The member merge rules stay; a new entry point still needs its own rule |
| **B. Give member views the single-agent rule** | A member load asks for the member's **snapshot with its base** (the same shape the agent stream already sends), not a bare projection. The view takes each turn wholly from one source; the Activity panel never adds rows to the conversation; later Team frames for the member are applied by the member's sequence number | The member merge rules: `placeUnstoredToolCall`, most of `reconcileTeamMemberToolState`, the "is the block finished" guess, input placement by time. The class of bug in 681 and 688 can no longer happen | Medium. The server half exists. Open design points: whether Team frames already carry the member's sequence number or need it; how a member on a peer node reads it; how live tool approvals look when their turn comes from frames | Medium. Changes the member loading path for Team and Org, which needs the invariant test from A as its acceptance test |
| **C. One stored run-wide order number** | Writers stamp every trace with a run-wide number; every view orders by it | Also orders rows that have no turn (notices, compaction rows) without time | Large: both writers, the stored format, a migration for old runs | Higher, and probably unnecessary once turns are the unit and A's time items are done |

## 5. Recommendation

1. **A now** as a normal ticket. It is cheap, it would have caught 681 C-1, this report and 628 before a release, and it is the acceptance test for B.
2. **B as its own proposal** for the founder to decide. It makes this family of member-view bugs impossible rather than tested against, and it removes code instead of adding rules. It reuses a rule the product already trusts for single agents.
3. **Not C.** Its extra gain over A plus B is small and its cost is high.

**Decision for the founder:** A now and B as a proposal; or A and B together as one larger piece. Nothing is built until he decides.
