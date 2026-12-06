'use strict';
/* Kyoto — Higashiyama in momiji season: the five-storey Yasaka Pagoda over the tiled roofs of
   Sannenzaka, a stone-paved lane that climbs in steps between machiya with lattice fronts, noren and
   paper lanterns, a moss garden with a pond, a stone lantern and red maples, a rickshaw, a maiko
   under her red parasol, and maple leaves drifting down. */
(function () {
  const LMK = [
    { id: "pagoda", name: "Yasaka Pagoda", local: "八坂の塔 · 法観寺", stat: "46 m · rebuilt 1440", text: "Five storeys over the lanes of Higashiyama; the present tower was rebuilt in 1440 by the shogun Ashikaga Yoshinori." },
    { id: "machiya", name: "Machiya", local: "町家", stat: "Kyoto townhouses", text: "Narrow, deep wooden houses — ‘eel’s beds’ — with lattice fronts that let light in and keep the street’s eyes out." },
    { id: "momiji", name: "Momiji", local: "紅葉", stat: "late Nov – early Dec", text: "Japanese maples turn red in late autumn; going out to see them, momijigari, is a season of its own." },
    { id: "toro", name: "Tōrō", local: "灯籠", stat: "stone lanterns", text: "Stone lanterns came to Japan with Buddhism; in temple grounds and gardens they light the way." },
    { id: "rickshaw", name: "Jinrikisha", local: "人力車", stat: "Higashiyama", text: "Runners pull visitors up the slopes and tell the stories of the old lanes." },
    { id: "kimono", name: "Kimono strollers", local: "着物", stat: "maple season", text: "Visitors and maiko in kimono walk Sannenzaka and Ninenzaka under paper parasols." },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, fbm, clamp, lerp, tone, plotL, wall, slab, box, quad, revolve, cylinder, sphere, capsule, line, terrain, emitter, withEmit, project, P } = PX;
  const { gable, light, bush, rock, person, path, screenDir, contact, dot } = KIT;

  /* ---------- materials ---------- */
  const TILE = [128, 132, 144], TILE_D = [88, 92, 106], VERM = [184, 76, 54], PLASTER = [242, 236, 222], WOOD = [108, 66, 50], WOOD_D = [70, 50, 44], DARK = [40, 32, 38];
  const GRANITE = [186, 180, 170], PAVE = [176, 168, 156], MOSS = [96, 132, 70], BRONZE = [124, 106, 76], GOLD = [234, 190, 98], BAMBOO = [204, 176, 112];
  const MAPLE = {
    autumn: [[146, 28, 36], [206, 56, 42], [244, 126, 58]],
    winter: [[120, 46, 42], [166, 70, 48], [206, 120, 70]],
    spring: [[92, 138, 66], [150, 186, 94], [204, 216, 124]],
    summer: [[50, 90, 56], [84, 130, 64], [134, 168, 86]],
  };
  const GINKGO = {
    autumn: [[192, 136, 38], [234, 186, 56], [252, 226, 112]], winter: [[176, 128, 50], [214, 170, 70], [236, 208, 120]],
    spring: [[110, 150, 70], [160, 192, 96], [206, 222, 128]], summer: [[66, 108, 60], [104, 146, 70], [152, 182, 92]],
  };
  // hongawara: round tiles in courses running down the slope, a lip at each row
  const KAWARA = (a, v) => {
    const fa = a / .2, ca = fa - Math.floor(fa), fv = v / .3, cv = fv - Math.floor(fv);
    return (ca < .3 ? -.8 : ca < .65 ? .3 : 0) + (cv < .14 ? -.3 : 0) + (hash(Math.floor(fa), Math.floor(fv)) - .5) * .2;
  };

  /* ---------- the ground: a lane climbing in steps toward the pagoda ---------- */
  const LY0 = -1.2, LY1 = 1.6;      // Sannenzaka, along x
  const L2X0 = -5.4, L2X1 = -2.4;   // Ninenzaka, along y, stepping down toward the front
  const PREC = 2.1;                 // the pagoda precinct terrace
  const ISL = (x, y) => (Math.abs(x) / 13.4) ** 4 + (Math.abs(y) / 13.2) ** 4 <= 1 - (noise(x * .7 + 3, y * .7) - .5) * .05;
  function laneZ(x) {
    if (x >= 4) return (12.9 - x) * .04;
    if (x >= 2.2) return .356 + .3 * Math.ceil((4 - x) / .6 - 1e-6);
    return Math.min(1.5, 1.256 + (2.2 - x) * .034);
  }
  const L2TOP = laneZ(-3.9);
  const lane2Z = y => L2TOP - .28 * clamp(Math.floor((y - 4.2) / 2.8) + 1, 0, 3);
  const yardZ = y => lane2Z(y) + .4;
  const gardenZ = (x, y) => clamp(1.3 - (x - L2X1) * .068 - (y - LY1) * .042, .1, 1.35);
  const POND = { x: 3.9, y: 6.9, rx: 2.35, ry: 1.6, z: .36 };
  const pondQ = (x, y) => ((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2 + (noise(x * 1.1, y * 1.1) - .5) * .4;
  const STONES = [[.5, 2.3], [1.2, 3.1], [1.5, 4.1], [1.0, 5.1], [6.6, 2.6], [7.5, 3.0], [8.4, 2.8], [-1.0, 8.4], [-.4, 9.4]];
  function G(x, y) {
    if (y >= LY0 && y <= LY1) return laneZ(x);
    if (y < LY0) return x < L2X0 ? PREC : laneZ(x) + .05;
    if (x < L2X0) return yardZ(y);
    if (x <= L2X1) return lane2Z(y);
    const q = pondQ(x, y), gz = gardenZ(x, y) + (fbm(x * .5, y * .5) - .5) * .25;
    if (q < 1) return POND.z;
    if (q < 1.4) return lerp(POND.z + .04, gz, (q - 1) / .4);
    for (const s of STONES) if ((x - s[0]) ** 2 + (y - s[1]) ** 2 < .1) return gz + .06;
    return gz;
  }
  // where the fallen leaves gather
  const LEAFY = [[7.6, 6.4], [-.4, 8.0], [-11.3, 7.6], [-11.4, -3.0], [-5.9, -10.6], [-11.2, 11.2]];
  const nearLeafy = (x, y) => { let m = 9; for (const c of LEAFY) m = Math.min(m, Math.hypot(x - c[0], y - c[1])); return m; };

  function ground(season) {
    const rPave = ramp(PAVE), rStep = ramp(GRANITE), rMoss = ramp(MOSS), rMoss2 = ramp([70, 104, 58]), rGrav = ramp([200, 194, 182]), rEarth = ramp([120, 96, 76]);
    const leafSet = MAPLE[season], leafDensity = season === 'autumn' ? .16 : season === 'winter' ? .08 : 0;
    const fallen = (x, y, ix, iy) => {
      if (!leafDensity) return 0;
      const n = nearLeafy(x, y);
      if (n > 3.2 || hash(ix * 7 + 1, iy * 13) > leafDensity * (1 - n / 3.2)) return 0;
      return ramp(leafSet[(hash(ix, iy) * 3) | 0])[hash(iy, ix) > .5 ? 3 : 2];
    };
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: ISL, h: G,
      skirt: { color: [134, 104, 82], lip: [96, 112, 66], bottom: -2.8, fray: true },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const shade = (level(nx, ny, nz) - 3.4) * .8;
        const lf = fallen(x, y, ix, iy);
        // the two lanes: granite slabs in rows across the lane, steps with a pale nosing
        if ((y >= LY0 && y <= LY1) || (x >= L2X0 && x <= L2X1 && y > LY1)) {
          PX.TK.k = K.ROAD;
          if (lf) return lf;
          const alongX = y <= LY1;
          const u = alongX ? x : y, v = alongX ? y - LY0 : x - L2X0;
          const ru = Math.floor(u / .62), fu = u / .62 - ru;
          const fv = (v + hash(ru, 4) * .9) / .94, rv = Math.floor(fv), cv = fv - rv;
          if (alongX && x > 2.2 && x < 4.05) {
            const e = ((4 - x) / .6) % 1;
            return tone(rStep, (e < .12 ? 3.6 : 2.7) + (hash(ru, rv) - .5) * .6, ix, iy);
          }
          if (!alongX && Math.abs(((y - 4.2) / 2.8) % 1) < .045 && y > 4) return tone(rStep, 3.6, ix, iy);
          if (fu < .08 || cv < .07) return tone(rPave, 1.5, ix, iy);
          // a gutter along the house fronts
          if (alongX && y < LY0 + .22) return tone(rStep, 1.9 + hash(ix, iy) * .5, ix, iy);
          return tone(rPave, 2.85 + (hash(ru, rv) - .5) * 1.0 + (noise(x * .4, y * .4) - .5) * .5, ix, iy);
        }
        if (y < LY0 && x < L2X0) { // the precinct: raked gravel with moss at its edges
          const m = fbm(x * .4, y * .4);
          if (lf) return lf;
          if (m > .6) { PX.TK.k = K.GRASS; return tone(rMoss, 2.2 + (m - .6) * 2 + (hash(ix, iy) - .5) * .7, ix, iy); }
          return tone(rGrav, 2.6 + (hash(ix, iy) - .5) * .9 + ((Math.floor((x + y) * 2.2) & 1) ? .2 : -.1), ix, iy);
        }
        if (y < LY0) { PX.TK.k = K.GRASS; if (lf) return lf; return tone(fbm(x * .6, y * .6) > .5 ? rMoss : rMoss2, 2.2 + shade + (hash(ix, iy) - .5) * .7, ix, iy); }
        if (x < L2X0) { // the yard behind the Ninenzaka houses: moss and gravel
          if (lf) return lf;
          PX.TK.k = K.GRASS;
          return tone(fbm(x * .6, y * .6) > .5 ? rMoss : rMoss2, 2.3 + shade + (hash(ix, iy) - .5) * .7, ix, iy);
        }
        // the moss garden and its pond
        const q = pondQ(x, y);
        if (q < 1) {
          PX.TK.k = K.WATER;
          const c = [[34, 64, 66], [44, 82, 78], [58, 98, 88], [80, 118, 98]];
          return rgb(...c[clamp(Math.floor(.4 + (1 - q) * 2.2 + (noise(x * .9, y * 1.6) - .5) * .9 + PX.bay(ix, iy) * .6), 0, 3)]);
        }
        if (q < 1.4) return tone(q < 1.12 ? ramp([110, 104, 96]) : rEarth, 2.2 + shade + hash(ix, iy) * .6, ix, iy);
        for (const s of STONES) if ((x - s[0]) ** 2 + (y - s[1]) ** 2 < .1) return tone(rStep, 2.9 + shade + (hash(ix, iy) - .5) * .5, ix, iy);
        if (lf) return lf;
        PX.TK.k = K.GRASS;
        const m = fbm(x * .7 + 9, y * .7);
        return tone(m > .52 ? rMoss : rMoss2, 2.25 + shade + (m - .5) * 1.6 + (hash(ix, iy) - .5) * .6, ix, iy);
      },
    });
    // step risers and retaining walls the camera sees
    for (const xb of [4.0, 3.4, 2.8]) riser('x', xb, LY0, LY1, laneZ(xb + .01), laneZ(xb - .01), GRANITE, 'ashlar');
    for (let k = 0; k < 3; k++) { const yb = 4.2 + k * 2.8; riser('y', yb, L2X0, L2X1, lane2Z(yb + .01), lane2Z(yb - .01), GRANITE, 'ashlar'); }
    riser('y', LY0, -13.4, L2X0, laneZ(-6), PREC, [168, 162, 152], 'stone');
    riser('x', L2X0, LY1, 13.2, y => lane2Z(y) - .05, y => yardZ(y), [168, 162, 152], 'stone');
    riser('y', LY1, L2X1, 13.4, x => Math.min(laneZ(x), gardenZ(x, LY1)) - .05, x => Math.max(laneZ(x), gardenZ(x, LY1 + .3)) + .1, GRANITE, 'ashlar');
    riser('y', LY1, -13.4, L2X0, laneZ(-6) - .05, yardZ(LY1 + .1) + .08, GRANITE, 'ashlar');
    // the precinct stair
    box(-9.7, LY0 + .3, laneZ(-9), -7.7, LY0 + .62, laneZ(-9) + .3, GRANITE, { tex: 'ashlar' });
    box(-9.7, LY0, laneZ(-9), -7.7, LY0 + .3, PREC, GRANITE, { tex: 'ashlar' });
  }

  /* ---------- helpers ---------- */
  // a vertical strip whose bottom and top can vary along it (risers, retaining walls, kerbs)
  function riser(axis, at, a0, a1, lo, hi, color, tex) {
    const rp = ramp(color), t = PX.TEX[tex] || (() => 0), s = PX.step(), base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += s) {
      const z0 = typeof lo === 'function' ? lo(a) : lo, z1 = typeof hi === 'function' ? hi(a) : hi;
      for (let z = z0; z <= z1 + 1e-6; z += s) {
        if (axis === 'y') plotL(a, at, z, rp, base + t(a, z), f, K.SOLID); else plotL(at, a, z, rp, base + t(a, z), f, K.SOLID);
      }
    }
  }
  // a facade painted from a function: fn(a, z) -> [ramp, levelOffset] or null
  function facade(axis, at, a0, a1, z0, z1, fn, off = 0) {
    const s = PX.step(), base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      const r = fn(a, z);
      if (!r) continue;
      if (axis === 'y') plotL(a, at + off, z, r[0], base + r[1], f, K.SOLID); else plotL(at + off, a, z, r[0], base + r[1], f, K.SOLID);
    }
  }
  // leaves that sway: the same capture the kit uses for its trees
  function leafBlob(x, y, z, r, c, k) {
    PX.capture = [];
    sphere(x, y, z, r, c, 'leaf');
    KIT.leaves.push({ pix: PX.capture, x, y, z, k });
    PX.capture = null;
  }
  const CROWNS = []; // [x, y, z, r] of every maple, for the leaves that fall from it
  function maple(x, y, z, o = {}) {
    const sc = o.scale || 1, seed = o.seed || 0, bark = [92, 72, 66], set = o.set;
    capsule([x, y, z], [x + .18 * sc, y - .08 * sc, z + 1.45 * sc], .17 * sc, .1 * sc, bark, 'rough');
    for (let b = 0; b < 5; b++) {
      const a = hash(b, seed + 1) * 6.283, l = (.8 + hash(b, seed + 2) * .5) * sc;
      capsule([x + .15 * sc, y - .05 * sc, z + (1.0 + b * .12) * sc], [x + Math.cos(a) * l, y + Math.sin(a) * l, z + (1.75 + hash(b, seed + 3) * .5) * sc], .07 * sc, .035 * sc, bark, 'rough');
    }
    CROWNS.push([x, y, z + 2.3 * sc, 1.6 * sc]);
    if (!set) return;
    const n = Math.round((o.count || 130) * (o.sparse || 1));
    for (let k = 0; k < n; k++) {
      const kk = k + seed * 977, tier = k % 3, a = hash(kk, 5) * 6.283, d = Math.sqrt(hash(kk, 6)) * (1.75 - tier * .38) * sc;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, pz = z + (1.85 + tier * .5 + hash(kk, 7) * .3 - d * .14) * sc;
      const tn = hash(kk, 8) + tier * .16 + Math.sin(a) * .1;
      leafBlob(px, py, pz, (.2 + hash(kk, 9) * .17) * sc, tn > .82 ? set[2] : tn > .38 ? set[1] : set[0], kk);
    }
  }
  // a ginkgo: an upright crown, gold in autumn
  function ginkgo(x, y, z, sc, set, seed) {
    capsule([x, y, z], [x, y, z + 3.4 * sc], .18 * sc, .09 * sc, [100, 84, 70], 'rough');
    for (let k = 0; k < 120; k++) {
      const kk = k + seed * 31, t = hash(kk, 1), a = hash(kk, 2) * 6.283, r = (1.2 - t * .8) * sc * Math.sqrt(hash(kk, 3));
      leafBlob(x + Math.cos(a) * r, y + Math.sin(a) * r, z + (1.4 + t * 3.2) * sc, (.22 + hash(kk, 4) * .14) * sc, set[hash(kk, 5) + t * .3 > .8 ? 2 : hash(kk, 6) > .35 ? 1 : 0], kk);
    }
  }
  // a cedar (sugi): dark and pointed, behind the houses
  function sugi(x, y, z, h, seed) {
    capsule([x, y, z], [x, y, z + 1], .14, .1, [96, 70, 56], 'rough');
    for (let k = 0; k < 60; k++) {
      const t = hash(k, seed), a = hash(k, seed + 1) * 6.283, r = (1 - t) * .95 + .1;
      leafBlob(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, z + .8 + t * h, r * .55 + .12, hash(k, seed + 2) > .75 ? [70, 104, 74] : [42, 72, 58], k + seed);
    }
  }

  /* ---------- the Yasaka Pagoda ---------- */
  // a Japanese hipped roof as a height field: concave slopes, corners that sweep up, tile courses, hip ridges
  function roofJ(cx, cy, R, r1, ze, rise, o = {}) {
    const rp = ramp(o.color || TILE), up = o.up != null ? o.up : .4, s = PX.step() * .6;
    const Z = (x, y) => {
      const ax = Math.abs(x - cx), ay = Math.abs(y - cy), d = Math.max(ax, ay);
      const u = clamp((R - d) / (R - r1), 0, 1), along = Math.min(ax, ay) / R;
      return ze + rise * Math.pow(u, 1.7) + up * (1 - u) * (1 - u) * along * along * along;
    };
    for (let x = cx - R; x <= cx + R + 1e-6; x += s) for (let y = cy - R; y <= cy + R + 1e-6; y += s) {
      const ax = Math.abs(x - cx), ay = Math.abs(y - cy), d = Math.max(ax, ay);
      if (d < r1 - .02) continue;
      const z = Z(x, y), e = .04;
      const gx = (Z(x + e, y) - Z(x - e, y)) / (2 * e), gy = (Z(x, y + e) - Z(x, y - e)) / (2 * e);
      const nl = Math.hypot(gx, gy, 1), nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
      const t = ax > ay ? y : x, fa = t / .19, ca = fa - Math.floor(fa);
      let L = level(nx, ny, nz) + (ca < .3 ? -.75 : ca < .62 ? .3 : 0);
      if (Math.abs(ax - ay) < .1 && d > r1 + .05) L = level(nx, ny, nz) + .55;   // hip ridge
      if (R - d < .11) L = level(nx, ny, nz) - .4 + (ca < .5 ? .5 : -.2);         // round tile ends along the eave
      plotL(x, y, z, rp, L, nz > .6 ? F.UP : F.ROUND, K.SOLID);
    }
    // the eave front on the two sides we see: the tile edge, then two rows of pale rafter ends
    const rD = ramp(DARK), rR = ramp(o.rafter || [236, 214, 170]), ss = PX.step();
    for (const axis of ['y', 'x']) {
      const base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
      for (let a = -R; a <= R + 1e-6; a += ss) {
        const px = axis === 'y' ? cx + a : cx + R + .01, py = axis === 'y' ? cy + R + .01 : cy + a;
        const zt = Z(axis === 'y' ? cx + a : cx + R - .001, axis === 'y' ? cy + R - .001 : cy + a);
        for (let dz = 0; dz <= .4; dz += ss) {
          const raf = (((a + R) / .15) % 1) < .55;
          const c = dz < .1 ? rp : dz < .2 ? (raf ? rR : rD) : dz < .25 ? rD : (raf ? rR : rD);
          const L = dz < .1 ? base - .6 : base + (raf ? .3 : -.6) - (dz > .25 ? .5 : 0);
          PX.curEmit = o.glow && raf && dz >= .1 ? o.glow : 0;
          plotL(px, py, zt - dz, c, L, f, K.SOLID);
          PX.curEmit = 0;
        }
      }
    }
    // bronze wind bells under the corners
    if (o.bells) for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1]]) {
      const bx = cx + sx * (R - .05), by = cy + sy * (R - .05), bz = Z(bx, by) - .38;
      line([bx, by, bz + .3], [bx, by, bz + .06], ramp(BRONZE)[1]);
      sphere(bx, by, bz, .07, GOLD, 'solid');
    }
    return Z;
  }
  function pagoda(cx, cy, g) {
    const rV = ramp(VERM), rW = ramp(PLASTER), rD = ramp(DARK), rDoor = ramp([122, 70, 52]), rG = ramp(GOLD), rBr = ramp([232, 206, 150]);
    const glow = emitter([255, 186, 118], 'lamp');
    // the kidan: a two-step granite platform, stairs on the side facing the lane
    box(cx - 2.65, cy - 2.65, g, cx + 2.65, cy + 2.65, g + .26, GRANITE, { tex: 'ashlar' });
    box(cx - 2.3, cy - 2.3, g + .26, cx + 2.3, cy + 2.3, g + .52, GRANITE, { tex: 'ashlar' });
    box(cx - .55, cy + 2.65, g, cx + .55, cy + 2.95, g + .17, GRANITE);
    box(cx - .55, cy + 2.3, g + .17, cx + .55, cy + 2.65, g + .35, GRANITE);
    const B = [1.42, 1.28, 1.15, 1.02, .9], R = [3.0, 2.72, 2.46, 2.2, 1.96], HB = [2.0, 1.62, 1.52, 1.42, 1.32];
    let z = g + .52, below = null;
    for (let i = 0; i < 5; i++) {
      const b = B[i], zb0 = z, zb1 = z + HB[i];
      // the storey: three bays a side between vermilion posts
      for (const axis of ['y', 'x']) {
        const c = axis === 'y' ? cx : cy, bay = 2 * b / 3;
        facade(axis, (axis === 'y' ? cy : cx) + b, c - b, c + b, zb0, zb1, (a, zz) => {
          const u = a - (c - b), h = zz - zb0, hh = zb1 - zb0;
          const post = Math.min(u, 2 * b - u) < .11 || Math.abs(u - bay) < .06 || Math.abs(u - 2 * bay) < .06;
          if (h < .14) return [rV, -.3];
          if (h > hh - .36) {
            if (h > hh - .1) return [rV, .1];
            if (h < hh - .26) return [rV, -.2];
            return post ? [rV, 0] : [rW, .3];
          }
          if (post) return [rV, Math.min(u, 2 * b - u) < .11 ? .2 : 0];
          if (u > bay && u < 2 * bay) {
            const du = u - bay;
            if (Math.abs(du - bay / 2) < .03) return [rD, -.8];
            const stud = ((h - .14) / .24) % 1 < .25 && (du / .17) % 1 < .4;
            return stud ? [rG, .3] : [rDoor, ((du / .11) | 0) % 2 ? .1 : -.1];
          }
          if (i === 0) {
            if (h > hh * .36 && h < hh - .5) return ((u % bay) / .085 | 0) % 2 ? [rV, .2] : [rD, -.3];
            if (h < hh * .36) return [rDoor, -.2];
          }
          return [rW, .15];
        });
      }
      // a railing round each upper storey, standing on the roof below
      if (below) {
        const rr = b + .3, rc = rV[2], rcl = rV[3];
        for (const [ax, ay, bx2, by2] of [[cx - rr, cy + rr, cx + rr, cy + rr], [cx + rr, cy - rr, cx + rr, cy + rr]]) {
          const n = 7;
          for (let k = 0; k <= n; k++) {
            const px = lerp(ax, bx2, k / n), py = lerp(ay, by2, k / n), pz = below(px, py);
            line([px, py, pz], [px, py, zb0 + .32], k % n === 0 ? rcl : rc);
          }
          line([ax, ay, zb0 + .32], [bx2, by2, zb0 + .32], rcl);
          line([ax, ay, zb0 + .18], [bx2, by2, zb0 + .18], rc);
        }
      }
      // bracket sets under the eave; after dark the floodlights catch them and the rafter ends
      const bb = b + .13;
      for (const axis of ['y', 'x']) {
        const c = axis === 'y' ? cx : cy;
        const fn = lit => (a, zz) => {
          const u = a - (c - bb), row = zz - zb1 < .17 ? 0 : 1, f2 = (u / .2 + row * .5) % 1;
          return f2 < .5 ? (lit ? [rBr, .3 - row * .2] : null) : (lit ? null : [rD, -.2]);
        };
        facade(axis, (axis === 'y' ? cy : cx) + bb, c - bb, c + bb, zb1, zb1 + .34, fn(false));
        withEmit(glow, () => facade(axis, (axis === 'y' ? cy : cx) + bb, c - bb, c + bb, zb1, zb1 + .34, fn(true)));
      }
      const top = i === 4, ze = zb1 + .12, rise = top ? 1.55 : .9;
      below = roofJ(cx, cy, R[i], top ? .14 : B[i + 1], ze, rise, { bells: true, glow });
      z = ze + rise - .05;
    }
    sorin(cx, cy, z);
  }
  // the bronze finial: dew basin, inverted bowl, lotus, nine rings, water flame, jewel
  function sorin(cx, cy, z) {
    const BL = [168, 140, 92];
    box(cx - .3, cy - .3, z, cx + .3, cy + .3, z + .24, BRONZE);
    revolve(cx, cy, [[z + .24, .3], [z + .38, .29], [z + .5, .18], [z + .54, .07]], BRONZE);
    revolve(cx, cy, [[z + .54, .08], [z + .62, .27], [z + .67, .24]], BL);
    cylinder(cx, cy, z + .62, z + 3.6, .065, BRONZE);
    for (let k = 0; k < 9; k++) {
      const zr = z + .78 + k * .25, r = .28 - k * .008;
      revolve(cx, cy, [[zr, .07], [zr + .02, r], [zr + .1, r], [zr + .12, .07]], k % 2 ? BRONZE : BL);
    }
    // suien: four openwork flames round the mast
    const fz = z + 3.1;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      for (let k = 0; k < 6; k++) {
        const t = k / 5, w = .26 * Math.sin(t * Math.PI) + .04;
        sphere(cx + dx * w, cy + dy * w, fz + t * .55, .05, k % 2 ? GOLD : BL, 'solid');
      }
    }
    sphere(cx, cy, z + 3.72, .09, BL, 'solid');
    revolve(cx, cy, [[z + 3.8, .05], [z + 3.86, .12], [z + 3.98, .1], [z + 4.12, 0]], GOLD);
  }

  /* ---------- machiya ---------- */
  // a two-storey townhouse whose front faces +y (axis 'y', front at y = at) or +x (axis 'x');
  // it spans a0..a1 along the street and goes `depth` back from it; base = its floor level
  function machiya(axis, at, a0, a1, depth, base, o = {}) {
    const H1 = 2.08, H2 = 3.72, rise = o.rise || .95, wallC = o.wall || PLASTER, w = a1 - a0;
    const wood = ramp(o.wood || WOOD), dk = ramp(DARK), pl = ramp(wallC), st = ramp(GRANITE), nr = ramp(o.noren || [50, 66, 124]), crestR = ramp(o.crest || [238, 234, 222]);
    const dc = a0 + w * (o.door != null ? o.door : .3), dw = .44;
    const P3 = (a, z, off = 0) => (axis === 'y' ? [a, at + off, z] : [at + off, a, z]);
    const OUT = axis === 'y' ? [0, 1, 0] : [1, 0, 0];
    const shop = o.shop ? [a0 + o.shop[0] * w, a0 + o.shop[1] * w] : null;
    const tx = (a, z) => (noise(a * .8, z * .8) - .5) * .45;
    // the end wall (seen wherever the neighbour is lower): charred-cedar boards below, a timber frame, a small window
    const endAxis = axis === 'y' ? 'x' : 'y', yak = ramp([58, 52, 54]);
    facade(endAxis, a1, at - depth, at, base - 1.3, base + H2, (b, z) => {
      const zz = z - base, v = at - b;
      if (zz < .16) return [st, PX.TEX.ashlar(b, z)];
      if (v < .12 || depth - v < .12 || Math.abs(zz - 2.3) < .07 || zz > H2 - .1) return [wood, -.1];
      if (zz < 1.15) return [yak, ((b / .16) % 1 < .2 ? -.6 : .1)];
      if (Math.abs(v - depth * .55) < .32 && zz > 2.75 && zz < 3.25) return (b / .1) % 1 < .45 ? [wood, .2] : [dk, -.3];
      return [pl, tx(b, z)];
    });
    // the front
    facade(axis, at, a0, a1, base - 1.3, base + H2, (a, z) => {
      const zz = z - base, u = a - a0;
      if (zz < .16) return [st, zz < 0 ? PX.TEX.ashlar(a, z) : .5];
      if (zz < H1) {
        if (u < .13 || w - u < .13) return [wood, -.3];
        if (zz > H1 - .16) return [wood, .2];
        const dd = Math.abs(a - dc);
        if (dd < dw) {
          if (zz > 1.2) { // the noren: three panels split to the hem, a crest on the middle one
            const k = (a - dc + dw) / (dw * 2 / 3), f = k - Math.floor(k);
            if (f < .12 && zz < H1 - .3) return [dk, -1];
            if (Math.abs(k - 1.5) < .28 && Math.abs(zz - 1.66) < .13) return [crestR, .2];
            return [nr, zz > H1 - .3 ? -.3 : .1];
          }
          return [dk, zz < .3 ? .4 : -.5];
        }
        if (dd < dw + .1) return [wood, -.1];
        if (shop && a > shop[0] && a < shop[1] && zz > .5) return null;
        if (shop && a > shop[0] && a < shop[1]) return [wood, ((u / .3) | 0) % 2 ? .3 : .1];
        // senbon-goshi: fine vertical slats over the dark rooms
        return (u / .3) % 1 < .5 ? [wood, .45 + (zz > 1.2 ? .1 : 0)] : [dk, -.1];
      }
      if (zz < 2.34) return [wood, -.5];
      if (zz > H2 - .16) return [wood, .1];
      if (u < .1 || w - u < .1) return [wood, -.2];
      if (u > .42 && w - u > .42 && zz > 2.72 && zz < 3.4) {
        if (o.upper === 'lattice') return (u / .3) % 1 < .5 ? [wood, .3] : null;
        return (u / .33) % 1 < .5 ? [pl, .35] : null;
      }
      return [pl, .1 + tx(a, z)];
    });
    // what glows after dark: the gaps of the upper window, the shop
    withEmit(emitter([255, 196, 124], 'window', { p: .7 }), () => facade(axis, at, a0 + .42, a1 - .42, base + 2.72, base + 3.4, () => [dk, -.4], -.01));
    if (shop) withEmit(emitter([255, 206, 140], 'window', { p: .95 }), () => facade(axis, at, shop[0], shop[1], base + .5, base + H1 - .16, (a, z) => {
      const zz = z - base, u = (a - shop[0]) / .16, row = Math.floor((zz - .5) / .34);
      if (((zz - .5) / .34) % 1 < .22) return [wood, .2];                       // shelves
      const hsh = hash(Math.floor(u), row + 7);
      const goods = o.goods || [[214, 70, 60], [236, 226, 206], [96, 150, 110], [230, 180, 80], [80, 110, 170]];
      return hsh > .3 ? [ramp(goods[(hash(Math.floor(u), row) * goods.length) | 0]), .2 - (u % 1 < .25 ? .6 : 0)] : [ramp([96, 72, 58]), -.2];
    }, .005));
    // the hisashi: a pent roof of tiles between the storeys
    const zh = base + 2.42;
    quad(P3(a0 - .12, zh), axis === 'y' ? [w + .24, 0, 0] : [0, w + .24, 0], [OUT[0] * .64, OUT[1] * .64, -.32], TILE, { tex: KAWARA });
    const lipC = ramp(TILE)[0], rafC = ramp([214, 196, 160])[1];
    line(P3(a0 - .12, zh - .32, .64), P3(a1 + .12, zh - .32, .64), lipC);
    line(P3(a0 - .12, zh - .37, .62), P3(a1 + .12, zh - .37, .62), rafC);
    // inuyarai: curved bamboo guards along the lattice
    if (!o.noGuard) {
      const rb = ramp(BAMBOO), s = PX.step(), lv = axis === 'y' ? (nz, no) => level(0, no, nz) : (nz, no) => level(no, 0, nz);
      for (let a = a0 + .2; a <= a1 - .2; a += s) {
        if (Math.abs(a - dc) < dw + .25) continue;
        if (shop && a > shop[0] - .1 && a < shop[1] + .1) continue;
        for (let th = 0; th <= 1.5708; th += .12) {
          const p = P3(a, base + .62 * Math.sin(th), .36 * Math.cos(th) + .02);
          plotL(p[0], p[1], p[2], rb, lv(Math.sin(th), Math.cos(th)) + ((a / .1) % 1 < .5 ? .2 : -.4), F.ROUND, K.SOLID);
        }
      }
    }
    // a paper lantern by the door
    if (o.lantern) {
      const la = dc + (dw + .3) * (o.lantern.side || 1), col = o.lantern.color || [238, 232, 214];
      const p = P3(la, base + 1.55, .34);
      line(P3(la, base + 1.95, 0), P3(la, base + 1.95, .34), rgb(46, 38, 40));
      line(P3(la, base + 1.95, .34), [p[0], p[1], p[2] + .28], rgb(46, 38, 40));
      withEmit(emitter(o.lantern.glow || [255, 176, 104], 'lamp'), () => { sphere(p[0], p[1], p[2] + .1, .17, col, 'solid'); sphere(p[0], p[1], p[2] - .06, .16, col, 'solid'); });
      sphere(p[0], p[1], p[2] + .27, .07, [40, 34, 36], 'solid');
      light(p[0], p[1], base - 1.2, 2.1, [255, 178, 110], .9);
    }
    // a standing sign board
    if (o.sign != null) {
      const sa = a0 + w * o.sign, q = P3(sa, base, .45);
      const bx0 = axis === 'y' ? [sa - .15, at + .38, base, sa + .15, at + .5, base + 1.15] : [at + .38, sa - .15, base, at + .5, sa + .15, base + 1.15];
      box(...bx0, WOOD_D);
      const g = ramp([236, 226, 200]);
      facade(axis, at + .5, sa - .1, sa + .1, base + .25, base + 1.05, (a, z) => (Math.abs(a - sa) < .05 && ((z - base) / .16) % 1 < .55 ? [g, .3] : null), .01);
      void q;
    }
    // the roof: a gable with its ridge along the street, a heavy ridge on top
    if (axis === 'y') {
      gable(a0, at - depth, a1, at, base + H2, rise, 'x', TILE, { wall: wallC, tex: KAWARA, over: .32 });
      const ym = at - depth / 2;
      box(a0 - .32, ym - .13, base + H2 + rise - .06, a1 + .32, ym + .13, base + H2 + rise + .12, TILE_D, { left: [176, 172, 166] });
    } else {
      gable(at - depth, a0, at, a1, base + H2, rise, 'y', TILE, { wall: wallC, tex: KAWARA, over: .32 });
      const xm = at - depth / 2;
      box(xm - .13, a0 - .32, base + H2 + rise - .06, xm + .13, a1 + .32, base + H2 + rise + .12, TILE_D, { right: [150, 146, 140] });
    }
  }

  /* ---------- garden things ---------- */
  function toro(x, y, z, sc = 1) {
    const S = [176, 172, 160];
    box(x - .34 * sc, y - .34 * sc, z, x + .34 * sc, y + .34 * sc, z + .16 * sc, S, { tex: 'stone' });
    revolve(x, y, [[z + .16 * sc, .12 * sc], [z + .8 * sc, .1 * sc]], S);
    box(x - .27 * sc, y - .27 * sc, z + .8 * sc, x + .27 * sc, y + .27 * sc, z + .92 * sc, S);
    box(x - .2 * sc, y - .2 * sc, z + .92 * sc, x + .2 * sc, y + .2 * sc, z + 1.24 * sc, S);
    withEmit(emitter([255, 190, 110], 'lamp'), () => {
      KIT.paint('y', y + .2 * sc, x - .1 * sc, x + .1 * sc, z + 1.0 * sc, z + 1.17 * sc, [70, 56, 50], () => 0, { off: .02 });
      KIT.paint('x', x + .2 * sc, y - .1 * sc, y + .1 * sc, z + 1.0 * sc, z + 1.17 * sc, [60, 48, 46], () => 0, { off: .02 });
    });
    roofJ(x, y, .44 * sc, 0, z + 1.24 * sc, .24 * sc, { color: S, up: .08 * sc, rafter: S });
    sphere(x, y, z + 1.56 * sc, .08 * sc, S, 'solid');
    light(x, y, z + 1.1 * sc, 1.8, [255, 186, 110], .7);
  }
  function andon(x, y, z) {
    const id = emitter([255, 200, 128], 'lamp');
    box(x - .15, y - .15, z, x + .15, y + .15, z + .08, [70, 50, 44]);
    withEmit(id, () => box(x - .13, y - .13, z + .08, x + .13, y + .13, z + .46, [236, 226, 200]));
    box(x - .17, y - .17, z + .46, x + .17, y + .17, z + .52, [70, 50, 44]);
    light(x, y, z + .4, 1.9, [255, 196, 120], .8);
  }
  // a tea-house bench under a red parasol
  function teaBench(x, y, z) {
    const RED = [196, 44, 42];
    for (const [dx, dy] of [[-.8, -.3], [.8, -.3], [-.8, .3], [.8, .3]]) box(x + dx - .05, y + dy - .05, z, x + dx + .05, y + dy + .05, z + .4, WOOD_D);
    box(x - .95, y - .38, z + .4, x + .95, y + .38, z + .5, RED);
    wall('y', y + .38, x - .95, x + .95, z + .28, z + .4, RED);
    const px = x + .6, py = y + .1;
    capsule([px, py, z], [px, py, z + 1.75], .035, .035, [120, 90, 60], 'solid');
    revolve(px, py, [[z + 1.5, .85], [z + 1.66, .62], [z + 1.84, .25], [z + 1.9, .05]], RED, { tex: (a) => ((a * 3.2) % 1 < .12 ? -.7 : 0) });
    sphere(px, py, z + 1.92, .05, [40, 34, 36], 'solid');
  }
  // a snow-viewing lantern: three legs and a wide hat, set at the water's edge
  function yukimi(x, y, z) {
    const S = [170, 166, 156];
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + .4; capsule([x + Math.cos(a) * .42, y + Math.sin(a) * .42, z], [x + Math.cos(a) * .2, y + Math.sin(a) * .2, z + .5], .06, .05, S); }
    box(x - .22, y - .22, z + .5, x + .22, y + .22, z + .58, S);
    box(x - .17, y - .17, z + .58, x + .17, y + .17, z + .86, S);
    withEmit(emitter([255, 190, 110], 'lamp'), () => {
      KIT.paint('y', y + .17, x - .09, x + .09, z + .63, z + .8, [70, 56, 50], () => 0, { off: .02 });
      KIT.paint('x', x + .17, y - .09, y + .09, z + .63, z + .8, [60, 48, 46], () => 0, { off: .02 });
    });
    roofJ(x, y, .62, 0, z + .86, .22, { color: S, up: .06, rafter: S });
    sphere(x, y, z + 1.12, .07, S, 'solid');
    light(x, y, z + .7, 1.6, [255, 186, 110], .6);
  }
  function kura(x0, y0, x1, y1, z) {
    // a storehouse: thick white walls, a black-tiled base course with white namako joints
    const h = 3.0, NAM = ramp([70, 72, 82]), WJ = ramp([236, 234, 228]);
    box(x0, y0, z, x1, y1, z + h, PLASTER, { tex: 'plaster', noTop: true });
    for (const axis of ['y', 'x']) {
      const at = axis === 'y' ? y1 : x1, a0 = axis === 'y' ? x0 : y0, a1 = axis === 'y' ? x1 : y1;
      facade(axis, at, a0, a1, z, z + 1.0, (a, zz) => {
        const u = (a - a0) / .32, v = (zz - z) / .32, d1 = ((u + v) % 1 + 1) % 1, d2 = ((u - v) % 1 + 1) % 1;
        return d1 < .14 || d2 < .14 ? [WJ, .3] : [NAM, ((u + v) | 0) % 2 ? .1 : -.1];
      }, .02);
    }
    facade('y', y1, x0 + .9, x1 - .9, z + 1.9, z + 2.5, (a, zz) => [ramp([60, 56, 62]), -.2], .02);
    gable(x0, y0, x1, y1, z + h, 1.1, 'x', TILE_D, { wall: PLASTER, tex: KAWARA, over: .35 });
    const ym = (y0 + y1) / 2;
    box(x0 - .35, ym - .14, z + h + 1.04, x1 + .35, ym + .14, z + h + 1.24, TILE_D);
  }

  /* ---------- the build ---------- */
  function build(look) {
    const season = look.season || 'autumn';
    CROWNS.length = 0;
    const maples = MAPLE[season], gold = GINKGO[season], sparse = season === 'winter' ? .45 : 1;
    ground(season);

    // the pagoda and its precinct
    tagged('pagoda', () => pagoda(-8.6, -6.4, PREC));
    tagged('toro', () => toro(-10.4, -2.4, PREC, 1.05));
    tagged('toro', () => toro(-6.8, -2.4, PREC, 1.05));
    tagged('momiji', () => maple(-11.4, -3.0, PREC, { scale: 1.05, seed: 11, set: maples, sparse }));
    tagged('momiji', () => maple(-5.9, -10.6, PREC, { scale: 1.2, seed: 12, set: maples, sparse }));
    sugi(-12.0, -9.0, PREC, 5.2, 3);
    sugi(-10.6, -11.2, PREC, 4.6, 5);

    // behind the lane: roofs of the next row, a ginkgo, cedars
    for (const [x0, x1, yb] of [[-1.4, 2.6, -8.6], [3.0, 7.2, -8.2], [7.6, 11.0, -7.6], [11.2, 12.6, -6.4]]) {
      const b = laneZ(x0) + .1;
      box(x0, yb, b, x1, -5.0, b + 3.2, PLASTER, { noTop: true });
      gable(x0, yb, x1, -5.0, b + 3.2, 1.1, 'x', TILE, { wall: PLASTER, tex: KAWARA, over: .35 });
    }
    ginkgo(-3.6, -7.0, laneZ(-3.6), 1.15, gold, 7);
    sugi(5.0, -10.0, .5, 4.8, 9);
    tagged('momiji', () => maple(9.4, -9.4, .3, { scale: 1.0, seed: 13, set: maples, sparse }));

    // Sannenzaka: the row of machiya facing the lane, stepping up the hill
    const B = x => laneZ(x) + .1;
    tagged('machiya', () => machiya('y', LY0, 9.8, 12.4, 3.6, B(9.8), { noren: [228, 224, 212], crest: [60, 70, 120], door: .5, shop: [.08, .32], lantern: { side: 1, color: [214, 60, 48], glow: [255, 120, 84] }, goods: [[226, 214, 190], [168, 118, 70], [214, 170, 96]] }));
    tagged('machiya', () => machiya('y', LY0, 7.1, 9.6, 3.6, B(7.1), { noren: [150, 46, 44], door: .3, upper: 'lattice', lantern: { side: -1 }, sign: .82 }));
    tagged('machiya', () => machiya('y', LY0, 4.3, 6.9, 3.6, B(4.3), { wall: [214, 182, 134], noren: [60, 96, 78], door: .62, shop: [.06, .38], goods: [[236, 232, 222], [96, 120, 168], [200, 82, 64], [72, 112, 90]] }));
    tagged('machiya', () => machiya('y', LY0, 1.0, 4.1, 3.6, B(1.0), { noren: [50, 66, 124], door: .25, upper: 'lattice', noGuard: true, lantern: { side: 1 }, shop: [.45, .85] }));
    tagged('machiya', () => machiya('y', LY0, -2.0, .8, 3.6, B(-2.0), { wall: [222, 196, 152], noren: [116, 74, 52], door: .6, sign: .2 }));
    tagged('machiya', () => machiya('y', LY0, -5.2, -2.2, 3.6, B(-5.2), { noren: [54, 62, 110], door: .35, upper: 'lattice', lantern: { side: 1, color: [214, 60, 48], glow: [255, 120, 84] }, shop: [.55, .9] }));

    // Ninenzaka: three more, facing the lower lane
    tagged('machiya', () => machiya('x', L2X0, 2.0, 4.9, 3.6, yardZ(2.0), { noren: [150, 46, 44], door: .5, lantern: { side: -1 }, shop: [.62, .92] }));
    tagged('machiya', () => machiya('x', L2X0, 5.1, 8.0, 3.6, yardZ(5.1), { wall: [214, 182, 134], noren: [50, 66, 124], door: .3, upper: 'lattice', sign: .85 }));
    tagged('machiya', () => machiya('x', L2X0, 8.2, 11.4, 3.6, yardZ(8.2), { noren: [228, 224, 212], crest: [150, 46, 44], door: .62, shop: [.08, .4], lantern: { side: 1, color: [214, 60, 48], glow: [255, 120, 84] } }));

    // the yard behind them: a storehouse, a maple, a bamboo fence
    kura(-12.0, 2.2, -9.4, 5.0, yardZ(2.2));
    tagged('momiji', () => maple(-11.3, 7.6, yardZ(7.6), { scale: 1.05, seed: 14, set: maples, sparse }));
    for (let y = 9.6; y <= 12.2; y += .14) line([-9.2, y, yardZ(y)], [-9.2, y, yardZ(y) + .9], ramp(BAMBOO)[(y * 7 | 0) % 2 ? 2 : 3]);
    line([-9.2, 9.6, yardZ(9.6) + .78], [-9.2, 12.2, yardZ(12.2) + .78], ramp([70, 60, 50])[1]);
    bush(-11.2, 11.2, .7, [70, 104, 60], 21);
    bush(-10.0, 10.6, .55, [80, 114, 64], 22);

    // the moss garden: a stone kerb, a pond with rocks, a stone lantern, maples, clipped azaleas, a tea bench
    for (let x = L2X1 + .3; x < 12.9; x += 1.05) {
      const g = gardenZ(x, LY1 + .3);
      if (x > 5.6 && x < 7.0) continue; // the gate in the fence
      line([x, LY1 + .25, g], [x, LY1 + .25, g + .62], ramp(BAMBOO)[1]);
    }
    for (const dz of [.32, .55]) {
      line([L2X1 + .3, LY1 + .25, gardenZ(L2X1 + .3, LY1) + dz], [5.6, LY1 + .25, gardenZ(5.6, LY1) + dz], ramp(BAMBOO)[2]);
      line([7.0, LY1 + .25, gardenZ(7, LY1) + dz], [12.6, LY1 + .25, gardenZ(12.6, LY1) + dz], ramp(BAMBOO)[2]);
    }
    // a low plastered wall with a tiled coping along Ninenzaka
    for (let k = 0; k < 4; k++) {
      const ya = LY1 + .3 + k * 2.75, yb = Math.min(12.0, ya + 2.7), g = gardenZ(L2X1, ya) + .7;
      box(L2X1, ya, lane2Z(ya) - .1, L2X1 + .24, yb, g, PLASTER, { tex: 'plaster', noTop: true });
      gable(L2X1 - .06, ya, L2X1 + .3, yb, g, .16, 'y', TILE_D, { tex: KAWARA, over: .1 });
    }
    for (const [x, y, r, s] of [[2.1, 5.4, .55, 1], [6.1, 5.3, .45, 2], [5.8, 8.6, .6, 3], [1.6, 8.0, .5, 4], [2.4, 6.0, .35, 5]]) rock(x, y, r, [150, 146, 136], s);
    tagged('toro', () => toro(4.9, 4.4, G(4.9, 4.4), 1.0));
    tagged('momiji', () => maple(7.6, 6.4, G(7.6, 6.4), { scale: 1.3, seed: 15, set: maples, sparse }));
    tagged('momiji', () => maple(-.4, 8.0, G(-.4, 8.0), { scale: 1.1, seed: 16, set: maples, sparse }));
    const AZ = season === 'autumn' ? [150, 70, 50] : [74, 106, 60];
    for (const [x, y, r, s] of [[11.2, 7.4, .9, 1], [10.0, 9.4, .8, 2], [11.6, 10.2, .7, 3], [7.6, 10.6, .75, 4], [-1.4, 4.2, .7, 5], [.2, 11.0, .7, 6], [3.2, 10.6, .65, 7]]) bush(x, y, r, s % 2 ? [74, 106, 60] : AZ, s * 3);
    teaBench(11.0, LY0 + .55, laneZ(11.0));
    yukimi(6.3, 5.4, G(6.3, 5.4));
    // a stone basin with a bamboo spout
    revolve(-.9, 6.0, [[G(-.9, 6) - .1, .3], [G(-.9, 6) + .3, .34], [G(-.9, 6) + .36, .2]], [150, 146, 138], { tex: 'stone' });
    line([-1.5, 5.6, G(-.9, 6) + .55], [-1.0, 5.95, G(-.9, 6) + .45], ramp(BAMBOO)[3]);

    // floor lanterns along both lanes
    for (const x of [11.2, 8.4, 5.2, 1.6, -1.2, -4.2, -7.0, -11.0]) andon(x, LY1 - .25, laneZ(x));
    for (const y of [3.4, 6.6, 9.4, 12.0]) andon(L2X1 - .25, y, lane2Z(y));
    // potted plants by the doors
    for (const [x, y, z] of [[12.0, LY0 + .3, B(12)], [5.0, LY0 + .3, B(5)], [-1.0, LY0 + .3, B(-1)], [L2X0 + .3, 7.6, yardZ(7.6) - .4]]) {
      revolve(x, y, [[z - .1, .16], [z + .22, .18]], [140, 96, 70]);
      bush(x, y, .3, [70, 110, 62], (x * 7) | 0);
    }
  }

  /* ---------- what moves ---------- */
  let walkers = null, strollers = null, ride = null;
  const lanePath = (y, xa, xb) => { const pts = []; for (let k = 0; k <= 48; k++) { const x = lerp(xa, xb, k / 48); pts.push([x, y, laneZ(x)]); } return path(pts); };
  const lane2Path = (x, ya, yb) => { const pts = []; for (let k = 0; k <= 40; k++) { const y = lerp(ya, yb, k / 40); pts.push([x, y, lane2Z(y)]); } return path(pts); };
  // a figure in kimono: long robe, obi, white collar, sometimes a red paper parasol
  function kimonoFigure(x, y, z, s, frame, dir, rainy) {
    project(x, y, z);
    const bx = Math.round(P.sx), by = Math.round(P.sy), d = P.d + .05;
    const ki = ramp(s.kimono), ob = ramp(s.obi), sk = ramp(s.face), hr = ramp([34, 28, 32]);
    const st = frame & 1;
    dot(bx - 1 + st, by, d, rgb(54, 42, 36)); dot(bx + st, by, d, rgb(236, 230, 220));
    for (let r = 1; r <= 5; r++) for (let c = -1; c <= 1; c++) {
      if (r === 1 && c === (st ? -1 : 1)) continue;
      let col = ki[c < 0 ? 4 : c > 0 ? 2 : 3];
      if (r === 4) col = ob[c < 0 ? 4 : 3];
      if ((r === 2 || r === 5) && hash(c + 3, r + s.k * 5) > .6) col = ramp(s.print || [240, 226, 220])[3];
      dot(bx + c, by - r, d, col);
    }
    if (s.darari) for (let r = 2; r <= 4; r++) dot(bx - dir, by - r, d + .01, ob[r === 2 ? 2 : 3]);
    dot(bx, by - 5, d + .01, rgb(244, 240, 234));
    dot(bx, by - 6, d, sk[3]); dot(bx + dir, by - 6, d, sk[2]); dot(bx - dir, by - 6, d, hr[2]);
    for (let c = -1; c <= 1; c++) dot(bx + c, by - 7, d, hr[c < 0 ? 3 : 2]);
    dot(bx, by - 8, d, hr[3]);
    if (s.pin) dot(bx + dir, by - 7, d + .01, ramp(s.pin)[4]);
    if (s.parasol || rainy) {
      const u = ramp(s.parasol || [214, 196, 150]);
      dot(bx + dir, by - 6, d + .02, rgb(120, 90, 60)); dot(bx + dir, by - 7, d + .02, rgb(120, 90, 60)); dot(bx + dir, by - 8, d + .02, rgb(120, 90, 60));
      for (let c = -3; c <= 3; c++) dot(bx + dir + c, by - 9, d + .02, u[c < -1 ? 4 : c > 1 ? 1 : (c & 1) ? 2 : 3]);
      for (let c = -2; c <= 2; c++) dot(bx + dir + c, by - 10, d + .02, u[c < 0 ? 4 : 3]);
      dot(bx + dir, by - 11, d + .02, u[4]);
    }
    contact(x, y, z, 2, 1);
  }
  function wheel(x, y, zc, R, roll, hx) {
    const rim = rgb(28, 24, 28), spoke = rgb(206, 120, 84);
    for (const rr of [R, R - .07]) {
      let prev = null;
      for (let k = 0; k <= 20; k++) {
        const a = k / 20 * 6.283, p = [x + Math.cos(a) * rr * hx, y, zc + Math.sin(a) * rr];
        if (prev) line(prev, p, rim, K.ACTOR);
        prev = p;
      }
    }
    for (let k = 0; k < 3; k++) {
      const a = roll + k * 1.047;
      line([x + Math.cos(a) * R, y, zc + Math.sin(a) * R], [x - Math.cos(a) * R, y, zc - Math.sin(a) * R], spoke, K.ACTOR);
    }
  }
  function rickshaw(x, y, z, dir, roll, fr) {
    const X = f => x + dir * f, R = .56;
    contact(x, y, z, 4, 1);
    // the hood folds back over the seat, the footboard reaches forward to the shafts
    box(Math.min(X(.3), X(.72)), y - .3, z + .32, Math.max(X(.3), X(.72)), y + .3, z + .4, [44, 38, 44], { k: K.ACTOR });
    box(Math.min(X(-.35), X(.3)), y - .34, z + .5, Math.max(X(-.35), X(.3)), y + .34, z + .82, [46, 40, 48], { k: K.ACTOR, top: [176, 40, 44] });
    const hood = ramp([40, 36, 44]);
    for (let th = 0; th <= 1.75; th += .07) for (let l = -.36; l <= .36; l += .05) {
      const f = -.05 - .62 * Math.sin(th), zz = .82 + .62 * Math.cos(th);
      plotL(X(f), y + l, z + zz, hood, level(Math.sin(th) * -dir * .7, l > .3 ? .6 : 0, Math.cos(th)) + ((th * 7 | 0) % 2 ? .2 : -.2), F.ROUND, K.ACTOR);
    }
    for (const wy of [y - .46, y + .46]) wheel(x - dir * .08, wy, z + R, R, roll * dir, 1);
    person(X(.0), y, z + .62, { skin: [232, 196, 164], hair: [70, 50, 40], coat: [96, 140, 186], legs: [50, 50, 64] }, 0, dir, { sit: true, still: true, noShadow: true });
    person(X(.1), y - .3, z + .62, { skin: [214, 166, 130], hair: [40, 34, 32], coat: [230, 150, 170], legs: [60, 50, 60] }, 0, dir, { sit: true, still: true, noShadow: true });
    sphere(X(.3), y, z + .76, .16, [226, 196, 120], 'solid');
    // shafts to the runner's hands
    line([X(.35), y - .32, z + .66], [X(1.85), y - .26, z + .8], rgb(150, 70, 50), K.ACTOR);
    line([X(.35), y + .32, z + .66], [X(1.85), y + .26, z + .8], rgb(196, 98, 66), K.ACTOR);
    person(X(2.0), y, z, { skin: [200, 150, 110], hair: [30, 28, 30], coat: [40, 46, 72], legs: [28, 28, 34], hat: [222, 200, 140] }, fr, dir, {});
  }
  function falling(t, season) {
    const set = season === 'autumn' ? MAPLE.autumn : season === 'winter' ? MAPLE.winter : null;
    if (!set || !CROWNS.length) return;
    const n = season === 'autumn' ? 56 : 18;
    for (let k = 0; k < n; k++) {
      const cr = CROWNS[k % CROWNS.length];
      const per = 7 + hash(k, 1) * 6, ph = (t / per + hash(k, 2)) % 1;
      const gz0 = G(cr[0], cr[1]), drop = cr[2] - gz0;
      const sw = Math.sin(t * (1.4 + hash(k, 3)) + k) * .4;
      const x = cr[0] + (hash(k, 4) - .5) * cr[3] * 1.6 + ph * WX.V.windX * 2.4 + sw;
      const y = cr[1] + (hash(k, 5) - .5) * cr[3] * 1.6 - sw * .5;
      const z = Math.max(cr[2] - ph * drop * 1.1, G(x, y) + .04);
      project(x, y, z);
      const ix = Math.round(P.sx), iy = Math.round(P.sy), flip = Math.floor(t * 4 + k * 1.7) % 3;
      dot(ix, iy, P.d + .03, ramp(set[(k % 3)])[flip === 0 ? 4 : 3]);
      if (flip === 1) dot(ix + 1, iy, P.d + .03, ramp(set[(k + 1) % 3])[2]);
    }
  }
  function life(t, dt, look) {
    if (!walkers) {
      const l1a = lanePath(.15, 12.2, -12.0), l1b = lanePath(1.0, 11.8, -10.5), l2 = lane2Path(-3.9, LY1 - .4, 12.6);
      const prec = path([[-8.7, LY0 + .5, laneZ(-8.7)], [-8.7, LY0 - .2, PREC], [-8.7, -3.2, PREC], [-10.8, -3.4, PREC]]);
      walkers = LIFE.crowd([l1a, l1b, l1a, l2, prec], 14, { pace: .42, lane: .9, seed: 8, pal: k => (k % 5 === 2 ? { hat: [60, 56, 52] } : {}) });
      strollers = [
        { p: lanePath(-.45, 9.0, -9.5), off: 3, pace: .22, kimono: [118, 74, 150], obi: [232, 182, 80], face: [250, 246, 242], parasol: [206, 46, 46], darari: true, pin: [240, 90, 70], k: 0 },
        { p: lanePath(-.5, 11.0, -3.0), off: 9, pace: .3, kimono: [234, 128, 156], obi: [64, 82, 152], face: [232, 196, 164], print: [250, 236, 240], k: 1 },
        { p: lane2Path(-3.3, LY1, 12.2), off: 4, pace: .28, kimono: [70, 132, 170], obi: [222, 70, 70], face: [226, 186, 152], print: [236, 236, 244], k: 2, pin: [250, 210, 90] },
        { p: lanePath(.7, 10.4, 1.2), off: 1, pace: .26, kimono: [86, 150, 120], obi: [236, 214, 180], face: [232, 196, 164], k: 3 },
      ];
      ride = path([[12.4, .75, laneZ(12.4)], [6.0, .75, laneZ(6)], [4.6, .75, laneZ(4.6)], [4.5, .2, laneZ(4.5)], [4.7, -.3, laneZ(4.7)], [12.4, -.3, laneZ(12.4)], [12.7, .25, laneZ(12.7)]], true);
    }
    const rainy = WX.V.rain + WX.V.drizzle > .25 || WX.V.storm > .5;
    walkers.draw(t);
    PX.curTag = tagOf('kimono');
    for (const s of strollers) {
      const q = s.p.pingpong(s.off + t * s.pace);
      kimonoFigure(q[0], q[1], q[2], s, Math.floor(t * 3), screenDir(q[3], q[4]), rainy);
    }
    PX.curTag = 0;
    // the rickshaw runs down the lane and back up again
    const dist = t * .85, q = ride.at(dist), q2 = ride.at(dist + .3);
    const dx = q2[0] - q[0];
    tagged('rickshaw', () => rickshaw(q[0], q[1], laneZ(q[0]), dx >= 0 ? 1 : -1, -dist / .5, Math.floor(t * 8)));
    falling(t, look.season);
  }

  CITIES.register({
    landmarks: LMK,
    alt: "京都",
    blurb: "Higashiyama: the five-storey Yasaka Pagoda over the stepped stone lanes of Sannenzaka and Ninenzaka, machiya with lattice fronts, noren and paper lanterns, a moss garden with a stone lantern, a rickshaw and strollers in kimono. The maples follow the season.",
    id: 'kyoto', name: 'Kyoto', native: '京都', country: 'Japan', lat: 35.0037, lon: 135.7788,
    note: 'Yasaka Pagoda · Machiya · Momiji', birds: 'dark',
    skyTint: [214, 150, 110], hazeColor: [236, 208, 170], haze: .12,
    camera: { S: 8.6, cx: 0, cy: 0, lift: 40, near: 13, far: -15 },
    layout: { phoneTop: 37, webLeft: 66, webTop: 4.5 },
    signature: { code: 0, temp: 14, feels: 13, hum: 58, clouds: 10, wind: 1.6, dir: 300, m: 16 * 60 + 5, rise: 6 * 60 + 48, set: 16 * 60 + 44, note: 'Momiji season', season: 'autumn' },
    build, life,
  });
})();
