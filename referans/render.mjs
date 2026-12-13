// Referanslı filmi karelere çizer: node render.mjs <adres> <cikti> [kare,kare,...]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const [adres, cikti, secim] = process.argv.slice(2);
const FPS = 24;
fs.mkdirSync(cikti, { recursive: true });
const tarayici = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const sayfa = await tarayici.newPage({ viewport: { width: 1920, height: 1080 } });
const hatalar = [];
sayfa.on('pageerror', e => hatalar.push(e.message));
await sayfa.goto(adres);
await sayfa.waitForFunction('window.READY === true || window.HATA', null, { timeout: 180000 });
const hata = await sayfa.evaluate('window.HATA');
if (hata) throw new Error(hata);
const toplam = Math.round(await sayfa.evaluate('window.DUR') * FPS);
const kareler = secim ? secim.split(',').map(Number) : Array.from({ length: toplam }, (_, i) => i + 1);
const t0 = Date.now();
for (const k of kareler) {
  const veri = await sayfa.evaluate(t => { window.render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }, (k - 1) / FPS);
  fs.writeFileSync(path.join(cikti, `k_${String(k).padStart(4, '0')}.jpg`), Buffer.from(veri.split(',')[1], 'base64'));
}
if (hatalar.length) throw new Error(hatalar.join(' | '));
console.log(kareler.length, 'kare', ((Date.now() - t0) / 1000).toFixed(0), 'sn');
await tarayici.close();
