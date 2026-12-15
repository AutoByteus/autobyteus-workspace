# autobyteus-27 · DEC-037 · the three-node startup "hang" is disk-bound migrations (SR-038)

- **Classification:** Evidence Decision. Decided by the Solution Designer within the founder's direction (low risk; no credentials, host change or release). Requirements and design are unchanged.
- **Asked by:** /api_e2e_engineer. `pairing-requests-real-servers.e2e.test.ts` ran twice, and its isolated reproduction `repro3.mjs` once (ab27/api/SR036-light). All three nodes failed "did not become healthy" at 120 s; a lone node was healthy in about 13 s. API/E2E stopped under the standing rule and held the RLY retest.

## Cause, measured by the SD (ab27/sd-repro, scripts repro-sephome.mjs, repro-long.mjs; logs run2.log, run3.log)

1. **Separate HOME per node** (run2): all three still fail at 120 s. A shared HOME is ruled out.
2. **Sampled at about 45 s:** each node is still inside its first-start Prisma migration. The child is `@prisma/engines/schema-engine`, the server is idle in `ep_poll` at about 7 % CPU, and the engine waits in `futex_do_wait`. Write syscalls keep rising (about 1,215 → 1,370 in 5 s, about 30 per second per node), so it is progressing, not stalled. The scratch disk is rotational (`/dev/sdb1`, ROTA=1, `/home/ryan-ai/hdd_drive`). That is where the standing rule requires scratch to live.
3. **Same repro with a 600 s deadline** (run3): beta, alpha and gamma were healthy at **180.1, 180.7 and 180.8 s**, all fulfilled.

**Conclusion:** three concurrent first-start SQLite migrations, fsync-bound on one spinning disk, take about 180 s. The test allows 120 s, both in its start loop (:67) and in its `beforeAll` timeout (:148). It is not a stall, not the framework, and not the product. The startup path runs before any pairing call and includes none of the four SR-036/037 files, so the same happens on base. The log seemed to "end at the last migration" because `LOG_LEVEL=WARN` prints nothing more until the server is ready.

## Decision DEC-037

1. **Proceed with the primary retest now:** `prep-sr036.sh` onward, node-image rebuild, RLY-02 ×5, RLY-03…07, item 5. This finding gives no reason to hold it: one host node, no three-way cold migration, and the earlier API-13 runs started normally on this host. The standing rules apply unchanged. Stop on any new unexplained result.
2. **`pairing-requests-real-servers` (autobyteus-661's test, the request-ID form that SR-037 changes): use other evidence.**
   - Run it once from an **uncommitted scratch copy** in the same folder, so relative imports resolve. Change only the start deadline (:67) and the test and hook timeouts (:148 and the per-case `120_000` values) to 600 s. Record the diff and the result, then delete the copy. Never commit it.
   - A Pass shows the request-ID and grant flows across real servers on SR-037's source.
   - It leaves unproven: the committed file as it stands passing on this HDD host. That is FU-27-11, not this ticket.
   - If the copy still fails at 600 s, or fails in a pairing assertion, that is a new unexplained result: stop and report.
3. **`node-access-model.e2e.test.ts`:** run it unchanged. If it fails only on the same startup deadline with the same signature (nodes healthy late, last line a migration), treat it as in 2: one scratch-copy run with only its deadlines raised. Anything else: stop and report.
4. **No further host-contention investigation.** The cause is established.

## Records

- investigation-notes L53; requirements-doc DEC-037; solution-revision-record SR-038.
- follow-ups FU-27-11, urgent because the test fails on base in this environment. Sent to /project_task_manager at once.
