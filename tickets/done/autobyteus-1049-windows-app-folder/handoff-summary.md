# Handoff Summary: autobyteus-1049

## What changed for a person

On Windows the program goes into its own `App` folder and the data (`Linux`, `downloads`) sits beside it. An
update, a reinstall or an uninstall with "Keep" no longer touches the data, also for a copy that an earlier
version put into `X:\AutoByteus`. Before, the ordinary update deleted everything there.

```text
D:\AutoByteus\        the folder the person chose
   App\               the program
   Linux\             agents, chats, settings and sign-ins
   downloads\         only during the first setup
```

## Route and state

- `task_size` Medium, `architectural_risk` High. Architecture review, source review CRR-002 (Pass, 10.0),
  API/E2E API-REV-001 (Pass, 94.6 %), test-code review CRR-003 (not applicable: no test changed).
- Integration: `origin/personal` `f942368f1d`, not moved since bootstrap. No merge of the base, no rerun.
- Not released. A release needs the user's word.

## Verification

Evidence judged `Sufficient`; the table is in `release-deployment-report.md`. No user check: the Windows runs
prove the change, and the user's PC is off limits.

## Not covered

- No run on a Windows 11 home PC (antivirus, the drives people have). Windows Server 2025 runners only.
- macOS and Linux were built, not run; the behaviour is Windows-only.
- No installer journey runs automatically in any release path.
- One desktop test fails on Windows as on the base commit (FU-1049-05, autobyteus-1052).
- The installer sometimes dies at start and works on the second run: 2 of 40 with this build, 1 of 40 with
  released 1.5.22 (FU-1049-04). Not from this change.
- After "Cancel" at "AutoByteus is running", an old copy has no uninstall command until the installer runs to
  the end. Files and the app are untouched.
- Going back to an earlier release in the data's folder can still lose data (CR residual risk C-2); the
  release notes say not to.

## Follow-ups (`follow-ups.md`)

FU-1049-01 (release this fix soon; the release notes are ready) to FU-1049-04 are not sent; they are the
Solution Designer's. FU-1049-05 is sent (autobyteus-1052).
