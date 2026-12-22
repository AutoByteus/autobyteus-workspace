import sys,os,random
M=sys.argv[1]+'/memory/agents'; random.seed(11)
A=['release_engineer','support_agent','data_analyst','ui_designer','researcher','project_manager','test_engineer','translator']; T=['the installer','a login problem','the churn report','the settings page','message queues','the team plan','a failing test','the German texts']
for n in range(400):
    k=n%8; p=f'{M}/{A[k]}_{5000+n}/work_journal'; os.makedirs(p)
    open(p+'/work_journal_active.md','w').write(f'# Work Journal\n\n## 2026-{random.randint(8,11):02d}-{random.randint(1,28):02d}\n'+''.join(f'[09:{i:02d}:00] Agent: {random.choice(["checked","opened","compared","rewrote"])} the notes for {T[k]}.\n' for i in range(40)))
