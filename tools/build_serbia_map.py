#!/usr/bin/env python3
"""Construye data/geo/serbia-okrug.json: los 24 distritos (okrug) de Serbia y la
Ciudad de Belgrado como paths SVG proyectados, con punto de etiqueta.

Fuente: geoBoundaries gbOpen SRB ADM1 (OpenStreetMap, ODbL 1.0).
No incluye Kosovo: la RIK informa por separado los votos de las mesas
habilitadas para electores de Kosovo y Metohija.

  python3 tools/build_serbia_map.py geoBoundaries-SRB-ADM1_simplified.geojson data/geo/serbia-okrug.json
"""
import json, sys, math
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from simplify_geo import dp

src, out = sys.argv[1], sys.argv[2]
g = json.load(open(src))
# código ISO 3166-2:RS → (nombre en español, nombre oficial en serbio latino)
N = {
 'RS-00': ('Belgrado', 'Grad Beograd'), 'RS-01': ('Bačka del Norte', 'Severnobački okrug'), 'RS-02': ('Banato Central', 'Srednjebanatski okrug'),
 'RS-03': ('Banato del Norte', 'Severnobanatski okrug'), 'RS-04': ('Banato del Sur', 'Južnobanatski okrug'), 'RS-05': ('Bačka Occidental', 'Zapadnobački okrug'),
 'RS-06': ('Bačka del Sur', 'Južnobački okrug'), 'RS-07': ('Sirmia', 'Sremski okrug'), 'RS-08': ('Mačva', 'Mačvanski okrug'), 'RS-09': ('Kolubara', 'Kolubarski okrug'),
 'RS-10': ('Podunavlje', 'Podunavski okrug'), 'RS-11': ('Braničevo', 'Braničevski okrug'), 'RS-12': ('Šumadija', 'Šumadijski okrug'), 'RS-13': ('Pomoravlje', 'Pomoravski okrug'),
 'RS-14': ('Bor', 'Borski okrug'), 'RS-15': ('Zaječar', 'Zaječarski okrug'), 'RS-16': ('Zlatibor', 'Zlatiborski okrug'), 'RS-17': ('Moravica', 'Moravički okrug'),
 'RS-18': ('Raška', 'Raški okrug'), 'RS-19': ('Rasina', 'Rasinski okrug'), 'RS-20': ('Nišava', 'Nišavski okrug'), 'RS-21': ('Toplica', 'Toplički okrug'),
 'RS-22': ('Pirot', 'Pirotski okrug'), 'RS-23': ('Jablanica', 'Jablanički okrug'), 'RS-24': ('Pčinja', 'Pčinjski okrug'),
}
LAT0 = 44.0; K = math.cos(math.radians(LAT0))
feats = []
for f in g['features']:
    code = f['properties']['shapeISO']
    geom = f['geometry']; polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    rings = []
    for poly in polys:
        pts = dp([(x * K, -y) for x, y in poly[0]], 0.004)
        if len(pts) >= 4: rings.append(pts)
    feats.append((code, rings))
xs = [x for _, rs in feats for r in rs for x, _ in r]; ys = [y for _, rs in feats for r in rs for _, y in r]
minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
PAD = 12; W = 600; S = (W - 2 * PAD) / (maxx - minx); H = round((maxy - miny) * S) + 2 * PAD
minx -= PAD / S; miny -= PAD / S
def centroid(r):
    a = cx = cy = 0
    for (x0, y0), (x1, y1) in zip(r, r[1:] + r[:1]):
        c = x0 * y1 - x1 * y0; a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c
    a *= .5
    return (cx / (6 * a), cy / (6 * a)) if a else r[0]
locs = []
for code, rings in sorted(feats):
    big = max(rings, key=len)
    cx, cy = centroid(big)
    d = ''.join('M' + 'L'.join(f'{(x - minx) * S:.1f},{(y - miny) * S:.1f}' for x, y in r) + 'Z' for r in rings)
    es, sr = N[code]
    locs.append({'id': code, 'name': es, 'official': sr, 'path': d, 'lx': round((cx - minx) * S, 1), 'ly': round((cy - miny) * S, 1)})
json.dump({'viewBox': f'0 0 {W} {H}', 'source': 'geoBoundaries gbOpen SRB ADM1 (OpenStreetMap, ODbL 1.0)', 'locations': locs}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(locs), 'distritos', f'{W}x{H}')
