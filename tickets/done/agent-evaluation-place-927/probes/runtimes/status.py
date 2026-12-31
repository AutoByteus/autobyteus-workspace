import sys,time; sys.path.insert(0,'/private/tmp/e927rt'); from api import *
d=sys.argv[1]
q='{agentRuntimes{runtimeKind installed installedVersion checkInProgress accountsMode accounts{id own active email state} key{label problem{problem}}}}'
for i in range(40):
    r=gql(d,q)
    if 'errors' in r: print(r); break
    if not any(x['checkInProgress'] for x in r['agentRuntimes']) and i>1: break
    time.sleep(2)
for x in r.get('agentRuntimes',[]):
    print(x['runtimeKind'],x['installedVersion'],[(a['id'][:8],a['state'],mask(a['email'])) for a in x['accounts']],'key=',x['key'])
