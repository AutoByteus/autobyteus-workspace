## What changed

New Docker nodes include Grok 2.x from xAI’s official installer. Regular updates stay on the installed channel. If a newer channel is available, you can choose Switch in Settings → Agent Runtimes.

**Use previous version** has been removed for all agent runtimes. If a new version fails its start check, the node keeps using the working copy.

Grok now reports failures in turns it starts itself and distinguishes a compaction you requested from an automatic one.

## What you need to do
If you already run AutoByteus in Docker, recreate each existing container once with the new image to get Grok 2.x and newer server versions. Keep the existing root-home, data and Chromium volumes. Your Grok sign-in stays in place; the old Grok 1.x is gone. Update the app and your nodes together: an older app cannot show the Agent Runtimes page of a new node.
