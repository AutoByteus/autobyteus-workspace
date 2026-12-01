# IMP-A3-00 — `remote-delegation-two-server` under load: each failure and its cause (TESTING.md Rule 9)

All runs are on `codex/followups-685` with Round A's changes, under `env -i` with the scripted AGY CLI. Load was induced with 40 × `yes > /dev/null` on 10 cores, on top of other sessions' work.

| Run | Code | Machine load (1 min) | Result | Evidence |
| --- | --- | --- | --- | --- |
| 1 | A-2, RC-31/35/37 changes | 228 → 305 | 60/62: RC-12, RC-57 | `IMP-A3-01` |
| 2 | + RC-12 diagnostics | 165 → 276 | **62/62** | `IMP-A3-02`, `IMP-A3-05` |
| 3 | + RC-12 fix, with an uncommitted 90 s pause before RC-12 | 174 → 298 | **62/62** | `IMP-A3-03`, `IMP-A3-05` |
| 4 | the final file | 285 → 485 | 60/62: RC-33, RC-60 | `IMP-A3-04`, `IMP-A3-05` |

## 677's cases

**RC-50:** the cause was in the test.
- It assumed the send order. The product orders by `createdAt`, then message ID (`participantMessageOrder`).
- Fixed (A-2):
  - no spacing, so ties are forced: 40 ties in the own log and 31–32 in the Team list per run;
  - the expectation is the node's log sorted by the product's rule.
- It passes in all four runs.

**RC-35:** a cascade, with the cause in the test.
- It read `ids.treeRun`, which RC-31 set only at its very end, after the Stop that failed in 677. So the id was `undefined`.
- Fixed: RC-35 sets up its own remote run.
- It passes in all four runs.

**RC-37:** a cascade, with the cause in the test.
- 677's failure came after RC-31's (same `ids.treeRun`).
- Fixed: RC-31 records the run as soon as it exists, and RC-37 names its precondition.
- It passes in all four runs.
- No wait was lengthened.

**RC-12:** the cause was in the test, a dependence on earlier cases' timing (not load latency as such).
- RC-33 last woke the studio Team. If RC-34 + RC-43 + RC-35 take longer than the 60 s grace, the Team is idle-stopped before RC-12. A message then restores only the member it addresses: the product's rule, asserted later in RC-12 itself ("only the addressed member restarts").
- So after the busy message, the checker runs and the coordinator does not.
- Durations:
  - run 1: 2.9 + 1.6 + 26.5 + 43.2 s, which is 71.3 s from RC-33's wake: failed;
  - run 2: 44.2 s: passed, with both members live at the start.
- Fixed: RC-12 wakes the coordinator, then the checker, and asserts its premise (both run when the busy task starts).
- **Proof:**
  - run 3, with a forced 90 s pause: `teamLiveAtStart {false, false}`, the checker restored by the busy message, both held past the grace;
  - run 4, natural idle: the same.

**RC-31:** the cause is not reproduced and not proven.
- The message "AGY exact background ownership discovery remains unconfirmed." has one source: `readProcessTable()` (`ps -A -o pid=,ppid=,pgid=`, 2 s limit) throwing inside the Stop (`agy-stream-process.ts` `stopExact`).
- 677's run did not keep the underlying error: a timeout, a nonzero exit or a spawn failure.
- Measured here: the same `ps` call takes 48–237 ms at load 115–233.
- RC-31 passed in all four runs, at load up to 485.
- It is not a test wait, so nothing was changed. Follow-up FU-A2 (product): the Stop should name the process-table error.

## New failures under load (not in 677's list)

**RC-57 (run 1):** the cause is in the test's oversize request.
- `fetch failed: write ECONNRESET` on the deliberately oversized piece (8 MiB + 1 KiB).
- The piece route refuses a body over 8 MiB before reading it and closes the connection while the client is still writing. Under load the client sees the reset before it reads the 413.
- The product's own sender never sends a piece over 8 MiB.
- It passed in runs 2–4. Not changed in Round A (it is not in the design's change scope). Follow-up FU-A1.

**RC-33 (run 4, load ~400–485):** load latency at an extreme load, unmeasured.
- The 30 s wait for the studio coordinator's live answer ran out.
- By RC-33 the Team has been quiet for more than the grace since RC-56. So the coordinator is restored by the message (an AGY start and a conversation restore) before it answers.
- It passed in runs 1–3 (0.8–2.9 s at load 165–330).
- With no measured duration at that load, no limit was invented for `os-latency-under-load.ts`. Follow-up FU-A3.

**RC-60 (run 4):** a peer request right after a peer restart (candidate product item).
- Its first delegation started seconds after RC-52 restarted beta on the same port (RC-52 takes 202 s and ends with `beta.start()`).
- Alpha's file send failed at the connection level: "Node "beta-node" could not be reached (fetch failed)". The product refused as designed ("so nothing was delivered. Try again").
- Alpha's log shows a burst of the same `fetch failed` notices at that time. A stale pooled connection to the old beta process is likely, but not proven.
- It passed in runs 1–3. Follow-up FU-A4.

## The load-latency helper

No wait in these cases turned out to be OS or load latency with a measured basis, so `tests/helpers/os-latency-under-load.ts` is unchanged:
- RC-12 and RC-35/37 were dependences on earlier cases;
- RC-31 is a product limit;
- RC-50's cause was an order assumption.
