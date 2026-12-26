// Fast checks with no browser: files exist, data is complete, nothing loads from another site.
import { readFileSync, existsSync } from 'node:fs';
const pub = new URL('../public/', import.meta.url), read = f => readFileSync(new URL(f, pub), 'utf8');
const bad = [], ok = (t, m) => t || bad.push(m);

for (const f of ['index.html', 'city.json', 'favicon.svg', 'og.jpg', 'fonts/baloo2.css', 'vendor/three/three.module.min.js', 'vendor/three/addons/controls/MapControls.js', 'vendor/three/addons/controls/OrbitControls.js', 'vendor/three/addons/utils/BufferGeometryUtils.js'])
  ok(existsSync(new URL(f, pub)), `public/${f} is missing`);

const html = read('index.html');
ok(html.includes('<title>Bareilly 3D</title>'), 'index.html: the title changed; deploy/update.sh looks for it');
for (const m of html.matchAll(/(?:src|<link rel="stylesheet" href|"three\/?(?:addons\/)?":)\s*[=:]?\s*"(https?:\/\/[^"]+)"/g)) ok(false, `index.html loads from another site: ${m[1]}`);
for (const m of read('fonts/baloo2.css').matchAll(/url\(([^)]+)\)/g)) ok(existsSync(new URL('fonts/' + m[1], pub)), `font ${m[1]} is missing`);

const [city] = JSON.parse(read('city.json'));
const houses = city.regions.reduce((n, r) => n + r.nb, 0);
ok(houses > 200000, `city.json has only ${houses} houses`);
ok(city.lm.jhumka && city.trk.A.length > 10, 'city.json: landmarks or railway tracks are missing');

if (bad.length) { console.error(bad.map(b => 'x ' + b).join('\n')); process.exit(1); }
console.log(`Files are fine: ${houses} houses, ${Object.keys(city.lm).length} landmarks`);
