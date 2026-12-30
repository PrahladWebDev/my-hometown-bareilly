// Turns public/city.json (kept as the readable source) into the small public/city.bin that the page loads.
// Run it with "npm run pack" every time city.json changes. "npm test" checks that the two belong together.
//
// Layout: 4 bytes with the header length, the header (JSON), then the numbers. Houses are sorted so that
// neighbours follow each other, and every column is stored apart (as differences where that is smaller).
// That is what makes the file compress well. The header says how to read each block.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const pub = new URL('../public/', import.meta.url);
const size = b => gzipSync(b, { level: 6 }).length;

function pack(source) {
  const [D] = JSON.parse(source), parts = []; let at = 0;
  const push = b => { const o = at; parts.push(b); at += b.length; return o; };
  // one column of 16-bit numbers, low bytes first and then high bytes
  const column = a => {
    const planes = v => { const n = v.length, b = Buffer.alloc(n * 2); for (let i = 0; i < n; i++) { b[i] = v[i] & 255; b[n + i] = v[i] >> 8; } return b; };
    const d = new Uint16Array(a.length); for (let i = 0, p = 0; i < a.length; i++) { const x = ((a[i] - p) << 16) >> 16; p = a[i]; d[i] = (x << 1) ^ (x >> 31); }
    const raw = planes(a), dif = planes(d);
    return size(dif) < size(raw) ? [push(dif), 1] : [push(raw), 0];
  };
  const table = (text, c, sort) => {
    const b = Buffer.from(text, 'base64'), a = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = a.length / c;
    let order = Array.from({ length: n }, (_, i) => i);
    if (sort) { // Morton order: neighbours on the map become neighbours in the file
      const key = order.map(i => { let k = 0; for (let s = 15; s >= 0; s--) k = k * 4 + ((a[i * c] >> s) & 1) * 2 + ((a[i * c + 1] >> s) & 1); return k; });
      order.sort((p, q) => key[p] - key[q] || p - q);
    }
    return { n, c: Array.from({ length: c }, (_, j) => column(Uint16Array.from(order, i => a[i * c + j]))) };
  };
  // long lists of numbers with at most two decimals (x, y, x, y, ...): differences to the number two before, 7 bits per byte
  const list = (v, s) => {
    const a = v.map(x => Math.round(x * s));
    const o = []; for (let i = 0; i < a.length; i++) { const d = a[i] - (i > 1 ? a[i - 2] : 0); let z = d < 0 ? -2 * d - 1 : 2 * d; while (z > 127) { o.push(z % 128 + 128); z = Math.floor(z / 128); } o.push(z); }
    return { $: a.length, o: push(Buffer.from(o)), ...(s > 1 && { s }) };
  };
  const walk = v => {
    if (Array.isArray(v)) {
      const s = v.length > 40 && v.every(x => typeof x == 'number' && Math.abs(x) < 1e7) && [1, 10, 100].find(s => v.every(x => Math.round(x * s) / s === x));
      return s ? list(v, s) : v.map(walk);
    }
    if (v && typeof v == 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  D.regions = D.regions.map((r, i) => {
    const q = { ...r, b: table(r.b, 5, true), t: table(r.t, 3, true), rl: table(r.rl, 3), rp: table(r.rp, 2) };
    if (r.g) { const s = readFileSync(new URL(`ground/${i}-small.webp`, pub)); q.g = i; q.gs = [push(s), s.length]; }
    return q;
  });
  const { regions, ...rest } = D, head = Buffer.from(JSON.stringify({ src: createHash('sha256').update(source).digest('hex'), ...walk(rest), regions }));
  const n = Buffer.alloc(4); n.writeUInt32LE(head.length);
  return Buffer.concat([n, head, ...parts]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const bin = pack(readFileSync(new URL('city.json', pub))), gz = gzipSync(bin, { level: 9 });
  writeFileSync(new URL('city.bin', pub), bin); writeFileSync(new URL('city.bin.gz', pub), gz);
  console.log(`city.bin ${(bin.length / 1048576).toFixed(2)} MB, ${(gz.length / 1048576).toFixed(2)} MB to download`);
}
