// Runs before everything else. Counts the visit as soon as the page opens, and shows a
// helpful screen when the 3D city can't start. Plain old syntax on purpose: it also has
// to work in old browsers that can't run the city itself.
(function () {
  var LIVE = location.hostname === 'bareilly.prahladsingh.in' && !navigator.webdriver;
  var UA = navigator.userAgent, ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/i.test(UA);
  var IN_APP = /LinkedInApp|FBAN|FBAV|Instagram|Snapchat|Twitter|Line\/|; wv\)/i.test(UA);
  var URL_ = 'https://bareilly.prahladsingh.in/', id = '';

  // ----- visits: each browser is counted once with a random number. No IP address, no name -----
  // Two starts of the number are kept for "the city loaded" (a0ad) and "it could not start" (fa11).
  function send(path) {
    return fetch('/visit/' + path, { method: 'POST', keepalive: true }).then(function (r) { if (r.status !== 204) throw Error(r.status); });
  }
  function newId() {
    var a = crypto.getRandomValues(new Uint8Array(8)), s = '';
    for (var i = 0; i < 8; i++) s += ('0' + a[i].toString(16)).slice(-2);
    return /^(a0ad|fa11)/.test(s) ? newId() : s;
  }
  var opened = Promise.resolve();
  if (LIVE) try {
    id = localStorage.getItem('bly-v') || '';
    if (!id) {
      var fresh = newId();
      opened = send(fresh).then(function () { id = fresh; localStorage.setItem('bly-v', fresh); }).catch(function () {});
    }
  } catch (e) { /* storage is blocked: not counted, rather than counted on every visit */ }
  function mark(prefix) {
    opened.then(function () {
      if (!id || localStorage.getItem('bly-' + prefix)) return;
      return send(prefix + id.slice(4)).then(function () { localStorage.setItem('bly-' + prefix, '1'); });
    }).catch(function () {});
  }

  // ----- the screen for "it didn't start" -----
  var done = false;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function link(text, href, cls) { var a = el('a', cls, text); a.href = href; return a; }
  function copyButton() {
    var b = el('button', '', 'Copy the link');
    b.onclick = function () {
      var ok = function () { b.textContent = 'Copied'; }, no = function () { b.textContent = 'bareilly.prahladsingh.in'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(URL_).then(ok, no); else no();
    };
    return b;
  }

  // why: 'net' the download stopped, 'gl' no 3D graphics, 'old' browser too old, anything else: unknown
  function fail(why) {
    if (done) return;
    done = true;
    if (why !== 'net') mark('fa11');
    var s = el('section', ''), box = el('div', ''), acts = el('p', 'acts'), title, hindi, text;
    s.id = 'sorry'; s.setAttribute('role', 'alert');
    var again = el('button', 'main', 'Try again');
    again.onclick = function () { location.reload(); };

    if (why === 'net') {
      title = 'The download stopped'; hindi = 'इंटरनेट रुक गया, दोबारा कोशिश करें';
      text = 'The city is about 2 MB. Check your internet and try again.';
      acts.appendChild(again);
    } else if (IN_APP) {
      title = 'Open it in ' + (IOS ? 'Safari' : 'Chrome'); hindi = 'इस ऐप के अंदर 3D शहर नहीं चल पाया';
      text = IOS ? 'The browser inside this app could not start the 3D city. Tap the menu (three dots) and choose “Open in browser”, or copy the link.'
        : 'The browser inside this app could not start the 3D city. It usually works in Chrome.';
      if (ANDROID) acts.appendChild(link('Open in Chrome', 'intent://bareilly.prahladsingh.in/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent('https://play.google.com/store/apps/details?id=com.android.chrome') + ';end', 'main'));
      acts.appendChild(copyButton());
    } else {
      title = 'This browser can’t show the 3D city'; hindi = 'यह ब्राउज़र 3D शहर नहीं दिखा पा रहा है';
      text = why === 'old' ? 'It needs a newer version. Update your browser, or open the link on another phone or laptop.'
        : ANDROID || IOS ? 'Close other apps and try again, update your browser, or open the link on another phone or laptop.'
          : 'In Chrome, open Settings, then System, and turn on “Use graphics acceleration when available”. Then restart Chrome.';
      if (why !== 'old') acts.appendChild(again);
      acts.appendChild(copyButton());
    }
    box.appendChild(el('h2', '', title));
    box.appendChild(el('p', 'hi', hindi));
    box.appendChild(el('p', '', text));
    box.appendChild(acts);
    if (why !== 'net') {
      var v = el('video', '');
      v.controls = v.muted = v.playsInline = true; v.preload = 'none'; v.poster = '/tour.webp'; v.src = '/tour.mp4';
      v.setAttribute('playsinline', ''); v.setAttribute('aria-label', 'Video tour of Bareilly 3D, 31 seconds');
      box.appendChild(el('p', 'or', 'Or watch the 30-second tour here'));
      box.appendChild(v);
    }
    s.appendChild(box);
    document.body.appendChild(s);
    (acts.querySelector('.main') || acts.firstChild).focus();
  }

  window.bly = {
    fail: fail,
    loaded: function () { done = true; mark('a0ad'); },
    can3d: function () {
      try {
        var g = document.createElement('canvas').getContext('webgl2');
        if (!g) return false;
        var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
        return true;
      } catch (e) { return false; }
    }
  };

  // A picture of the city, in the light of this hour, stands behind the loading bar until the real one is drawn.
  // Hours as in peek() in index.html
  var hour = (Date.now() / 36e5 + 5.5) % 24;
  document.documentElement.style.setProperty('--city', 'url(/loading/' + (innerWidth < innerHeight * 0.78 ? 'p' : 'l') + '-' +
    (hour < 5.6 || hour > 18.6 ? 'night' : hour > 17.3 || hour < 6.4 ? 'eve' : 'day') + '.webp)');

  // The city's data starts downloading right away, next to the page's scripts
  if (window.fetch && window.bly.can3d()) { window.bly.city = fetch('/city.bin', { cache: 'no-cache' }); window.bly.city.catch(function () {}); }

  // A script that did not download leaves the page on "Loading" too
  window.addEventListener('error', function (e) { if (e.target && e.target.tagName === 'SCRIPT') fail('net'); }, true);

  // Browsers without import maps never run the city's script, so they would wait on "Loading" for ever
  document.addEventListener('DOMContentLoaded', function () {
    if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('importmap'))) fail('old');
  });
})();
