'use strict';
/* life.js — rain, drizzle, snow and lightning over the scene, plus a crowd helper cities use for walkers. */
var LIFE = (function () {
  const { W, H, N, clamp, lerp, hash, rgb } = PX;
  const { V } = WX;
  const drops = [], flakes = [], splashes = [];
  const L = { flash: 0, boltIn: 5, bolt: null, boltAge: 0 };

  const rnd = Math.random;
  function newDrop(anywhere) {
    return { x: rnd() * (W + 80) - 40, y: anywhere ? rnd() * H : -rnd() * 60, ty: H * (.18 + rnd() * .85), v: 260 + rnd() * 120, len: 4 + rnd() * 4, fine: rnd() < .5 };
  }
  function newFlake(anywhere) {
    return { x: rnd() * (W + 60) - 30, y: anywhere ? rnd() * H : -rnd() * 40, ty: H * (.15 + rnd() * .9), v: 14 + rnd() * 16, ph: rnd() * 6.28, big: rnd() < .16, life: 0 };
  }
  function blend(out, ix, iy, c, a) {
    if (ix < 0 || iy < 0 || ix >= W || iy >= H) return;
    const i = iy * W + ix, o = out[i];
    if (!(o >>> 24)) { out[i] = ((Math.round(a * 200) & 255) << 24 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; return; }
    out[i] = rgb(lerp(o & 255, c[0], a), lerp(o >> 8 & 255, c[1], a), lerp(o >> 16 & 255, c[2], a));
  }
  function precip(out, t, dt) {
    dt = Math.min(dt, .1);
    const rainAmt = clamp(V.rain + V.storm * .3, 0, 1.3), drizzle = V.drizzle, snow = V.snow;
    const wantDrops = Math.round(rainAmt * 260 + drizzle * 200);
    while (drops.length < wantDrops) drops.push(newDrop(true));
    if (drops.length > wantDrops) drops.length = wantDrops;
    const night = V.night, rc = night > .5 ? [150, 164, 200] : [214, 222, 236];
    const slant = V.windX * clamp(V.wind / 10, 0, 1) * .45;
    for (let n = 0; n < drops.length; n++) {
      const d = drops[n], fine = d.fine && drizzle > rainAmt;
      d.y += d.v * dt * (fine ? .55 : 1); d.x += d.v * dt * slant;
      if (d.y >= d.ty) {
        const ix = Math.round(d.x), iy = Math.round(d.ty);
        if (!fine && ix >= 0 && ix < W && iy >= 0 && iy < H && out[iy * W + ix] >>> 24 === 255 && splashes.length < 90) splashes.push({ x: ix, y: iy, age: 0 });
        drops[n] = newDrop(false); continue;
      }
      const len = fine ? 2 : d.len;
      for (let k = 0; k < len; k++) blend(out, Math.round(d.x - slant * k), Math.round(d.y - k), rc, (fine ? .35 : .55) * (1 - k / len * .5));
    }
    for (let n = splashes.length - 1; n >= 0; n--) {
      const s = splashes[n];
      s.age += dt;
      if (s.age > .14) { splashes.splice(n, 1); continue; }
      const a = .6 * (1 - s.age / .14);
      blend(out, s.x - 1, s.y - 1, rc, a); blend(out, s.x + 1, s.y - 1, rc, a); blend(out, s.x, s.y, rc, a * .6);
    }
    const wantFlakes = Math.round(snow * 300);
    while (flakes.length < wantFlakes) flakes.push(newFlake(true));
    if (flakes.length > wantFlakes) flakes.length = wantFlakes;
    const sc = night > .5 ? [200, 208, 232] : [252, 252, 255];
    for (let n = 0; n < flakes.length; n++) {
      const f = flakes[n];
      f.y += f.v * dt; f.x += Math.sin(t * 1.3 + f.ph) * 6 * dt + V.windX * clamp(V.wind / 8, 0, 1.5) * 10 * dt;
      if (f.y >= f.ty) { f.life += dt; if (f.life > .6) flakes[n] = newFlake(false); }
      const ix = Math.round(f.x), iy = Math.round(Math.min(f.y, f.ty));
      const a = f.y >= f.ty ? .8 * (1 - f.life / .6) : .9;
      blend(out, ix, iy, sc, a);
      if (f.big) { blend(out, ix + 1, iy, sc, a * .8); blend(out, ix, iy + 1, sc, a * .7); blend(out, ix + 1, iy + 1, sc, a * .5); }
    }
    // lightning
    if (V.storm > .5) {
      L.boltIn -= dt;
      if (L.boltIn <= 0) { L.flash = 1; L.boltIn = 3 + rnd() * 6; L.bolt = { x: .15 + rnd() * .7, seed: rnd() * 1000 }; L.boltAge = 0; }
    }
    L.flash = Math.max(0, L.flash - dt * 3.2);
    if (L.bolt) { L.boltAge += dt; if (L.boltAge > .35) L.bolt = null; }
  }

  /* ---------- crowds ---------- */
  // walkers spread along one or more paths; each has its own pace, palette and direction
  function crowd(paths, count, o = {}) {
    const people = [];
    for (let k = 0; k < count; k++) {
      const p = paths[(hash(k, 11) * paths.length) | 0];
      people.push({ p, off: hash(k, 1) * p.total, pace: (o.pace || .55) * (.7 + hash(k, 3) * .6), dir: hash(k, 5) > .5 ? 1 : -1, lane: (hash(k, 2) - .5) * (o.lane || .6), pal: KIT.palette(k + (o.seed || 0), o.pal ? o.pal(k) : {}), k });
    }
    return {
      people,
      draw(t, z0 = 0) {
        const rainy = V.rain + V.drizzle > .25 || V.storm > .5;
        const fr = Math.floor(t * 6);
        for (const w of people) {
          const dist = w.off + t * w.pace * w.dir;
          const q = w.p.closed ? w.p.at(dist) : w.p.pingpong(Math.abs(dist));
          let dx = q[3] * (w.p.closed ? w.dir : 1), dy = q[4] * (w.p.closed ? w.dir : 1);
          const x = q[0] - dy * w.lane, y = q[1] + dx * w.lane;
          const pal = rainy && !w.pal.umbrella ? { ...w.pal, umbrella: KIT.COATS[(w.k * 3) % KIT.COATS.length] } : w.pal;
          KIT.person(x, y, (q[2] || 0) + z0, pal, fr + w.k, KIT.screenDir(dx, dy), { rain: rainy });
        }
      },
    };
  }

  return { precip, crowd, get flash() { return L.flash; }, L };
})();
