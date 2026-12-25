## Improvements
- The Token tab now shows one row for each agent runtime and model a run used, each with its own tokens, cache hit rate and estimated cost. "Mixed currencies/providers" is gone.
- Each row says how it was paid: API (with the name of the key, when it is one of your saved keys), subscription, local model, or billing unknown when the runtime cannot tell. API cost and the API-equivalent cost of a subscription are shown apart and never added together.
- When some tokens have no price, the page says how many instead of showing an amount as if it were the whole.
- For a Team or an Org the Token tab shows each member with what it delegated, and the total. It updates while members and delegated agents work, and after a lost connection.
- Token Statistics counts by the days on which usage happened. Run details lists every run that was used in the period, not only runs created in it, and Analytics can group usage by key.
- More models have a price, Codex cache writes are counted, and prices that rise with the size of a prompt are applied to each call.

## Fixes
- Fixed: a Team's total could miss calls of its members.

## Good to know
- Usage from before this version is kept unchanged. A run that had used several models shows it in one "Earlier usage" row, because how it was split was not recorded, and who paid for earlier usage is shown as unknown.
- You can go back to an earlier version. It shows the usage recorded before the update; usage made with this version is not shown there.
