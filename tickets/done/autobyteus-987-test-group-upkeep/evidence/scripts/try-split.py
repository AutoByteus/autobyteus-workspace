# Applies the planned split of `runtime-management` in a throwaway clone (argument 1) and prints the moves.
import os,re,subprocess,sys
os.chdir(sys.argv[1]); S='autobyteus-server-ts/tests/'; W='autobyteus-web/'
def sh(*a): return subprocess.run(a,check=True,capture_output=True,text=True).stdout
mv=[]
def m(a,b): mv.append((a,b))
E=S+'e2e/runtime/runtime-management/'; U=S+'unit/runtime-management/'; A=U+'agent-runtimes/'
acc=['application-account-switch','claude-sign-in-with-inherited-api-key','runtime-account-first-sign-in','runtime-account-switch-agents','runtime-account-switch-by-agent-members','runtime-account-switch-by-agent-timing','runtime-account-switch-by-agent','runtime-account-switch-every-runtime','runtime-account-switch-org-units','runtime-account-switch-restart-built-server','runtime-accounts-graphql']
for f in sh('git','ls-files',E).split():
    n=os.path.basename(f)[:-len('.e2e.test.ts')]
    g='runtime-accounts' if n in acc else 'runtime-installs' if n=='agent-runtime-node-installs-container' else 'runtime-availability'
    m(f,S+'e2e/runtime/'+g+'/'+os.path.basename(f))
m(A+'runtime-accounts.test.ts',U+'runtime-accounts/runtime-accounts.test.ts')
for n in('agent-runtime-status-node-installs.test.ts','agent-runtime-update-automation.test.ts','user-installs.test.ts','runtime-version.test.ts','fake-node-installer.ts'): m(A+n,U+'agent-runtime-installs/'+n)
m(U+'antigravity-cli-capability.test.ts',U+'antigravity/antigravity-cli-capability.test.ts')
m(U+'model-context-capacity.test.ts',S+'unit/llm-management/services/native-model-capacity.test.ts')
for n in('probe-time-bound','read-deadline','runtime-availability-antigravity-signed-out','runtime-availability-service'): m(U+n+'.test.ts',U+'runtime-availability/'+n+'.test.ts')
m(S+'unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts',S+'unit/api/graphql/runtime-availability/agent-runtimes-resolver.test.ts')
C=W+'components/settings/'
m(C+'__tests__/runtime-management/ClaudeRuntimeCard.spec.ts',C+'__tests__/claude-runtime/ClaudeRuntimeCard.spec.ts')
m(C+'__tests__/runtime-management/CodexFullAccessCard.spec.ts',C+'__tests__/codex-runtime/CodexFullAccessCard.spec.ts')
m(C+'agent-runtimes/__tests__/agentRuntimesPresentation.spec.ts',C+'__tests__/runtime-accounts/agentRuntimesPresentation.spec.ts')
m(C+'model-routing/__tests__/runtime-management/AgentRuntimesNowSection.spec.ts',C+'model-routing/__tests__/runtime-availability/AgentRuntimesNowSection.spec.ts')
m(W+'stores/__tests__/runtime-management/runtimeCapabilitiesStore.spec.ts',W+'stores/__tests__/runtime-availability/runtimeCapabilitiesStore.spec.ts')
m(W+'tests/e2e/runtime-management/agent-runtimes-settings-probe.mjs',W+'tests/e2e/runtime-availability/agent-runtimes-settings-probe.mjs')
m(W+'tests/e2e/runtime-management/account-failure-cases.mjs',W+'tests/e2e/runtime-accounts/account-failure-cases.mjs')
for a,b in mv:
    os.makedirs(os.path.dirname(b),exist_ok=True); sh('git','mv',a,b); print(a,'->',b)
p=W+'tests/e2e/runtime-availability/agent-runtimes-settings-probe.mjs'; s=open(p).read(); s=s.replace("'./account-failure-cases.mjs'","'../runtime-accounts/account-failure-cases.mjs'"); open(p,'w').write(s)
t=open('TEST-CATALOG.md').read()
i=t.index('### `runtime-management`'); j=t.index('\n### ',i+5)+1
def grp(id,title,lines): return f'### `{id}`: {title}\n- Proves: x\n- Needed when: x\n- Code: x\n- Folders:\n'+''.join(f'  - `{l}`\n' for l in sorted(lines))+'\n'
new=grp('runtime-availability','Runtimes: availability, sign-in and models',[S+'e2e/runtime/runtime-availability/',S+'unit/api/graphql/runtime-availability/',S+'unit/available-agent-runtimes/',S+'unit/launch-preferences/',U+'agent-runtimes/',U+'runtime-availability/',C+'agent-runtimes/',C+'model-routing/__tests__/runtime-availability/',W+'composables/settings/',W+'stores/__tests__/runtime-availability/',W+'stores/capabilities/',W+'tests/e2e/runtime-availability/'])
new+=grp('runtime-accounts','Runtime accounts',[S+'e2e/runtime/runtime-accounts/',U+'runtime-accounts/',C+'__tests__/runtime-accounts/',W+'tests/e2e/runtime-accounts/'])
new+=grp('runtime-installs','Runtime installs and updates',[S+'e2e/runtime/runtime-installs/',U+'agent-runtime-installs/'])
t=t[:i]+new+t[j:]
for g,ls in {'claude-runtime':[S+'integration/runtime-management/claude/',U+'claude/',C+'__tests__/claude-runtime/'],'codex-runtime':[S+'integration/runtime-management/codex/',U+'codex/',C+'__tests__/codex-runtime/'],'acp-runtime':[U+'acp/'],'grok-runtime':[U+'grok/'],'deepseek-runtime':[U+'deepseek-harness/'],'antigravity-runtime':[U+'antigravity/']}.items():
    k=t.index(f'### `{g}`'); k=t.index('- Folders:\n',k)+len('- Folders:\n'); t=t[:k]+''.join(f'  - `{l}`\n' for l in ls)+t[k:]
t=t.replace('`runtime-management`, every runtime','`runtime-availability`, every runtime'); open('TEST-CATALOG.md','w').write(t)
print(len(mv),'files moved')
