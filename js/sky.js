'use strict';
/* sky.js — the poster's colours and the pixel sky behind the city name: sun or moon on its arc,
   stars, drifting clouds, gulls, far rain, lightning. */
var SKY = (function () {
  const { clamp, lerp, hash, noise, rgb, BAYER } = PX;
  const { V } = WX;
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

  // WCAG luminance, used to choose light or dark ink for each poster
  const lin = v => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  const lum = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const LIGHT = [248, 245, 236], DARK = [20, 22, 30];
  function colors(city) {
    let top = [92, 156, 212], low = [156, 198, 228];
    top = mix(top, [146, 156, 172], V.cloud * .85); low = mix(low, [182, 188, 198], V.cloud * .85);
    const wetk = clamp(V.rain * .55 + V.drizzle * .35 + V.storm * .6, 0, 1);
    top = mix(top, [92, 102, 122], wetk); low = mix(low, [124, 132, 148], wetk);
    top = mix(top, [168, 178, 196], V.snow * .55); low = mix(low, [208, 212, 222], V.snow * .55);
    top = mix(top, [104, 112, 186], V.golden * .62); low = mix(low, [248, 172, 128], V.golden * .85);
    if (city.skyTint) { const k = .16 * (1 - V.night * .6); top = mix(top, city.skyTint, k); low = mix(low, city.skyTint, k * 1.2); }
    top = mix(top, [12, 18, 44], V.night); low = mix(low, [36, 44, 86], V.night);
    if (city.nightTint) { top = mix(top, city.nightTint, V.night * .25); low = mix(low, city.nightTint, V.night * .3); }
    const fog = mix([212, 214, 216], [56, 62, 88], V.night);
    top = mix(top, fog, V.fog * .8); low = mix(low, fog, V.fog * .92);
    if (V.haze > 0 && city.hazeColor) { top = mix(top, city.hazeColor, V.haze * .3); low = mix(low, city.hazeColor, V.haze * .5); }
    // white type wherever the sky allows it: deepen a pale sky (keeping its hue) until white reads,
    // but leave fog and snow pale and let them take dark type instead
    for (let k = 0; k < 9 && contrast(LIGHT, mix(top, low, .5)) < 2.9; k++) {
      top = mix(top, [top[0] * .6, top[1] * .68, top[2] * .82], .14);
      low = mix(low, [low[0] * .6, low[1] * .68, low[2] * .82], .14);
    }
    return { top, low, fog };
  }
  function inks(sky) {
    const mid = mix(sky.top, sky.low, .5);
    const light = contrast(LIGHT, mid) >= 2.6;
    const ink = light ? LIGHT : DARK;
    return { ink, muted: mix(ink, mid, .3), rule: mix(ink, mid, .5), big: light ? [255, 255, 255] : mix(mid, [16, 22, 40], .78), light };
  }

  /* ---------- the pixel sky canvas ---------- */
  let cv = null, ctx = null, img = null, buf = null, SW = 0, SH = 0;
  const clouds = [], birds = [], streaks = [];
  function setup(canvas, w, h, seed) {
    cv = canvas; SW = Math.max(8, w | 0); SH = Math.max(8, h | 0);
    cv.width = SW; cv.height = SH;
    ctx = cv.getContext('2d');
    img = ctx.createImageData(SW, SH); buf = new Uint32Array(img.data.buffer);
    clouds.length = 0;
    for (let k = 0; k < 16; k++) {
      const puffs = [], n = 3 + (hash(k, seed) * 3 | 0), s = .6 + hash(k, 2) * .9;
      for (let p = 0; p < n; p++) puffs.push([(p - (n - 1) / 2) * (7 + hash(k, p + 3) * 5) * s, (hash(p, k + 9) - .5) * 4 * s - (p > 0 && p < n - 1 ? 3 * s : 0), (6 + hash(k, p + 11) * 6) * s]);
      clouds.push({ x: hash(k, seed + 61) * (SW + 120) - 60, y: SH * (.06 + hash(k, 62) ** 1.3 * .5), speed: .5 + hash(k, 64) * .9, rank: hash(k, 65), puffs, w: 40 * s });
    }
    birds.length = 0;
    for (let k = 0; k < 5; k++) birds.push({ x: hash(k, 71) * SW, y: SH * (.2 + hash(k, 72) * .25), v: 3 + hash(k, 73) * 3, ph: hash(k, 74) * 6 });
  }
  const put = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < SW && y < SH) buf[y * SW + x] = c; };
  const putA = (x, y, c, a) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < SW && y < SH) buf[y * SW + x] = ((Math.round(a * 255) & 255) << 24 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; };
  const bayer = (x, y) => BAYER[(y & 3) << 2 | (x & 3)];

  function moonPhase() {
    const age = ((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588;
    return age / 29.530588;
  }
  function body(cx, cy, r, color, halo, phase) {
    for (let y = -r - 4; y <= r + 4; y++) for (let x = -r - 4; x <= r + 4; x++) {
      const d = Math.hypot(x, y);
      if (d <= r) {
        let lit = true;
        if (phase != null) {
          const yn = y / r, xn = x / r, s = Math.sqrt(Math.max(0, 1 - yn * yn));
          lit = phase < .5 ? xn > Math.cos(phase * 2 * Math.PI) * s : xn < Math.cos((phase - .5) * 2 * Math.PI) * s;
        }
        const c = lit ? (x + y < -r * .6 ? color[0] : x + y > r * .7 ? color[2] : color[1]) : color[3];
        if (lit || phase != null) put(cx + x, cy + y, c);
      } else if (halo && d <= r + 4) {
        const k = 1 - (d - r) / 4;
        if (k * .9 > bayer(cx + x, cy + y) + .5) put(cx + x, cy + y, halo);
      }
    }
  }
  function cloudColors() {
    let lit = [250, 250, 252], mid = [226, 230, 238], dark = [186, 194, 212];
    const grey = clamp(V.cloud * .6 + V.rain * .5 + V.storm * .7, 0, 1);
    lit = mix(lit, [208, 212, 220], grey); mid = mix(mid, [176, 182, 194], grey); dark = mix(dark, [132, 140, 158], grey);
    lit = mix(lit, [255, 222, 190], V.golden * .8); mid = mix(mid, [244, 176, 156], V.golden * .8); dark = mix(dark, [168, 126, 152], V.golden * .8);
    lit = mix(lit, [92, 100, 132], V.night); mid = mix(mid, [66, 74, 104], V.night); dark = mix(dark, [46, 52, 82], V.night);
    return [rgb(...lit), rgb(...mid), rgb(...dark)];
  }
  function drawCloud(c, cols) {
    const x0 = Math.floor(c.x - c.w * 1.3), x1 = Math.ceil(c.x + c.w * 1.3), y0 = Math.floor(c.y - 22), y1 = Math.ceil(c.y + 12);
    for (let y = Math.max(0, y0); y <= Math.min(SH - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(SW - 1, x1); x++) {
      let f = -1, cy = 0;
      for (const p of c.puffs) {
        const dx = x - (c.x + p[0]), dy = (y - (c.y + p[1])) * 1.35, v = 1 - Math.hypot(dx, dy) / p[2];
        if (v > f) { f = v; cy = dy / p[2]; }
      }
      if (y > c.y + 4) f -= (y - c.y - 4) * .2; // flat bottoms
      if (f + bayer(x, y) * .3 <= 0) continue;
      const t = cy + (y - c.y) / 20;
      put(x, y, t < -.35 ? cols[0] : t < .25 ? cols[1] : cols[2]);
    }
  }
  function draw(t, dt, sun, city, box) {
    if (!ctx) return;
    buf.fill(0);
    const night = V.night;
    // stars
    if (night > .2) {
      const n = (SW * SH / 1000) | 0, dim = rgb(...mix([150, 160, 200], [220, 226, 255], .4));
      for (let k = 0; k < n; k++) {
        const x = hash(k, 1) * SW, y = hash(k, 2) * SH * .75;
        const tw = hash(k, Math.floor(t * 2 + hash(k, 3) * 7));
        if (tw < .15 || hash(k, 4) > night * (1 - V.cloud) ** 2 * (1 - V.fog)) continue;
        put(x, y, hash(k, 6) < .6 ? dim : hash(k, 5) > .85 ? rgb(255, 236, 200) : rgb(226, 232, 255));
      }
    }
    // the sun or moon follows an arc across the poster's upper sky
    const { m, rise, set } = sun;
    const visible = 1 - clamp(V.cloud * .8 + V.fog * .9 + V.rain * .5 + V.drizzle * .5 + V.snow * .5, 0, 1);
    if (visible > .15) {
      const bx = box || { x0: .12, x1: .88, y0: .5, y1: .2 };
      if (night < .6) {
        const f = clamp((m - rise) / (set - rise), -.05, 1.05);
        const x = SW * lerp(bx.x0, bx.x1, f), y = SH * lerp(bx.y0, bx.y1, Math.sin(clamp(f, 0, 1) * Math.PI));
        const warm = V.golden;
        const c0 = rgb(...mix([255, 252, 236], [255, 214, 150], warm)), c1 = rgb(...mix([255, 240, 200], [252, 176, 108], warm)), c2 = rgb(...mix([246, 220, 170], [236, 140, 92], warm));
        body(Math.round(x), Math.round(y), 5, [c0, c1, c2], rgb(...mix([255, 248, 220], [255, 196, 140], warm)));
      } else {
        const nightLen = 1440 - (set - rise);
        const f = clamp((((m - set) + 1440) % 1440) / nightLen, 0, 1);
        const x = SW * lerp(bx.x0, bx.x1, f), y = SH * lerp(bx.y0, bx.y1, Math.sin(f * Math.PI));
        body(Math.round(x), Math.round(y), 4, [rgb(250, 248, 236), rgb(232, 230, 216), rgb(204, 204, 196), rgb(70, 76, 108)], rgb(120, 126, 160), moonPhase());
      }
    }
    // clouds drift with the wind; how many show follows the cloud cover
    const cols = cloudColors(), cover = V.cloud;
    for (const c of clouds) {
      c.x += c.speed * dt * (1 + V.wind * .5) * (V.windX >= 0 ? 1 : -1);
      if (c.x > SW + 70) c.x = -70; if (c.x < -70) c.x = SW + 70;
      const shown = (cover < .8 ? cover * 1.05 : Math.max(0, .84 - (cover - .8) * 4.3)) * (1 - V.fog * .85) + .04 * (1 - V.fog) * (cover < .8 ? 1 : 0);
      if (c.rank < shown * clamp(1 - V.fog * 1.15, 0, 1)) drawCloud(c, cols);
    }
    // gulls
    if (city.birds && night < .4 && V.rain + V.storm + V.snow < .3) {
      const bc = rgb(...mix([60, 64, 76], [240, 240, 236], city.birds === 'white' ? 1 : 0));
      for (const b of birds) {
        b.x += b.v * dt; if (b.x > SW + 6) b.x = -6;
        const flap = Math.floor(t * 4 + b.ph) % 2, y = Math.round(b.y + Math.sin(t * .7 + b.ph) * 2), x = Math.round(b.x);
        put(x, y, bc); put(x - 1, y - flap, bc); put(x + 1, y - flap, bc); put(x - 2, y - 1 + flap, bc); put(x + 2, y - 1 + flap, bc);
      }
    }
    // far rain and snow behind the city name
    const far = Math.round((V.rain + V.storm * .3) * 70 + V.drizzle * 40 + V.snow * 90);
    while (streaks.length < far) streaks.push({ x: Math.random() * SW, y: Math.random() * SH, v: .6 + Math.random() * .4 });
    if (streaks.length > far) streaks.length = far;
    const snowy = V.snow > V.rain + V.drizzle, sc = night > .5 ? [150, 160, 200] : [236, 240, 248];
    for (const s of streaks) {
      s.y += (snowy ? 10 : 160) * s.v * dt; s.x += (snowy ? Math.sin(t + s.v * 9) * 3 : V.windX * 30) * dt;
      if (s.y > SH) { s.y = -4; s.x = Math.random() * SW; }
      if (snowy) putA(s.x, s.y, sc, .55);
      else for (let k = 0; k < 3; k++) putA(s.x - V.windX * k * .3, s.y - k, sc, .28);
    }
    // lightning
    const L = LIFE.L;
    if (L.bolt) {
      let x = SW * L.bolt.x, y = 0;
      const c = rgb(246, 244, 255), seed = L.bolt.seed;
      for (let k = 0; y < SH * .55; k++) {
        const nx = x + (hash(k, seed) - .5) * 8, ny = y + 3 + hash(k, seed + 1) * 4;
        const n = Math.max(Math.abs(nx - x), ny - y) | 0;
        for (let q = 0; q <= n; q++) put(lerp(x, nx, q / n), lerp(y, ny, q / n), c);
        x = nx; y = ny;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  return { colors, inks, setup, draw, mix, contrast };
})();
