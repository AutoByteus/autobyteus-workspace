import ctypes,os,subprocess,sys
c=ctypes.CDLL(None);b=ctypes.create_string_buffer(4096)
n=c.proc_listallpids(None,0);a=(ctypes.c_int*(n+200))();n=c.proc_listallpids(a,ctypes.sizeof(a))
own=[str(p) for p in a[:n] if p>0 and p!=os.getpid() and c.proc_pidpath(p,b,4096)>0]
name=os.path.basename(sys.argv[1]);args=sys.argv[2:]
if name=='ps':
    # selection words are replaced by the own list; format words stay
    import re
    keep=[]
    for x in args:
        if re.fullmatch(r'-?[A-Za-z]+',x) and x not in('pid','ppid','command') and not (keep and re.search(r'[oOpUuGt]$',keep[-1]) and keep[-1].startswith('-')):
            y=re.sub(r'[aAx]','',x) if x.startswith('-') else re.sub(r'[ax]','',x)
            if y.startswith('-') and 'e' in y: y=y.replace('e','')
            if y in('','-'): continue
            x=y
        keep.append(x)
    if not any(k.startswith('-p') or k.isdigit() for k in keep): keep+=['-p',','.join(own)]
    sys.exit(subprocess.run(['/bin/ps']+keep).returncode)
out=subprocess.run(['/usr/bin/pgrep']+args,capture_output=True,text=True)
lines=[l for l in out.stdout.splitlines() if l.split()[0] in own];print('\n'.join(lines)) if lines else None;sys.exit(0 if lines else 1)
