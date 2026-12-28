#!/bin/bash
# autobyteus-834 IR-006, inside the macOS test VM only (it mounts). usage: mac-vm.sh <work folder>
# The work folder holds what join-mac.mjs needs, plus fs-base and fs-new (the file server program without and with this
# round's change) and nas/ (a mounted NFS volume with data/ in it). The network drive was made once, with the folder
# export/data in <work folder>:
#   echo "/System/Volumes/Data<work folder>/export -mapall=501 -network 127.0.0.0 -mask 255.0.0.0" | sudo tee /etc/exports
#   sudo nfsd enable; sudo nfsd start
#   sudo mount_nfs -o resvport,soft 127.0.0.1:/System/Volumes/Data<work folder>/export <work folder>/nas
export PATH=/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin
W=$1
cd "$W" || exit 1
echo "macOS $(sw_vers -productVersion), node $(node -v)"
echo "== the network drive"
mount | grep "$W/nas"
echo "== delivery's N1-B with the program without and with the change: check <folder>"
for folder in "$W/nas/data" "$W/nas" "$HOME/Documents"; do
  echo "-- $folder"
  echo "base: $(./fs-base check "$folder" 2>&1)"
  echo "new:  $(./fs-new check "$folder" 2>&1)"
done
chmod -R u+w a b 2>/dev/null
rm -rf a b shared refused umount-refused /tmp/sr013-a /tmp/sr013-b
env -i HOME="$HOME" PATH="$PATH" node join-mac.mjs "$W"
echo "exit $?"
echo "left mounted by the run: $(mount | grep -c "$W/b/files")"
