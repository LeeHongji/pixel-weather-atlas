'use strict';
/* render.js — bake the static city once, then every frame: sway, actors, grade for the weather,
   water that mirrors what stands over it, precipitation, and the sky behind the title. */
var RENDER = (function () {
  const { W, H, N, KZ, EMPTY, F, K, cam, pix, zb, wx, wy, wz, face, kind, emit, tag, clamp, lerp, hash, noise, rgb, ramp, bay } = PX;
  const { V } = WX;

  // the baked city
  const bPix = new Uint32Array(N), bZ = new Float32Array(N), bKind = new Uint8Array(N), bEmit = new Uint16Array(N), bFace = new Uint8Array(N), bTag = new Uint8Array(N);
  const shade = new Uint8Array(N);    // 1 = in cast shadow
  const pool = new Float32Array(N);   // lamplight reaching this pixel
  const poolC = new Uint16Array(N);   // which light
  const refl = new Int32Array(N);     // for water: the pixel that is mirrored here, or -1
  const puddle = new Float32Array(N); // where rain collects on flat ground
  const out = new Uint32Array(N);
  let city = null, look = null, shadowLen = 1;

  /* ---------- bake ---------- */
  function bake(c, lk) {
    city = c; look = lk;
    PX.clear(); KIT.reset(); KIT.dynShadow.fill(0);
    PX.setBaking(true);
    const camv = c.camera;
    PX.setCamera(camv.S, camv.cx || 0, camv.cy || 0, camv.lift || 0);
    c.build(lk);
    PX.setBaking(false);
    shadowLen = lk.shadowLen || 1;
    castShadows(); occlusion(); edges();
    lightPools(); mirrorMap(); puddles();
    bPix.set(pix); bZ.set(zb); bKind.set(kind); bEmit.set(emit); bFace.set(face); bTag.set(tag);
    emitOverride.fill(0);
  }
  // cast shadows: march each upward-facing pixel toward the sun through the heightfield
  function castShadows() {
    shade.fill(0);
    const SX = .95 * shadowLen, SY = -.5 * shadowLen, hl = Math.hypot(SX, SY), stepH = .2, dz = stepH / hl;
    const ux = -SX / hl, uy = -SY / hl, top = PX.hfMax + .5;
    for (let i = 0; i < N; i++) {
      if (zb[i] === EMPTY) continue;
      const f = face[i];
      if (f !== F.UP && f !== F.GROUND) continue;
      if (kind[i] === K.GLASS) continue;
      let x = wx[i] + ux * .35, y = wy[i] + uy * .35, z = wz[i] + .35 / hl;
      for (let s = 0; s < 400 && z < top; s++) {
        if (PX.hfAt(x, y) > z + .14) { shade[i] = 1; break; }
        x += ux * stepH; y += uy * stepH; z += dz;
      }
    }
    // soften the boundary into a dithered fringe so shadows read painted, not cut
    for (let iy = 1; iy < H - 1; iy++) for (let ix = 1; ix < W - 1; ix++) {
      const i = iy * W + ix;
      if (shade[i] !== 1) continue;
      const n = (shade[i - 1] === 1) + (shade[i + 1] === 1) + (shade[i - W] === 1) + (shade[i + W] === 1);
      if (n < 3 && bay(ix, iy) > .25) shade[i] = 2;
    }
    for (let i = 0; i < N; i++) {
      if (shade[i] === 1) tint(i, .56, .54, .74);
      else if (shade[i] === 2) tint(i, .74, .72, .86);
    }
  }
  function tint(i, r, g, b) {
    const c = pix[i];
    pix[i] = rgb((c & 255) * r, (c >> 8 & 255) * g, (c >> 16 & 255) * b);
  }
  // ground darkens where walls rise next to it
  function occlusion() {
    const offs = [];
    for (const r of [.45, .9]) for (let k = 0; k < 8; k++) offs.push([Math.cos(k * Math.PI / 4) * r, Math.sin(k * Math.PI / 4) * r]);
    for (let iy = 0; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
      const i = iy * W + ix;
      if (zb[i] === EMPTY || (face[i] !== F.GROUND && face[i] !== F.UP) || kind[i] === K.GLASS) continue;
      let hits = 0;
      for (const [ox, oy] of offs) if (PX.hfAt(wx[i] + ox, wy[i] + oy) > wz[i] + .5) hits++;
      if (!hits) continue;
      if (hits >= 7) tint(i, .7, .68, .82);
      else if (hits / 9 > bay(ix, iy) + .5) tint(i, .82, .8, .9);
    }
  }
  // pixel-art edges: a darker silhouette against the sky, and a warm rim where a form overlaps something far behind it
  function edges() {
    const src = pix.slice();
    for (let iy = 1; iy < H - 1; iy++) for (let ix = 1; ix < W - 1; ix++) {
      const i = iy * W + ix, d = zb[i];
      if (d === EMPTY) continue;
      const up = zb[i - W], dn = zb[i + W], lf = zb[i - 1], rt = zb[i + 1];
      const c = src[i];
      if (up === EMPTY || dn === EMPTY || lf === EMPTY || rt === EMPTY) {
        pix[i] = rgb((c & 255) * .66, (c >> 8 & 255) * .64, (c >> 16 & 255) * .78);
      } else if ((d - up > 1.1 || d - lf > 1.1) && kind[i] !== K.WATER) {
        pix[i] = rgb(lerp(c & 255, 255, .22), lerp(c >> 8 & 255, 236, .22), lerp(c >> 16 & 255, 196, .16));
      } else if ((rt - d > 1.1 || dn - d > 1.6) && kind[i] !== K.WATER) {
        pix[i] = rgb((c & 255) * .8, (c >> 8 & 255) * .78, (c >> 16 & 255) * .88);
      }
    }
  }
  function lightPools() {
    pool.fill(0); poolC.fill(0);
    const L = KIT.lights;
    if (!L.length) return;
    for (let i = 0; i < N; i++) {
      if (zb[i] === EMPTY) continue;
      const up = face[i] === F.UP || face[i] === F.GROUND;
      for (let k = 0; k < L.length; k++) {
        const l = L[k];
        if (up && wz[i] > l.z + .05) continue; // a lamp lights what is below it, never the eave above
        const dx = wx[i] - l.x, dy = wy[i] - l.y, dz = (wz[i] - l.z) * (up ? .35 : 1);
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d >= l.r) continue;
        const v = (1 - d / l.r) ** 1.6 * l.strength * (up ? 1 : .55);
        if (v > pool[i]) { pool[i] = v; poolC[i] = k; }
      }
    }
  }
  // for every water pixel, find what stands above it on screen at twice its height: that is its reflection
  function mirrorMap() {
    refl.fill(-1);
    const S = cam.S;
    for (let iy = 1; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
      const i = iy * W + ix;
      if (kind[i] !== K.WATER) continue;
      const w0 = wz[i];
      for (let k = 2; k < iy; k++) {
        const j = (iy - k) * W + ix;
        if (zb[j] === EMPTY) break;
        if (kind[j] === K.WATER) continue;
        const hz = wz[j] - w0;
        if (hz <= 0) continue;
        if (Math.abs(k - 2 * hz * KZ * S) < 1.2 + k * .03) { refl[i] = j; break; }
      }
    }
  }
  function puddles() {
    for (let i = 0; i < N; i++) {
      puddle[i] = face[i] === F.GROUND && (kind[i] === K.GROUND || kind[i] === K.ROAD) ? noise(wx[i] * .9 + 3, wy[i] * 1.3) : 0;
    }
  }

  /* ---------- per frame ---------- */
  const lampEmit = new Float32Array(16384); // brightness of each emitter this frame
  const emitOverride = new Int8Array(16384); // a visitor switched this light: +1 on, -1 off
  function emitterLevels(t) {
    const em = PX.emitters, hour = Math.floor(WX.clockMinutes() / 60);
    for (let e = 1; e < em.length && e < lampEmit.length; e++) {
      const m = em[e];
      let on = 0;
      if (m.mode === 'window') on = V.night > .55 && hash(e * 7, hour) < (m.p ?? .62) ? 1 : (V.lamps > .6 && V.night < .55 && hash(e, 3) < .18 ? .7 : 0);
      else if (m.mode === 'lamp') on = V.lamps;
      else if (m.mode === 'always') on = Math.max(.35, V.lamps);
      else if (m.mode === 'neon') on = Math.max(V.lamps, .15);
      else if (m.mode === 'flicker') on = Math.max(V.lamps, .15) * (hash(e, Math.floor(t * 6)) < .08 ? .2 : 1);
      else if (m.mode === 'day') on = 1;
      lampEmit[e] = emitOverride[e] > 0 ? 1 : emitOverride[e] < 0 ? 0 : on;
    }
  }
  function frame(t, dt, skyCols) {
    pix.set(bPix); zb.set(bZ); kind.set(bKind); emit.set(bEmit); face.set(bFace); tag.set(bTag);
    KIT.dynShadow.fill(0);
    sway(t);
    if (city.life) city.life(t, dt, look);
    emitterLevels(t);
    grade(t, skyCols);
    water(t, skyCols);
    weather(t, dt);
    if (city.overlay) city.overlay(t, out, look);
    if (window.INTERACT) INTERACT.overlay(out, t, dt);
  }
  // tree crowns: stepped at 8 fps so the motion reads hand-animated
  function sway(t) {
    const ts = Math.floor(t * 8) / 8, w = clamp(V.wind / 8, .15, 1.4);
    for (const leaf of KIT.leaves) {
      const reach = clamp((leaf.z - 1.5) / 3, .25, 1);
      const sx = (Math.sin(ts * 1.1 + leaf.x * .6 + leaf.z * .5) + .5 * Math.sin(ts * 2.6 + leaf.k * 1.7)) * reach * w;
      const ox = Math.round(sx * .9 + V.windX * w * .6), oy = Math.round(Math.sin(ts * 1.4 + leaf.y + leaf.k) * reach * w * .4);
      const p = leaf.pix, off = oy * W + ox;
      for (let n = 0; n < p.length; n += 5) {
        const i0 = p[n], i = i0 + off;
        if (i < 0 || i >= N) continue;
        const ix = i0 % W + ox;
        if (ix < 0 || ix >= W) continue;
        if (p[n + 1] <= zb[i]) continue;
        zb[i] = p[n + 1]; pix[i] = p[n + 2]; kind[i] = K.LEAF; face[i] = p[n + 3]; emit[i] = 0; tag[i] = p[n + 4]; // crown tops keep F.UP, so snow can settle on them
      }
    }
  }

  /* ---------- grade: the weather and the hour, applied to every pixel ---------- */
  const SNOW = ramp([238, 242, 250]);
  function grade(t, sky) {
    const night = V.night, golden = V.golden, cloud = V.cloud, fog = V.fog, storm = V.storm, wet = V.wet, cover = V.cover, haze = V.haze;
    const desat = cloud * .28 + storm * .2 + fog * .25, dim = 1 - cloud * .12 - storm * .25 - V.rain * .08;
    const lamps = V.lamps, fogC = sky.fog, hazeC = city.hazeColor || [226, 196, 150];
    const L = KIT.lights, em = PX.emitters, ds = KIT.dynShadow;
    const top = sky.top, low = sky.low;
    const nearD = city.camera.near ?? 12, farD = city.camera.far ?? -14;
    const flash = LIFE.flash;
    for (let iy = 0; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
      const i = iy * W + ix, d = zb[i];
      if (d === EMPTY) { out[i] = 0; continue; }
      const c = pix[i], k = kind[i], f = face[i], b4 = bay(ix, iy);
      let r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255;
      const still = d === bZ[i];
      // emitters glow by themselves instead of being graded
      const e = emit[i];
      if (e && lampEmit[e] > .02) {
        const m = em[e], on = lampEmit[e];
        if (on > .5 || (m.mode !== 'window')) {
          const lc = m.color, v = .78 + hash(e, 9) * .22 + ((iy % 3) === 0 ? .06 : 0);
          const nr = lc[0] * v, ng = lc[1] * v, nb = lc[2] * v;
          const mixk = clamp(on * (.55 + night * .45), 0, 1);
          // by day a lit window is only a little brighter than glass
          r = lerp(r, nr, mixk); g = lerp(g, ng, mixk); b = lerp(b, nb, mixk);
          if (night > .3 || mixk > .6) { out[i] = rgb(r, g, b); continue; }
        }
      }
      if (k === K.GLASS) { // glass mirrors the sky
        const s = iy < H / 2 ? top : low;
        r = lerp(r, s[0], .28 * (1 - night)); g = lerp(g, s[1], .28 * (1 - night)); b = lerp(b, s[2], .28 * (1 - night));
      }
      // snow settles on anything that faces the sky
      if (cover > 0 && (f === F.UP || f === F.GROUND || k === K.ROOF) && k !== K.WATER && k !== K.GLASS && k !== K.SNOWLESS && k !== K.ACTOR) {
        const n = noise(ix * .15, iy * .3) * .7 + b4 * .45 + .25;
        if (n < cover * 1.05 + (still ? 0 : -.2)) {
          const lum = (r + g + b) / 765, s = SNOW[clamp(Math.floor(lum * 3.4 + 1.5 + b4 * .6), 1, 4)];
          r = s & 255; g = s >> 8 & 255; b = s >> 16 & 255;
        }
      } else if (wet > 0 && f === F.GROUND && k !== K.WATER && k !== K.GRASS) {
        const damp = 1 - wet * .28;
        r *= damp; g *= damp; b *= damp * 1.03;
        if (puddle[i] > 1 - wet * .42) {
          const s = iy < H * .4 ? top : low;
          r = lerp(r, s[0] * .8, .7); g = lerp(g, s[1] * .8, .7); b = lerp(b, s[2] * .85, .7);
        }
      } else if (wet > 0 && (f === F.UP)) { r *= 1 - wet * .12; g *= 1 - wet * .12; b *= 1 - wet * .08; }
      if (ds[i]) { r *= .62; g *= .6; b *= .78; }
      // overcast drains colour, the low sun warms it, night pulls it to blue
      if (desat > 0) { const l = (r + g + b) / 3; r = lerp(r, l, desat); g = lerp(g, l, desat); b = lerp(b, l * 1.04, desat); }
      r *= dim; g *= dim; b *= dim;
      if (golden > 0) { r = lerp(r, r * 1.1 + 16, golden); g = lerp(g, g * .94 + 4, golden); b = lerp(b, b * .72, golden); }
      if (night > 0) { r = lerp(r, r * .28 + 10, night); g = lerp(g, g * .32 + 13, night); b = lerp(b, b * .5 + 32, night); }
      // lamplight in stepped bands
      if (lamps > 0 && pool[i] > 0) {
        const l = L[poolC[i]].color, band = Math.floor(pool[i] * 4 + b4 * .9) / 4 * lamps;
        r += band * l[0] * .62; g += band * l[1] * .58; b += band * l[2] * .5;
      }
      if (flash > 0) { r = lerp(r, 230, flash * .5); g = lerp(g, 232, flash * .5); b = lerp(b, 255, flash * .5); }
      // depth haze: far things fade toward the fog or dust colour
      const far = clamp((nearD - d) / (nearD - farD), 0, 1);
      if (fog > 0) {
        const fk = fog * clamp(.22 + far * .7 + (noise(ix * .025 + t * .06, iy * .05) - .5) * .4, 0, .93);
        r = lerp(r, fogC[0], fk); g = lerp(g, fogC[1], fk); b = lerp(b, fogC[2], fk);
      }
      if (haze > 0) {
        const hk = haze * clamp(.08 + far * .55, 0, .7);
        r = lerp(r, hazeC[0], hk); g = lerp(g, hazeC[1], hk); b = lerp(b, hazeC[2], hk);
      }
      out[i] = rgb(r, g, b);
    }
  }
  // water: its baked colour, rippled reflections of whatever stands over it, and glints
  function water(t, sky) {
    const ts = Math.floor(t * 10) / 10, night = V.night, calm = 1 - clamp(V.wind / 12, 0, .8) - V.rain * .3;
    const glint = (1 - night) * (1 - V.cloud * .8) * (1 - V.fog);
    for (let iy = 0; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
      const i = iy * W + ix;
      if (kind[i] !== K.WATER || zb[i] !== bZ[i]) continue;
      const c = out[i];
      let r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255;
      const wob = Math.round(Math.sin(ts * 2.2 + iy * .9 + Math.sin(ix * .05) * 2) * (1.4 - calm));
      const src = refl[i];
      let rk = .5 * calm + .12;
      if (src >= 0) {
        let j = src + wob;
        const sc = out[j] || out[src];
        if (sc) {
          // break the reflection into bands so it reads as water
          const band = ((iy + Math.floor(ts * 3)) % 3 === 0) ? .55 : 1;
          r = lerp(r, (sc & 255) * .86, rk * band); g = lerp(g, (sc >> 8 & 255) * .86, rk * band); b = lerp(b, (sc >> 16 & 255) * .9, rk * band);
        }
      } else {
        const s = sky.low;
        r = lerp(r, s[0], .22); g = lerp(g, s[1], .22); b = lerp(b, s[2], .22);
      }
      // short ripple dashes drift across; a rare sun glint on top
      const dash = noise(ix * .16 - ts * .45, iy * .85 + ts * .15);
      if (dash > .74 && (iy & 1)) { const k = .18 + glint * .22; r = lerp(r, 236, k); g = lerp(g, 246, k); b = lerp(b, 244, k); }
      else if (dash < .2 && !(iy & 1)) { r *= .88; g *= .9; b *= .94; }
      if (glint > .2 && hash(ix * 3 + iy * 7, Math.floor(ts * 5)) < .004 * glint) { r = 255; g = 252; b = 236; }
      out[i] = rgb(r, g, b);
    }
  }

  /* ---------- precipitation over the scene ---------- */
  function weather(t, dt) { LIFE.precip(out, t, dt); }

  return { bake, frame, out, bPix, bZ, bTag, refl, shade, pool, emitOverride, lampEmit, get city() { return city; } };
})();
