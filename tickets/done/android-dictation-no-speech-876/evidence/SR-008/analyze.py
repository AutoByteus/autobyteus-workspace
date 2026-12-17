import sys, collections
rows=[l.rstrip("\n").split("\t") for l in open(sys.argv[1])][1:]
def segs(s): 
    out=[]
    for x in s.split(";"):
        if not x: continue
        v=x.split(":")[0].split(","); out.append((float(v[0]),float(v[1]),float(v[2])))
    return out
def keep(seg, ns, cr, lp=None):
    p,c,l=seg
    if c>cr: return False
    if lp is None: return p<=ns
    return not (p>ns and l<lp)
rules={"A ns<=.65":(0.65,2.4,None),"B ns>.6&lp<-1":(0.6,2.4,-1.0),"C ns>.6&lp<-0.7":(0.6,2.4,-0.7),"D ns>.6&lp<-0.5":(0.6,2.4,-0.5),"E ns>.75":(0.75,2.4,None),"F ns>.8":(0.8,2.4,None)}
# per (serverpad, option): speech raw-match lost by rule, noise kept by rule
for key in sorted(set((r[2],r[3]) for r in rows)):
    sub=[r for r in rows if (r[2],r[3])==key]
    sp=[r for r in sub if r[1].startswith(("speech","long"))]; no=[r for r in sub if r[1].startswith("noise")]
    rawmiss=[r[1] for r in sp if r[4]!="match"]
    print(f"== pad {key[0]} {key[1]}: speech {len(sp)}, raw not-match {len(rawmiss)}: {rawmiss}")
    for name,(ns,cr,lp) in rules.items():
        lost=[r[1] for r in sp if r[4]=="match" and not any(keep(s,ns,cr,lp) for s in segs(r[5]))]
        kept=[r[1] for r in no if any(keep(s,ns,cr,lp) for s in segs(r[5]))]
        print(f"  {name}: speech lost {len(lost)} {lost[:6]} | noise kept {len(kept)} {kept}")
