# Lead Radar 1.0.0

Lead Radar is an AutoByteus application. You give it a company website or a product name. An agent reads the product, searches the public web through Tavily for people who ask for help with, discuss or complain about the problem it solves, scores each post as a sales lead, names companies that show a buying signal, and drafts replies for you to approve. **Nothing is ever posted or sent.** Free and open source under Apache-2.0.

## What you need

- **AutoByteus v1.5.15-beta.10 or later.** Earlier versions, including beta.8, are not supported: update first. On a new node switch Applications on in Server Settings, then use Settings → Applications → Install it yourself → From a file, and pick `lead-radar-1.0.0.tar.gz`.
- **A Tavily API key** (a free account is enough to start). You paste it into Lead Radar's setup page; it is stored in AutoByteus's encrypted vault. About 20 to 30 Tavily credits per search.
- **A runtime that can call tools**, signed in or configured in AutoByteus. Until AutoByteus fixes it (autobyteus-55), Lead Radar's setup page opens only on a node signed in to Codex; after it, any runtime.

## What to know

- This first release was tested with a Tavily stand-in. The first search against the real Tavily service is the owner's, after installing; no lead count is promised.
- Tested runtimes: Codex and local models on the AutoByteus runtime. A Claude login and Nebius Token Factory were not tested.
- If Tavily refuses your key, the search stops and asks you to replace it; Lead Radar never falls back to another web search.

## Files

- `lead-radar-1.0.0.tar.gz` and `lead-radar-1.0.0.tar.gz.sha256` (SHA-256 of the file).
