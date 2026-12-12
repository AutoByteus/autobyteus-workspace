# Release instructions — autobyteus-781 (DEC-019)

Source: the founder ("for this ticket, make sure we do releases … proper releases", 2026-12-11) and `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), message of 2026-12-11. Delivery follows RELEASE.md and these points.

1. **Kind and number.** Beta unless the founder asks for stable at verification. Version: the next unused `1.5.16-beta.N` read from git tags at tag time.
2. **Full release, watched to completion.** Desktop apps, Android APK, iOS TestFlight upload, server Docker image and signed server packages (RELEASE.md "Watching The Rollout"). The ticket is not done before that.
3. **Windows check after the tag (first release after autobyteus-790).** After the tag, start the **published** Windows installer once on a Windows runner, using the diagnostic workflow and logs in `tickets/done/autobyteus-790-windows-start-failure/` and `release-options-dec-003.md`. Tell the PM before pushing any workflow; afterwards delete the throwaway branch, its runs and artifacts. The public notes may say "the Windows desktop app starts again".
4. **What the notes must not say.** Do not describe autobyteus-782 (a paired phone can read the node's vault database and key) and do not list it as a known problem: the founder accepts it for now (2026-12-11: only a paired user holds a phone).
5. **What the notes must say.** The phone shows applications once the **node** is updated; the phone apps need no update for it.
6. **Coordination before the tag.** The Marketing PTM (docker-8001) also wants a beta (beta.5 with its ticket 83); the PM gives the go before any tag. Before tagging, send the PM the head SHA, the scope list since beta.4 (it includes autobyteus-790 and SDK files) and the release smoke result, then **wait for the PM's "go"**.
7. **No node update.** Do not update any of the founder's nodes; he updates them himself.
