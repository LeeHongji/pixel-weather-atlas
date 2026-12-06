'use strict';
/* gallery.js — the atlas page. One live board, then one spread per city: its landmarks, a small studio
   (weather and hour), and the same scene as a web page and a phone screen that move together. */
(function () {
  const COPY = {
    venice: { zh: '威尼斯', text: 'A reach of canal under the brick campanile: a Gothic palazzo with its ogee loggia and white merlons, pastel houses with funnel chimneys and a rooftop altana, striped mooring poles, a stepped stone bridge and a gondola gliding through. The canal mirrors whatever stands over it.' },
    santorini: { zh: '圣托里尼', text: 'Oia on the caldera rim: whitewashed cave houses stacked on pumice terraces above a cliff of red and black lava, the blue-domed church and its bell wall, a windmill turning in the wind, and a donkey on the zigzag stair down to the cove.' },
    kyoto: { zh: '京都', text: 'Higashiyama: the five-storey Yasaka Pagoda over the stepped stone lanes of Sannenzaka and Ninenzaka, machiya with lattice fronts, noren and paper lanterns, a moss garden with a stone lantern, a rickshaw and strollers in kimono. The maples follow the season.' },
    cairo: { zh: '开罗', text: 'The Giza plateau: three pyramids at their true slopes, the Sphinx below its scarp, temples and mastabas, a camel caravan crossing the dunes, and palms, a village and a felucca on the Nile.' },
    amsterdam: { zh: '阿姆斯特丹', text: 'A gracht lined with leaning canal houses — neck, step, bell and spout gables, hoisting beams, white sash windows — under the Westertoren’s crown; elms, houseboats with roof gardens, a hump-backed bridge full of bicycles, cyclists and a glass-roofed canal boat.' },
    rio: { zh: '里约热内卢', text: 'Sugarloaf with the bondinho on its cables, Christ on Corcovado, the wave mosaic of the Copacabana promenade, umbrellas, footvolley and breaking surf, towers along Avenida Atlântica and a favela on the hill.' },
    sanfrancisco: { zh: '旧金山', text: 'A Golden Gate tower in International Orange with its cables sweeping over the strait, and on the hill a cable car climbing past the Painted Ladies. In its signature fog only the tower top stays clear.' },
    hongkong: { zh: '香港', text: 'Victoria Harbour: thin towers stacked with air-conditioners and laundry poles, neon signboards hung over a tram street, ding-ding trams and a red taxi, the Star Ferry shuttling across and a junk with deep-red sails. Neon reflects in the wet street and the harbour.' },
    moscow: { zh: '莫斯科', text: 'Red Square: St Basil’s with every onion dome in its own pattern, the Kremlin wall and the Spasskaya Tower with its clock and ruby star, a skating rink round the New Year tree, and a snow plough when it snows.' },
  };
  const list = CITIES.list();
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const hm = m => pad(Math.floor((((m % 1440) + 1440) % 1440) / 60)) + ':' + pad(Math.floor((((m % 1440) + 1440) % 1440) % 60));
  const ll = (v, p, n) => Math.abs(v).toFixed(2) + '°' + (v >= 0 ? p : n);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let mode = 'signature';
  try { if (localStorage.getItem('pw:atlas-mode') === 'live') mode = 'live'; } catch (e) { /* storage may be off */ }
  for (const b of document.querySelectorAll('#mode button')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));

  // the three "how" glyphs in the hero, drawn like the weather icons
  const HOW = { hover: ['.........', '.#.......', '.##......', '.###.....', '.####....', '.#####...', '.##......', '.#.#.....', '...#.....'], click: ['..#.#.#..', '.........', '#..###..#', '..#...#..', '..#.#.#..', '..#...#..', '#..###..#', '.........', '..#.#.#..'], drag: ['.........', '..#...#..', '.#.....#.', '#########', '.#.....#.', '..#...#..', '.........', '.........', '.........'] };
  const glyph = g => { let d = ''; g.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') d += 'M' + x + ' ' + y + 'h1v1h-1z'; })); return '<svg width="14" height="14" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="' + d + '"/></svg>'; };
  for (const el of document.querySelectorAll('.ico')) el.innerHTML = glyph(HOW[el.dataset.icon]);
  if (matchMedia('(hover: none)').matches) { // on touch screens there is no hover: a tap names a building and opens its story
    const li = document.querySelectorAll('.how li');
    li[0].innerHTML = li[0].querySelector('.ico').outerHTML + '<b>Tap</b> a building for its name and story';
    li[1].innerHTML = li[1].querySelector('.ico').outerHTML + '<b>Tap</b> water to ripple it, windows to switch them';
  }

  /* ---------- the board: one request for all nine cities ---------- */
  $('board').innerHTML = list.map((c, k) =>
    '<li><a href="#' + c.id + '" data-city="' + c.id + '"><span class="n">' + pad(k + 1) + '</span><span class="c"><b>' + esc(c.name) + '</b><i>' + esc(c.native && c.native !== c.name ? c.native : c.country) + '</i></span>' +
    '<span class="t">—</span><span class="w">' + ICONS.svg(ICONS.forCode(c.signature.code), 16) + '</span><span class="d">' + Math.round(c.signature.temp) + '°</span></a></li>').join('');
  const board = { data: null };
  async function loadBoard() {
    const key = 'pw:board';
    try { const hit = JSON.parse(localStorage.getItem(key) || 'null'); if (hit && Date.now() - hit.at < 10 * 60 * 1000) { board.data = hit.data; return paintBoard(); } } catch (e) { /* fine */ }
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + list.map(c => c.lat).join(',') + '&longitude=' + list.map(c => c.lon).join(',') +
      '&current=temperature_2m,weather_code,is_day&timezone=auto&forecast_days=1';
    try {
      const r = await fetch(url); if (!r.ok) throw new Error(r.status);
      const d = await r.json(); board.data = Array.isArray(d) ? d : [d];
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data: board.data })); } catch (e) { /* fine */ }
    } catch (e) { board.data = null; }
    paintBoard();
  }
  function localM(k) { const d = board.data && board.data[k]; if (!d) return null; const t = new Date(Date.now() + d.utc_offset_seconds * 1000); return t.getUTCHours() * 60 + t.getUTCMinutes(); }
  function paintBoard() {
    const rows = document.querySelectorAll('#board a');
    list.forEach((c, k) => {
      const d = board.data && board.data[k], a = rows[k], m = localM(k);
      a.querySelector('.t').innerHTML = m == null ? '—' : hm(m) + '<small>' + (d.current.is_day ? 'day' : 'night') + '</small>';
      if (d) { a.querySelector('.w').innerHTML = ICONS.svg(ICONS.forCode(d.current.weather_code), 16); a.querySelector('.d').textContent = Math.round(d.current.temperature_2m) + '°'; a.classList.toggle('night', !d.current.is_day); }
      const meta = document.querySelector('#' + c.id + ' .live');
      if (meta) meta.innerHTML = d ? hm(m) + ' local · <span class="wx">' + ICONS.svg(ICONS.forCode(d.current.weather_code), 13) + '<b>' + Math.round(d.current.temperature_2m) + '°</b></span>' : 'signature · <b>' + Math.round(c.signature.temp) + '°</b>';
    });
    const t = new Date();
    $('board-stamp').textContent = board.data ? 'Updated ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) : 'Offline · signature';
    for (const id in sections) if (state[id].m == null) syncRange(id);
  }

  /* ---------- the spreads ---------- */
  const WXC = [[null, 'live', 'As it is'], ['clear', 'clear', 'Clear'], ['partly', 'partly', 'Partly cloudy'], ['cloudy', 'cloudy', 'Overcast'], ['drizzle', 'drizzle', 'Drizzle'], ['rain', 'rain', 'Rain'], ['snow', 'snow', 'Snow'], ['fog', 'fog', 'Fog'], ['storm', 'storm', 'Storm']];
  const state = {};
  const srcOf = (c, f) => {
    const s = state[c.id] || {};
    return 'poster.html?city=' + c.id + '&format=' + f + '&embed=1&v=2' + (mode === 'signature' ? '&sky=signature' : '') + (s.wx ? '&wx=' + s.wx : '') + (s.m != null ? '&m=' + Math.round(s.m) : '');
  };
  $('cities').innerHTML = list.map((c, k) => {
    const copy = COPY[c.id] || { zh: '', text: '' }, lms = c.landmarks || [];
    state[c.id] = { wx: null, m: null, sel: null };
    return '<section class="city" id="' + c.id + '" data-city="' + c.id + '">' +
      '<header class="head"><span class="no">' + pad(k + 1) + '</span><h2>' + esc(c.name) + '<span class="native">' + esc(c.native && c.native !== c.name ? c.native : '') + (copy.zh && copy.zh !== c.native ? ' ' + esc(copy.zh) : '') + '</span></h2>' +
      '<div class="meta">' + esc(c.country) + ' · ' + ll(c.lat, 'N', 'S') + ' ' + ll(c.lon, 'E', 'W') + '<br><span class="live">—</span></div></header>' +
      '<div class="body"><div class="side"><div><p class="note">' + esc(c.note || '') + '</p><p class="text">' + esc(copy.text) + '</p></div>' +
      '<div><h3>Landmarks</h3><ol class="lms">' + lms.map((l, j) => '<li><button data-id="' + l.id + '" aria-pressed="false"><span>' + pad(j + 1) + '</span><b>' + esc(l.name) + '</b><i>' + esc(l.stat || '') + '</i></button></li>').join('') + '</ol>' +
      '<div class="play"><div class="row"><span class="lab">Sky</span><div class="chips">' + WXC.map(([key, icon, label]) => '<button title="' + label + '" aria-label="' + label + '"' + (key ? ' data-wx="' + key + '"' : '') + ' aria-pressed="' + (key ? 'false' : 'true') + '">' + ICONS.svg(icon, 14) + '</button>').join('') + '</div></div>' +
      '<div class="row"><span class="lab">Hour</span><div class="time"><input type="range" min="0" max="1439" step="5" value="' + c.signature.m + '" aria-label="Hour in ' + esc(c.name) + '"><output>—</output><button class="now" disabled>Now</button></div></div></div>' +
      '<a class="open" href="poster.html?city=' + c.id + '&format=web">Open in the studio ↗</a></div></div>' +
      '<div class="frame web"><div class="chrome"><i></i><i></i><i></i><span class="url">pixelweather.app/' + c.id + '</span></div><div class="screen"><iframe title="' + esc(c.name) + ' — web poster" data-format="web" width="1440" height="810"></iframe></div><div class="cap"><span>Web · 16:9</span><span>1440 × 810</span></div></div>' +
      '<div class="frame phone"><div class="shell"><div class="screen"><div class="island"></div><iframe title="' + esc(c.name) + ' — phone poster" data-format="phone" width="390" height="844"></iframe></div></div><div class="cap"><span>Phone</span><span>390 × 844</span></div></div>' +
      '</div></section>';
  }).join('');

  const sections = {};
  function dayGradient(c) {
    const rise = c.signature.rise, set = c.signature.set, pc = m => (Math.max(0, Math.min(1440, m)) / 14.4).toFixed(1) + '%';
    return 'linear-gradient(90deg, #1b2244 0%, #1b2244 ' + pc(rise - 75) + ', #efa684 ' + pc(rise) + ', #86b6e2 ' + pc(rise + 90) + ', #86b6e2 ' + pc(set - 90) + ', #f0955f ' + pc(set) + ', #1b2244 ' + pc(set + 75) + ', #1b2244 100%)';
  }
  function syncRange(id) {
    const S = sections[id], st = state[id], range = S.sec.querySelector('.time input'), out = S.sec.querySelector('.time output');
    range.style.setProperty('--day', dayGradient(S.c));
    const k = list.indexOf(S.c), m = st.m != null ? st.m : mode === 'signature' ? S.c.signature.m : (localM(k) ?? S.c.signature.m);
    range.value = m; out.textContent = hm(m);
  }
  function markHot(id, lm) { for (const b of sections[id].sec.querySelectorAll('.lms button')) b.classList.toggle('hot', b.dataset.id === lm); }
  function markSel(id, lm) { state[id].sel = lm; for (const b of sections[id].sec.querySelectorAll('.lms button')) b.setAttribute('aria-pressed', String(b.dataset.id === lm)); }

  for (const sec of document.querySelectorAll('.city')) {
    const c = CITIES.get(sec.dataset.city), frames = [...sec.querySelectorAll('iframe')];
    const send = (msg, except) => { for (const f of frames) if (f.src && f.contentWindow && f.contentWindow !== except) f.contentWindow.postMessage({ ...msg, from: 'atlas' }, '*'); };
    sections[c.id] = { c, sec, frames, send };
    const lmsEl = sec.querySelector('.lms');
    // landmarks: hovering lights them up in both screens, clicking opens their card
    lmsEl.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b) send({ pw: 'hover', id: b.dataset.id }); });
    lmsEl.addEventListener('pointerleave', () => send({ pw: 'hover', id: null }));
    lmsEl.addEventListener('focusin', e => { const b = e.target.closest('button'); if (b) send({ pw: 'hover', id: b.dataset.id }); });
    lmsEl.addEventListener('focusout', () => send({ pw: 'hover', id: null }));
    lmsEl.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const id = state[c.id].sel === b.dataset.id ? null : b.dataset.id;
      markSel(c.id, id); send({ pw: 'select', id });
    });
    sec.querySelector('.chips').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      state[c.id].wx = b.dataset.wx || null;
      for (const x of sec.querySelectorAll('.chips button')) x.setAttribute('aria-pressed', String(x === b));
      send({ pw: 'wx', wx: state[c.id].wx });
    });
    const range = sec.querySelector('.time input'), now = sec.querySelector('.time .now');
    range.addEventListener('input', () => { state[c.id].m = +range.value; sec.querySelector('.time output').textContent = hm(+range.value); now.disabled = false; send({ pw: 'time', m: +range.value, city: c.id }); });
    now.addEventListener('click', () => { state[c.id].m = null; now.disabled = true; syncRange(c.id); send({ pw: 'time', m: null, city: c.id }); });
    syncRange(c.id);
  }
  loadBoard();
  setInterval(paintBoard, 30 * 1000);
  setInterval(() => { try { localStorage.removeItem('pw:board'); } catch (e) { /* fine */ } loadBoard(); }, 10 * 60 * 1000);

  // the two screens of a city move together: whatever happens in one is told to the other
  addEventListener('message', e => {
    const m = e.data;
    if (!m || typeof m !== 'object' || !m.pw || !m.city || m.from !== 'poster') return;
    const S = sections[m.city]; if (!S) return;
    if (m.pw === 'hover') { markHot(m.city, m.id); S.send({ pw: 'hover', id: m.id }, e.source); }
    else if (m.pw === 'select') { markSel(m.city, m.id); S.send({ pw: 'select', id: m.id }, e.source); }
    else if (m.pw === 'time') { state[m.city].m = m.m; S.sec.querySelector('.time .now').disabled = m.m == null; syncRange(m.city); S.send({ pw: 'time', m: m.m, city: m.city }, e.source); }
  });

  /* ---------- sizing: web and phone screens share one height ---------- */
  function size() {
    for (const { sec } of Object.values(sections)) {
      const body = sec.querySelector('.body'), side = sec.querySelector('.side'), web = sec.querySelector('.web'), phone = sec.querySelector('.phone');
      const gap = parseFloat(getComputedStyle(body).columnGap) || 24;
      const wide = innerWidth > 1180, mid = innerWidth > 720;
      const avail = wide ? body.clientWidth - side.offsetWidth - gap : body.clientWidth;
      let webW, phoneH;
      if (mid) { webW = (avail - gap - 18 - 12 * 390 / 844) / (1 + 9 / 16 * 390 / 844); phoneH = webW * 9 / 16 + 30 - 18; }
      else { webW = avail; phoneH = Math.min(620, innerHeight * .78); }
      const phoneW = phoneH * 390 / 844, ps = phone.querySelector('.screen'), ws = web.querySelector('.screen');
      phone.style.width = (phoneW + 18) + 'px'; ps.style.width = phoneW + 'px'; ps.style.height = phoneH + 'px';
      ws.style.height = (ws.clientWidth * 9 / 16) + 'px';
      web.querySelector('iframe').style.transform = 'scale(' + (ws.clientWidth / 1440) + ')';
      phone.querySelector('iframe').style.transform = 'scale(' + (phoneH / 844) + ')';
    }
  }
  size();
  addEventListener('resize', size);
  if (document.fonts) document.fonts.ready.then(size);

  /* ---------- load frames as they come near; settle sections in; follow the reader in the top bar ---------- */
  const frames = [...document.querySelectorAll('.city iframe')];
  const load = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting && !e.target.src) { const c = CITIES.get(e.target.closest('.city').dataset.city); e.target.src = srcOf(c, e.target.dataset.format); load.unobserve(e.target); }
  }, { rootMargin: '900px 0px' });
  frames.forEach(f => load.observe(f));
  const reveal = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.city').forEach(s => reveal.observe(s));
  $('prog-bars').innerHTML = list.map(() => '<i></i>').join('');
  const bars = [...document.querySelectorAll('#prog-bars i')];
  const follow = new IntersectionObserver(es => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      const k = list.findIndex(c => c.id === e.target.dataset.city);
      $('prog-no').textContent = pad(k + 1) + ' / ' + pad(list.length);
      $('prog-name').textContent = list[k].name;
      bars.forEach((b, j) => { b.classList.toggle('on', j === k); b.classList.toggle('past', j < k); });
      document.querySelector('.studio').href = 'poster.html?city=' + list[k].id + '&format=web';
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('.city').forEach(s => follow.observe(s));
  new IntersectionObserver(es => { if (es[0].isIntersecting) { $('prog-no').textContent = '—'; $('prog-name').textContent = 'Index'; bars.forEach(b => b.classList.remove('on', 'past')); } }, { rootMargin: '-45% 0px -50% 0px' }).observe(document.querySelector('.hero'));
  new IntersectionObserver(es => { if (es[0].isIntersecting) { $('prog-no').textContent = pad(list.length) + ' / ' + pad(list.length); $('prog-name').textContent = 'Colophon'; bars.forEach(b => { b.classList.remove('on'); b.classList.add('past'); }); } }, { rootMargin: '-45% 0px -50% 0px' }).observe(document.querySelector('.colophon'));

  /* ---------- one switch for every poster's sky ---------- */
  const modeButtons = document.querySelectorAll('#mode button');
  modeButtons.forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    try { localStorage.setItem('pw:atlas-mode', mode); } catch (e) { /* fine */ }
    modeButtons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    for (const S of Object.values(sections)) { S.send({ pw: 'mode', mode }); syncRange(S.c.id); }
  }));

  /* ---------- colophon figures, drawn with the real engine ---------- */
  (function figures() {
    // one house — three faces, a roof, windows — rendered by the same rasterizer as the cities
    PX.clear(); KIT.reset(); PX.setBaking(false); PX.setCamera(13, 0, 0, 30);
    PX.box(-2, -1.5, 0, 2, 1.5, 3, [222, 170, 98], { tex: 'plaster', noTop: true });
    KIT.windows('y', 1.5, -1.8, 1.8, { cols: 3, rows: 2, z0: .7, dz: 1.2, w: .5, h: .7, frame: [236, 232, 220], shutters: [56, 98, 72] });
    KIT.windows('x', 2, -1.3, 1.3, { cols: 2, rows: 2, z0: .7, dz: 1.2, w: .5, h: .7, frame: [236, 232, 220], shutters: [56, 98, 72] });
    KIT.gable(-2, -1.5, 2, 1.5, 3, 1.4, 'y', [180, 96, 66], { wall: [222, 170, 98] });
    let x0 = PX.W, y0 = PX.H, x1 = 0, y1 = 0;
    for (let i = 0; i < PX.N; i++) if (PX.zb[i] !== PX.EMPTY) { const x = i % PX.W, y = (i / PX.W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 3, h = y1 - y0 + 3, cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), img = g.createImageData(w, h), buf = new Uint32Array(img.data.buffer);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + y0 - 1) * PX.W + x + x0 - 1; buf[y * w + x] = i >= 0 && i < PX.N && PX.zb[i] !== PX.EMPTY ? PX.pix[i] : 0; }
    g.putImageData(img, 0, 0);
    const k = Math.max(1, Math.floor(100 / h)); cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px';
    $('fig-canvas').appendChild(cv);
    const hex = c => '#' + [c & 255, c >> 8 & 255, c >> 16 & 255].map(v => v.toString(16).padStart(2, '0')).join('');
    $('fig-ramps').innerHTML = '<div class="ramps">' + [[170, 92, 66], [38, 94, 178], [204, 62, 44], [244, 241, 234]].map(c => '<div>' + PX.ramp(c).map(v => '<i style="background:' + hex(v) + '"></i>').join('') + '</div>').join('') + '</div>';
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    $('fig-bayer').innerHTML = '<div class="bayer">' + B.map(v => { const l = 236 - v * 12; return '<i style="background:rgb(' + l + ',' + (l - 4) + ',' + (l + 2) + ');color:' + (v > 8 ? '#fff' : '#18181a') + '">' + v + '</i>'; }).join('') + '</div>';
    $('fig-wx').innerHTML = '<div class="wxrow">' + ['clear', 'partly', 'cloudy', 'drizzle', 'rain', 'snow', 'fog', 'storm'].map(n => ICONS.svg(n, 22)).join('') + '</div>';
  })();
})();
