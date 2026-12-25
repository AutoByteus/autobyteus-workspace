# autobyteus-834: how long a connected Mac takes to read a 200 MB file it has not read yet, by how the program reads. usage: <real folder> <mounted folder>
import hashlib, mmap, os, shutil, subprocess, sys, time
real, mounted = sys.argv[1], sys.argv[2]
block = os.urandom(1 << 20)
def fresh(n):
    with open(f'{real}/{n}', 'wb') as h:
        for i in range(200): h.write(i.to_bytes(4, 'big') + block[4:])
    return hashlib.sha256(open(f'{real}/{n}', 'rb').read()).hexdigest()
def chunks(p, size):
    h = hashlib.sha256()
    with open(p, 'rb', buffering=0) as f:
        while b := f.read(size): h.update(b)
    return h.hexdigest()
def out(cmd): return hashlib.sha256(subprocess.run(cmd, stdout=subprocess.PIPE).stdout).hexdigest()
def copied(p):
    subprocess.run(['cp', p, '/tmp/big-copy']); return chunks('/tmp/big-copy', 1 << 20)
def mapped(p):
    with open(p, 'rb') as f, mmap.mmap(f.fileno(), 0, prot=mmap.PROT_READ) as m: return hashlib.sha256(m).hexdigest()
ways = {'cat': lambda p: out(['cat', p]), 'cp': copied, '8 KB at a time': lambda p: chunks(p, 8192), '64 KB at a time': lambda p: chunks(p, 65536), '1 MB at a time': lambda p: chunks(p, 1 << 20), 'mapped': mapped}
line = []
for i, (name, way) in enumerate(ways.items()):
    want = fresh(f'big{i}'); time.sleep(3.2)
    t = time.time(); got = way(f'{mounted}/big{i}'); t = time.time() - t
    line.append(f'{name} {t:.1f} s' + ('' if got == want else ' WRONG CONTENT')); os.remove(f'{real}/big{i}')
print('  200 MB read:', ', '.join(line), '| block size the Mac names:', os.stat(mounted).st_blksize, flush=True)
