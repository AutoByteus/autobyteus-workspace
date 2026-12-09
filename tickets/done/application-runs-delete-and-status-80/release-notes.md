# Lead Radar 1.1.0

You can now delete a search. Select it and press **Delete**: after you confirm, the search goes with its leads, drafts and companies, and with the agent's run in AutoByteus, its conversation and memory. A search that is still running is stopped first. It cannot be undone. If AutoByteus cannot delete the run yet, the search stays as it was and the page says why; deleting it again completes it.

## What you need

- **AutoByteus v1.5.16-beta.2 or later.** Update AutoByteus first: deleting a search needs it, and on an older AutoByteus the delete fails with AutoByteus's error.
- Your Tavily API key and a runtime that can call tools, as before.

## Updating

From the list: update Lead Radar in Settings → Applications once the list carries 1.1.0. From a file: install `lead-radar-1.1.0.tar.gz` over it and confirm the replacement. Your settings, your Tavily key and your searches stay.

## What to know

- Lead Radar is now built with the AutoByteus Application SDK 0.1.3.
- This update was tested with a Tavily stand-in and a scripted model; no lead count is promised.

## Files

- `lead-radar-1.1.0.tar.gz` and `lead-radar-1.1.0.tar.gz.sha256` (SHA-256 of the file).
