import subprocess, sys, re, datetime, os
D = open('/tmp/98r10-D.txt').read().strip()
W = '/home/autobyteus/workspace/.codex/worktrees/module-dependency-r10-gemini-helper-endpoint'
H = 'autobyteus-ts/src/utils/gemini-helper.ts'
L = 'autobyteus-ts/src/llm/api/gemini-llm.ts'
FILES = ['tests/unit/utils/gemini-helper.test.ts', 'tests/unit/llm/api/llm-endpoint-requests.test.ts',
         'tests/unit/llm/api/gemini-llm.test.ts', 'tests/unit/llm/api/compaction-single-attempt-transport.test.ts',
         'tests/unit/llm/api/gemini-llm-helper-transport.test.ts']
GOOGLE = "'https://generativelanguage.googleapis.com'"
REFUSE = "if (transport.baseUrl !== undefined && selection.kind !== 'aiStudio') throw new Error('GEMINI_ENDPOINT_NEEDS_AI_STUDIO');"
ENDP = f"baseUrl: this.endpoint ? providerAddressThrough({GOOGLE}, this.endpoint) : undefined,"
# (id, description, file, [(old, new)], regex that a failing test name must match)
M = [
 ('M1', 'presence test in the refusal becomes a truthiness test', H,
  [("transport.baseUrl !== undefined && selection.kind !== 'aiStudio'", "transport.baseUrl && selection.kind !== 'aiStudio'")],
  r'counts an empty base URL as given: Vertex refuses it'),
 ('M2', 'presence test for the AI Studio options becomes a truthiness test', H,
  [("const studioHttpOptions = transport.baseUrl !== undefined", "const studioHttpOptions = transport.baseUrl")],
  r'counts an empty base URL as given: AI Studio passes it on'),
 ('M3', 'Vertex Express refusal moved after its key resolution', H,
  [("selection.kind !== 'aiStudio') throw", "selection.kind !== 'aiStudio' && selection.kind !== 'vertexExpress') throw"),
   ("const secret = await resolver.resolve('GEMINI', 'geminiVertexExpressApiKey');",
    "const secret = await resolver.resolve('GEMINI', 'geminiVertexExpressApiKey');\n      if (transport.baseUrl !== undefined) throw new Error('GEMINI_ENDPOINT_NEEDS_AI_STUDIO');")],
  r'refuses a base URL on Vertex Express before resolving a key'),
 ('M4', 'Vertex Project is no longer refused', H,
  [("selection.kind !== 'aiStudio') throw", "selection.kind !== 'aiStudio' && selection.kind !== 'vertexProject') throw")],
  r'refuses a base URL on Vertex Project before resolving'),
 ('M5', 'an unconfigured runtime is no longer refused first', H,
  [("selection.kind !== 'aiStudio') throw", "selection.kind !== 'aiStudio' && selection.kind !== 'unconfigured') throw")],
  r'refuses a base URL on an unconfigured runtime'),
 ('M6', 'the refusal is dropped', H,
  [(REFUSE, REFUSE.replace("throw new Error('GEMINI_ENDPOINT_NEEDS_AI_STUDIO')", "void 0"))],
  r'refuses a base URL on Vertex Express|Gemini refuses an endpoint on Vertex'),
 ('M7', 'AI Studio ignores the base URL', H,
  [("? { ...retry, baseUrl: transport.baseUrl }", "? { ...retry }")],
  r'sends AI Studio calls to the base URL|Gemini \(AI Studio\)'),
 ('M8', 'the single-attempt retry options are dropped next to a base URL', H,
  [("? { ...retry, baseUrl: transport.baseUrl }", "? { baseUrl: transport.baseUrl }")],
  r'keeps the single-attempt retry options next to the base URL'),
 ('M9', 'single attempt is ignored when there is no base URL', H,
  [("const httpOptions = transport.singleAttempt ? retry : undefined;", "const httpOptions = undefined;")],
  r'sets only the retry options for single attempt'),
 ('M10', 'the single-attempt retry count changes to 2', H,
  [("{ retryOptions: { attempts: 1 } }", "{ retryOptions: { attempts: 2 } }")],
  r'sets only the retry options for single attempt|keeps the single-attempt retry options'),
 ('M11', 'GeminiLLM passes no base URL', L,
  [(ENDP, "baseUrl: undefined,")],
  r'Gemini \(AI Studio\)|Gemini refuses an endpoint on Vertex|computes the address from its endpoint'),
 ('M12', 'GeminiLLM passes the raw base URL (no trailing-slash handling)', L,
  [(f"providerAddressThrough({GOOGLE}, this.endpoint)", "this.endpoint.baseUrl")],
  r'trailing slashes dropped'),
 ('M13', 'GeminiLLM passes Google\'s own address when it has no endpoint', L,
  [(ENDP, f"baseUrl: providerAddressThrough({GOOGLE}, this.endpoint),")],
  r'geminiExpress|geminiProject|passes no base URL without an endpoint'),
 ('M14', 'GeminiLLM tests the endpoint base for truthiness (an empty base is dropped)', L,
  [("baseUrl: this.endpoint ? providerAddressThrough(", "baseUrl: this.endpoint?.baseUrl ? providerAddressThrough(")],
  r'passes an empty endpoint base as given'),
]
ONLY = os.environ.get('ONLY')
if os.environ.get('WITHOUT_SEAM'):
    FILES = [f for f in FILES if 'helper-transport' not in f]
if ONLY:
    M = [m for m in M if m[0] == ONLY]
OUTNAME = os.environ.get('OUT', 'IMP-06-mutations.log')
def sh(cmd):
    return subprocess.run(['bash', '-c', cmd], capture_output=True, text=True)
def vitest():
    r = sh(f'source {D}/lib; export D={D}; cd $W; iso pnpm -C autobyteus-ts exec vitest run {" ".join(FILES)} --no-watch --reporter=verbose')
    return r.returncode, r.stdout + r.stderr
out = []
def log(s=''):
    out.append(s); print(s, flush=True)
log(f'# IMP-06 mutations | base-commit {sh(f"git -C {W} rev-parse --short=10 HEAD").stdout.strip()} | {datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")} | env -i, private network namespace (loopback only)')
log('# each mutant: one exact-once source edit, the four named test files, the failing tests, then `git checkout --` of the file')
rc, txt = vitest()
summ = [l for l in txt.splitlines() if re.match(r'\s*(Test Files|Tests)\s', l)]
log(f'## control (unmutated): exit {rc}; ' + ' / '.join(s.strip() for s in summ))
assert rc == 0, 'control must pass'
survivors = []
for mid, desc, f, edits, expect in M:
    path = f'{W}/{f}'
    orig = open(path).read()
    s = orig
    for old, new in edits:
        assert s.count(old) == 1, (mid, old, s.count(old))
        s = s.replace(old, new)
    open(path, 'w').write(s)
    try:
        rc, txt = vitest()
        summ = [l.strip() for l in txt.splitlines() if re.match(r'\s*(Test Files|Tests)\s', l)]
        assert summ, (mid, 'no vitest summary')
        failing = sorted({re.sub(r'\s+\d+ms$', '', l.strip()) for l in txt.splitlines() if l.strip().startswith('×')})
        caught = rc != 0 and any(re.search(expect, x) for x in failing)
        log(f'## {mid} {desc} [{f.split("/")[-1]}]')
        log(f'   exit {rc}; ' + ' / '.join(summ))
        for x in failing[:8]:
            log(f'   FAILED {x[:170]}')
        if len(failing) > 8: log(f'   … and {len(failing) - 8} more failing tests')
        log(f'   expected case caught: {caught}')
        if not caught: survivors.append(mid)
    finally:
        open(path, 'w').write(orig)
        r = sh(f'cd {W} && git checkout -- {f} && git diff --quiet -- . ":!tickets" && echo clean')
        log(f'   reverted: {r.stdout.strip() or r.stderr.strip()}')
log(f'## survivors: {survivors if survivors else "none"} (of {len(M)} mutants)')
open(f'{D}/{OUTNAME}', 'w').write('\n'.join(out) + '\n')
sys.exit(1 if survivors else 0)
