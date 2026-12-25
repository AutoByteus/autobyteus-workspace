#!/bin/bash
# autobyteus-834 IR-006, inside the Linux test VM only (it mounts, with sudo). usage: linux-vm.sh <work folder>
# The work folder holds fs-base and fs-new (the file server program without and with this round's change). The script
# exports a folder by the VM's own NFS server, mounts it in two places, checks folders on it with both programs, and
# takes everything down again. The VM has to have nfs-kernel-server.
W=$1
cd "$W" || exit 1
export PATH=/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin
. /etc/os-release
echo "$PRETTY_NAME, kernel $(uname -r)"
mkdir -p "$W/export/data" "$W/nas" "$W/local"
sudo mkdir -p /mnt/sr013nas
sudo systemctl start nfs-server
sudo exportfs -o rw,no_subtree_check,all_squash,anonuid="$(id -u)",anongid="$(id -g)" "127.0.0.1:$W/export"
sudo mount -t nfs "127.0.0.1:$W/export" "$W/nas"
sudo mount -t nfs "127.0.0.1:$W/export" /mnt/sr013nas
ln -sfn "$W/nas/data" "$W/link-to-nas"
echo "== the mounts, as /proc/self/mountinfo names them"
grep -E "sr013" /proc/self/mountinfo | awk '{ for (i = 7; i <= NF; i++) if ($i == "-") { print $5, $(i+1); break } }'
echo "== check <folder>, without and with the change"
for folder in "$W/nas/data" "$W/nas" "$W/nas/new/shared" /mnt/sr013nas/data /mnt/sr013nas "$W/link-to-nas" "$W/local"; do
  echo "-- $folder"
  echo "base: $(./fs-base check "$folder" 2>&1)"
  echo "new:  $(./fs-new check "$folder" 2>&1)"
done
echo "== the disks offered (new)"
./fs-new disks
sudo umount "$W/nas" /mnt/sr013nas
sudo exportfs -u "127.0.0.1:$W/export"
sudo systemctl stop nfs-server
sudo rmdir /mnt/sr013nas
echo "left mounted by the run: $(grep -c sr013 /proc/self/mountinfo)"
