# Inside the Mac VM: print each change of (mounted, which mount, folder listed, folder mode, door programs) with the
# VM's clock in ms. It never looks inside the folder. A mount is named by a number, never by its source (a token).
import os, subprocess, sys, time
name = sys.argv[1]; base = '/Volumes/autobyteus-files'; path = base + '/' + name; last = None; sources = []
end = time.time() + float(sys.argv[2])
while time.time() < end:
    table = subprocess.run(['/sbin/mount'], capture_output=True, text=True).stdout
    lines = [l for l in table.splitlines() if (' on ' + path + ' (') in l]
    which = []
    for l in lines:
        s = l.split(' on ')[0]
        if s not in sources: sources.append(s)
        which.append(sources.index(s) + 1)
    try: there = ('folder mode %o' % (os.lstat(path).st_mode & 0o777)) if not lines else 'folder'
    except OSError: there = 'no-folder'
    doors = subprocess.run(['/usr/bin/pgrep', '-f', 'autobyteus-file-server door'], capture_output=True, text=True).stdout.split()
    now = ('mounted #%s' % ','.join(map(str, which)) if which else 'not-mounted', there, 'doors=%d' % len(doors), ' '.join(doors))
    if now != last:
        print(int(time.time() * 1000), *now, flush=True); last = now
    time.sleep(0.05)
