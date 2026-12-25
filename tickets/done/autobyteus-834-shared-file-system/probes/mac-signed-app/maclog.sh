# maclog.sh <last> : what macOS decided about the shared folder's mount, unmount and folder
cd $HOME/.cache/sd834
tools/ssh.sh n "sudo -n /usr/bin/log show --last $1 --style compact --info --predicate 'process == \"umount\" OR process == \"diskutil\" OR process == \"diskarbitrationd\" OR eventMessage CONTAINS \"System Policy\" OR eventMessage CONTAINS \"autobyteus-files\" OR eventMessage CONTAINS \"NetworkVolumes\"' 2>/dev/null" | cut -c12-300
