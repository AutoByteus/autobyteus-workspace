#!/bin/bash
# autobyteus-834 IR-007, inside the macOS test VM only (it mounts). usage: mac-vm.sh <work folder>
# The work folder holds what join-mac.mjs needs.
export PATH=/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin
W=$1
cd "$W" || exit 1
echo "macOS $(sw_vers -productVersion), node $(node -v)"
chflags -R nouchg b 2>/dev/null
chmod -R u+w a b 2>/dev/null
rm -rf a b shared refused keeps refusing blocked diskutil.log ./*-stand-in /tmp/sr015-a /tmp/sr015-b
env -i HOME="$HOME" PATH="$PATH" node join-mac.mjs "$W" again-at-once
echo "exit $?"
echo "left mounted by the run: $(mount | grep -c "$W/b/files")"
echo "programs left: $(pgrep -f "$W/.*autobyteus-file-server" | wc -l | tr -d ' ')"
