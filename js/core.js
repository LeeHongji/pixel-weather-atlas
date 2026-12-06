'use strict';
/* core.js — the isometric pixel rasterizer every city is drawn with.
   Surfaces are sampled finer than a pixel and depth-tested into a small buffer. Colour never comes
   from a free RGB value: each material is a 5-step ramp whose shadows drift to violet and whose
   lights drift to warm, chosen per pixel through a 4x4 ordered dither. */
var PX = (function () {
  const W = 384, H = 320, N = W * H;
  const KZ = Math.cos(Math.PI / 6), R2 = Math.SQRT1_2;
  const EMPTY = -1e9;
  const cam = { S: 10, OX: W / 2, OY: H / 2 };

  // what the bake writes: colour, depth, world position, which way the surface faces, material kind, emitter id
  const pix = new Uint32Array(N), zb = new Float32Array(N).fill(EMPTY);
  const wx = new Float32Array(N), wy = new Float32Array(N), wz = new Float32Array(N);
  const face = new Uint8Array(N), kind = new Uint8Array(N), emit = new Uint16Array(N);
  const tag = new Uint8Array(N); // which landmark a pixel belongs to (0 = none), for hover and click
  // face ids
  const F = { NONE: 0, UP: 1, LEFT: 2, RIGHT: 3, ROUND: 4, GROUND: 5 };
  // material kinds; the grade pass treats these differently
  const K = { SOLID: 0, GROUND: 1, GRASS: 2, WATER: 3, GLASS: 4, LEAF: 5, SAND: 6, ROOF: 7, SNOWLESS: 8, ROAD: 9, ACTOR: 10, SAIL: 11 };

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  function hash(x, y) {
    let h = Math.imul((x | 0) ^ 0x27d4eb2d, 0x165667b1) ^ Math.imul((y | 0) + 0x3c6ef372, 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  // smooth value noise for real-valued coordinates
  function hf2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = ease(x - ix), fy = ease(y - iy);
    return lerp(lerp(hf2(ix, iy), hf2(ix + 1, iy), fx), lerp(hf2(ix, iy + 1), hf2(ix + 1, iy + 1), fx), fy);
  }
  const fbm = (x, y) => noise(x, y) * .6 + noise(x * 2.1 + 5, y * 2.1 + 3) * .3 + noise(x * 4.3 + 9, y * 4.3 + 1) * .1;

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
  const bay = (ix, iy) => BAYER[(iy & 3) << 2 | (ix & 3)];
  const c8 = v => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
  const rgb = (r, g, b) => (0xff000000 | c8(b) << 16 | c8(g) << 8 | c8(r)) >>> 0;
  const chR = c => c & 255, chG = c => c >> 8 & 255, chB = c => c >> 16 & 255;

  // hue-shifted ramp: 0 deep shade (violet), 2 shade, 3 base, 4 light (warm)
  const COOL = [38, 34, 84], WARM = [255, 236, 190];
  const ramps = new Map();
  function ramp(c) {
    const key = c[0] << 16 | c[1] << 8 | c[2];
    let r = ramps.get(key);
    if (r) return r;
    const m = (k, t, a) => rgb(lerp(c[0] * k, t[0], a), lerp(c[1] * k, t[1], a), lerp(c[2] * k, t[2], a));
    r = [m(.42, COOL, .36), m(.64, COOL, .19), m(.85, COOL, .06), m(1, WARM, 0), m(1.1, WARM, .24)];
    ramps.set(key, r);
    return r;
  }
  const tone = (rp, L, ix, iy, dith = .7) => rp[clamp(Math.floor(L + bay(ix, iy) * dith), 0, 4)];
  // one lighting model for everything: tops brightest, the +y (screen-left) faces lit, the +x faces in shade
  // flat faces sit mid-step (3.4, 2.35, 1.55) so the dither never checkerboards them; textures add the variation
  const level = (nx, ny, nz) => 1.25 + 2.15 * nz + 1.1 * ny + .3 * nx;

  /* ---------- camera ---------- */
  // aim at world point (cx, cy, cz) with S pixels per unit; lift moves the picture down on the canvas
  function setCamera(S, cx = 0, cy = 0, lift = 0) {
    cam.S = S;
    cam.OX = W / 2 - (cx - cy) * R2 * S;
    cam.OY = H / 2 + lift - (cx + cy) * R2 * .5 * S;
  }
  const P = { sx: 0, sy: 0, d: 0 };
  function project(x, y, z) {
    const u = (x - y) * R2, v = (x + y) * R2;
    P.sx = cam.OX + u * cam.S; P.sy = cam.OY + (v * .5 - z * KZ) * cam.S; P.d = v * KZ + z * .5;
    return P;
  }
  // screen pixel back to a point on the plane z = h
  function unproject(sx, sy, h = 0) {
    const u = (sx - cam.OX) / cam.S, v = ((sy - cam.OY) / cam.S + h * KZ) * 2;
    return { x: (u + v) * R2, y: (v - u) * R2 };
  }
  const depthOf = (x, y, z) => (x + y) * R2 * KZ + z * .5;

  /* ---------- heightfield (for cast shadows and occlusion) ---------- */
  const HF_R = 34, HF_RES = 4, HF_N = HF_R * 2 * HF_RES;
  const hf = new Float32Array(HF_N * HF_N);
  let hfMax = 0, baking = true;
  function hfMark(x, y, z) {
    const gx = ((x + HF_R) * HF_RES) | 0, gy = ((y + HF_R) * HF_RES) | 0;
    if (gx < 0 || gy < 0 || gx >= HF_N || gy >= HF_N) return;
    const g = gy * HF_N + gx;
    if (z > hf[g]) { hf[g] = z; if (z > hfMax) hfMax = z; }
  }
  function hfAt(x, y) {
    const gx = ((x + HF_R) * HF_RES) | 0, gy = ((y + HF_R) * HF_RES) | 0;
    if (gx < 0 || gy < 0 || gx >= HF_N || gy >= HF_N) return -99;
    return hf[gy * HF_N + gx];
  }

  /* ---------- the plot: the only place a pixel is written ---------- */
  let curEmit = 0, curKind = 0, curTag = 0;
  // writes colour c if the point is nearer than what is there; returns the pixel index or -1
  function plot(x, y, z, c, f = F.ROUND, k = curKind) {
    if (baking) hfMark(x, y, z);
    const u = (x - y) * R2, v = (x + y) * R2;
    const fx = cam.OX + u * cam.S, fy = cam.OY + (v * .5 - z * KZ) * cam.S;
    if (fx < 0 || fy < 0 || fx >= W || fy >= H) return -1;
    const i = (fy | 0) * W + (fx | 0), d = v * KZ + z * .5;
    if (d <= zb[i]) return -1;
    zb[i] = d; pix[i] = c; wx[i] = x; wy[i] = y; wz[i] = z; face[i] = f; kind[i] = k; emit[i] = curEmit; tag[i] = curTag;
    return i;
  }
  // same, but the colour is a ramp level dithered at the pixel it lands on
  function plotL(x, y, z, rp, L, f = F.ROUND, k = curKind, dith = .7) {
    if (baking) hfMark(x, y, z);
    const u = (x - y) * R2, v = (x + y) * R2;
    const fx = cam.OX + u * cam.S, fy = cam.OY + (v * .5 - z * KZ) * cam.S;
    if (fx < 0 || fy < 0 || fx >= W || fy >= H) return -1;
    const ix = fx | 0, iy = fy | 0, i = iy * W + ix, d = v * KZ + z * .5;
    if (d <= zb[i]) return -1;
    zb[i] = d; pix[i] = rp[clamp(Math.floor(L + BAYER[(iy & 3) << 2 | (ix & 3)] * dith), 0, 4)];
    wx[i] = x; wy[i] = y; wz[i] = z; face[i] = f; kind[i] = k; emit[i] = curEmit; tag[i] = curTag;
    return i;
  }
  const step = () => .42 / cam.S;

  /* ---------- textures: return a level offset for a point on a facade (a along the wall, z up) ---------- */
  const TEX = {
    none: () => 0,
    plaster: (a, z) => (hash(a * 11 | 0, z * 11 | 0) > .94 ? -.5 : 0) + (noise(a * .7, z * .7) - .5) * .5,
    brick: (a, z) => {
      const row = Math.floor(z / .2), fa = a / .45 + (row & 1) * .5, col = Math.floor(fa);
      if (z / .2 - row < .2 || fa - col < .1) return -.9;
      return (hash(col, row) - .5) * .9;
    },
    stone: (a, z) => {
      const row = Math.floor(z / .42), fa = a / (.6 + hash(row, 3) * .4) + hash(row, 1), col = Math.floor(fa);
      if (z / .42 - row < .12 || fa - col < .07) return -1.1;
      return (hash(col, row) - .5) * 1.1;
    },
    ashlar: (a, z) => {
      const row = Math.floor(z / .55), fa = a / .9 + (row & 1) * .5, col = Math.floor(fa);
      if (z / .55 - row < .08 || fa - col < .05) return -.8;
      return (hash(col, row) - .5) * .6;
    },
    wood: (a, z) => {
      const col = Math.floor(a / .22);
      if (a / .22 - col < .14) return -1;
      return (hash(col, 7) - .5) * .6 + (noise(a * 3, z * .4) - .5) * .4;
    },
    planks: (a, z) => {
      const row = Math.floor(z / .2);
      if (z / .2 - row < .16) return -.9;
      return (hash(row, Math.floor(a / 1.3 + hash(row, 2))) - .5) * .7;
    },
    corrugated: a => { const r = ((a * 6) % 1 + 1) % 1; return r < .3 ? .5 : r < .45 ? -.7 : 0; },
    tile: (a, z) => { // roof tiles: rows up the slope, each row's lower lip darker
      const row = Math.floor(z / .26), fa = a / .3 + (row & 1) * .5;
      const lip = z / .26 - row;
      return (lip < .22 ? -.9 : lip > .8 ? .35 : 0) + ((fa % 1) < .12 ? -.5 : 0) + (hash(Math.floor(fa), row) - .5) * .5;
    },
    slate: (a, z) => {
      const row = Math.floor(z / .22), fa = a / .4 + (row & 1) * .5;
      return (z / .22 - row < .18 ? -.8 : 0) + ((fa % 1) < .08 ? -.4 : 0) + (hash(Math.floor(fa), row) - .5) * .4;
    },
    copper: (a, z) => (noise(a * 2.5, z * 2.5) - .5) * 1.1 + (((a * 3) % 1 + 1) % 1 < .12 ? -.6 : 0),
  };
  const texOf = t => (typeof t === 'function' ? t : TEX[t || 'none'] || TEX.none);

  /* ---------- primitives ---------- */
  // a vertical wall on the plane axis = at (axis 'y' faces +y, the lit side; 'x' faces +x, the shaded side)
  // spanning a0..a1 along the wall, from z0 up to top (a number or a function of a)
  function wall(axis, at, a0, a1, z0, top, color, o = {}) {
    const rp = ramp(color), tex = texOf(o.tex), s = step(), f = axis === 'y' ? F.LEFT : F.RIGHT;
    const base = (o.L != null ? o.L : axis === 'y' ? level(0, 1, 0) : level(1, 0, 0));
    const k = o.k != null ? o.k : curKind;
    for (let a = a0; a <= a1 + 1e-6; a += s) {
      const zt = typeof top === 'function' ? top(a) : top;
      for (let z = z0; z <= zt + 1e-6; z += s) {
        const L = base + tex(a, z);
        if (axis === 'y') plotL(a, at, z, rp, L, f, k); else plotL(at, a, z, rp, L, f, k);
      }
    }
  }
  // a horizontal surface at height z over [x0,x1]x[y0,y1]; tex gets (x, y)
  function slab(x0, y0, x1, y1, z, color, o = {}) {
    const rp = ramp(color), tex = texOf(o.tex), s = step(), L0 = o.L != null ? o.L : level(0, 0, 1);
    const k = o.k != null ? o.k : curKind;
    for (let x = x0; x <= x1 + 1e-6; x += s) for (let y = y0; y <= y1 + 1e-6; y += s) plotL(x, y, z, rp, L0 + tex(x, y), F.UP, k);
  }
  // a box: only the three faces the camera can see. o.top / o.side colours, o.tex facade texture, o.topTex
  function box(x0, y0, z0, x1, y1, z1, color, o = {}) {
    wall('y', y1, x0, x1, z0, z1, o.left || color, { tex: o.tex, k: o.k });
    wall('x', x1, y0, y1, z0, z1, o.right || color, { tex: o.tex, k: o.k });
    if (!o.noTop) slab(x0, y0, x1, y1, z1, o.top || color, { tex: o.topTex, k: o.topK != null ? o.topK : o.k });
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len3 = a => Math.hypot(a[0], a[1], a[2]);
  const VIEW = [R2 * KZ, R2 * KZ, .5];
  function normalOf(p0, p1, p2) {
    const n = cross(sub(p1, p0), sub(p2, p0)), l = len3(n) || 1;
    let nx = n[0] / l, ny = n[1] / l, nz = n[2] / l;
    if (nx * VIEW[0] + ny * VIEW[1] + nz * VIEW[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    return [nx, ny, nz];
  }
  const faceFor = (n) => (n[2] > .6 ? F.UP : n[1] > Math.abs(n[0]) ? F.LEFT : n[0] > .3 ? F.RIGHT : F.ROUND);
  // a parallelogram p0 + u*U + v*V; tex gets (u*|U|, v*|V|) so roof tiles run along U and up V
  function quad(p0, U, V, color, o = {}) {
    const n = o.n || normalOf(p0, [p0[0] + U[0], p0[1] + U[1], p0[2] + U[2]], [p0[0] + V[0], p0[1] + V[1], p0[2] + V[2]]);
    const rp = ramp(color), tex = texOf(o.tex), lu = len3(U), lv = len3(V), s = step();
    const du = s / Math.max(lu, 1e-3), dv = s / Math.max(lv, 1e-3), L0 = (o.L != null ? o.L : level(n[0], n[1], n[2])) + (o.dL || 0);
    const f = o.f != null ? o.f : faceFor(n), k = o.k != null ? o.k : curKind;
    for (let u = 0; u <= 1 + 1e-6; u += du) for (let v = 0; v <= 1 + 1e-6; v += dv) {
      if (o.clip && !o.clip(u, v)) continue;
      plotL(p0[0] + U[0] * u + V[0] * v, p0[1] + U[1] * u + V[1] * v, p0[2] + U[2] * u + V[2] * v, rp, L0 + tex(u * lu, v * lv), f, k);
    }
  }
  function tri(p0, p1, p2, color, o = {}) {
    const U = sub(p1, p0), V = sub(p2, p0);
    quad(p0, U, V, color, { ...o, n: o.n || normalOf(p0, p1, p2), clip: (u, v) => u + v <= 1.0001 });
  }
  // a surface of revolution around a vertical axis: profile is [[z, r], ...] from bottom to top
  function revolve(x, y, profile, color, o = {}) {
    const rp = ramp(color), tex = texOf(o.tex), s = step(), k = o.k != null ? o.k : curKind;
    for (let j = 0; j < profile.length - 1; j++) {
      const [z0, r0] = profile[j], [z1, r1] = profile[j + 1];
      const dz = z1 - z0, dr = r1 - r0, sl = Math.hypot(dz, dr) || 1e-3;
      const nr = dz / sl, nzz = -dr / sl;
      const nt = Math.max(1, Math.ceil(sl / s));
      for (let q = 0; q <= nt; q++) {
        const t = q / nt, z = z0 + dz * t, r = r0 + dr * t;
        const da = r > 1e-3 ? s / r : 7;
        for (let a = 0; a < 6.2832; a += da) {
          const ca = Math.cos(a), sa = Math.sin(a), nx = ca * nr, ny = sa * nr;
          if (nx * VIEW[0] + ny * VIEW[1] + nzz * VIEW[2] < -.08) continue;
          const L = level(nx, ny, nzz) + tex(a * r, z, a);
          plotL(x + ca * r, y + sa * r, z, rp, L, nzz > .6 ? F.UP : F.ROUND, k);
        }
      }
    }
  }
  const cylinder = (x, y, z0, z1, r, color, o) => revolve(x, y, [[z0, r], [z1, r]], color, o);
  function cone(x, y, z0, z1, r0, r1, color, o) { revolve(x, y, [[z0, r0], [z1, r1]], color, o); }
  function disc(x, y, z, r, color, o = {}) {
    revolve(x, y, [[z, r], [z, 0]], color, o);
  }
  // spheres are drawn in screen space; lit from the upper left like everything else
  let capture = null;
  function sphere(x, y, z, r, color, mode = '') {
    const rp = Array.isArray(color) && typeof color[0] === 'number' && color.length === 3 ? ramp(color) : color;
    if (baking) {
      for (let a = -r; a <= r; a += .25) for (let b = -r; b <= r; b += .25) if (a * a + b * b <= r * r) hfMark(x + a, y + b, z + Math.sqrt(r * r - a * a - b * b));
    }
    project(x, y, z);
    const cx = P.sx, cy = P.sy, cd = P.d, rp2 = Math.max(r * cam.S, .7);
    const y0 = Math.max(0, Math.floor(cy - rp2)), y1 = Math.min(H - 1, Math.ceil(cy + rp2));
    const x0 = Math.max(0, Math.floor(cx - rp2)), x1 = Math.min(W - 1, Math.ceil(cx + rp2));
    const k = mode === 'leaf' ? K.LEAF : curKind;
    for (let iy = y0; iy <= y1; iy++) for (let ix = x0; ix <= x1; ix++) {
      const dx = (ix + .5 - cx) / rp2, dy = (iy + .5 - cy) / rp2, nn = dx * dx + dy * dy;
      if (nn > 1) continue;
      const nz = Math.sqrt(1 - nn), d = cd + r * nz, i = iy * W + ix;
      if (d <= zb[i]) continue;
      let L = 2.05 - 1.35 * dy - .95 * dx + .55 * nz;
      if (mode === 'leaf' || mode === 'rough') L += (hash(ix * 3 + 1, iy * 7) - .5) * 1.1;
      if (dy > .45) L = Math.max(L, .9); // a little light bounces back up off the ground
      const c = mode === 'solid' ? rp[clamp(Math.floor(L), 1, 4)] : rp[clamp(Math.floor(L + BAYER[(iy & 3) << 2 | (ix & 3)] * .75), 0, 4)];
      if (capture) { capture.push(i, d, c, nz > .5 && dy < -.2 ? F.UP : F.ROUND, curTag); continue; }
      zb[i] = d; pix[i] = c; wx[i] = x + dx * r * .7; wy[i] = y - dx * r * .7; wz[i] = z - dy * r; face[i] = nz > .5 && dy < -.2 ? F.UP : F.ROUND;
      kind[i] = k; emit[i] = curEmit; tag[i] = curTag;
    }
  }
  function capsule(a, b, r0, r1, color, mode = 'solid') {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(1, Math.ceil(len / (Math.max(.02, Math.min(r0, r1)) * .5)));
    for (let q = 0; q <= n; q++) {
      const t = q / n;
      sphere(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(r0, r1, t), color, mode);
    }
  }
  // a hairline in space (cables, masts, railings): one pixel wide, depth-tested
  function line(a, b, c, k = curKind) {
    project(a[0], a[1], a[2]); const ax = P.sx, ay = P.sy;
    project(b[0], b[1], b[2]); const bx = P.sx, by = P.sy;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 1.3));
    for (let q = 0; q <= n; q++) {
      const t = q / n;
      plot(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), c, F.ROUND, k);
    }
  }
  // ground or any heightfield: inside(x,y) says where it exists, h(x,y) its height, paint(...) its colour.
  // the edges that face the camera drop to a soil skirt, which is what makes the place a diorama
  const TK = { k: K.GROUND }; // terrain painters may set TK.k to change the kind of the sample
  function terrain(o) {
    const s = step() * (o.coarse || 1), e = .02;
    const skirt = o.skirt, skirtRamp = skirt && ramp(skirt.color || [120, 92, 70]);
    // paint may tag a sample (PX.curTag); every sample starts from the caller's tag, the skirt is never tagged
    const tag0 = curTag;
    for (let x = o.x0; x <= o.x1; x += s) for (let y = o.y0; y <= o.y1; y += s) {
      if (!o.inside(x, y)) continue;
      const z = o.h(x, y);
      const gx = (o.h(x + e, y) - o.h(x - e, y)) / (2 * e), gy = (o.h(x, y + e) - o.h(x, y - e)) / (2 * e);
      const nl = Math.hypot(gx, gy, 1), nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
      project(x, y, z);
      const ix = P.sx | 0, iy = P.sy | 0;
      TK.k = o.k != null ? o.k : K.GROUND; curTag = tag0;
      const c = o.paint(x, y, z, nx, ny, nz, ix, iy);
      if (c) plot(x, y, z, c, nz > .55 ? F.GROUND : F.ROUND, TK.k);
      if (skirt && (!o.inside(x + s * 2, y) || !o.inside(x, y + s * 2))) {
        const right = !o.inside(x + s * 2, y), bottom = skirt.bottom != null ? skirt.bottom : -2.4;
        curTag = 0;
        for (let zz = z - s; zz >= bottom; zz -= s) {
          const depth = (z - zz) / (z - bottom + .01);
          const strata = noise(x * .9 + y * .9, zz * 3.2) * 1.2 + (hash(Math.floor(zz * 6), Math.floor((x + y) * 4)) - .5) * .6;
          let L = (right ? 1.3 : 2.3) - depth * .9 + strata * .6;
          if (zz > z - .35) L += .6; // a lip of turf and topsoil
          const col = skirt.band ? ramp(skirt.band(zz, z, x, y)) : zz > z - .3 && skirt.lip ? ramp(skirt.lip) : skirtRamp;
          plotL(x, y, zz, col, L, right ? F.RIGHT : F.LEFT, K.SOLID);
          if (skirt.fray && zz < bottom + (z - bottom) * .45 && hash(x * 97 | 0, zz * 91 | 0) < .18 + (bottom + (z - bottom) * .45 - zz) * .5) break;
        }
      }
    }
    curTag = tag0;
  }

  /* ---------- emitters: windows, lamps and signs that light up after dark ---------- */
  // mode: 'window' (warm, some on, some off), 'always', 'neon', 'flicker', 'lamp'
  const emitters = [null];
  function emitter(color, mode = 'window', extra = {}) {
    emitters.push({ color, mode, ...extra });
    return emitters.length - 1;
  }
  function withEmit(id, fn) { const was = curEmit; curEmit = id; fn(); curEmit = was; }
  function withKind(k, fn) { const was = curKind; curKind = k; fn(); curKind = was; }
  function withTag(t, fn) { const was = curTag; curTag = t; try { fn(); } finally { curTag = was; } }

  /* ---------- buffers between bake and frame ---------- */
  function clear() {
    pix.fill(0); zb.fill(EMPTY); face.fill(0); kind.fill(0); emit.fill(0); tag.fill(0);
    hf.fill(-99); hfMax = 0; emitters.length = 1; curEmit = 0; curKind = 0; curTag = 0;
  }
  function setBaking(on) { baking = on; }

  return {
    W, H, N, KZ, R2, EMPTY, cam, F, K, TK,
    pix, zb, wx, wy, wz, face, kind, emit, tag, hf, HF_R, HF_RES, HF_N,
    clamp, lerp, ease, hash, noise, fbm, bay, BAYER, rgb, chR, chG, chB, ramp, tone, level, TEX,
    setCamera, project, unproject, depthOf, P, hfAt, hfMark, get hfMax() { return hfMax; },
    plot, plotL, step, wall, slab, box, quad, tri, revolve, cylinder, cone, disc, sphere, capsule, line, terrain,
    normalOf, emitters, emitter, withEmit, withKind, withTag, clear, setBaking,
    set capture(v) { capture = v; }, get capture() { return capture; },
    get curEmit() { return curEmit; }, set curEmit(v) { curEmit = v; },
    get curKind() { return curKind; }, set curKind(v) { curKind = v; },
    get curTag() { return curTag; }, set curTag(v) { curTag = v; },
  };
})();
