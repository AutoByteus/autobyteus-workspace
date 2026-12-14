import json,sys
d=json.load(open(sys.argv[1]))
ms=d['messages']
for i,m in enumerate(ms):
    md=m.get('metadata') or {}
    prov=md.get('autobyteus_memory_provenance') or {}
    nat=md.get('provider_native_assistant_turn')
    blocks=''
    if nat:
        blocks=','.join(b.get('type','?')+(f"[sig{len(b.get('signature',''))}]" if b.get('type')=='thinking' else '') for b in nat.get('blocks',[]))
    tp=m.get('tool_payload')
    tpk=''
    if tp:
        if 'tool_calls' in tp: tpk=f"calls{len(tp['tool_calls'])}"
        elif 'tool_call_id' in tp: tpk='result'+('ERR' if tp.get('tool_error') else '')
        else: tpk='?'+','.join(tp.keys())
    c=m.get('content'); r=m.get('reasoning_content')
    print(i, m['role'][:4], f"c{len(c) if c else 0}", f"r{len(r) if r else 0}", f"img{len(m.get('image_urls') or [])}", tpk, prov.get('kind'), prov.get('turnId'), len(prov.get('rawTraceIds') or []), blocks)
