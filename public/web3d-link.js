// Connects Bareilly to Web3D.World (https://web3d.world), a globe of 3D worlds made by different people.
// Loaded only when this page is shown inside another page. On bareilly.prahladsingh.in it is never even downloaded.
// The SDK in web3d/ is our own copy of https://github.com/Zaniyar/web3d-world-sdk (Apache 2.0), so nothing here loads from another server.
import {connect, dirOf} from './web3d/web3d.js';
import {createPresence} from './web3d/scene.js';

// For tests on this computer the travel page runs on port 4300. Everywhere else only web3d.world is listened to.
const SHELL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:4300' : 'https://web3d.world';
const $ = q => document.querySelector(q);

// Never resolves inside any other site. The city must not wait for it.
export const hello = () => connect({shell: SHELL}).then(link => {
  const lt = $('#lt');
  if (lt) new MutationObserver(() => link.progress(lt.textContent)).observe(lt, {childList: true, characterData: true, subtree: true});
  return link;
});

// b: the city (window.__b). Returns the function to call once per frame.
export async function join(link, b, THREE) {
  document.body.classList.add('w3d');
  const css = document.createElement('style');
  // our buttons stay below their display at the top and out of their round button at the bottom right
  css.textContent = `body.w3d #wk,body.w3d #drv{top:var(--web3d-top,0px)}
body.w3d #wx0,body.w3d #dx,body.w3d #wsh,body.w3d #dsh,body.w3d #pzx,body.w3d #sp,body.w3d #card{display:none!important}
body.w3d #wk #wr{bottom:calc(26px + env(safe-area-inset-bottom) + var(--web3d-corner-h,0px))}
body.w3d #drv .k.r{bottom:calc(18px + env(safe-area-inset-bottom) + var(--web3d-corner-h,0px))}
body.w3d #wk .pk,body.w3d #drv .pk{max-width:calc(100% - 2 * var(--web3d-corner-w,0px) - 24px)}`;
  document.head.append(css);

  const TAU = Math.PI * 2, me = {x: 0, y: 0, z: 0, dx: 0, dz: 1};
  let w = null, lost = 0, busy = false;
  const read = () => {
    const d = b.drv || (b.wlk && b.wlk.d);
    if (!d) return false;
    const h = b.drv ? d.h : b.wlk.K.yaw + Math.PI;
    me.x = d.x; me.y = d.y || 0; me.z = d.z; me.dx = Math.sin(h); me.dz = Math.cos(h);
    return true;
  };
  // on foot at this spot, at once. In a wall or in water: the nearest free place
  const walkAt = async (x, z, h) => {
    if (b.wlk && b.wlk.mode === '') {
      w = b.wlk; w.put(x, z, h); w.K.yaw = h + Math.PI; w.snapCam();
    } else {
      if (!b.wlk && !b.drv) { b.goto([x, z], 0, [60, .3, h + Math.PI], 1); b.fin(); }
      if (b.wlk) b.wlk.setMode('');
      if (b.wlk) { w = b.wlk; w.put(x, z, h); w.K.yaw = h + Math.PI; w.snapCam(); }
      else w = await b.startWalk([x, z, h]);
      w.setMode('');
    }
    read();
  };
  // the mouse is taken only after the visitor's first click into the city
  b.MS.no = true;
  addEventListener('pointerdown', () => { b.MS.no = false; }, {once: true, capture: true});

  let last = null;
  const put = async ({lat, lon, bearing}) => {
    const [x, z] = link.local(lat, lon), [dx, dz] = dirOf(link.frame, bearing, x, z);
    last = [x, z, Math.atan2(dx, dz)];
    if (busy) return;
    busy = true;
    try { while (last) { const q = last; last = null; await walkAt(...q); } } finally { busy = false; }
  };
  await put(link.arrival);
  // report the new spot at once: on a slow computer the next picture can take seconds, in a background tab it never comes
  const tell = () => { if (read()) { link.lastPose = -1e3; link.pose(me.x, me.y, me.z, me.dx, me.dz, b.drv ? 'car' : 'walk'); } };
  link.on('place', p => { put(p).then(tell).catch(e => console.warn('web3d place', e)); });

  const presence = createPresence(link, {
    THREE, scene: b.S,
    camera: () => b.cam,
    ground: (x, z, h) => w.ground(x, z, h ?? me.y),
    basic: ({color}) => new THREE.MeshBasicMaterial({color, fog: false, toneMapped: false})
  });
  const root = b.S.getObjectByName('web3d');
  if (root) root.userData.kp = 1;                       // stays visible when far parts of the map are hidden

  // the portal: about 12 m ahead, a little to the side so that it does not cover the view
  // trees, poles and parked bikes around the visitor are placed now. Meanwhile: how long does one picture take?
  const gl = b.R.getContext(), px1 = new Uint8Array(4);
  let ms = 1e9;
  for (let i = 0; i < 4; i++) {
    const t = performance.now();
    b.frame(.02);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1);
    ms = Math.min(ms, performance.now() - t);
  }
  // under three pictures a second (no graphics chip): only the near streets are drawn, the rest is in haze
  b.lite = ms > 330;
  const free = (x, z) => !w.solid(x, z, me.y);
  const way = t => dirOf(link.frame, link.arrival.bearing + t, me.x, me.z);
  const open = ([dx, dz]) => [2, 4, 6, 8, 10, 12, 14, 16].every(d => [-2, 0, 2].every(s => free(me.x + dx * d - dz * s, me.z + dz * d + dx * s)));
  const [dx, dz] = way([14, -14, 24, -24, 34, -34, 0, 50, -50, 70, -70, 100, -100, 135, -135, 180].find(t => open(way(t))) ?? 0);
  const px = me.x + dx * 12, pz = me.z + dz * 12;
  presence.placePortal(px, pz, dx, dz, w.ground(px, pz, me.y + .5));
  link.ready();

  let t0 = performance.now(), cost = 0, skip = false, quick = 0;
  return dt => {
    if (b.lite) {
      // after each slow picture one turn without drawing, so that clicks and messages do not have to queue
      const now = performance.now();
      cost = now - t0; t0 = now; skip = !skip;
      quick = cost < 60 ? quick + 1 : 0;
      if (quick > 90) b.lite = false;                     // fast after all: the whole city is back
      if (skip && cost > 100) return true;
    }
    if (read()) { lost = 0; link.pose(me.x, me.y, me.z, me.dx, me.dz, b.drv ? 'car' : 'walk'); }
    else if (!busy && (lost += dt) > .6) {              // left walking by some button: back on foot, because travellers need a place to stand
      lost = 0; busy = true;
      walkAt(me.x, me.z, Math.atan2(me.dx, me.dz)).catch(() => {}).finally(() => { busy = false; });
    }
    presence.update(dt, me);
  };
}
