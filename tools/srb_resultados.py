#!/usr/bin/env python3
"""Carga los resultados de la presidencial de Serbia (27/12/2026) desde la
descarga oficial de la RIK (una fila por mesa) y los escribe en
data/especiales/serbia-2026.json → results.

  python3 tools/srb_resultados.py rik.csv [--final]

CSV: https://www.rik.parlament.gov.rs/export-results/824732/2 (UTF-8 con BOM).
Columnas: sifra_okruga_regiona (p. ej. RS12/06; Belgrado RS11/00; exterior
/33000; cárceles /55001; Kosovo y Metohija RS23/xx), upisani_biraci,
glasali_biraci, nevazeci_listici, vreme_unosa_rezultata, lista_1..lista_3
(en el orden de la boleta). Los porcentajes se calculan sobre los votantes
(glasali), como los publica la RIK.
"""
import csv, json, sys, datetime
src = sys.argv[1]; final = '--final' in sys.argv
OUT = 'data/especiales/serbia-2026.json'
d = json.load(open(OUT))
names = [c['name'] for c in sorted(d['candidates'], key=lambda c: c['order'])]
rows = list(csv.DictReader(open(src, encoding='utf-8-sig')))
if not rows: sys.exit('CSV vacío')
def num(v):
    try: return int(str(v).replace('.', '').replace(' ', '') or 0)
    except ValueError: return 0
last = ''
tot = {'stations': 0, 'processed': 0, 'reg': 0, 'reg_proc': 0, 'voted': 0, 'invalid': 0, 'votes': [0] * len(names)}
dist = {}
for r in rows:
    tot['stations'] += 1
    code = (r.get('sifra_okruga_regiona') or '').strip()
    reg, _, ok = code.partition('/')
    vt = (r.get('vreme_unosa_rezultata') or '').strip()
    done = (vt not in ('', '-')) if 'vreme_unosa_rezultata' in r else num(r.get('glasali_biraci')) > 0  # la RIK marca '-' las mesas sin cargar
    tot['reg'] += num(r.get('upisani_biraci'))
    if not done: continue
    last = max(last, vt)
    tot['processed'] += 1
    v = [num(r.get(f'lista_{i + 1}')) for i in range(len(names))]
    g = num(r.get('glasali_biraci')); u = num(r.get('upisani_biraci'))
    tot['reg_proc'] += u; tot['voted'] += g; tot['invalid'] += num(r.get('nevazeci_listici'))
    tot['votes'] = [a + b for a, b in zip(tot['votes'], v)]
    if reg in ('RS11', 'RS12', 'RS21', 'RS22') and ok.isdigit() and len(ok) == 2:
        key = 'RS-' + ok
    elif reg == 'RS23': key = 'KM'
    elif ok.strip() in ('33000', '55001'): key = 'EXT'
    else: key = 'OTRO'
    x = dist.setdefault(key, {'reg': 0, 'voted': 0, 'votes': [0] * len(names)})
    x['reg'] += u; x['voted'] += g; x['votes'] = [a + b for a, b in zip(x['votes'], v)]
def rowsOf(votes, voted):
    return [{'name': n, 'votes': vv, 'pct': round(vv / voted * 100, 2) if voted else 0} for n, vv in zip(names, votes)]
res = {
  'status': 'final' if final else 'preliminar',
  'processedPct': round(tot['processed'] / tot['stations'] * 100, 2),
  'time': (f"{last[8:10]}/{last[5:7]} {last[11:16]} h de Serbia" if len(last) >= 16 else ''),
  'voters': tot['voted'], 'invalid': tot['invalid'],
  'turnout': round(tot['voted'] / tot['reg_proc'] * 100, 2) if tot['reg_proc'] else None,
  'rows': rowsOf(tot['votes'], tot['voted']),
  'districts': {k: {'turnout': round(x['voted'] / x['reg'] * 100, 2) if x['reg'] else None, 'rows': rowsOf(x['votes'], x['voted'])} for k, x in dist.items() if k.startswith('RS-')},
  'separate': {k: {'voters': x['voted'], 'rows': rowsOf(x['votes'], x['voted'])} for k, x in dist.items() if not k.startswith('RS-')},
  'source': 'https://www.rik.parlament.gov.rs/542645/rezultati/'
}
assert sum(tot['votes']) + tot['invalid'] <= tot['voted'] + 50, 'votos + nulos superan a los votantes'
d['results'] = res; d['updatedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
json.dump(d, open(OUT, 'w'), ensure_ascii=False, indent=1)
print('OK', res['processedPct'], '% mesas ·', ', '.join(f"{r['name']} {r['pct']}%" for r in res['rows']), '· distritos', len(res['districts']))
