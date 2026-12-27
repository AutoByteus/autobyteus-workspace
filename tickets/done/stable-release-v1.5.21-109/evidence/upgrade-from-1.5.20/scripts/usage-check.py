# Does each old run record have one earlier-usage row with its figures? Usage: python3 -I usage-check.py inventory.json
import ast, json, sys
db = json.load(open(sys.argv[1]))['dbs']['db/production.db']
def rows(t): return [dict(zip(db[t]['columns'], ast.literal_eval(r))) for r in db[t]['rows']]
records, made = rows('token_usage_run_records'), rows('token_usage_run_runtime_models')
by_run = {}
for m in made: by_run.setdefault(m['run_id'], []).append(m)
figures = [c for c in made[0] if c in records[0] and c not in ('id', 'run_id')]
print('run records', len(records), '| earlier-usage rows', len(made), '| days', len(db['token_usage_run_days']['rows']), '| figure columns compared', len(figures))
bad = 0
for r in sorted(records, key=lambda r: r['run_id']):
    own = by_run.get(r['run_id'], [])
    ok = len(own) == 1 and own[0]['model_call_count'] == r['usage_report_count'] and all(own[0][c] == r[c] for c in figures)
    bad += not ok
    m = own[0] if own else {}
    print(f"  {r['run_id'][:22]:22} calls {r['usage_report_count']} in {r.get('accounting_input_tokens')} out {r.get('accounting_output_tokens')} status {r['api_cost_status']:22} -> model {m.get('model_identifier')} billing {m.get('billing')} unpriced {m.get('unpriced_tokens')} {'equal' if ok else 'NOT EQUAL'}")
print('not equal:', bad)
