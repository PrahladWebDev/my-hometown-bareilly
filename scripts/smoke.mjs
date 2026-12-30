// Opens the real page in a headless browser and waits until the city is built.
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
const server = await serve(5181), errors = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 600 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  page.on('request', r => /^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1:5181/') && !r.url().startsWith('https://api.open-meteo.com/') && errors.push('request to another site: ' + r.url()));
  // live weather: answer with a fixed sample, the test never leaves this machine
  await page.route('https://api.open-meteo.com/**', r => r.fulfill({ json: { current: { temperature_2m: 21, weather_code: 63, cloud_cover: 95, precipitation: 3, visibility: 5000 } }, headers: { 'access-control-allow-origin': '*' } }));
  await page.addInitScript(() => { window.__stop = 1; }); // no draw loop: runners have no GPU
  await page.goto('http://127.0.0.1:5181/');
  await page.waitForFunction(() => window.__b || document.querySelector("#lt")?.textContent.includes("could not start"), null, { timeout: 180000 });
  const msg = await page.evaluate(() => window.__b ? "" : document.querySelector("#lt").textContent);
  if (msg) throw new Error(msg);
  const n = await page.evaluate(() => { const b = __b; for (const id of ['jhumka', 'junction', 'kcmt']) { b.openP(b.P.find(p => p[0] === id)); b.fin(); b.frame(.02); } return b.P.length; });
  // free roam: walk a few steps, then drive every vehicle a few metres
  const far = await page.evaluate(async () => { const b = __b; const w = await b.startWalk([1297, 985, 0]); w.setMode(''); w.J.y = -1; for (let i = 0; i < 60; i++) w.tick(1 / 30); w.J.y = 0; const o = [Math.hypot(w.d.x - 1297, w.d.z - 985)]; w.ride('auto'); for (const k of ['auto', 'bike', 'car', 'bus0', 'bus1', 'bus2', 'bus3', 'bus4', 'jcb']) { b.setKind(k); b.inp.add('g'); const x = b.drv.x, z = b.drv.z; for (let i = 0; i < 45; i++) b.drive(1 / 30); b.inp.clear(); o.push(Math.hypot(b.drv.x - x, b.drv.z - z)); } b.frame(.02); b.endDrive(); return o; });
  if (far[0] < 3 || far.slice(1).filter(m => m > .5).length < 7) throw new Error('free roam does not move: ' + far.map(m => m.toFixed(1)));
  // the hills load, and a car drives on Mall Road without going under the ground
  const hill = await page.evaluate(async () => { const b = __b; b.NTL.load(); await b.NTL.p; if (!b.NTL.o) return [0, 0]; const p = b.P.find(p => p[0] === 'nmall'); b.goto(p[3], p[8].y, p[5]); b.fin(); b.frame(.02); const w = await b.startWalk(); w.setMode(''); w.ride('car'); b.setSelf(true); const d = b.drv, x = d.x, z = d.z; let low = 9; for (let i = 0; i < 240; i++) { b.drive(1 / 30); low = Math.min(low, d.y - b.NTL.o.H(d.x, d.z)); } const o = [Math.hypot(d.x - x, d.z - z), low]; b.endDrive(); return o; });
  if (hill[0] < 5 || hill[1] < -.5) throw new Error('driving in Nainital fails: ' + hill);
  console.log(`Nainital works: drove ${hill[0].toFixed(0)} m on Mall Road`);
  // no 3D graphics: a helpful screen at once, without downloading the city
  const old = await browser.newPage({ viewport: { width: 390, height: 700 } });
  let city = 0;
  old.on('request', r => { if (r.url().endsWith('/city.json')) city++; });
  await old.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await old.goto('http://127.0.0.1:5181/');
  await old.waitForSelector('#sorry video', { timeout: 20000 });
  if (city) throw new Error('the city was downloaded although it cannot be shown');
  await old.close();
  console.log('Without 3D graphics the help screen opens');
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`Free roam works: walked ${far[0].toFixed(0)} m, drove ${far.length - 1} vehicles`);
  console.log(`The city opens without errors, ${n} places`);
} catch (e) {
  console.error('x ' + e.message + (errors.length ? '\n' + errors.join('\n') : ''));
  process.exitCode = 1;
} finally { await browser.close(); server.close(); }
