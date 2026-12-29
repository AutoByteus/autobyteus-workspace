"""Reads IOS-result.json: the largest step of the line between two frames (px per ms), and its move once the page rests."""
import json,sys
r=json.load(open(sys.argv[1]))
print(f"run {r['startedAt']}  errors {r['errors']}  XCUITest exit {r['testExit']}")
for x in r['rounds']:
    c=x['config']
    if 'error' in x: print(c['gesture'],c['mode'],'ERROR',x['error']); continue
    f=x['frames']; steps=[(abs(b[1]-a[1]),b[0]-a[0],b[0]) for a,b in zip(f,f[1:])]
    big=[s for s in steps if s[0]>150]
    travel=round(f[-1][1]-f[0][1],1)
    puts=x['puts']; out=f"{c['gesture']:9}{c['mode']:7} round {c['round']}: line travelled {travel} px in {len(f)} frames; largest step {max(s[0] for s in steps):.0f} px; steps over 150 px: {len(big)}"
    if c['mode']=='app':
        first=puts[0]['at']; up=max((t['at'] for t in x['touches'] if t['what']!='down'),default=None)
        rest=[a for a in f if a[0]>=first-60]
        out+=f"\n    put in {len(puts)}, with a finger on the feed {sum(p['finger'] for p in puts)}; {first-up} ms after the finger went up; heights {[p['height'] for p in puts]}"
        out+=f"\n    line moved by the pictures: {max(abs(p['lineAfter']-p['lineBefore']) for p in puts):.1f} px; in the {len(rest)} frames from just before them to the end: {max(a[1] for a in rest)-min(a[1] for a in rest):.1f} px"
        out+=f"\n    from the latest message: {f[0][4]} px at the start, at most {max(a[4] for a in rest)} from the pictures on; pictures' heights before {[p['height'] for p in x['begin']['pictures']]}, above the view {[p['above'] for p in x['begin']['pictures']]}"
    print(out)
