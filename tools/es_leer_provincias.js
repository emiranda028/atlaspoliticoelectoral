// Lee una vez las páginas públicas de resultados por provincia del Interior
// (con pausas entre página y página) y suma "provinces" a tools/es_manual.json.
// Uso: node tools/es_leer_provincias.js [máximo de provincias, para pruebas]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const BASE = 'https://resultados.29neleccionesgenerales.com';
const ROOT = path.join(__dirname, '..');
const P23 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/especiales/espana-2023-provincias.json'))).provinces;
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const INE = {}; for (const [id, v] of Object.entries(P23)) { INE[norm(v.name)] = id; String(v.name).split('/').forEach(n => { INE[norm(n)] = id; }); }
INE[norm('Bizkaia')] = INE[norm('Bizkaia')] || Object.keys(P23).find(k => /bizkaia|vizcaya/i.test(P23[k].name));
INE[norm('Gipuzkoa')] = INE[norm('Gipuzkoa')] || Object.keys(P23).find(k => /gipuzkoa|guipuzcoa/i.test(P23[k].name));
const ES26 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/especiales/espana-2026.json'))).provinces;
const SEATS26 = {}; ES26.forEach(x => { SEATS26[norm(x.name)] = x.seats; String(x.name).split('/').forEach(n => { SEATS26[norm(n)] = x.seats; }); });
const pid = n => {
  const u = n.toUpperCase();
  if (/PSOE|^PSC$|PSC-|PSDEG|PSE-EE|PSIB/.test(u)) return 'PSOE';
  if (u === 'PP' || u === 'P.P.' || /^PP-|PARTIDO POPULAR/.test(u)) return 'PP';
  if (u === 'UPN-PP') return 'UPN';
  if (/^VOX/.test(u)) return 'Vox';
  if (/^ERC/.test(u)) return 'ERC';
  if (u === 'FA' || /COMUNS|FRONT AMPLI|FRENTE AMPLIO|ARAM[EÉ]S|MÉS|SUMAR/.test(u)) return 'Sumar';
  if (/BILDU/.test(u)) return 'EHBildu';
  if (/JXCAT|JUNTS/.test(u)) return 'Junts';
  if (/PNV/.test(u)) return 'PNV';
  if (/^B\.?N\.?G/.test(u)) return 'BNG';
  if (/CCA|1\.ºCAN|COALICI[OÓ]N CANARIA/.test(u)) return 'CC';
  if (/COMPROMIS/.test(u)) return 'Compromis';
  if (/ADELANTE/.test(u)) return 'AA';
  if (/^SALF/.test(u)) return 'SALF';
  if (/^PODEMOS/.test(u)) return 'Podemos';
  return n;
};
const num = s => +String(s).replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '');
function parseTable(text) {
  const L = text.split(/[\n\t]+/).map(s => s.trim()).filter(Boolean);
  let i = L.findIndex(l => l.startsWith('Candidaturas - 2026')); if (i < 0) return [];
  let k = 0; while (i < L.length && k < 2) { if (L[i] === 'Porcentaje') k++; i++; }
  const isVotes = s => /^\d{1,3}(\.\d{3})*$/.test(s), isPct = s => /%$/.test(s), isInt = s => /^\d+$/.test(s);
  const out = [];
  while (i < L.length && L[i] !== 'SIN CANDIDATURA EN 2026') {
    const name = L[i]; if (!isInt(L[i + 1] || '')) { i++; continue; }
    const seats = +L[i + 1]; let j = i + 2;
    while (j < L.length && !(isVotes(L[j]) && isPct(L[j + 1] || ''))) j++;
    const votes = num(L[j]), pct = num(L[j + 1]); j += 2;
    while (j < L.length && /p\.p\.|puntos porcentuales/.test(L[j])) j++;
    if (L[j] === 'SIN CANDIDATURA EN 2023') j++;
    else if (L[j] && isInt(L[j + 1] || '') && isVotes(L[j + 2] || '') && isPct(L[j + 3] || '')) j += 4;
    out.push({ name, id: pid(name), seats, votes, pct });
    i = j;
  }
  // une listas del mismo partido (por ejemplo, PSC y PSOE no se presentan juntas, pero por las dudas)
  const m = {}; out.forEach(p => { const x = m[p.id] || (m[p.id] = { id: p.id, seats: 0, votes: 0, pct: 0 }); x.seats += p.seats; x.votes += p.votes; x.pct = +(x.pct + p.pct).toFixed(2); });
  return Object.values(m).filter(p => p.seats > 0 || p.pct >= 1);
}
(async () => {
  const max = +process.argv[2] || 99;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 }, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' });
  await p.goto(BASE + '/', { timeout: 60000 }); await p.waitForTimeout(5000);
  await p.goto(BASE + '/escrutinio/congreso/0/30', { timeout: 60000 }); await p.waitForTimeout(7000);
  // la lista se dibuja a medida que se desplaza: se recorre el contenedor y se juntan los enlaces
  const grab = () => p.$$eval('a', as => as.map(a => ({ t: (a.innerText || '').trim().replace(/\s+/g, ' '), h: a.getAttribute('href') })).filter(x => /^\/escrutinio\/congreso\/\d+\/(90|70)$/.test(x.h || '')));
  const all = new Map();
  for (let s = 0; s < 30; s++) {
    (await grab()).forEach(l => all.set(l.h, l));
    await p.evaluate(() => {
      const a = document.querySelector('a[href^="/escrutinio/congreso/"][href$="/90"]');
      let el = a; while (el && el !== document.body) { const cs = getComputedStyle(el); if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) break; el = el.parentElement; }
      (el && el !== document.body ? el : document.scrollingElement).scrollBy(0, 600);
      window.scrollBy(0, 600);
    });
    await p.waitForTimeout(400);
  }
  const links = [...all.values()];
  const seen = new Set(); const provs = [];
  for (const l of links) {
    if (seen.has(l.h)) continue; seen.add(l.h);
    const name = l.t.split(' Totalizado')[0]; const id = INE[norm(name)] || INE[norm(name.split('/')[0])];
    if (!id) { console.error('sin código INE:', name); continue; }
    const tot = (l.t.match(/Totalizado ([\d,]+) %/) || [])[1];
    provs.push({ id, name: P23[id].name, href: l.h, pctCounted: tot ? num(tot) : null });
  }
  console.error('provincias encontradas:', provs.length);
  const out = [];
  const only = process.argv.slice(3).map(norm); // nombres de provincias para releer solo esas
  const todo = only.length ? provs.filter(x => only.some(o => norm(x.name).includes(o))) : provs.slice(0, max);
  for (const pr of todo) {
    await p.goto(BASE + pr.href, { timeout: 60000 }); await p.waitForTimeout(3500);
    let parties = parseTable(await p.innerText('body'));
    if (!parties.length) { await p.waitForTimeout(5000); parties = parseTable(await p.innerText('body')); } // reintento si la página tardó
    const seats = P23[pr.id].seats; // el reparto de 2026 se valida contra el total de la provincia
    const s26 = SEATS26[norm(pr.name)] || String(pr.name).split('/').map(n => SEATS26[norm(n)]).find(Boolean) || seats;
    out.push({ id: pr.id, name: pr.name, seats: s26, pctCounted: pr.pctCounted, parties });
    console.error(pr.name, pr.pctCounted, parties.map(x => x.id + ' ' + x.seats + ' ' + x.pct).join(' | '));
    await p.waitForTimeout(1500);
  }
  await b.close();
  const f = path.join(__dirname, 'es_manual.json'); const M = JSON.parse(fs.readFileSync(f));
  if (only.length && M.provinces) { const byId = Object.fromEntries(out.map(x => [x.id, x])); M.provinces = M.provinces.map(x => byId[x.id] || x); } else M.provinces = out;
  fs.writeFileSync(f, JSON.stringify(M, null, 1));
  console.log('provincias escritas:', out.length);
})();
