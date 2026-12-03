# Design Spec

## Basis

`requirements-doc.md` SR-001 and `investigation-notes.md`.

## Task Size And Architectural Risk

- `task_size`: **Medium**. Four probe investigations and fixes, one gate line, one assertion, one wording edit.
- `architectural_risk`: **Low**. Test code and one documented wording edit; any product fix is small and in an existing owner.
- Route: **direct to implementation**. **If a probe shows a product regression whose fix is more than a small change in its existing owner, stop and report a Design Impact to me before building it.**

## Design

**I-1, I-2, I-3, I-5 (probes): trace first, then decide.**
1. For each, bisect between the probe's last known green (its own ticket's record: BTR, 461 round 10, 2026-11-14; ARP and MRP, 2026-11-08, autobyteus-437) and `origin/personal`.
   - Use `git log` of the page's component and store paths first to narrow the range.
   - Then probe runs at the candidate commits (`/tmp/623-api/base` holds `fb5ee68322`), one at a time, under the load rule.
2. **Decide:**
   - If the page changed on purpose (a ticket changed the rows, the account step or the run list), update the probe to the current page, cite that ticket, and keep the product assertions.
   - If the product broke (a blocked Team root no longer offered in the run list with its reason; a remote node's Codex account step missing), fix it in its owner, red test first.
   - MRP's `rowsShown() === 5` is the first suspect. Count from the product's own runtime list, not a literal, if the count changed on purpose.
3. **LRL-001:** open its Team in a fresh window state, or assert only its own Team's requests. It must pass in the full run.

**I-4.** In `message-sender-upgrade.e2e.test.ts`:

```ts
const baseSetting = process.env.MESSAGE_SENDER_UPGRADE_BASE_APP?.trim();
const BASE_APP = baseSetting ? realOrEmpty(baseSetting) : "";
```

Prove that unset gives a skip. With a released build (a clean clone of a released tag, built, as 677's API/E2E did), it runs; if that build is too costly under the load rule, record why and spec the gate.

**I-6.** Replace TESTING.md lines 458–460's sentence with REQ-003's wording and rewrap that bullet like its neighbours. Commit it on its own as `docs(testing): …`.

**I-7.** In `scripts/tests/test_public_docker_launcher_shared_workspace.py`, assert that the captured `docker run` arguments contain no `DB_TYPE` and no `DATABASE_URL` (`-e NAME…` or `--env NAME…`). Add the same to the Windows smoke. Prove it with a mutation (re-add `-e DB_TYPE=sqlite`), against the fake Docker only.

## Change Scope

- **Changed:** the four probe files (and any page or store file a product fix needs); `message-sender-upgrade.e2e.test.ts`; `TESTING.md` (one bullet); the launcher test and the Windows smoke; specs.
- **Not changed:** other project rule files.
- **Cleanup at the end:** `/tmp/623-api` (the PM kept it for this Task).
