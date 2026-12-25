#!/bin/sh
# In a throwaway Linux VM, as root. The shared location's folder is there, empty and locked (design DS-007, DS-008); a program is
# started in it, as the node starts an agent; then the folder is mounted (tmpfs stands for the share: only the mount matters).
M=/Volumes/autobyteus-files/review; mkdir -p $M; chmod 555 $M; U=${1:-admin}
sudo -u $U mkdir $M/x 2>&1 | sed 's/^/write in the locked folder: /'
sudo -u $U sh -c "cd $M && echo \"started, exit 0, pwd \$(pwd), files: [\$(ls)]\" && sleep 3 && echo \"same program, 1 s after the mount: relative [\$(ls)], by full path [\$(ls $M)]; write ./new: \$(touch new 2>&1 && echo ok)\"" &
sleep 2; mount -t tmpfs tmpfs $M; echo hello > $M/project.txt; chmod 777 $M; wait
sudo -u $U sh -c "cd $M && echo \"a program started after the mount: [\$(ls)]\""
umount $M; rmdir $M
