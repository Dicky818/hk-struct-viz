"""Summarize raw benchmark_transfer_ui.py JSON; supports v0.15.0 raw files too."""
import argparse
import csv
import json
import statistics
from pathlib import Path


def med(values):
    values = [x for x in values if x is not None]
    return round(statistics.median(values), 2) if values else None


def cls(shifts):
    windows = [0]; start = last = -10000
    for stamp, value, _ in shifts:
        if stamp-start >= 5000 or stamp-last >= 1000:
            start = stamp; windows.append(0)
        last = stamp; windows[-1] += value
    return round(max(windows), 6)


def summarize(folder):
    loads = []; result = {}
    for path in sorted(folder.glob('load-*.json')):
        d = json.loads(path.read_text()); p, nav, res = d['p'], d['nav'], d['res']; lcp = p['lcp'][-1] if p['lcp'] else [None]*3
        loads.append(dict(profile=d['scenario'], cache=d['cache'], run=d['run'], ttfb_ms=nav['responseStart'], fcp_ms=dict(d['paints']).get('first-contentful-paint'), lcp_ms=lcp[0], lcp_text=lcp[2], kpi_dom_ms=p['kpi'], first_gl_draw_ms=p['draw'], transfer_bytes=nav['transferSize']+sum(r[1] for r in res), js_transfer_bytes=sum(r[1] for r in res if r[0].endswith('.js')), three_requests=sum(('vendor-three' in r[0] or 'vendor-r3f' in r[0]) for r in res), cls=cls(p['shifts']), errors=len(d['errors'])))
    for profile,cache in sorted(set((row['profile'],row['cache']) for row in loads)):
        rows = [r for r in loads if r['profile']==profile and r['cache']==cache]
        result[f'{profile}-{cache}'] = {k:med([r[k] for r in rows]) for k in rows[0] if k not in ['profile','cache','run','lcp_text']}
        result[f'{profile}-{cache}'].update(samples=len(rows),kpi_samples=[round(r['kpi_dom_ms'], 1) for r in rows])
    if loads:
        with (folder/'load-summary.csv').open('w', newline='', encoding='utf-8-sig') as f:
            w=csv.DictWriter(f,fieldnames=loads[0].keys());w.writeheader();w.writerows(loads)
    activations=[json.loads(f.read_text())['elapsed'] for f in sorted(folder.glob('activate-mobile-*.json'))]
    if activations: result['activation-mobile']={'first_draw_ms':med(activations),'samples':[round(t,1) for t in activations]}
    for f in sorted(folder.glob('interact-*.json')):
        d=json.loads(f.read_text());times=[e['duration'] for e in d['events'] if e['name']=='keydown'];n=len(d['input']); idle=d['idle']; duration=sum(r[0] for r in idle); calls=sum(r[1] for r in idle)
        # DurationThreshold=16: omitted events are censored – never impute zero.
        result[f.stem]=dict(n=n,n_event=len(times),keydown_ms=med(times) if n==len(times) else None,observed_keydown_ms=med(times),dom_ms=med([x['dom'] for x in d['input']]),idle_calls_second=round(calls*1000/duration,2),idle_seconds=round(duration/1000,2),idle_calls=calls,restored=d['resultRestored'],errors=d['errors'])
    return result


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('folder',type=Path);args=parser.parse_args();out=json.dumps(summarize(args.folder), ensure_ascii=False, indent=2);(args.folder/'summary.json').write_text(out+'\n'); print(out)
