// Fast checks with no browser: files exist, data is complete, nothing loads from another site.
import { readFileSync, existsSync } from 'node:fs';
const pub = new URL('../public/', import.meta.url), read = f => readFileSync(new URL(f, pub), 'utf8');
const bad = [], ok = (t, m) => t || bad.push(m);

for (const f of ['index.html', 'city.json', 'favicon.svg', 'og.jpg', 'start.js', 'tour.mp4', 'tour.webp', 'fonts/baloo2.css', 'vendor/three/three.module.min.js', 'vendor/three/addons/controls/MapControls.js', 'vendor/three/addons/controls/OrbitControls.js', 'vendor/three/addons/utils/BufferGeometryUtils.js', 'walk.js', 'crowd.js', 'talk.js', 'eggs.js', 'animals.js', 'people.js', 'nainital.js', 'nainital2.js', 'nt/nainital.json', 'nt/credits.txt', ...['basin', 'hills', 'plain', 'snow', 't_kichha', 't_pantnagar', 't_lalkuan', 't_haldwani'].map(n => `nt/${n}.jpg`), 'vendor/human/human.esm.js', 'face/face.json', 'face/blazeface.json', 'face/blazeface.bin', 'face/facemesh.json', 'face/facemesh.bin', 'sounds/step_road.mp3', 'sounds/step_soil.mp3', 'sounds/step_stone.mp3', 'sounds/step_snow.mp3'])
  ok(existsSync(new URL(f, pub)), `public/${f} is missing`);

const html = read('index.html');
ok(html.includes('<title>Bareilly 3D</title>'), 'index.html: the title changed; deploy/update.sh looks for it');
for (const m of html.matchAll(/(?:src|<link rel="stylesheet" href|"three\/?(?:addons\/)?":)\s*[=:]?\s*"(https?:\/\/[^"]+)"/g)) ok(false, `index.html loads from another site: ${m[1]}`);
ok(!/cdn\.|jsdelivr|unpkg/.test(html + read('walk.js') + read('people.js') + read('talk.js') + read('eggs.js') + read('nainital.js') + read('nainital2.js')), 'a script loads from another site');
for (const m of read('fonts/baloo2.css').matchAll(/url\(([^)]+)\)/g)) ok(existsSync(new URL('fonts/' + m[1], pub)), `font ${m[1]} is missing`);

const [city] = JSON.parse(read('city.json'));
const houses = city.regions.reduce((n, r) => n + r.nb, 0);
ok(houses > 200000, `city.json has only ${houses} houses`);
ok(city.lm.jhumka && city.trk.A.length > 10, 'city.json: landmarks or railway tracks are missing');

if (bad.length) { console.error(bad.map(b => 'x ' + b).join('\n')); process.exit(1); }
{ // every sound the page asks for must be there
  const { readFileSync: rd, statSync: st } = await import('node:fs');
  const h = rd(new URL('../public/index.html', import.meta.url), 'utf8');
  const names = [...h.slice(h.indexOf('BEDS={'), h.indexOf('const start=()', h.indexOf('BEDS={'))).matchAll(/'([a-z]+\d?)'/g)].map((m) => m[1]);
  if (names.length < 20) throw Error('sound list not found');
  for (const n of names) if (st(new URL(`../public/sounds/${n}.mp3`, import.meta.url)).size < 3000) throw Error('empty sound ' + n);
}
console.log(`Files are fine: ${houses} houses, ${Object.keys(city.lm).length} landmarks`);
