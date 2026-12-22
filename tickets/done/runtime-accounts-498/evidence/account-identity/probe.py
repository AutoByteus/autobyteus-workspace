# Read-only: asks each vendor program who is signed in, and prints shapes only. No value of the account is printed.
import json, re, subprocess, os, sys, tempfile, threading, time
EMAIL=re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")
SAFE_KEYS={"type","authMethod","auth_method","planType","plan","subscriptionType","apiProvider","loggedIn","requiresOpenaiAuth","tier","mode"}
WORDS=set("signed in as logged not out using with account email plan team user name organization org id auth method source type tier subscription login status you are chatgpt google xai grok oauth api key personal expires provider role".split())
def mask(v,key=None):
    if isinstance(v,dict): return {k:mask(x,k) for k,x in v.items()}
    if isinstance(v,list): return [mask(v[0])]+["…%d items"%len(v)] if v else []
    if isinstance(v,bool) or v is None: return v
    if isinstance(v,(int,float)): return "<number>"
    if EMAIL.fullmatch(v.strip()): return "<EMAIL>"
    if key in SAFE_KEYS and re.fullmatch(r"[A-Za-z_. ]{1,24}",v): return v
    return "<text>"
def text(s):
    out=[]
    for line in s.splitlines()[:25]:
        if not line.strip(): continue
        line=EMAIL.sub("<EMAIL>",line)
        out.append(re.sub(r"<EMAIL>|[^\s:()]+",lambda m: m.group(0) if m.group(0)=="<EMAIL>" or m.group(0).lower().strip(".,") in WORDS else "<w>",line))
    return out
def run(name,argv,env=None,cwd="/tmp/acct498-who/empty"):
    t=time.time()
    try: p=subprocess.run(argv,capture_output=True,text=True,timeout=40,env=env,cwd=cwd,stdin=subprocess.DEVNULL)
    except subprocess.TimeoutExpired: print("##",name,"TIMEOUT"); return
    print("##",name,"| exit",p.returncode,"| %.1fs"%(time.time()-t))
    try: print("   json:",json.dumps(mask(json.loads(p.stdout)),ensure_ascii=False))
    except Exception:
        for l in text(p.stdout): print("   out:",l)
        for l in text(p.stderr)[:4]: print("   err:",l)
def codex(name,env=None):
    p=subprocess.Popen(["codex","app-server"],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,env=env,cwd="/tmp/acct498-who/empty")
    timer=threading.Timer(40,p.kill); timer.start()
    def send(o): p.stdin.write(json.dumps(o)+"\n"); p.stdin.flush()
    send({"id":1,"method":"initialize","params":{"clientInfo":{"name":"probe","version":"0"}}})
    for line in p.stdout:
        m=json.loads(line)
        if m.get("id")==1: send({"method":"initialized"}); send({"id":2,"method":"account/read","params":{"refreshToken":False}})
        if m.get("id")==2: print("##",name,"\n   json:",json.dumps(mask(m.get("result") or m.get("error")))); break
    timer.cancel(); p.kill()
empty=tempfile.mkdtemp(prefix="acct498-who-")
def e(**k): x=dict(os.environ); x.update(k); return x
codex("codex account/read (default)")
codex("codex account/read (empty folder)",e(CODEX_HOME=empty))
run("claude auth status --json (default)",["claude","auth","status","--json"])
run("grok whoami --help",["grok","whoami","--help"])
run("grok whoami (default)",["grok","whoami"])
run("grok whoami --json (default)",["grok","whoami","--json"])
run("grok whoami (empty)",["grok","whoami"],e(GROK_AUTH_PATH=os.path.join(empty,"auth.json")))
run("agy login --status (default)",["agy","login","--status"])
run("agy login --status (empty)",["agy","login","--status"],e(HOME=empty))
import shutil; shutil.rmtree(empty,ignore_errors=True)
