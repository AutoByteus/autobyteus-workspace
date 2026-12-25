import sys; sys.argv=['x','0']
exec(open('/tmp/ARCH-REV-003-app-file-timing.py').read())
import signal
def portals():
    r=[]
    for p in os.listdir('/proc'):
        if p.isdigit():
            try:
                a=open(f'/proc/{p}/cmdline').read().split('\0')[0]
                if a.endswith('/xdg-desktop-portal'): r.append(int(p))
            except OSError: pass
    return r
def cold(n):
    ok=0;t=[]
    for _ in range(n):
        shutil.rmtree(D,ignore_errors=True)
        ps=portals(); assert ps,'no portal process'
        for p in ps: os.kill(p,signal.SIGKILL)
        time.sleep(.5); c=conn(); write(); b=time.monotonic(); ok+=reg(c); t.append(round(time.monotonic()-b,3))
    return ok,n,t
print('cold idle',cold(5),flush=True)
L=[subprocess.Popen(['sh','-c','while :; do :; done']) for _ in range(4*os.cpu_count())]
time.sleep(2)
try:
    print('cold load',cold(5),flush=True)
    r=[trial(0,i%2==0) for i in range(12)]; print('warm load 0 ms',f'{sum(r)}/12')
finally:
    for p in L: p.kill()
