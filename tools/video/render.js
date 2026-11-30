// Renderiza tools/video/congreso.html cuadro por cuadro y arma el MP4 con FFmpeg.
// Uso: node tools/video/render.js <salida.mp4> [fps]   (con el sitio servido en :8799)
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path');
const out = process.argv[2] || 'video.mp4', fps = +process.argv[3] || 30;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-frames-'));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto('http://localhost:8799/tools/video/congreso.html'); const dur = await p.evaluate(() => window.__ready); await p.waitForTimeout(800);
  const n = Math.ceil(dur * fps);
  for (let i = 0; i <= n; i++) { await p.evaluate(t => window.__seek(t), i / fps); await p.screenshot({ path: path.join(dir, `f${String(i).padStart(5, '0')}.png`) }); }
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-movflags', '+faststart', out]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('listo:', out, dur.toFixed(1) + ' s,', n + 1, 'cuadros');
})();
