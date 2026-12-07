# Handoff — autobyteus-55 (Solution Designer → Implementation Engineer), SR-005 (latest round SR-010)

## Round SR-010 (2026-12-07), answering CRR-003

- Outcome: `Architecture Design Complete` (revised), `task_size=Medium`, `architectural_risk=Low` → implementation.
- CR-005, Design Impact. Read design-spec.md § "SR-010 Addition: Sign-In On A Runtime Not Yet Checked" and the corrected Guidance line.
  - Server: `AgentRuntimeStatusService.startSignIn` becomes async. For a row that was never checked, it first reads that one runtime's installed version, then applies the existing refusals. The resolver's `withRuntimeErrors` already awaits promises.
  - Web: no `check()` call. A refused start shows TXT-SIGNIN-NOT-STARTED, plus the command line when the runtime has one.
- CR-004 and CR-006 are local fixes, as the reviewer describes. For CR-006: "Choose another" applies only to slots with capability issues (issues with a `cause`).
- Wording: TXT-KEY-PROVIDER now reads "… a model from {provider} …".
- Then follow your configured route. The reviewer asks for a source review of CR-004..CR-006, and for API/E2E reruns of API-11, API-12 and API-16.

## Round SR-005 (original)

- Outcome: `Architecture Design Complete`, `task_size=Medium`, `architectural_risk=Low` → direct implementation (handoff rule for Small/Medium and Low). After implementation, the implementation engineer's configured handoff rules decide the route (SR-009 note: the earlier sentence "independent code review … still apply" was wrong).
- Task: Project Task `autobyteus-55` in project `project_f34a9537-07d7-449a-b78f-16368f1aa619` (delegated by `/project_task_manager`, run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`).
- Worktree / branch: `/home/autobyteus/workspace/autobyteus-55`, branch `autobyteus-55-setup-without-default-runtime` (pushRemote `no_push`). It was reset onto `origin/personal` `262545ca43` (after autobyteus-732) at the user's request and now holds:
  - `1699fa3b57`: the ticket documents;
  - `017ab39c28`, `e6af2c65d2`: the server fix, cherry-picked from the earlier implementation without conflict. Its unit tests (36 files) and its three e2e files pass on the new base.
  - The old tip `583f32149a` is kept as branch `autobyteus-55-before-732-base`.
- Finalization target: `origin/personal`.
- Ticket folder: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/`

## Why the work changed

autobyteus-732 (merged on `origin/personal`) rebuilt the application page to a design the founder approved after Task comments 4 and 5.

The old base's web work is retired: the setup owner, entry bar, one save, Changed marks, reveal, workspace line, More options and technical details. Do not bring any of it back.

What remains is listed in `requirements-doc.md` (SR-005, § Superseded By autobyteus-732, DEC-015) and `investigation-notes.md` § SR-005:
- the plain notice with fixes on 732's page;
- the plain reason under Enter;
- plain texts for a stale or refused choice, with no stuck "Loading current team members…" line (your CR-003 change, ported with a prop);
- "Check again", which keeps unsaved edits.

## Documents

| Document | State |
| --- | --- |
| `requirements-doc.md` | Approved at SR-005 (Solution Designer within the direction; the user delegated the relevance judgment; user informed) |
| `investigation-notes.md` | Current (§ SR-005 for the new base) |
| `design-spec.md` | Ready (SR-005): file mapping, § Adopting A Checked View, examples, guidance |
| `solution-revision-record.md` | SR-001..SR-005 |
| `follow-ups.md` | FU-001..FU-007, none urgent, none sent yet |
| Earlier reports (`design-review-report.md`, `implementation-handoff.md`, `code-review-report.md`, revision records, `evidence/`) | History of the old base; your new implementation handoff and revision record continue them |

## What to build (design-spec § Final File Responsibility Mapping)

1. Port from `autobyteus-55-before-732-base` and adapt them as described: `utils/application/applicationLaunchReadinessNotice.ts`, `components/applications/setup/ApplicationLaunchReadinessNotice.vue` and `ApplicationRuntimeSignInFix.vue`, together with their specs.
   - Port the notice component without the technical-details toggle, `setupTargetAttrs` and the readiness/views props. Add "Check again" with its busy and failed states.
   - In the util, `shortReason` becomes `entryReason`. Fix texts now name "Check again", and TXT-FIX-SAVED names "Reset to defaults". TXT-FIX-CHOOSE / TXT-FIX-CHOOSE-SLOT depend on how many slots there are.
2. Add `adoptCheckedLaunchView` to `applicationLaunchProfile.ts`, with a unit test.
3. Gate: add the `notRunnableReason` input.
4. Panel:
   - Place the notice under the Agents heading.
   - Add `checkAgain()`, which reads only the launch view and keeps dirty slots and the settings drafts.
   - Pass the plain reason to the gate.
   - The panel must end at 500 lines or fewer. If it can't, see the escalation trigger.
5. Slot editor: remove the raw issue box; use TXT-CHOICE-* texts; pass the `choiceUnavailable` prop to the team editor.
6. Team editor: port CR-003 (`583f32149a`) using that prop. The file must not grow beyond the prop.
7. Texts in EN and zh-CN, exactly as in requirements § UI texts.
8. Tests:
   - update the specs that assert the raw box;
   - add the panel, editor and gate rows listed in the file mapping;
   - run the full web suite (TESTING.md).
9. Screenshot probe: rework `tests/e2e/application-setup-without-default-runtime-probe.mjs` for 732's page. It must capture:
   - the Brief Studio notice with Codex signed out, in EN and zh-CN;
   - a stale choice;
   - Lead Radar, Ryan's case, at 1280×800 (AC-021).

## Environment notes

- `pnpm` is reached as `COREPACK_ENABLE_DOWNLOAD_PROMPT=0 corepack pnpm`.
- Run the server package's Prisma generate before the server tests.
- Real provider keys come only from `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` (AGENTS.md).
- Untracked `dist/` folders in the worktree are build output; they are not this ticket's work.
- Commit only this ticket's paths.

## After implementation

The usual route applies: code review, then API/E2E, then delivery.
- AC-009 is the rerun of autobyteus-36's API-24 with released Lead Radar 1.0.0 on a node without a Codex login.
- SR-006: Ryan does not check before the merge (DEC-016). The texts must match requirements § UI texts exactly, with no ID, code or server sentence (AC-014); the screenshots stay in the evidence.
- autobyteus-36's designer is terminal. The result goes to the Project Task Manager, which also removes Lead Radar's README note after the merge.
