# Follow-ups: autobyteus-816

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Architecture reviewer (ARCH-REV-001 suggestion) | An installed package whose root yields neither an application nor a diagnostic (for example no `applications/` folder) stays invisible in the app list | `file-application-bundle-provider.ts` `scanBundleRoot` returns `[]` when `applications/` cannot be read | No founder app is in this state; the contract cut produces diagnostics, which this ticket shows | No | Show a package that yields no application as "Can't be opened" in the Applications page, with the registry's own diagnostics | |
