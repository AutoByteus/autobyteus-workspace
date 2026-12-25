# Inside the Mac VM: print each change of (in the mount table, folder listed in its parent) with the VM's clock in ms.
# It never looks inside the folder, so it needs no macOS permission and cannot hang on a dead connection.
import os, subprocess, sys, time
name = sys.argv[1]; base = '/Volumes/autobyteus-files'; path = base + '/' + name; last = None
end = time.time() + float(sys.argv[2])
while time.time() < end:
    table = subprocess.run(['/sbin/mount'], capture_output=True, text=True).stdout
    mounted = any((' on ' + path + ' (') in line for line in table.splitlines())
    try: there = 'folder' if name in os.listdir(base) else 'no-folder'
    except OSError: there = 'no-parent'
    if (mounted, there) != last:
        print(int(time.time() * 1000), 'mounted' if mounted else 'not-mounted', there, flush=True); last = (mounted, there)
    time.sleep(0.04)
