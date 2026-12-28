exec(open('/tmp/987.py').read())
fs=tree('origin/personal');g,l=cat('origin/personal')
T={
'runtime-management':[('installs/updates',r'install|node-policy|node-channels|rollback|shim|updat|release|version|npm|store-'),('accounts/sign-in',r'account|sign-?in|login|credential|auth|usage-limit'),('acp plumbing',r'/acp/'),('codex/claude client',r'/(codex|claude)/')],
'collaboration':[('definition writes/admission',r'definition-admission|definition-authoring|avatar|registered-package'),('messages',r'message|communication'),('collaborators/launch',r'collaborator|launch|admission|runtime-choice|mention'),('delegation/tree',r'deleg|tree|child|task|peer-?run|handoff')],
'projects':[('delegation inside projects',r'deleg|worker|closed-task|closure|sub-?tree'),('projects/tasks',r'project|task')],
'run-history':[('web run list/tree',r'^autobyteus-web/'),('server projection/reads',r'^autobyteus-server-ts/')],
'agent-runs':[('turn failure/usage limit',r'failure|failed|usage-limit|error'),('open/continue on web',r'runOpen|runContinuation|eventMonitor|EventMonitor'),('lifecycle rest',r'.')],
'extensions':[('all',r'.')],'app-pages':[('all',r'.')]}
for G,rs in T.items():
    F=[p for p in fs if groupOf(p,l)==G];c=collections.Counter()
    for p in F:
        c[next((n for n,r in rs if re.search(r,p)),'other')]+=1
    print(G,len(F),dict(c))
    if G in('extensions','app-pages'):
        print('  ',g[G]['text'][0][:300]);print('  ',collections.Counter('/'.join(p.split('/')[:-1])[-70:] for p in F).most_common(14))
F=[p for p in fs if groupOf(p,l)=='runtime-management'];print('\n'.join(p[-95:] for p in F))
