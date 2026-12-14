import json,sys
ms=json.load(open(sys.argv[1]))['messages']
# leading system messages removed
i=0
while i<len(ms) and ms[i]['role']=='system': i+=1
api=[]  # list of (api_index, snapshot indices)
while i<len(ms):
    m=ms[i]; tp=m.get('tool_payload')
    if tp and 'tool_calls' in tp:
        api.append(('assistant',[i]))
        ids={c['id'] for c in tp['tool_calls']}
        j=i+1; grp=[]
        while j<len(ms) and ms[j].get('tool_payload') and 'tool_call_id' in ms[j]['tool_payload'] and ms[j]['tool_payload']['tool_call_id'] in ids:
            grp.append(j); j+=1
        if grp: api.append(('user/results',grp))
        i=j; continue
    api.append((m['role'],[i])); i+=1
for k,(r,idx) in enumerate(api):
    if k>=285: print(k,r,idx)
