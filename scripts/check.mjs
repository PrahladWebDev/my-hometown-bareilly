// Fast checks with no browser: files exist, data is complete, nothing loads from another site.
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const pub = new URL('../public/', import.meta.url), read = f => readFileSync(new URL(f, pub), 'utf8');
const bad = [], ok = (t, m) => t || bad.push(m);

for (const f of ['index.html', 'city.json', 'city.bin', 'city.bin.gz', 'favicon.svg', 'og.jpg', ...['l', 'p'].flatMap(n => ['day', 'eve', 'night'].map(t => `loading/${n}-${t}.webp`)), ...[0, 1, 2, 3, 4, 6, 8].map(n => `ground/${n}.webp`), 'start.js', 'tour.mp4', 'tour.webp', 'fonts/baloo2.css', 'vendor/three/three.module.min.js', 'vendor/three/addons/controls/MapControls.js', 'vendor/three/addons/controls/OrbitControls.js', 'vendor/three/addons/utils/BufferGeometryUtils.js', 'walk.js', 'crowd.js', 'talk.js', 'eggs.js', 'animals.js', 'people.js', 'nainital.js', 'nainital2.js', 'nt/nainital.json', 'nt/credits.txt', ...['basin', 'hills', 'plain', 'snow', 't_kichha', 't_pantnagar', 't_lalkuan', 't_haldwani'].map(n => `nt/${n}.jpg`), 'vendor/human/human.esm.js', 'face/face.json', 'face/blazeface.json', 'face/blazeface.bin', 'face/facemesh.json', 'face/facemesh.bin', 'sounds/step_road.mp3', 'sounds/step_soil.mp3', 'sounds/step_stone.mp3', 'sounds/step_snow.mp3', 'web3d.json', 'web3d-link.js', 'web3d/web3d.js', 'web3d/scene.js', 'web3d/LICENSE'])
  ok(existsSync(new URL(f, pub)), `public/${f} is missing`);

const html = read('index.html');
ok(html.includes('<title>Bareilly 3D</title>'), 'index.html: the title changed; deploy/update.sh looks for it');
for (const m of html.matchAll(/(?:src|<link rel="stylesheet" href|"three\/?(?:addons\/)?":)\s*[=:]?\s*"(https?:\/\/[^"]+)"/g)) ok(false, `index.html loads from another site: ${m[1]}`);
ok(!/cdn\.|jsdelivr|unpkg/.test(html + read('walk.js') + read('people.js') + read('talk.js') + read('eggs.js') + read('nainital.js') + read('nainital2.js')), 'a script loads from another site');
for (const m of read('fonts/baloo2.css').matchAll(/url\(([^)]+)\)/g)) ok(existsSync(new URL('fonts/' + m[1], pub)), `font ${m[1]} is missing`);

const [city] = JSON.parse(read('city.json'));
const houses = city.regions.reduce((n, r) => n + r.nb, 0);
ok(houses > 200000, `city.json has only ${houses} houses`);
{ // city.bin is what visitors get: it must be made from this city.json, and the .gz must hold the same bytes
  const bin = readFileSync(new URL('city.bin', pub)), head = JSON.parse(bin.subarray(4, 4 + bin.readUInt32LE(0)).toString());
  ok(head.src === createHash('sha256').update(read('city.json')).digest('hex') && gunzipSync(readFileSync(new URL('city.bin.gz', pub))).equals(bin), 'city.bin is older than city.json: run "npm run pack"');
}
ok(city.mj && city.mj.at.track, 'city.json: the MJPRU campus is missing');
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

// the crowd is a lighter copy of the characters in people.js: it must be made again when their shapes change
{const {createHash}=await import('node:crypto'),{readFileSync:rd}=await import('node:fs'),u=f=>new URL('../public/'+f,import.meta.url),s=rd(u('people.js'),'utf8'),h=createHash('sha1').update(s.split('// ---- face picture')[0]+s.split('export const PV=')[1].split('export const PCOL')[0]).digest('hex').slice(0,12);
 if(!rd(u('crowd.js'),'utf8').includes('made for people.js '+h)){console.error('crowd.js does not match people.js: make crowd.js again');process.exit(1)}}
