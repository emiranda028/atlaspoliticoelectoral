// Lee la página pública de resultados del Interior (una visita, como un lector)
// y escribe tools/es_manual.json para tools/es_resultados.py manual.
// Uso: node tools/es_leer_portada.js
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const MAP = { 'PP': 'PP', 'PSOE': 'PSOE', 'VOX': 'Vox', 'ERC': 'ERC', 'FA': 'Sumar', 'EH BILDU': 'EHBildu', 'JXCAT': 'Junts', 'ADELANTE ANDALUCÍA': 'AA', 'EAJ-PNV': 'PNV', 'COMPROMIS-EUPV-PODEM-ERPV': 'Compromis', 'BNG': 'BNG', 'UPN-PP': 'UPN', 'SALF': 'SALF', 'PODEMOS': 'Podemos', 'CCA': 'CC', 'CC': 'CC', 'CCA-1ºCAN': 'CC', '1.ºCAN-CCA': 'CC' };
const num = s => +String(s).replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 }, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' });
  await p.goto('https://resultados.29neleccionesgenerales.com/', { timeout: 60000 }); await p.waitForTimeout(6000);
  const home = await p.innerText('body');
  await p.getByText('Ver resultados provisionales').first().click(); await p.waitForTimeout(7000);
  const det = await p.innerText('body'); await b.close();
  const hl = home.split('\n').map(s => s.trim()).filter(Boolean);
  const ti = hl.indexOf('Totalizado'); const pctCounted = ti >= 0 ? num(hl[ti + 1]) : null;
  const pi = hl.indexOf('Datos de participación'); const turnout = pi >= 0 ? num(hl[pi + 1]) : null;
  const hm = hl.find(l => /^\d\d:\d\d - \d\d\/\d\d\/\d{4}$/.test(l));
  const m1 = det.match(/candidaturas\.\s*2026:\s*[\d,]+\s*%,\s*([\d.]+) de ([\d.]+)/i), m2 = det.match(/en blanco\.\s*2026:\s*[\d,]+\s*%,\s*([\d.]+) de/i), m3 = det.match(/nulos\.\s*2026:\s*[\d,]+\s*%,\s*([\d.]+) de ([\d.]+)/i);
  if (!(m1 && m2 && m3)) { const k = det.search(/en blanco/i); console.error('totales no leídos:', JSON.stringify(det.slice(Math.max(0, k - 400), k + 100))); }
  const totals = m1 && m2 && m3 ? { voters: num(m3[2]), valid: num(m1[2]), candidates: num(m1[1]), blank: num(m2[1]), null: num(m3[1]) } : null;
  const L = det.split('\n').map(s => s.trim()).filter(Boolean);
  const start = L.findIndex(l => l.startsWith('Candidaturas - 2026')); const end = L.findIndex((l, i) => i > start && l === 'SIN CANDIDATURA EN 2026');
  const T = L.slice(start, end > 0 ? end : undefined);
  const parties = [];
  for (const [name, id] of Object.entries(MAP)) {
    const i = T.indexOf(name); if (i < 0) continue;
    const seats = parseInt(T[i + 1], 10);
    let j = i + 2; while (j < T.length && !/^\d{1,3}(\.\d{3})*$/.test(T[j])) j++;
    const votes = num(T[j]); const pct = num(T[j + 1]);
    if (!isNaN(seats) && !isNaN(pct)) parties.push({ id, votes, pct, seats });
  }
  if (!pctCounted || !parties.length) { console.error('no se pudo leer', { pctCounted, n: parties.length }); process.exit(1); }
  let updatedAt; if (hm) { const [, h, mi, d, mo, y] = hm.match(/(\d\d):(\d\d) - (\d\d)\/(\d\d)\/(\d{4})/); updatedAt = `${y}-${mo}-${d}T${h}:${mi}:00+01:00`; }
  const out = { updatedAt, totals, source: { label: 'Ministerio del Interior · resultados.29neleccionesgenerales.com', url: 'https://resultados.29neleccionesgenerales.com/escrutinio/congreso' }, pctCounted, turnout, parties };
  // conserva las provincias de la última lectura de tools/es_leer_provincias.js
  try { const prev = JSON.parse(fs.readFileSync(path.join(__dirname, 'es_manual.json'))); if (prev.provinces) out.provinces = prev.provinces; } catch (e) {}
  fs.writeFileSync(path.join(__dirname, 'es_manual.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ updatedAt, pctCounted, turnout, seats: parties.reduce((a, x) => a + x.seats, 0), parties: parties.map(x => x.id + ' ' + x.seats + ' ' + x.pct).join(' | ') }));
})();
