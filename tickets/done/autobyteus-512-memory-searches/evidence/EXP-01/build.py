import os,sys,random
R=sys.argv[1]; M=R+'/memory'; random.seed(7)
def w(p,s): os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w').write(s)
def filler(n,topic):
    v=['checked','opened','compared','listed','rewrote','measured']; o=['the notes','a draft','the source list','a table','the figures','the summary']
    return ''.join(f'[09:{i%60:02d}:{(i*7)%60:02d}] Agent: {random.choice(v)} {random.choice(o)} for {topic}.\n' for i in range(n))
T=M+'/agent_teams/article_team_a1'
w(T+'/article_writer_1001/work_journal/work_journal_active.md','# Work Journal\n\n## 2026-10-02\n'+filler(60,'the scheduling engine article')+
'[10:12:04] User: Too much text. Keep the whole article under 900 words.\n[10:13:10] Agent: Cut the draft from 2,300 to 870 words.\n'+filler(40,'the scheduling engine article')+
'[11:02:41] User: Start with a worked customer example, not with our architecture.\n[11:04:00] Agent: Moved the clinic example to the opening.\n'+filler(50,'the scheduling engine article')+
'[12:30:15] Agent: Article on the scheduling engine published after 6 review rounds.\n')
w(T+'/article_reviewer_1002/work_journal/work_journal_active.md','# Work Journal\n\n## 2026-10-02\n'+filler(50,'review of the scheduling engine article')+
'[11:40:22] Agent: Round 3 FAIL: every number needs a source footnote; the founder asked for this.\n'+filler(30,'review of the scheduling engine article')+
'[12:10:09] User: Add a limitations section near the end. Readers trust us more when we say what it cannot do.\n[12:11:00] Agent: Round 6 PASS with the limitations section.\n')
for i,(a,t) in enumerate([('release_engineer','the desktop release'),('support_agent','a billing question'),('data_analyst','the churn report'),('ui_designer','the settings page'),('project_manager','the article schedule and team assignment'),('release_engineer','the installer'),('researcher','message queue engines'),('support_agent','a login problem')]):
    w(f'{M}/agents/{a}_{2000+i}/work_journal/work_journal_active.md',f'# Work Journal\n\n## 2026-10-{5+i:02d}\n'+filler(90,t))
w(M+'/semantic/article-writer/style.md','# Style\n\n- Plain, short sentences.\n- Use active voice.\n- Explain a term the first time it is used.\n')
w(M+'/semantic-global/product.md','# Product\n\nThe product is Tidewater, a workflow tool for small clinics. Its engines are scheduling, reminders and billing.\n')
w(R+'/work/facts.md','# Facts: the reminder engine\n\n- Sends appointment reminders by SMS and email.\n- Missed appointments fell from 14% to 9% in a pilot with 6 clinics (pilot report, 2026-11).\n- Retries a failed SMS twice, then sends email.\n- Does not support voice calls. Needs a phone number with a country code.\n- Built on a queue with one worker per clinic.\n')
