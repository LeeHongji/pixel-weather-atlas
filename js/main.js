'use strict';
/* main.js — the studio around one poster: city and format switch in place (the picture dissolves through an
   ordered-dither mask), the scene answers the pointer, the dock plays the weather and the hour, and the
   atlas page can drive any embedded poster through postMessage. */
(function () {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const embed = params.has('embed');
  if (embed) document.body.classList.add('embed');
  const list = CITIES.list();
  let city = CITIES.get(params.get('city') || 'venice');
  let format = params.get('format') || 'auto';
  if (format === 'auto') format = innerWidth / innerHeight < .9 ? 'phone' : 'web';
  const poster = $('poster'), scene = $('scene'), wrap = $('wrap');
  WX.S.mode = params.get('sky') === 'signature' ? 'signature' : 'live';
  if (params.get('wx')) WX.S.labWx = params.get('wx');
  if (params.get('t')) WX.S.labT = { dawn: 'rise', noon: 'noon', dusk: 'set', night: 'night' }[params.get('t')] || null;
  const startM = params.get('m') != null && isFinite(+params.get('m')) ? +params.get('m') : null; // an hour chosen in the atlas
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(2, '0');
  const hm = m => pad(Math.floor((((m % 1440) + 1440) % 1440) / 60)) + ':' + pad(Math.floor((((m % 1440) + 1440) % 1440) % 60));
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const tell = msg => { if (embed && parent !== window) parent.postMessage({ ...msg, city: city.id, format, from: 'poster' }, '*'); };

  /* ---------- words ---------- */
  const ll = (v, p, n) => Math.abs(v).toFixed(2) + '°' + (v >= 0 ? p : n);
  function applyCity() {
    WX.S.city = city; WX.S.data = null; WX.S.offline = false; WX.S.scrubM = null;
    document.title = city.name + ' — Pixel Weather';
    $('coords').textContent = ll(city.lat, 'N', 'S') + '  ' + ll(city.lon, 'E', 'W');
    $('country').textContent = city.country;
    $('native').textContent = city.native || '';
    $('note').textContent = city.note || '';
    $('index').textContent = 'No. ' + pad(list.indexOf(city) + 1) + ' / ' + pad(list.length);
    scene.setAttribute('aria-label', city.name + ': ' + (city.note || 'city scene'));
    const lay = city.layout || {};
    const setVar = (k, v) => (v != null ? poster.style.setProperty(k, v) : poster.style.removeProperty(k));
    setVar('--scene-top', lay.phoneTop); setVar('--scene-left', lay.webLeft); setVar('--scene-top-web', lay.webTop);
    if (!embed) {
      $('cityno').textContent = pad(list.indexOf(city) + 1);
      $('citytitle').textContent = city.name;
      $('citynative').textContent = city.native && city.native !== city.name ? city.native : '';
      for (const b of document.querySelectorAll('#citylist button')) b.setAttribute('aria-selected', String(b.dataset.city === city.id));
    }
    closeCard(); INTERACT.reset();
  }
  function fitBig() {
    const el = $('bigname'), box = $('big'), avail = box.clientWidth;
    if (!avail) return;
    const title = city.title || city.name.toUpperCase();
    const one = title.replace('\n', ' ');
    const set = lines => { el.innerHTML = lines.map(l => '<span class="ln">' + esc(l) + '</span>').join(''); el.style.fontSize = '100px'; return 100 * avail / el.getBoundingClientRect().width; };
    const u = poster.clientWidth / (format === 'phone' ? 100 : 177.78);
    const max = (format === 'phone' ? 30 : 24) * u, min = 15 * u;
    let size = set([one]);
    if (title.includes('\n') && size < min) size = set(title.split('\n'));
    el.style.fontSize = Math.min(size, max) * .985 + 'px';
  }

  /* ---------- canvases ---------- */
  const sctx = scene.getContext('2d');
  const imgData = new ImageData(new Uint8ClampedArray(RENDER.out.buffer), PX.W, PX.H);
  let skyBox = null;
  function layout() {
    skyBox = format === 'phone' ? { x0: .14, x1: .86, y0: .36, y1: .24 } : { x0: .5, x1: .92, y0: .42, y1: .14 };
    const pxSize = scene.offsetWidth / PX.W;
    if (!pxSize) return;
    SKY.setup($('sky'), poster.clientWidth / pxSize, poster.clientHeight / pxSize, city.id.length * 7 + list.indexOf(city));
    fitBig();
    if (!embed) document.documentElement.style.setProperty('--poster-w', poster.offsetWidth + 'px');
    if (explore) frameExplore(false);
  }

  /* ---------- the mood ---------- */
  let sun = null, look = null;
  function wantLook() {
    const T = WX.T;
    return { season: WX.season(), shadowLen: T.golden > .35 ? 1.9 : T.night > .6 ? 1.2 : 1, city: city.id };
  }
  function rebakeIfNeeded(force) {
    const want = wantLook();
    if (!force && look && want.season === look.season && want.shadowLen === look.shadowLen && want.city === look.city) return;
    look = want;
    RENDER.bake(city, look);
  }
  let lastSky = null, lastInk = '';
  function paint(sky) {
    const ink = SKY.inks(sky);
    const css = c => 'rgb(' + c.map(v => Math.round(v)).join(',') + ')';
    const key = css(sky.top) + css(sky.low) + css(ink.ink);
    if (key === lastInk) return;
    lastInk = key; lastSky = { top: sky.top, mid: SKY.mix(sky.top, sky.low, .55), low: sky.low };
    poster.style.background = 'linear-gradient(' + css(sky.top) + ', ' + css(lastSky.mid) + ' 58%, ' + css(sky.low) + ')';
    poster.style.setProperty('--ink', css(ink.ink));
    poster.style.setProperty('--muted', css(ink.muted));
    poster.style.setProperty('--rule', css(ink.rule));
    poster.style.setProperty('--big', css(ink.big));
  }
  function renderReadout() {
    const r = WX.readout();
    $('clock').textContent = r.clock; $('cond').textContent = r.cond;
    $('temp').textContent = r.temp; $('tempF').textContent = r.tempF + ' °F';
    $('wind').textContent = r.wind; $('clouds').textContent = r.clouds; $('humid').textContent = r.humid; $('sun').textContent = r.sun;
    $('arrow').style.transform = 'rotate(' + (r.windDeg + 180) + 'deg)';
    $('date').textContent = r.date;
    $('source').textContent = WX.S.scrubM != null ? 'Time travel · ' + hm(WX.S.scrubM) : WX.S.labWx ? 'Weather lab · ' + r.cond : r.source;
    $('feels').textContent = r.feels != null ? 'Feels like ' + r.feels + '°' : '';
    if (!embed) trackUpdate();
  }
  function retarget() { sun = WX.setTargets(); renderReadout(); }

  /* ---------- the dissolve between cities ---------- */
  const B8 = (() => { const m = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]; return m.map(v => (v + .5) / 64); })();
  const prevOut = new Uint32Array(PX.N);
  let dissolve = 0;
  function applyDissolve(step) {
    if (dissolve <= 0) return;
    dissolve = Math.min(1, dissolve + step / .85);
    const p = dissolve * dissolve * (3 - 2 * dissolve) * 1.25, out = RENDER.out, W = PX.W;
    for (let i = 0; i < PX.N; i++) {
      const ix = i % W, iy = (i / W) | 0;
      if (B8[(iy & 7) * 8 + (ix & 7)] * .55 + (iy / PX.H) * .45 > p) out[i] = prevOut[i];
    }
    if (dissolve >= 1) dissolve = 0;
  }

  /* ---------- loop ---------- */
  let t = 0, last = performance.now(), visible = true, retargetIn = 0, readTimer = 0;
  const FPS = 15;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = (now - last) / 1000;
    if (!visible || dt < 1 / FPS - .002) { if (!visible) last = now; return; }
    last = now;
    const step = Math.min(dt, .2);
    t += step;
    retargetIn -= step;
    if (retargetIn <= 0) { sun = WX.setTargets(); retargetIn = WX.S.scrubM != null ? .25 : 2; rebakeIfNeeded(); }
    WX.ease1(step);
    const sky = SKY.colors(city);
    paint(sky);
    RENDER.frame(t, step, sky);
    applyDissolve(step);
    sctx.putImageData(imgData, 0, 0);
    SKY.draw(t, step, sun, city, skyBox);
    readTimer -= step;
    if (readTimer <= 0) { renderReadout(); readTimer = 1; }
  }

  // one frame drawn at once, so a poster is never blank even before the loop runs (background tabs, slow starts)
  function renderNow() {
    const sky = SKY.colors(city);
    paint(sky); RENDER.frame(t, 0, sky); applyDissolve(0); sctx.putImageData(imgData, 0, 0); SKY.draw(t, 0, sun, city, skyBox);
  }

  /* ---------- switching city and format in place ---------- */
  function setCity(next, push = true) {
    if (!next || next === city) return;
    prevOut.set(RENDER.out); dissolve = reduce ? 0 : 1e-6;
    city = next;
    applyCity();
    sun = WX.setTargets(); WX.ease1(0, true); lastInk = '';
    rebakeIfNeeded(true);
    layout(); renderReadout(); if (reduce) renderNow();
    if (!embed) { trackSetup(); poster.classList.remove('swap'); void poster.offsetWidth; poster.classList.add('swap'); }
    if (push) syncURL();
    refresh();
  }
  function setFormat(f) {
    if (f === format) return;
    exitExplore(true);
    format = f; poster.dataset.format = f;
    wrap.classList.toggle('side', f === 'phone');
    for (const b of document.querySelectorAll('#seg-format button')) b.setAttribute('aria-pressed', String(b.dataset.format === f));
    requestAnimationFrame(() => { layout(); renderReadout(); trackSetup(); });
    syncURL();
  }
  function syncURL() {
    if (embed) return;
    const q = new URLSearchParams({ city: city.id, format });
    if (WX.S.mode === 'signature') q.set('sky', 'signature');
    history.replaceState(null, '', 'poster.html?' + q);
  }

  /* ---------- live data ---------- */
  let loadToken = 0;
  async function refresh() {
    const my = ++loadToken, c = city;
    if (WX.S.mode === 'live' || !WX.S.data) {
      const ok = await WX.load(c);
      if (my !== loadToken || c !== city) return;
      retarget(); retargetIn = 2;
      if (!ok && !WX.S.data) $('source').textContent = 'Offline · signature mood';
      if (!embed) trackSetup();
    }
  }

  /* ---------- the scene answers ---------- */
  const tip = $('tip'), card = $('card');
  const lm = tg => (city.landmarks || [])[tg - 1];
  const tagOf = id => (city.landmarks || []).findIndex(l => l.id === id) + 1;
  INTERACT.on.hover = (tg, ev) => {
    const L = lm(tg);
    if (!L) { tip.hidden = true; tell({ pw: 'hover', id: null }); return; }
    if (ev) {
      const r = poster.getBoundingClientRect();
      tip.style.left = (ev.clientX - r.left) + 'px'; tip.style.top = (ev.clientY - r.top) + 'px';
    }
    if (tip.dataset.id !== L.id) { tip.firstChild.textContent = L.name; tip.lastChild.textContent = L.stat || ''; tip.dataset.id = L.id; tell({ pw: 'hover', id: L.id }); }
    tip.hidden = false;
    dismissHint();
  };
  INTERACT.on.select = tg => { if (tg) openCard(tg); else closeCard(); tell({ pw: 'select', id: tg ? lm(tg).id : null }); dismissHint(); };
  INTERACT.on.scrub = m => { tip.hidden = true; retargetIn = 0; sun = WX.setTargets(); renderReadout(); tell({ pw: 'time', m }); dismissHint(); };
  INTERACT.on.scrubEnd = m => { renderReadout(); tell({ pw: 'time', m }); };
  INTERACT.on.poke = () => dismissHint();
  INTERACT.attach(scene, { panning: () => explore, pan: (dx, dy) => panBy(dx, dy) });
  function openCard(tg) {
    const L = lm(tg), n = (city.landmarks || []).length;
    if (!L) return;
    $('card-no').textContent = pad(tg) + ' · ' + city.name;
    $('card-stat').textContent = L.stat || '';
    $('card-stat').hidden = !L.stat;
    $('card-name').textContent = L.name;
    $('card-local').textContent = L.local && L.local !== L.name ? L.local : '';
    $('card-text').textContent = L.text;
    $('card-pos').textContent = pad(tg) + ' / ' + pad(n);
    card.dataset.tag = tg;
    card.hidden = false; card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    tip.hidden = true;
  }
  function closeCard() { if (card) { card.hidden = true; delete card.dataset.tag; } if (INTERACT.S.selected) INTERACT.S.selected = 0; }
  card.querySelector('.x').addEventListener('click', () => { INTERACT.select(0); });
  const cycle = d => { const n = (city.landmarks || []).length, cur = +card.dataset.tag || 1; INTERACT.select(((cur - 1 + d + n) % n) + 1); };
  $('card-prev').addEventListener('click', () => cycle(-1));
  $('card-next').addEventListener('click', () => cycle(1));

  // a first-visit hint, gone at the first touch
  const hint = $('hint');
  let hintTimer = 0;
  function dismissHint() { if (!hint.hidden) hint.hidden = true; clearTimeout(hintTimer); }
  if (matchMedia('(hover: none)').matches) hint.innerHTML = '<span>Tap a landmark</span><i></i><span>Tap water or a window</span><i></i><span>Drag sideways to move the sun</span>';
  if (!embed) {
    let seen = false;
    try { seen = sessionStorage.getItem('pw:hinted') === '1'; sessionStorage.setItem('pw:hinted', '1'); } catch (e) { /* fine */ }
    if (!seen) { setTimeout(() => { hint.hidden = false; }, 900); hintTimer = setTimeout(dismissHint, 7000); }
  }

  /* ---------- explore: the scene fills the poster, wheel to zoom, drag to pan ---------- */
  let explore = false, zoom = { s: 1, x: 0, y: 0, min: 1 };
  function base() { return { x: scene.offsetLeft, y: scene.offsetTop, w: scene.offsetWidth, h: scene.offsetHeight }; }
  function applyZoom() { const b = base(); scene.style.transform = 'translate(' + (zoom.x - b.x) + 'px,' + (zoom.y - b.y) + 'px) scale(' + zoom.s + ')'; }
  function frameExplore(animate) {
    const b = base(), P = { w: poster.clientWidth, h: poster.clientHeight };
    const s = Math.min(P.w * .98 / b.w, P.h * .9 / b.h) * (format === 'phone' ? 1.45 : 1.45);
    zoom = { s, min: s * .8, x: (P.w - b.w * s) / 2, y: (P.h - b.h * s) / 2 + P.h * .02 };
    if (animate) { poster.classList.add('zooming'); setTimeout(() => poster.classList.remove('zooming'), 600); }
    applyZoom();
  }
  function enterExplore() {
    if (explore) return;
    explore = true; poster.classList.add('explore'); $('exitexplore').hidden = embed;
    if (!embed) $('explore').setAttribute('aria-pressed', 'true');
    frameExplore(true); dismissHint();
  }
  function exitExplore(instant) {
    if (!explore) return;
    explore = false; poster.classList.remove('explore'); $('exitexplore').hidden = true;
    if (!embed) $('explore').setAttribute('aria-pressed', 'false');
    if (!instant) { poster.classList.add('zooming'); setTimeout(() => poster.classList.remove('zooming'), 600); }
    scene.style.transform = '';
  }
  function panBy(dx, dy) { if (!explore) return; zoom.x += dx; zoom.y += dy; applyZoom(); }
  scene.addEventListener('wheel', ev => {
    if (!explore) return;
    ev.preventDefault();
    const r = poster.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
    const ns = Math.max(zoom.min, Math.min(zoom.min * 6, zoom.s * Math.exp(-ev.deltaY * (ev.ctrlKey ? .01 : .0018))));
    zoom.x = px - (px - zoom.x) * ns / zoom.s; zoom.y = py - (py - zoom.y) * ns / zoom.s; zoom.s = ns;
    applyZoom();
  }, { passive: false });
  scene.addEventListener('dblclick', ev => {
    if (!explore) { enterExplore(); return; }
    const r = poster.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top, ns = Math.min(zoom.min * 6, zoom.s * 1.8);
    zoom.x = px - (px - zoom.x) * ns / zoom.s; zoom.y = py - (py - zoom.y) * ns / zoom.s; zoom.s = ns;
    poster.classList.add('zooming'); setTimeout(() => poster.classList.remove('zooming'), 600); applyZoom();
  });
  $('exitexplore').addEventListener('click', () => exitExplore());

  /* ---------- the dock ---------- */
  const WXCHIPS = [['auto', null, 'As it is'], ['clear', 'clear', 'Clear'], ['partly', 'partly', 'Partly cloudy'], ['cloudy', 'cloudy', 'Overcast'], ['drizzle', 'drizzle', 'Drizzle'], ['rain', 'rain', 'Rain'], ['snow', 'snow', 'Snow'], ['fog', 'fog', 'Fog'], ['storm', 'storm', 'Thunderstorm']];
  function setWx(key) { WX.S.labWx = key; retarget(); retargetIn = 0; syncChips(); }
  function setMode(m) { WX.S.mode = m; retarget(); retargetIn = 0; if (m === 'live' && !WX.S.data) refresh(); syncMode(); syncURL(); if (!embed) trackSetup(); }
  function setTime(m) { WX.S.scrubM = m; retarget(); retargetIn = 0; }
  function syncChips() { for (const b of document.querySelectorAll('#wxchips button')) b.setAttribute('aria-pressed', String((b.dataset.wx || null) === (WX.S.labWx || null))); }
  function syncMode() { for (const b of document.querySelectorAll('#seg-mode button')) b.setAttribute('aria-pressed', String(b.dataset.mode === WX.S.mode)); }

  const track = $('track');
  function sunTimesNow() { return WX.sunTimes(); }
  function trackSetup() {
    if (embed) return;
    const { rise, set } = sunTimesNow(), pc = m => (Math.max(0, Math.min(1440, m)) / 14.4).toFixed(2) + '%';
    const N0 = '#1b2244', DAWN = '#efa684', DAY = '#86b6e2', DUSK = '#f0955f';
    track.querySelector('.day').style.background = 'linear-gradient(90deg, ' + [
      N0 + ' 0%', N0 + ' ' + pc(rise - 75), DAWN + ' ' + pc(rise), DAY + ' ' + pc(rise + 90), DAY + ' ' + pc(set - 90), DUSK + ' ' + pc(set), N0 + ' ' + pc(set + 75), N0 + ' 100%'].join(', ') + ')';
    const gapM = 1440 * 44 / Math.max(160, track.clientWidth); // labels need about 44 px between them
    const ticks = [[0, '00'], [360, '06'], [720, '12'], [1080, '18'], [1440, '24']].filter(([m]) => Math.abs(m - rise) > gapM && Math.abs(m - set) > gapM);
    track.querySelector('.ticks').innerHTML = ticks.map(([m, l]) => '<span style="left:' + pc(m) + '">' + l + '</span>').join('') +
      '<span class="sun" style="left:' + pc(rise) + '">↑' + hm(rise) + '</span><span class="sun" style="left:' + pc(set) + '">↓' + hm(set) + '</span>';
    trackUpdate();
  }
  function trackUpdate() {
    if (embed) return;
    const m = WX.clockMinutes(), sig = WX.useSig(), nowM = sig ? city.signature.m : WX.localNow().m;
    track.querySelector('.knob').style.left = (m / 14.4) + '%';
    track.querySelector('.knob .t').textContent = hm(m);
    track.querySelector('.now').style.left = (nowM / 14.4) + '%';
    track.setAttribute('aria-valuenow', Math.round(m)); track.setAttribute('aria-valuetext', hm(m));
    track.classList.toggle('scrubbed', WX.S.scrubM != null);
    $('nowbtn').disabled = WX.S.scrubM == null;
  }
  if (!embed) {
    $('wxchips').innerHTML = WXCHIPS.map(([icon, key, label], k) => (k === 1 ? '<span class="sep"></span>' : '') +
      '<button data-label="' + label + '"' + (key ? ' data-wx="' + key + '"' : '') + ' aria-label="' + label + '">' + ICONS.svg(icon === 'auto' ? 'live' : icon) + '</button>').join('');
    $('wxchips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setWx(b.dataset.wx || null); });
    for (const b of document.querySelectorAll('#seg-mode button')) b.addEventListener('click', () => setMode(b.dataset.mode));
    for (const b of document.querySelectorAll('#seg-format button')) b.addEventListener('click', () => setFormat(b.dataset.format));
    const fromX = ev => { const r = track.getBoundingClientRect(); return Math.max(0, Math.min(1439, (ev.clientX - r.left) / r.width * 1440)); };
    track.addEventListener('pointerdown', ev => { track.setPointerCapture(ev.pointerId); track.classList.add('drag'); setTime(fromX(ev)); dismissHint(); });
    track.addEventListener('pointermove', ev => { if (track.classList.contains('drag')) setTime(fromX(ev)); });
    const endDrag = () => track.classList.remove('drag');
    track.addEventListener('pointerup', endDrag); track.addEventListener('pointercancel', endDrag);
    track.addEventListener('keydown', ev => {
      const d = ev.key === 'ArrowLeft' ? -1 : ev.key === 'ArrowRight' ? 1 : 0;
      if (!d) return;
      ev.preventDefault(); ev.stopPropagation();
      setTime(((WX.clockMinutes() + d * (ev.shiftKey ? 60 : 15)) % 1440 + 1440) % 1440);
    });
    $('nowbtn').addEventListener('click', () => setTime(null));
    $('explore').addEventListener('click', () => (explore ? exitExplore() : enterExplore()));
    $('save').addEventListener('click', () => savePNG());
    // city switcher
    $('citylist').innerHTML = list.map((c, k) => '<li><button role="option" data-city="' + c.id + '"><span>' + pad(k + 1) + '</span><b>' + esc(c.name) + '</b><i>' + esc(c.native && c.native !== c.name ? c.native : '') + '</i></button></li>').join('');
    const listEl = $('citylist'), nameBtn = $('cityname');
    const toggleList = open => { listEl.hidden = !open; nameBtn.setAttribute('aria-expanded', String(open)); };
    nameBtn.addEventListener('click', e => { e.stopPropagation(); toggleList(listEl.hidden); });
    listEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; toggleList(false); setCity(CITIES.get(b.dataset.city)); });
    document.addEventListener('click', e => { if (!listEl.hidden && !e.target.closest('#switcher')) toggleList(false); });
    const step = d => setCity(list[(list.indexOf(city) + d + list.length) % list.length]);
    $('prev').addEventListener('click', () => step(-1)); $('next').addEventListener('click', () => step(1));
    const help = $('help'), helpBtn = $('helpbtn');
    helpBtn.addEventListener('click', e => { e.stopPropagation(); help.hidden = !help.hidden; helpBtn.setAttribute('aria-expanded', String(!help.hidden)); });
    document.addEventListener('click', e => { if (!help.hidden && !e.target.closest('#help')) { help.hidden = true; helpBtn.setAttribute('aria-expanded', 'false'); } });
    // keyboard
    const KEYWX = { 0: null, 1: 'clear', 2: 'partly', 3: 'cloudy', 4: 'drizzle', 5: 'rain', 6: 'snow', 7: 'fog', 8: 'storm' };
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
      const k = e.key;
      if (k === 'ArrowLeft') step(-1); else if (k === 'ArrowRight') step(1);
      else if (k === 'f' || k === 'F') setFormat(format === 'web' ? 'phone' : 'web');
      else if (k === 'l' || k === 'L') setMode('live');
      else if (k === 's' && !e.shiftKey) setMode('signature');
      else if (k === 'S' && e.shiftKey) savePNG();
      else if (k in KEYWX) setWx(KEYWX[k]);
      else if (k === '[' || k === ']') setTime(((WX.clockMinutes() + (k === ']' ? 60 : -60)) % 1440 + 1440) % 1440);
      else if (k === 'n' || k === 'N') setTime(null);
      else if (k === 'e' || k === 'E') (explore ? exitExplore() : enterExplore());
      else if (k === '?') { $('help').hidden = !$('help').hidden; }
      else if (k === 'Escape') { if (!$('help').hidden) $('help').hidden = true; else if (!card.hidden) INTERACT.select(0); else exitExplore(); }
      else return;
      e.preventDefault();
    });
  }

  /* ---------- save the poster as a PNG, drawn from the live DOM ---------- */
  async function savePNG() {
    exitExplore(true);
    await document.fonts.ready;
    const R = poster.getBoundingClientRect(), k = Math.max(2, Math.ceil(2160 / R.width)) / (format === 'web' ? 1.5 : 1);
    const c = document.createElement('canvas'); c.width = Math.round(R.width * k); c.height = Math.round(R.height * k);
    const g = c.getContext('2d'); g.scale(k, k);
    const css = v => 'rgb(' + v.map(Math.round).join(',') + ')';
    const grad = g.createLinearGradient(0, 0, 0, R.height);
    grad.addColorStop(0, css(lastSky.top)); grad.addColorStop(.58, css(lastSky.mid)); grad.addColorStop(1, css(lastSky.low));
    g.fillStyle = grad; g.fillRect(0, 0, R.width, R.height);
    g.imageSmoothingEnabled = false;
    g.drawImage($('sky'), 0, 0, R.width, R.height);
    const rel = el => { const r = el.getBoundingClientRect(); return { x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height }; };
    const text = (el, s) => {
      if (!el || !el.offsetParent) return;
      const cs = getComputedStyle(el), r = rel(el);
      g.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      g.fillStyle = cs.color; g.textBaseline = 'alphabetic';
      const str = s != null ? s : el.innerText, m = g.measureText(str);
      const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
      const align = cs.textAlign === 'right' || cs.textAlign === 'end' ? 'right' : cs.textAlign === 'center' ? 'center' : 'left';
      g.textAlign = align;
      const x = align === 'right' ? r.x + r.w : align === 'center' ? r.x + r.w / 2 : r.x;
      g.fillText(str, x, r.y + (r.h - (asc + desc)) / 2 + asc);
    };
    for (const el of document.querySelectorAll('#bigname .ln')) text(el);
    const sr = rel(scene); g.drawImage(scene, sr.x, sr.y, sr.w, sr.h);
    const rule = (el, sides) => {
      if (!el || !el.offsetParent) return;
      const cs = getComputedStyle(el), r = rel(el);
      for (const side of sides) {
        const w = parseFloat(cs['border' + side + 'Width']); if (!w) continue;
        g.fillStyle = cs['border' + side + 'Color'];
        if (side === 'Top') g.fillRect(r.x, r.y, r.w, w); else if (side === 'Bottom') g.fillRect(r.x, r.y + r.h - w, r.w, w); else if (side === 'Left') g.fillRect(r.x, r.y, w, r.h);
      }
    };
    rule(document.querySelector('.bar.top'), ['Bottom']); rule($('readout'), ['Top']); rule($('grid'), ['Top']);
    for (const d of document.querySelectorAll('#grid > div')) rule(d, ['Left', 'Top']);
    for (const el of document.querySelectorAll('.bar span, #country, #native, #note, #clock, #cond, #temp, #units b, #tempF, #grid dt, #wind, #clouds, #humid, #sun')) text(el);
    const ar = $('arrow'), m = /matrix\(([^)]+)\)/.exec(getComputedStyle(ar).transform), r = rel(ar);
    g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2);
    if (m) { const v = m[1].split(',').map(Number); g.rotate(Math.atan2(v[1], v[0])); }
    const cs = getComputedStyle(ar); g.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; g.fillStyle = cs.color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('↑', 0, 0); g.restore();
    c.toBlob(b => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = 'pixel-weather-' + city.id + '-' + format + '.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  }

  /* ---------- go ---------- */
  poster.dataset.format = format;
  wrap.classList.toggle('side', format === 'phone');
  applyCity();
  if (startM != null) WX.S.scrubM = startM;
  sun = WX.setTargets(); WX.ease1(0, true);
  rebakeIfNeeded(true);
  layout(); renderReadout(); renderNow();
  if (!embed) {
    for (const b of document.querySelectorAll('#seg-format button')) b.setAttribute('aria-pressed', String(b.dataset.format === format));
    syncMode(); syncChips(); trackSetup();
  }
  addEventListener('resize', () => { layout(); if (!embed) trackSetup(); });
  if (document.fonts) document.fonts.ready.then(layout);
  requestAnimationFrame(now => { last = now; tick(now); });
  refresh();
  setInterval(refresh, 10 * 60 * 1000);

  // the atlas pauses posters that are off screen and drives them from outside
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting && !document.hidden; }, { threshold: 0 }).observe(poster);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
  addEventListener('message', e => {
    const m = e.data;
    if (!m || typeof m !== 'object' || !m.pw || m.from === 'poster') return;
    if (m.pw === 'mode') setMode(m.mode === 'signature' ? 'signature' : 'live');
    else if (m.pw === 'wx') setWx(m.wx || null);
    else if (m.pw === 'time') { if (m.city === city.id || m.city == null) setTime(m.m == null ? null : m.m); }
    else if (m.pw === 'hover') INTERACT.S.ext = m.id ? tagOf(m.id) : 0;
    else if (m.pw === 'select') { const tg = m.id ? tagOf(m.id) : 0; if (tg !== INTERACT.S.selected) INTERACT.select(tg); }
    else if (m.pw === 'explore') (m.on ? enterExplore() : exitExplore());
  });
  window.__pw = { get city() { return city; }, RENDER, WX, rebake: () => rebakeIfNeeded(true), setCity: id => setCity(CITIES.get(id)), setFormat, enterExplore, exitExplore, savePNG };
})();
