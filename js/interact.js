'use strict';
/* interact.js — the scene answers the pointer. Hover a landmark and it is outlined and named; click it
   for its card; click water and it rings; click a window and its light switches; click the ground and the
   birds there take off; drag across the picture and the sun (or the moon) moves with you. */
var INTERACT = (function () {
  const { W, H, N, K, EMPTY, rgb, lerp, clamp, hash } = PX;

  const S = {
    hover: 0, ext: 0, selected: 0,   // landmark tags: under the pointer, pointed at from outside (the atlas), clicked
    hoverEmit: 0, cursor: 'default',
    ripples: [], birds: [], sparks: [],
    dragging: false, scrubbing: false,
  };
  const on = { hover: null, select: null, scrub: null, scrubEnd: null, poke: null };

  /* ---------- picking ---------- */
  // the pixel under the pointer; for landmarks a small search so thin things (masts, spires) are easy to hit
  function pick(ix, iy) {
    if (ix < 0 || iy < 0 || ix >= W || iy >= H) return null;
    const i = iy * W + ix, tag = PX.tag, zb = PX.zb;
    let t = tag[i];
    if (!t) {
      outer: for (let r = 1; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = ix + dx, y = iy + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const j = y * W + x;
        if (tag[j]) { t = tag[j]; break outer; }
      }
    }
    return { i, ix, iy, tag: t, kind: PX.kind[i], emit: PX.emit[i], empty: zb[i] === EMPTY, ownTag: tag[i] };
  }
  const lightSwitchable = e => { if (!e) return false; const m = PX.emitters[e]; return m && (m.mode === 'window' || m.mode === 'lamp' || m.mode === 'always'); };

  /* ---------- pointer wiring ---------- */
  function attach(canvas, opts = {}) {
    const toPix = ev => {
      const r = canvas.getBoundingClientRect();
      return [Math.floor((ev.clientX - r.left) / r.width * W), Math.floor((ev.clientY - r.top) / r.height * H), r];
    };
    let down = null;
    canvas.addEventListener('pointermove', ev => {
      const [ix, iy, r] = toPix(ev);
      if (down) {
        const dx = ev.clientX - down.x, dy = ev.clientY - down.y;
        if (!S.dragging && Math.hypot(dx, dy) > 6) {
          S.dragging = true;
          S.scrubbing = !(opts.panning && opts.panning());
          if (S.scrubbing) canvas.setPointerCapture(ev.pointerId);
        }
        if (S.dragging && S.scrubbing) {
          // a full sweep across the picture is a whole day
          const m = (((down.m + dx / r.width * 1440) % 1440) + 1440) % 1440;
          WX.S.scrubM = m;
          if (on.scrub) on.scrub(m);
        } else if (S.dragging && opts.pan) opts.pan(ev.movementX, ev.movementY);
        return;
      }
      const p = pick(ix, iy);
      const t = p ? p.tag : 0, e = p && lightSwitchable(p.emit) ? p.emit : 0;
      if (t !== S.hover) { S.hover = t; if (on.hover) on.hover(t, ev); }
      else if (t && on.hover) on.hover(t, ev, true);
      S.hoverEmit = e;
      const c = e ? 'pointer' : t ? 'pointer' : p && !p.empty ? (p.kind === K.WATER ? 'pointer' : 'crosshair') : 'grab';
      if (c !== S.cursor) { canvas.style.cursor = c; S.cursor = c; }
    });
    canvas.addEventListener('pointerleave', () => { if (!down) { S.hover = 0; S.hoverEmit = 0; if (on.hover) on.hover(0); } });
    canvas.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      down = { x: ev.clientX, y: ev.clientY, m: WX.clockMinutes() };
      S.dragging = false;
    });
    const up = ev => {
      if (!down) return;
      const wasDrag = S.dragging;
      down = null; S.dragging = false;
      if (wasDrag) { if (S.scrubbing && on.scrubEnd) on.scrubEnd(WX.S.scrubM); S.scrubbing = false; return; }
      const [ix, iy] = toPix(ev);
      click(ix, iy, ev);
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', () => { down = null; S.dragging = false; S.scrubbing = false; });
  }

  function click(ix, iy, ev) {
    const p = pick(ix, iy);
    if (!p) return;
    // a window or lamp under the exact pixel: switch it
    if (p.emit && lightSwitchable(p.emit)) {
      const e = p.emit, now = RENDER.lampEmit[e] > .5;
      RENDER.emitOverride[e] = now ? -1 : 1;
      spark(ix, iy, 6, now ? [120, 130, 170] : [255, 220, 150]);
      if (on.poke) on.poke('light', p);
      return;
    }
    if (p.tag) { select(p.tag, ix, iy); return; }
    if (p.kind === K.WATER) { ripple(ix, iy); if (on.poke) on.poke('water', p); return; }
    if (!p.empty) { scatter(ix, iy); if (on.poke) on.poke('ground', p); return; }
    if (S.selected) select(0);
  }
  function select(t, ix, iy) {
    S.selected = t;
    if (t && ix != null) burstOutline(t);
    if (on.select) on.select(t);
    const c = RENDER.city;
    if (t && c && c.react) c.react(c.landmarks[t - 1].id, WX);
  }

  /* ---------- effects ---------- */
  function ripple(ix, iy) {
    S.ripples.push({ ix, iy, age: 0 });
    if (S.ripples.length > 6) S.ripples.shift();
  }
  function scatter(ix, iy) {
    const n = 5 + (Math.random() * 4 | 0);
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.2;
      S.birds.push({ x: ix + (Math.random() - .5) * 6, y: iy - Math.random() * 3, vx: Math.cos(a) * (22 + Math.random() * 26), vy: Math.sin(a) * (24 + Math.random() * 18), age: 0, ph: Math.random() * 6, dark: Math.random() < .7 });
    }
    if (S.birds.length > 60) S.birds.splice(0, S.birds.length - 60);
  }
  function spark(ix, iy, n, c) {
    for (let k = 0; k < n; k++) S.sparks.push({ x: ix + (Math.random() - .5) * 8, y: iy + (Math.random() - .5) * 8, age: -Math.random() * .25, life: .45 + Math.random() * .4, c });
  }
  // a ring of sparks rises off the outline of a landmark when it is chosen
  function burstOutline(t) {
    const tag = PX.tag;
    let n = 0;
    for (let i = W; i < N - W; i++) {
      if (tag[i] !== t || tag[i - W] === t) continue;
      if (Math.random() > .08) continue;
      S.sparks.push({ x: i % W, y: (i / W) | 0, age: -Math.random() * .35, life: .5 + Math.random() * .5, c: [255, 236, 180], rise: true });
      if (++n > 90) break;
    }
  }
  function put(out, ix, iy, c, a = 1) {
    if (ix < 0 || iy < 0 || ix >= W || iy >= H) return;
    const i = iy * W + ix, o = out[i];
    if (a >= 1 || !(o >>> 24)) { out[i] = a >= 1 ? rgb(c[0], c[1], c[2]) : ((Math.round(a * 255) & 255) << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; return; }
    out[i] = rgb(lerp(o & 255, c[0], a), lerp(o >> 8 & 255, c[1], a), lerp(o >> 16 & 255, c[2], a));
  }

  const edge = new Uint8Array(N);
  function outline(out, t, style, f) {
    const tag = PX.tag;
    edge.fill(0);
    let any = false;
    for (let i = W + 1; i < N - W - 1; i++) {
      if (tag[i] === t) { any = true; continue; }
      if (tag[i - 1] === t || tag[i + 1] === t || tag[i - W] === t || tag[i + W] === t) edge[i] = 1;
    }
    if (!any) return;
    // the landmark itself brightens a touch; its outline is a warm line, marching when it is selected
    for (let i = 0; i < N; i++) {
      if (tag[i] === t) { const o = out[i]; out[i] = rgb(lerp(o & 255, 255, .1), lerp(o >> 8 & 255, 246, .1), lerp(o >> 16 & 255, 226, .08)); continue; }
      if (!edge[i]) continue;
      const ix = i % W, iy = (i / W) | 0;
      if (style === 'march' && ((ix + iy + f) & 3) > 1) { put(out, ix, iy, [40, 30, 60], .55); continue; }
      put(out, ix, iy, style === 'soft' ? [255, 240, 210] : [255, 248, 228], style === 'soft' ? .65 : 1);
    }
  }
  function overlay(out, t, dt) {
    dt = Math.min(dt || .066, .1);
    const f = Math.floor(t * 8);
    // ripples: two thin ellipses on the water, widening and fading
    for (let n = S.ripples.length - 1; n >= 0; n--) {
      const r = S.ripples[n];
      r.age += dt;
      if (r.age > 1.8) { S.ripples.splice(n, 1); continue; }
      for (const lag of [0, .35, .7]) {
        const a = r.age - lag;
        if (a <= 0) continue;
        const R = a * 22, fade = clamp(1 - a / 1.4, 0, 1) * .7;
        const steps = Math.max(12, R * 6);
        for (let s = 0; s < steps; s++) {
          const th = s / steps * 6.283, x = Math.round(r.ix + Math.cos(th) * R), y = Math.round(r.iy + Math.sin(th) * R * .5);
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          if (PX.kind[y * W + x] !== K.WATER) continue;
          put(out, x, y, [236, 246, 250], fade);
        }
      }
    }
    // birds flap away and leave the picture
    for (let n = S.birds.length - 1; n >= 0; n--) {
      const b = S.birds[n];
      b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 6 * dt; b.vx *= 1 + dt * .3;
      if (b.age > 4 || b.y < -6 || b.x < -6 || b.x > W + 6) { S.birds.splice(n, 1); continue; }
      const x = Math.round(b.x), y = Math.round(b.y), up = (Math.floor(b.age * 10 + b.ph) & 1), c = b.dark ? [52, 52, 64] : [236, 236, 232];
      put(out, x, y, c); put(out, x - 1, y - up, c); put(out, x + 1, y - up, c); put(out, x - 2, y - 1 + up, c); put(out, x + 2, y - 1 + up, c);
    }
    for (let n = S.sparks.length - 1; n >= 0; n--) {
      const s = S.sparks[n];
      s.age += dt;
      if (s.age > s.life) { S.sparks.splice(n, 1); continue; }
      if (s.age < 0) continue;
      if (s.rise) s.y -= dt * 14;
      const k = 1 - s.age / s.life, x = Math.round(s.x), y = Math.round(s.y);
      put(out, x, y, s.c, k);
      if (k > .6) { put(out, x - 1, y, s.c, k * .5); put(out, x + 1, y, s.c, k * .5); put(out, x, y - 1, s.c, k * .5); put(out, x, y + 1, s.c, k * .5); }
    }
    const h = S.hover || S.ext;
    if (S.selected) outline(out, S.selected, 'march', f);
    if (h && h !== S.selected) outline(out, h, S.hover ? 'solid' : 'soft', f);
  }

  function reset() { S.hover = S.ext = S.selected = 0; S.ripples.length = 0; S.birds.length = 0; S.sparks.length = 0; }

  return { S, on, attach, pick, select, ripple, scatter, spark, burstOutline, overlay, reset };
})();
