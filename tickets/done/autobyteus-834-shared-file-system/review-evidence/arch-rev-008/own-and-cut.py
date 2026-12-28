# ARCH-REV-008 probe on a connected Mac. usage: <real folder> <mounted folder> <seconds>
import os, subprocess, sys, time
real, mounted, seconds = sys.argv[1], sys.argv[2], float(sys.argv[3])
d = 'q' + str(time.time_ns()); os.mkdir(f'{real}/{d}'); R, M = f'{real}/{d}', f'{mounted}/{d}'
def read(p):
    with open(p) as h: return h.read()
def save(p, t):
    with open(p, 'w') as h: h.write(t)
# 1. This computer saves a file and reads it back, while another program of this computer keeps looking at it (an editor, a watcher).
for size, name in ((4_000, 'small'), (3_000_000, '3 MB')):
    f = f'{M}/own-{size}'; save(f, 'x')
    look = [subprocess.Popen([sys.executable, '-c', 'import os,sys\nwhile True:\n  try: os.stat(sys.argv[1])\n  except OSError: pass', f]) for _ in range(3)]
    n = wrong_size = wrong_text = 0; end = time.time() + seconds; example = ''
    while time.time() < end:
        n += 1; text = f'{n:09d}\n' * ((size + (n * 7919) % size) // 10); save(f, text)
        s = os.stat(f).st_size; got = read(f)
        wrong_size += s != len(text); wrong_text += got != text
        if (s != len(text) or got != text) and not example: example = f'saved {len(text)}, size said {s}, read {len(got)}'
    for p in look: p.kill()
    print(f'  own save, {name}, read back at once while others look: {n} saves, wrong size {wrong_size}, wrong text {wrong_text} {example}', flush=True)
# 2. This computer looked at size and date only; another computer then writes a longer text over it in one step; this computer reads.
old, new = 'a' * 40 + '\n', 'b' * 400 + '\n'
for wait in (0, .02, .06):
    names = [f'c{wait}-{k}' for k in range(40)]
    for x in names: save(f'{R}/{x}', old)
    time.sleep(1); os.listdir(M); time.sleep(3.5); seen = {}
    for x in names:
        os.stat(f'{M}/{x}')
        h = os.open(f'{R}/{x}', os.O_WRONLY); os.pwrite(h, new.encode(), 0); os.close(h); time.sleep(wait)
        got = read(f'{M}/{x}'); kind = 'old' if got == old else 'new' if got == new else f'neither ({len(got)} bytes, begins {got[:1]!r})'
        seen[kind] = seen.get(kind, 0) + 1
    print(f'  looked at, written longer by the other, read {wait} s after: {seen}', flush=True)
