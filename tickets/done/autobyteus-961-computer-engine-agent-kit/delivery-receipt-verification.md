# Delivery Receipt Verification: autobyteus-961 (release Task autobyteus-971)

Solution Designer, 2026-12-26. Result: `Terminal`.

| Checked | What I saw |
| --- | --- |
| Merge | `952f099851`, release commit `0398aec419` and records `e6ccd82e91` are on `personal`; `d4108b0` and `93bfd4d` on autobyteus-extensions `main`; `e5a82b5` on autobyteus-agents `main` |
| Criteria | AC-001 to AC-013 judged proven by API-REV-002 (Pass, 94%), except the Linux half of AC-007 (DEC-010) |
| Reviews | CRR-003 (source) Pass; CRR-004 (test code) Not Applicable |
| Beta | `v1.5.21-beta.16`: pre-release, 30 files, four workflows succeeded. The notes carry the user's steps |
| Engine | `computer-engine-v2.0.0` released, listed in the catalog on `main` |
| Agent package | Agent Package Creator has `computer-engine` in `extensionIds`; the authoring guide names `toolNames` |
| Cleanup | No ticket worktree or branch in the three repositories |

- Not run: Linux; a real Claude conversation (the user waived the release check).
- Follow-ups FU-961-01 and FU-961-02 and `linux-check-request.md` sent to `/project_task_manager`.
- Correction to UC-010: its premise covered the agents on the user's Mac, not installed applications whose packages are private. One of those names the old tools and does not start on the beta (FU-961-02). Found by the Linux side after the release.
