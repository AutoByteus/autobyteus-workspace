# Runs as a child of the app. Looks into the folder (macOS asks now), then tries both ways to unmount.
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
M=/Volumes/autobyteus-files/projects
now() { date +%H:%M:%S; }
echo "$(now) app started; look: $(ls $M 2>&1 | head -2 | tr '\n' ' ')"
echo "$(now) umount -f: $(/sbin/umount -f $M 2>&1; echo exit $?)"
echo "$(now) mounted: $(mount | grep -c " on $M ")"
echo "$(now) diskutil unmount force: $(/usr/sbin/diskutil unmount force $M 2>&1; echo exit $?)"
echo "$(now) mounted: $(mount | grep -c " on $M ")"
echo done
