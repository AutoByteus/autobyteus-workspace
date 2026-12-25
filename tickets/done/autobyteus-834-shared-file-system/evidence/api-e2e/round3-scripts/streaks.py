import re, sys, datetime as dt
T = lambda s: dt.datetime.strptime(s, '%Y-%m-%d %H:%M:%S.%f')
removed = None; streak = None
def flush(end):
    global streak
    if streak:
        first, last, n, rem = streak
        print(f"denied mounts x{n}: {first:%H:%M:%S} to {last:%H:%M:%S}; since the unmount: {(first-rem).total_seconds():.0f}..{(last-rem).total_seconds():.0f} s; then: {end}" if rem else f"denied mounts x{n}: {first:%H:%M:%S} to {last:%H:%M:%S}; then: {end}")
        streak = None
for line in open(sys.argv[1]):
    m = re.match(r'(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d+)', line)
    if not m or 'duplicate report' in line: continue
    t = T(m.group(1))
    if 'removed disk' in line: flush('removed'); removed = t
    elif 'created disk' in line: flush(f'mounted at {t:%H:%M:%S} ({(t-removed).total_seconds():.0f} s after the unmount)' if removed else f'mounted at {t:%H:%M:%S}')
    elif 'file-mount' in line:
        streak = [streak[0], t, streak[2] + 1, streak[3]] if streak else [t, t, 1, removed]
    elif 'file-write-unlink' in line:
        print(f"rmdir denied {t:%H:%M:%S}, {(t-removed).total_seconds():.1f} s after the unmount" if removed else f"rmdir denied {t:%H:%M:%S}")
flush('end of window')
