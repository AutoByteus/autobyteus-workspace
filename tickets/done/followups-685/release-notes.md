## What's New

- **A desktop app's node shows its server version.** On the Nodes page its row reads "Server <version>" (the app's own version, with no update button) instead of "Server version unknown". A node that reports no version, such as a development server, still says "Server version unknown".
- **Remove shows what happened to this app's access.** In the desktop app, **Remove** now ends with the step "Revoke this app's access on <node>" and reports whether it worked. If the node cannot be reached, the dialog stays open and says so ("Nothing answers at that address and port."); the node is removed from your list either way, and what was done stays done.
- **Run history shows platform notices on earlier pages.** Scrolling back to earlier parts of a run now shows "New task" and "Background tasks finished" as rows of their own, as the latest part of the conversation does.
- **In a run that another node holds, each person's message says who wrote it.** A message you wrote shows "You" with your picture; a message by the owner of the node that holds the run shows "Owner of node <name>". Live and after a reload.

## Improvements

- **Remove and Unpair explain a failed step.** The step says "<node> refused the change: <reason>" when the node answered, and the cause ("Nothing answers at that address and port.") only when it did not; the summary says "refused to remove this node (<reason>)" or "could not be reached" accordingly (English and Chinese).
- **A failed Stop of an Antigravity run says why.** The error ends with the cause ("ps did not answer within 2 s", "ps exited with <code>", "ps could not start (<code>)"), and a timeout is retried once before Stop gives up.
- **The add-node band fits narrow windows.** In a narrow window the address and name fields each take the whole width, with the access-code field and **Add node** on the line beneath; in a wide one it is a single line. At the smallest window and the largest Display size the fields no longer shrink to slivers.
- **A failed Projects Refresh keeps its error until a refresh succeeds.** A background re-read no longer hides the error of a refresh that failed; **Try again** shows its progress on the Refresh button.
- **Deleting an Org run for good also removes the Tasks it delegated.** The ad-hoc Tasks that the Org's Teams and agents handed to each other are deleted together with the run, instead of staying behind in the Projects Task list.

## Fixes

- **A tab you pick while a run is still opening stays.** On the desktop, choosing a tab of the right panel (for example **Artifacts**) right after clicking a member of an Org or a Team no longer jumps back to that run's default tab once the run has loaded. A tab chosen in an empty workspace stays for the first run you open. A tab chosen while a run is already shown behaves as before: another run opens on its own default tab.
- **Unpair and Remove no longer report a failure when the other node already dropped the record.** A node that no longer has the record you asked it to remove (for example because your unpair already told it) counts as done.
- **Tapping a member of a live Team always opens it.** When the Team was already open (for example because the run history mounts every active Team), the first tap sometimes did nothing and needed a second one. The first tap now opens it, on the desktop, in the phone layout's selection mode and for delegated runs.
- **The first request to a peer after the peer restarted no longer fails with "fetch failed".** Requests that one node sends directly to a paired node now open their own connection instead of reusing one the restart had left stale (0 failures in 24 trials where the old way failed in 11 of 24).

## Good to know

- While one run is already on screen, a tab you pick in the moment before another Org's view replaces it can still give way to that Org's default tab, as before.
- On a successful **Remove**, the dialog closes without listing its steps; only a failed step keeps the dialog open with its reason. The Remove dialog already behaved this way before these changes.
- In the desktop app, **Remove** waits for the node's answer to the revocation; a node whose address answers nothing can keep the dialog working for up to 20 seconds before it shows the failed step.
- The server version of a desktop app's node comes from the version the app starts its server with; a server started some other way shows "Server version unknown".
- Not tested: a node that actively refuses a removal (the "refused: <reason>" wording is covered by tests with a refusal staged, not by a real refusing node), and the Remove dialog on Linux and Windows (the real desktop run was macOS).
