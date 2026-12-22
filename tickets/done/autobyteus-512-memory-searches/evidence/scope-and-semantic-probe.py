import sqlite3,os,re,time,glob,json
H=os.path.expanduser('~/.autobyteus/server-data')
db=sqlite3.connect(f'file:{H}/memory-search/memory-search.sqlite?mode=ro',uri=True)
STOP=set('how did the a an of to in and or is what which we our you i it for on with do does was were that this about last time'.split())
def q(s): return ' OR '.join('"%s"'%w for w in re.findall(r'\w+',s.lower()) if w not in STOP)
runs={k:json.loads(r) for k,r in db.execute('select run_key,record from runs')}
Q1=["how did the previous article writing team work: roles, handoffs, review rounds, publishing an article",
"Universal Application Framework article review rounds founder corrections",
"what corrections did the founder give the previous writer"]
print('EPISODIC text tier only; top-10 runs. node = today, team = teamName filter')
for s in Q1:
  for scope in('node','team'):
    f="" if scope=='node' else " AND f.run_key IN (SELECT run_key FROM runs WHERE json_extract(record,'$.teamName')='Article Writing Team')"
    t=time.time()
    rows=db.execute(f"select f.run_key from chunk_text join chunks c on c.chunk_id=chunk_text.rowid join files f on f.file_id=c.file_id where chunk_text match ?{f} order by bm25(chunk_text) limit 4000",(q(s),)).fetchall()
    ms=int((time.time()-t)*1000)
    top=list(dict.fromkeys(r[0] for r in rows))[:10]
    art=[runs[k].get('teamName')=='Article Writing Team' for k in top]
    print(scope,ms,'ms',f'article-team runs {sum(art)}/{len(top)}; first at',(art.index(True)+1 if any(art) else None),'|',s[:50])
S=H+'/memory/semantic/'; G=H+'/memory/semantic-global'
own={'article-writer':S+'team-local-agent%3Aarticle-writing-team%3Aarticle-writer','solution-designer':S+'team-local-agent%3Asoftware-engineering-team%3Asolution-designer'}
def idx(dirs):
  m=sqlite3.connect(':memory:'); m.execute("create virtual table t using fts5(p unindexed,h unindexed,body,tokenize='unicode61')"); n=0
  for d in dirs:
    for p in glob.glob(d+'/**/*.md',recursive=True):
      for i,sec in enumerate(re.split(r'(?m)^(?=#{1,4} )',open(p,errors='replace').read())):
        if sec.strip(): m.execute('insert into t values(?,?,?)',(p,sec.split('\n')[0][:0]+str(i),sec)); n+=1
  return m,n
Q2=[('article-writer',"what writing style does the founder prefer in articles"),('article-writer',"how much text versus visuals in an article"),('article-writer',"lessons about review rounds"),
('solution-designer',"when is a design approved by the founder"),('solution-designer',"may I hard code a version number"),('solution-designer',"how is a ticket's Sent cell filled after done")]
print('SEMANTIC own+global, sections as units; top-3 files')
for a,s in Q2:
  t=time.time(); m,n=idx([own[a],G]); b=int((time.time()-t)*1000)
  r=m.execute('select p,h from t where t match ? order by bm25(t) limit 12',(q(s),)).fetchall()
  print(a,f'{n} sections, build {b} ms |',s,'->',[os.path.relpath(p,H+'/memory').split('/',1)[1].split('%3A')[-1] for p in list(dict.fromkeys(x[0] for x in r))[:3]])
