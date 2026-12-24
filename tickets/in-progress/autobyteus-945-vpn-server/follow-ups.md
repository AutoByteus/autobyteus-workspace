# Follow-ups — autobyteus-945

| ID | What | Why not here | Urgent | Sent (to, date) |
| --- | --- | --- | --- | --- |
| FU-001 | The repository `autobyteus-tailscale` will hold two network programs; a neutral name would fit better | Renaming a public repository is the user's choice; the old links keep working through GitHub | No | — |
| FU-002 | Selling this VPN: licence, price, and that the program's repository is public today | The user wants payment later, as its own Task (DEC-006) | No | — |
| FU-003 | `autobyteus-android`: `MainActivityManifestTest.theAppHoldsNoNewPermission` fails on `personal`: it lists INTERNET, ACCESS_NETWORK_STATE and CAMERA, and the manifest has held `RECORD_AUDIO` since voice dictation (`ab5a2774f4`). Found by the implementation engineer; evidence `evidence/IMP-09-android-tests.txt`. Suggested Task: bring the permission test up to date with voice dictation | A stale test of another feature. The Android release job only assembles the app, so it blocks nothing | Yes (also fails on the base) | `/project_task_manager`, 2026-12-24 |
