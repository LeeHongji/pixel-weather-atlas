'use strict';
/* Rio de Janeiro — the end of the beach. Sugarloaf's granite dome rises out of the bay with Urca beside it and
   the bondinho running between their summits; Christ the Redeemer stands on Corcovado behind the city. Along the
   shore: golden sand with umbrellas, towels, a lifeguard post and a volleyball net, the black-and-white wave
   mosaic of the calçadão with its palms and kiosk, the avenue, a row of apartment towers, and a favela climbing
   the hill behind them. Waves roll in and break in foam lines. World: the shore runs along y, the sea lies at +x. */
(function () {
  const LMK = [
    { id: "sugarloaf", name: "Pão de Açúcar", local: "Sugarloaf Mountain", stat: "396 m", text: "A dome of granite rising straight from the water at the mouth of Guanabara Bay." },
    { id: "cristo", name: "Cristo Redentor", local: "Christ the Redeemer", stat: "30 m · 1931", text: "The statue opened in 1931 on the 700-metre peak of Corcovado, arms open over the city." },
    { id: "bondinho", name: "Bondinho", local: "Sugarloaf cable car", stat: "since 1912", text: "Two stages: up to Morro da Urca, then on across the gap to the summit of Sugarloaf." },
    { id: "copacabana", name: "Calçadão", local: "Copacabana promenade", stat: "4 km of waves", text: "Black and white Portuguese stones laid in waves; Roberto Burle Marx redesigned the avenue in 1970." },
    { id: "city", name: "Avenida Atlântica", local: "Copacabana", stat: "towers facing the sea", text: "Apartment towers look across six lanes and a mosaic median to the beach." },
    { id: "footvolley", name: "Futevôlei", local: "Footvolley", stat: "born here, 1965", text: "Volleyball without hands, invented on Copacabana’s sand." },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, tone, plot, plotL, wall, slab, box, quad, tri, revolve, cylinder, cone, disc, sphere, capsule, line, terrain, emitter, withEmit, withKind, project, P } = PX;
  const { windowAt, windows, door, paint, awning, palm, bush, rock, lamp, light, person, palette, path, screenDir, contact, dot } = KIT;

  const RX = 13.4, RY = 13.2, WL = -.45;
  const ISL = (x, y) => (Math.abs(x) / RX) ** 4 + (Math.abs(y) / RY) ** 4 <= 1 - (noise(x * .7, y * .7) - .5) * .05;
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // the shoreline: a shallow crescent along x, the ocean at larger y (the lit side, so the sand stays in the sun)
  const shoreY = x => Math.min(10.3, 8.9 + ((x + 1) / 12) ** 2 * 1.3) - sm(-7.8, -10.6, x) * 1.6 - sm(9.4, 11.6, x) * 2.4;
  const XL = -7.6, XR = 9.4;             // the beach runs between the favela's hill and the Leme hill
  // bands measured inland from the waterline
  const B = { wet: .55, sand: 3.4, kerb: 3.55, cal: 5.1, road: 7.3, side: 8.0 };

  // the mountains: centre, radii, height
  const SUGAR = { cx: 6.4, cy: -9.0, rx: 2.9, ry: 2.5, h: 9.8 };
  const URCA = { cx: -2.4, cy: -7.6, rx: 3.4, ry: 3.0, h: 4.8 };
  const CORC = { cx: -10.0, cy: -3.4, rx: 2.3, ry: 2.2, h: 3.3 };
  const PAVAO = { cx: -11.4, cy: 3.8, r: 4.6, h: 2.5 }, LEME = { cx: 11.6, cy: 4.8, r: 3.4, h: 2.4 };
  const inBay = (x, y) => x > 10.4 + (noise(y * .5, 4) - .5) * .9 - sm(-7, -11, y) * .8; // the bay along the far shore, round Sugarloaf's foot

  const SAND = [240, 214, 162], WETSAND = [204, 176, 132], ASPH = [74, 74, 82], PAVE = [206, 200, 190];
  const SEA = [[22, 78, 118], [30, 102, 142], [44, 130, 162], [76, 164, 180]];
  const GRANITE = [226, 204, 190], FOREST = [[34, 74, 52], [48, 96, 60], [72, 122, 70]];

  /* ---------- heights ---------- */
  function sugarH(x, y) { // the dome: steep sides, a rounded crown leaning a little to the sea
    const dx = (x - SUGAR.cx) / SUGAR.rx, dy = (y - SUGAR.cy) / SUGAR.ry, r0 = Math.hypot(dx, dy);
    if (r0 > 1.15) return -1;
    const lean = .16 * Math.max(0, 1 - r0);
    const r = Math.hypot(dx - lean, dy) * (1 + (noise(Math.atan2(dy, dx) * 2.2, 3) - .5) * .12);
    if (r >= 1) return -1;
    return SUGAR.h * Math.pow(1 - r ** 2.5, .5) + (noise(x * 1.5, y * 1.5) - .5) * .2;
  }
  function urcaH(x, y) { // broader and lower, a lumpy forested hump
    const dx = (x - URCA.cx) / URCA.rx, dy = (y - URCA.cy) / URCA.ry;
    const r = Math.hypot(dx, dy) * (1 + (noise(x * .6 + 3, y * .6) - .5) * .25);
    if (r >= 1) return -1;
    return URCA.h * Math.pow(1 - r ** 2.2, .62) * (1 + (noise(x * .9, y * .9) - .5) * .12);
  }
  function corcH(x, y) { // a hunched granite peak
    const dx = (x - CORC.cx) / CORC.rx, dy = (y - CORC.cy) / CORC.ry;
    const r = Math.hypot(dx, dy);
    if (r >= 1) return -1;
    return 1.4 + CORC.h * Math.pow(1 - r ** 1.6, 1.1) + (noise(x * 1.2, y * 1.2) - .5) * .2;
  }
  // the ground: ocean, beach bands, the city, two hills closing the beach, forest at the mountains' feet
  const bump = (o, x, y) => { const r = Math.hypot(x - o.cx, y - o.cy) / o.r; return r < 1 ? o.h * (1 - r * r) ** 1.4 * (1 + (noise(x * .8, y * .8) - .5) * .3) : 0; };
  const hills = (x, y) => Math.max(bump(PAVAO, x, y), bump(LEME, x, y));
  const isWater = (x, y) => (y > shoreY(x) || inBay(x, y)) && hills(x, y) < .06;
  function H0(x, y) {
    const d = shoreY(x) - y;
    // under the water carry the beach's slope on down, so the grid does not pull the shore into a cliff
    if (isWater(x, y)) return d < 0 && y > shoreY(x) ? Math.max(WL - .1, -.28 + d * .4) : WL;
    let z;
    if (d < B.wet) z = lerp(-.28, -.08, d / B.wet);
    else if (d < B.sand) z = -.08 + (d - B.wet) * .035;
    else if (d < B.road) z = d < B.cal ? .16 : .1;
    else z = .14;
    // forest at the mountains' feet behind the city, and a rocky shore round the bay
    z = Math.max(z, sm(-3.2, -5.2, y) * (.3 + noise(x * .5, y * .5) * .5));
    if (x > XR - .4) z = Math.max(z, (.3 + noise(x * .9, y * .9) * .45) * sm(XR - .4, XR + .6, x) * sm(shoreY(x) + .2, shoreY(x) - 1.2, y));
    return Math.max(z, hills(x, y));
  }
  const G = .08, GX0 = -13.6, GY0 = -13.4, GN = 342;
  let grid = null;
  function H(x, y) {
    const fx = (x - GX0) / G, fy = (y - GY0) / G;
    const i = clamp(Math.floor(fx), 0, GN - 2), j = clamp(Math.floor(fy), 0, GN - 2), u = fx - i, v = fy - j, k = j * GN + i;
    return (grid[k] * (1 - u) + grid[k + 1] * u) * (1 - v) + (grid[k + GN] * (1 - u) + grid[k + GN + 1] * u) * v;
  }

  /* ---------- painting the ground ---------- */
  function groundPaint(x, y, z, nx, ny, nz, ix, iy) {
    const d = shoreY(x) - y, L = level(nx, ny, nz), hl = hills(x, y);
    if (hl > .3 || (y < -3.2 && z > .25) || (x > XR - .2 && z > .2)) { // forest floor, hills and rocks
      PX.TK.k = K.GRASS;
      if (nz < .75 || (hl > .3 && d < 1.2)) return tone(ramp([170, 156, 150]), L + (noise(x * 3, y * 3) - .5) * .8, ix, iy, .4); // granite boulders
      const n = noise(x * 1.3, y * 1.3) + (hash(ix, iy) - .5) * .5;
      return tone(ramp(FOREST[n > .75 ? 2 : n > .4 ? 1 : 0]), L - .2 + (hash(ix * 3, iy) - .5) * .8, ix, iy);
    }
    if (d < B.wet) { PX.TK.k = K.SAND; return tone(ramp(WETSAND), L - .2 + (hash(ix, iy) - .5) * .3, ix, iy, .4); }
    if (d < B.sand) { PX.TK.k = K.SAND; const fp = hash(ix * 7, iy * 3) > .985 ? -.6 : 0; return tone(ramp(SAND), L - .1 + fp + (noise(x * 2, y * 2) - .5) * .25, ix, iy, .4); }
    if (d < B.kerb) return tone(ramp([226, 222, 212]), L + .2, ix, iy, .3);
    if (d < B.cal) { // the calçadão: black and white waves running the length of the beach
      PX.TK.k = K.ROAD;
      const s2 = (d - B.kerb) / (B.cal - B.kerb) * 3 + .62 * Math.sin(x / 1.7 * 6.283);
      const black = ((Math.floor(s2) % 2) + 2) % 2 === 0;
      return tone(ramp(black ? [52, 50, 56] : [240, 236, 226]), L + (hash(ix, iy) - .5) * .3, ix, iy, .3);
    }
    if (d < B.road) { // the avenue: two carriageways, a mosaic median, lane dashes
      PX.TK.k = K.ROAD;
      const m = (B.cal + B.road) / 2;
      if (Math.abs(d - m) < .14) return tone(ramp(((x * 4 + 40 | 0) % 2) ? [52, 50, 56] : [238, 234, 224]), L, ix, iy, .3);
      const dash = (Math.abs(d - (B.cal + m) / 2) < .04 || Math.abs(d - (m + B.road) / 2) < .04) && ((x * 1.6 + 40) % 1) < .5;
      return tone(ramp(dash ? [236, 232, 220] : ASPH), L - .3 + (dash ? .6 : (hash(ix, iy) - .5) * .4), ix, iy, .35);
    }
    if (d < B.side) { // the inner pavement: Burle Marx's abstract blocks
      PX.TK.k = K.ROAD;
      const cx2 = Math.floor(x / .9), cy2 = Math.floor((d - B.road) / .35), hsh = hash(cx2, cy2 + 4);
      return tone(ramp(hsh < .4 ? [52, 50, 56] : hsh < .5 ? [170, 76, 60] : [236, 232, 222]), L, ix, iy, .35);
    }
    // the city: pavements and cross streets
    PX.TK.k = K.ROAD;
    const street = STREETS.some(s2 => Math.abs(x - s2) < .5) || Math.abs(d - 10.7) < .45;
    if (street) return tone(ramp(ASPH), L - .3 + (hash(ix, iy) - .5) * .4, ix, iy, .35);
    return tone(ramp(PAVE), L - .2 + (((x * 3 + 40 | 0) + (y * 3 + 40 | 0)) % 2 ? -.15 : .1), ix, iy, .35);
  }
  const STREETS = [-3.4, 1.4, 5.6];

  // the water's cut face where it meets the island's edge (the terrain skirt would also hang curtains of water
  // wherever a curving shore puts land on the +x or +y side of the water, so the edge is drawn here instead)
  function waterSkirt(inWater, x0, x1, y0, y1, band) {
    const s = PX.step(), bottom = -2.8;
    for (let x = x0; x <= x1; x += s) for (let y = y0; y <= y1; y += s) {
      if (!ISL(x, y) || !inWater(x, y)) continue;
      const right = !ISL(x + s * 2, y);
      if (!right && ISL(x, y + s * 2)) continue;
      for (let zz = WL - s; zz >= bottom; zz -= s) {
        const depth = (WL - zz) / (WL - bottom), strata = noise(x * .9 + y * .9, zz * 3.2) * 1.2 + (hash(Math.floor(zz * 6), Math.floor((x + y) * 4)) - .5) * .6;
        plotL(x, y, zz, ramp(band(zz)), (right ? 1.3 : 2.3) - depth * .9 + strata * .6 + (zz > WL - .35 ? .6 : 0), right ? F.RIGHT : F.LEFT, K.SOLID);
        if (zz < bottom + (WL - bottom) * .45 && hash(x * 97 | 0, zz * 91 | 0) < .18 + (bottom + (WL - bottom) * .45 - zz) * .5) break;
      }
    }
  }
  function ground() {
    grid = new Float32Array(GN * GN);
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) grid[j * GN + i] = H0(GX0 + i * G, GY0 + j * G);
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: (x, y) => ISL(x, y) && !isWater(x, y), h: H,
      skirt: {
        bottom: -2.8, fray: true,
        band(zz, z, x, y) {
          const d = shoreY(x) - y;
          if (d < B.sand + .1 && zz > z - .45 && hills(x, y) < .2) return [226, 198, 146];
          if (z - zz < .25) return d > B.side || hills(x, y) > .2 ? [92, 82, 58] : [200, 196, 186];
          const k = Math.floor(zz * 2.4 + noise(x * .4 + y * .4, zz) * .8);
          return [[132, 104, 84], [112, 90, 76], [146, 120, 96], [120, 100, 90]][((k % 4) + 4) % 4];
        },
      },
      paint: groundPaint,
    });
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: (x, y) => ISL(x, y) && isWater(x, y), h: () => WL, k: K.WATER,
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const off = inBay(x, y) ? 1.5 + (x - 10.5) : y - shoreY(x);
        if (off < .35 && hash(ix, iy * 3) > .3) return rgb(...(off < .15 ? [214, 232, 226] : [120, 196, 196])); // the swash edge
        const v = clamp(.95 - off * .22, .15, .98) + (noise(x * .9, y * .4) - .5) * .3;
        return rgb(...SEA[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
    waterSkirt(isWater, -14, 14, -14, 14, zz => (zz > WL - .9 ? [30, 96, 132] : zz > WL - 1.3 ? [150, 126, 96] : [128, 104, 86]));
  }

  /* ---------- heightfield solids (mountains) ---------- */
  function solid(x0, x1, y0, y1, h, paintFn, base = 0) {
    const s = PX.step() * .9, e = .025;
    for (let x = x0; x <= x1; x += s) for (let y = y0; y <= y1; y += s) {
      const z = h(x, y);
      if (!(z > base)) continue;
      const gx = (h(x + e, y) - h(x - e, y)) / (2 * e), gy = (h(x, y + e) - h(x, y - e)) / (2 * e);
      const nl = Math.hypot(gx, gy, 1);
      const hx = h(x + s, y), hy = h(x, y + s);
      const ax = Math.max(0, z - (hx > base ? hx : base)), ay = Math.max(0, z - (hy > base ? hy : base));
      const lo = z - Math.max(ax, ay), al = Math.hypot(ax, ay) || 1;
      for (let zz = z; zz >= lo - 1e-6; zz -= s) {
        const side = zz < z - s * .5;
        const nx = side ? ax / al * .85 - gx / nl * .15 : -gx / nl, ny = side ? ay / al * .85 - gy / nl * .15 : -gy / nl, nz = side ? .2 : 1 / nl;
        project(x, y, zz);
        PX.TK.k = K.SOLID;
        const c = paintFn(x, y, zz, nx, ny, nz, P.sx | 0, P.sy | 0, z, side);
        if (c) plot(x, y, zz, c, !side && nz > .6 ? F.UP : side ? (ax > ay ? F.RIGHT : F.LEFT) : F.ROUND, PX.TK.k);
      }
    }
  }
  const forestTone = (L, ix, iy, x, y, z) => {
    const n = noise(x * 2.2 + z, y * 2.2 - z) + (hash(ix, iy) - .5) * .35;
    PX.TK.k = K.LEAF;
    return tone(ramp(FOREST[n > .72 ? 2 : n > .38 ? 1 : 0]), L + (n > .72 ? .2 : 0) + (hash(ix * 5, iy) - .5) * .7, ix, iy);
  };
  function sugarPaint(x, y, z, nx, ny, nz, ix, iy, top, side) {
    const L = level(nx, ny, nz);
    const skirt = 1.0 + noise(x * .9, y * .9) * 1.3;           // the forest round the foot
    const ledge = nz > .62 && z < SUGAR.h - 1.2 && noise(x * 1.6, z * 1.2) > .45; // green clinging to ledges
    const crown = z > SUGAR.h - .9 && nz > .55;                  // the wooded summit
    if (z < skirt || ledge || crown) return forestTone(L - .1, ix, iy, x, y, z);
    // bare granite: pale, a little pink, streaked down its faces
    const a = Math.atan2(y - SUGAR.cy, x - SUGAR.cx);
    const streak = noise(a * 8, z * .22) + (noise(a * 21, z * .5) - .5) * .35;
    const o = streak > .7 ? -.8 : streak > .63 ? -.4 : streak < .22 ? .25 : 0;
    return tone(ramp(GRANITE), L + .15 + o + (hash(ix, iy) - .5) * .2, ix, iy, .35);
  }
  function urcaPaint(x, y, z, nx, ny, nz, ix, iy) {
    const L = level(nx, ny, nz);
    // a bare rock face toward Sugarloaf, the rest under forest
    if (nx > .35 && ny < .35 && z > .9 && z < URCA.h - .5 && noise(x * 1.1, z * .8) > .35) {
      const a = Math.atan2(y - URCA.cy, x - URCA.cx), streak = noise(a * 8, z * .3);
      return tone(ramp([196, 182, 176]), L + (streak > .65 ? -.8 : 0) + (hash(ix, iy) - .5) * .3, ix, iy, .4);
    }
    return forestTone(L, ix, iy, x, y, z);
  }
  function corcPaint(x, y, z, nx, ny, nz, ix, iy) {
    const L = level(nx, ny, nz);
    if (nz < .5 && nx > .3 && z > 2.2 && noise(x * 1.4, z * 1.1) > .38) return tone(ramp([176, 172, 176]), L + (noise(x * 3, z * 2) - .5) * .6, ix, iy, .4); // the bare cliff
    const n = noise(x * 2, y * 2) + (hash(ix, iy) - .5) * .35;
    PX.TK.k = K.LEAF;
    return tone(ramp(n > .6 ? [76, 118, 92] : [52, 94, 76]), L + (hash(ix * 5, iy) - .5) * .7, ix, iy);  // further off, bluer
  }
  // tree crowns for texture at the mountains' feet and along the hills
  function treeBlobs(n, area, seed) {
    for (let k = 0; k < n; k++) {
      const x = area[0] + hash(k, seed) * (area[1] - area[0]), y = area[2] + hash(k, seed + 1) * (area[3] - area[2]);
      if (!ISL(x, y)) continue;
      const z = Math.max(H(x, y), sugarH(x, y), urcaH(x, y));
      if (z > 2.2) continue;
      sphere(x, y, z + .2, .26 + hash(k, seed + 2) * .2, FOREST[k % 3], 'leaf');
    }
  }

  /* ---------- the bondinho ---------- */
  const STA = {
    vermelha: [2.9, -5.0, .3], urca: [-1.4, -7.4, 0], sugar: [5.3, -8.7, 0],
  };
  function station(x, y, z, w, d, h) {
    box(x - w / 2, y - d / 2, z - .4, x + w / 2, y + d / 2, z + h, [222, 218, 208], { tex: 'plaster' });
    windows('y', y + d / 2, x - w / 2 + .15, x + w / 2 - .15, { cols: Math.max(1, Math.round(w / .5)), rows: 1, z0: z + .25, dz: 1, w: .3, h: .32, frame: [240, 236, 228], mode: 'window', p: .95 });
    windows('x', x + w / 2, y - d / 2 + .15, y + d / 2 - .15, { cols: Math.max(1, Math.round(d / .5)), rows: 1, z0: z + .25, dz: 1, w: .3, h: .32, frame: [240, 236, 228], mode: 'window', p: .95 });
    slab(x - w / 2 - .12, y - d / 2 - .12, x + w / 2 + .12, y + d / 2 + .12, z + h, [96, 98, 104]);
  }
  function cablePoint(a, b, t, sag) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - sag * 4 * t * (1 - t)]; }
  function cables(a, b, sag) {
    const c = rgb(54, 54, 60);
    for (const off of [-.11, .11]) {
      const A = [a[0], a[1] + off, a[2]], Bp = [b[0], b[1] + off, b[2]];
      for (let k = 0; k < 24; k++) line(cablePoint(A, Bp, k / 24, sag), cablePoint(A, Bp, (k + 1) / 24, sag), c);
    }
  }
  function car(p) { // a glass cabin hanging from its carriage
    const [x, y, z] = p, F0 = [236, 196, 64];
    line([x, y, z], [x, y, z - .3], rgb(60, 60, 66), K.ACTOR);
    box(x - .1, y - .14, z - .05, x + .1, y + .14, z + .04, [70, 70, 78], { k: K.ACTOR });
    const z1 = z - .3, z0 = z1 - .42;
    withKind(K.ACTOR, () => {
      box(x - .27, y - .21, z1, x + .27, y + .21, z1 + .07, F0);
      withEmit(cabinLight, () => {
        wall('y', y + .21, x - .25, x + .25, z0 + .06, z1, [120, 170, 196], { k: K.GLASS });
        wall('x', x + .27, y - .19, y + .19, z0 + .06, z1, [100, 150, 180], { k: K.GLASS });
      });
      box(x - .27, y - .21, z0, x + .27, y + .21, z0 + .07, F0);
      for (const a of [x - .25, x + .25]) line([a, y + .22, z0], [a, y + .22, z1], ramp(F0)[2], K.ACTOR);
    });
  }

  /* ---------- Christ the Redeemer ---------- */
  function cristo(x, y, z) {
    const W = [234, 232, 224];
    box(x - .2, y - .2, z, x + .2, y + .2, z + .32, [200, 198, 192]);
    withEmit(statueLight, () => {
      revolve(x, y, [[z + .32, .14], [z + .5, .12], [z + .95, .1], [z + 1.12, .11], [z + 1.16, .05]], W);
      sphere(x, y, z + 1.24, .075, W, 'solid');
      // the arms reach out across the view
      capsule([x - .36, y + .36, z + 1.08], [x + .36, y - .36, z + 1.08], .05, .05, W, 'solid');
    });
  }

  /* ---------- the city ---------- */
  const TOWER = [[240, 238, 230], [236, 216, 176], [234, 188, 174], [176, 204, 220], [190, 222, 200], [232, 196, 128], [214, 214, 222]];
  // an apartment tower: the facade with its balconies faces the sea (+y), its side wall the cross street (+x)
  function tower(x0, y0, x1, y1, floors, c, o = {}) {
    const fh = .5, h = .7 + floors * fh, z0 = .1;
    box(x0, y0, z0, x1, y1, z0 + h, c, { tex: 'plaster' });
    if (o.shops !== false) { // the ground floor: shops behind awnings
      paint('y', y1, x0 + .1, x1 - .1, z0, z0 + .6, [60, 66, 76], (a) => (((a + 20) * 2.2 | 0) % 3 === 2 ? null : 0), { off: .02, k: K.GLASS });
      awning('y', y1, x0 + .15, x1 - .15, z0 + .68, o.awn || [[214, 70, 58], [240, 236, 226]], .35, .18);
    }
    const rail = ramp(o.rail || [70, 76, 84]);
    for (let f = 0; f < floors; f++) {
      const z = z0 + .75 + f * fh;
      windows('y', y1, x0 + .1, x1 - .1, { cols: Math.max(2, Math.round((x1 - x0) / .5)), rows: 1, z0: z + .06, dz: 1, w: .3, h: .3, frame: false, sill: false, glass: [70, 84, 100], p: .6 });
      if (o.balcony !== false && f % (o.balEvery || 1) === 0) {
        box(x0 + .05, y1, z - .02, x1 - .05, y1 + .18, z + .03, c);
        line([x0 + .05, y1 + .18, z + .2], [x1 - .05, y1 + .18, z + .2], rail[2]);
        line([x1 - .05, y1 + .18, z + .04], [x1 - .05, y1 + .18, z + .2], rail[1]);
      }
      windows('x', x1, y0 + .15, y1 - .15, { cols: Math.max(1, Math.round((y1 - y0) / .55)), rows: 1, z0: z + .06, dz: 1, w: .26, h: .3, frame: [244, 242, 236], sill: false, p: .55 });
    }
    const zt = z0 + h; // the roof: a parapet, a machine room and a water tank
    KIT.parapet(x0, y0, x1, y1, zt, .12, c);
    box(x0 + .3, y0 + .3, zt, x0 + .9, y0 + .9, zt + .35, [210, 206, 198]);
    cylinder(x0 + 1.25, y0 + .5, zt, zt + .28, .16, [70, 110, 176]);
    disc(x0 + 1.25, y0 + .5, zt + .28, .16, [80, 124, 190]);
  }
  function copaPalace(x0, y0, x1, y1) { // the white hotel: an arcaded ground floor, five storeys, a slate crown, flags
    const W = [244, 242, 234], h = 3.0, z0 = .1;
    box(x0, y0, z0, x1, y1, z0 + h, W, { tex: 'plaster' });
    for (let a = x0 + .35; a < x1 - .2; a += .55) paint('y', y1, a - .18, a + .18, z0, z0 + .65, [70, 66, 70], (q, z) => (z > z0 + .47 && Math.hypot(q - a, z - (z0 + .47)) > .18 ? null : 0), { off: .02, k: K.GLASS });
    for (let f = 0; f < 5; f++) {
      const z = z0 + .85 + f * .42;
      windows('y', y1, x0 + .1, x1 - .1, { cols: Math.round((x1 - x0) / .5), rows: 1, z0: z, dz: 1, w: .22, h: .26, frame: [252, 250, 246], glass: [80, 90, 104], sill: false, p: .7, lit: [255, 214, 150] });
      windows('x', x1, y0 + .15, y1 - .15, { cols: Math.round((y1 - y0) / .5), rows: 1, z0: z, dz: 1, w: .22, h: .26, frame: [252, 250, 246], sill: false, p: .7 });
    }
    box(x0, y1, z0 + .72, x1, y1 + .12, z0 + .8, W);
    box(x0, y1, z0 + h - .2, x1, y1 + .12, z0 + h - .1, W);
    KIT.hip(x0 + .2, y0 + .2, x1 - .2, y1 - .2, z0 + h, .45, [150, 156, 162], { tex: 'slate' });
    for (const [px, c] of [[x0 + .8, [40, 150, 72]], [x1 - .8, [40, 90, 170]]]) {
      line([px, y1 - .3, z0 + h + .35], [px, y1 - .3, z0 + h + 1.1], rgb(220, 220, 224));
      box(px, y1 - .3, z0 + h + .8, px + .38, y1 - .28, z0 + h + 1.08, c);
    }
  }
  function city() {
    const fy = x => shoreY(x) - B.side - .05; // the building line along the avenue
    // the front row, cross streets between the blocks; the Copacabana Palace among them
    const front = [[-7.2, -5.5, 6, 1], [-5.2, -4.0, 7, 3], [-2.9, -.7, 0, 0, 'palace'], [-.3, 1.0, 6, 5], [1.9, 3.9, 5, 2], [4.3, 5.3, 7, 6], [6.3, 8.2, 5, 4]];
    for (const [x0, x1, fl, c, kind] of front) {
      const y1 = Math.min(fy(x0), fy(x1));
      if (kind === 'palace') { copaPalace(x0, y1 - 2.3, x1, y1); continue; }
      tower(x0, y1 - 2.1, x1, y1, fl, TOWER[c], { awn: [c % 2 ? [40, 120, 90] : [214, 70, 58], [240, 236, 226]] });
    }
    // a taller second row behind, where it does not hide the bondinho's lower station
    for (const [x0, x1, fl, c] of [[-7.0, -4.6, 8, 6], [-3.6, -1.6, 7, 4]]) {
      const y1 = Math.min(fy(x0), fy(x1)) - 2.9;
      tower(x0, y1 - 1.7, x1, y1, fl, TOWER[c], { balEvery: 2, shops: false });
    }
    favela();
    // almond trees and flowering ipês in the side streets and the little square at the end of the avenue
    for (const [x, y, k] of [[8.9, .4, 1], [9.0, 1.9, 2], [-.1, -2.6, 3], [3.9, -2.4, 4], [-3.9, -1.0, 5], [1.5, -.6, 6], [7.6, -2.6, 7]]) {
      if (!ISL(x, y)) continue;
      KIT.tree(x, y, { scale: .62, leaves: k % 3 === 0 ? 'gold' : 'tropic', seed: k * 7, count: 70, h: 2.0 });
    }
  }
  // houses stacked up the hill: bare brick and bright paint, flat roofs with blue water tanks
  function favela() {
    const C = [[176, 96, 70], [176, 96, 70], [236, 196, 92], [120, 170, 206], [220, 130, 120], [130, 186, 130], [236, 232, 222], [190, 120, 168], [206, 104, 70]];
    let k = 0;
    for (let x = -13; x < -7.2; x += .6) for (let y = -1.4; y < 8.6; y += .62) {
      k++;
      const jx = x + (hash(k, 1) - .5) * .22, jy = y + (hash(k, 2) - .5) * .22;
      const hz = bump(PAVAO, jx + .25, jy + .25);
      if (!ISL(jx + .7, jy + .7) || hz < .35 || hash(k, 3) < .14 || isWater(jx + .6, jy + .6)) continue;
      if (Math.hypot(jx - PAVAO.cx, jy - PAVAO.cy) < 1.3) continue; // the wooded crown
      const z = Math.min(hz, bump(PAVAO, jx + .55, jy + .55), bump(PAVAO, jx, jy)) - .15, w = .46 + hash(k, 4) * .12, d = .46 + hash(k, 5) * .12, h = .42 + hash(k, 6) * .5;
      const c = C[(hash(k, 7) * C.length) | 0];
      box(jx, jy, z, jx + w, jy + d, z + h, c, { tex: c === C[0] ? 'brick' : 'plaster' });
      const id = emitter([255, 214, 150], 'window', { p: .6 });
      withEmit(id, () => paint('y', jy + d, jx + .12, jx + .24, z + h * .4, z + h * .4 + .14, [40, 38, 44], () => 0, { off: .02, k: K.GLASS }));
      if (hash(k, 8) > .45) { cylinder(jx + w * .7, jy + d * .4, z + h, z + h + .14, .09, [56, 104, 178]); disc(jx + w * .7, jy + d * .4, z + h + .14, .09, [66, 118, 190]); }
      if (hash(k, 9) > .85) line([jx + .1, jy + d, z + h + .28], [jx + w, jy + d, z + h + .28], rgb(60, 60, 60));
    }
  }

  /* ---------- the beach ---------- */
  const UMB = [[[222, 64, 54], [244, 240, 228]], [[40, 100, 180], [244, 240, 228]], [[244, 196, 50], [40, 140, 90]], [[236, 110, 40], [244, 214, 70]], [[60, 160, 170], [244, 240, 228]], [[200, 60, 120], [244, 200, 70]]];
  function umbrella(x, y, k) {
    const z = H(x, y), hgt = 1.05, R = .62, [c1, c2] = UMB[k % UMB.length], s = PX.step();
    line([x, y, z], [x, y, z + hgt + .1], rgb(220, 216, 206));
    const r1 = ramp(c1), r2 = ramp(c2);
    for (let r = s; r <= R; r += s * .8) for (let a = 0; a < 6.283; a += s / r) {
      const seg = Math.floor(a / 6.283 * 8), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, pz = z + hgt - r * .32 + (r > R - .05 ? -.03 : 0);
      const lit = 3.3 - Math.cos(a - 2.0) * .35 * (r / R);
      plotL(px, py, pz, seg % 2 ? r1 : r2, lit, F.UP, K.SOLID, .3);
    }
  }
  function towel(x, y, k) {
    const z = H(x, y) + .02, cs = [[226, 70, 70], [60, 120, 200], [240, 200, 60], [90, 180, 120], [240, 140, 180], [250, 250, 244]];
    const c1 = cs[k % 6], c2 = cs[(k + 3) % 6];
    slab(x, y, x + .7, y + .38, z, c1, { tex: (a) => ((a * 7 | 0) % 2 ? .3 : 0), L: 3.3 });
    slab(x + .5, y, x + .7, y + .38, z + .005, c2, { L: 3.3 });
  }
  function lifeguardPost(x, y, n) { // the posto: a white tower with a blue cabin and a flag
    const z = H(x, y);
    for (const [dx, dy] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) line([x + dx, y + dy, z], [x + dx * .7, y + dy * .7, z + 1.1], rgb(240, 240, 236));
    box(x - .35, y - .35, z + 1.1, x + .35, y + .35, z + 1.6, [244, 244, 240], { left: [40, 110, 180] });
    paint('y', y + .35, x - .2, x + .2, z + 1.25, z + 1.5, [40, 60, 90], () => 0, { off: .02, k: K.GLASS });
    slab(x - .42, y - .42, x + .42, y + .42, z + 1.62, [230, 70, 50]);
    line([x, y, z + 1.62], [x, y, z + 2.3], rgb(230, 230, 230));
    box(x, y, z + 2.0, x + .02, y + .38, z + 2.28, [244, 60, 50]);
  }
  function kiosk(x, y) { // a glass kiosk on the calçadão with a canopy, tables and little parasols
    const z = .16, G = [44, 120, 96];
    box(x - .45, y - .55, z, x + .45, y + .55, z + .2, [236, 232, 220]);
    withEmit(emitter([255, 220, 160], 'lamp'), () => {
      wall('y', y + .5, x - .4, x + .4, z + .2, z + .85, [150, 196, 200], { k: K.GLASS });
      wall('x', x + .4, y - .5, y + .5, z + .2, z + .85, [130, 180, 190], { k: K.GLASS });
    });
    box(x - .55, y - .7, z + .85, x + .55, y + .7, z + .98, G);
    paint('x', x + .55, y - .6, y + .6, z + .86, z + .97, [240, 236, 226], (a) => ((a * 6 | 0) % 2 ? 0 : null), { off: .01 });
    for (const [tx, ty] of [[x + 1.05, y - .5], [x + 1.05, y + .6]]) {
      line([tx, ty, z], [tx, ty, z + .75], rgb(220, 220, 220));
      revolve(tx, ty, [[z + .62, .34], [z + .78, .05]], [240, 236, 226]);
      cylinder(tx, ty, z + .3, z + .34, .2, [236, 232, 222]);
    }
  }
  function volleyNet(x, y) {
    const z = H(x, y);
    for (const dx of [-1.1, 1.1]) line([x + dx, y, z], [x + dx, y, z + 1.0], rgb(240, 240, 236));
    for (let k = 0; k < 3; k++) line([x - 1.1, y, z + .72 + k * .09], [x + 1.1, y, z + .72 + k * .09], k === 2 ? rgb(244, 244, 240) : rgb(60, 60, 66));
  }
  function cluster(fn, x, y, z, k) { PX.capture = []; fn(); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null; }
  // a coconut palm: a slender curved trunk and a compact crown of drooping fronds (smaller than the kit's, so the mosaic shows)
  function coconut(x, y, h, seed, lean) {
    const z0 = H(x, y) - .03, pt = t => [x + lean[0] * t * t, y + lean[1] * t * t, z0 + h * t];
    for (let k = 0; k < 20; k++) capsule(pt(k / 20), pt((k + 1) / 20), .11, .1, k % 3 ? [150, 128, 100] : [118, 100, 80], 'solid');
    const top = pt(1), G = [[36, 92, 56], [62, 132, 64], [124, 170, 76]];
    for (let fr = 0; fr < 11; fr++) {
      const a = fr / 11 * 6.283 + seed, up = .55 - hash(fr, seed) * .5, len = 1.0 + hash(fr, seed + 1) * .35;
      for (let q = 1; q <= 8; q++) {
        const t = q / 8, rr = len * t, px = top[0] + Math.cos(a) * rr, py = top[1] + Math.sin(a) * rr, pz = top[2] + Math.sin(up) * rr - t * t * .75;
        cluster(() => sphere(px, py, pz, .1 - t * .04, G[q % 3 === 0 ? 2 : t > .5 ? 1 : 0], 'leaf'), px, py, pz, fr * 31 + q + seed * 7);
        if (q % 2 === 0) for (const sd of [-1, 1]) {
          const lx = px - Math.sin(a) * .16 * sd, ly = py + Math.cos(a) * .16 * sd;
          cluster(() => sphere(lx, ly, pz - .1, .06, G[1], 'leaf'), lx, ly, pz, fr * 31 + q + sd + seed * 7);
        }
      }
    }
    for (let k = 0; k < 3; k++) sphere(top[0] + Math.cos(k * 2.1) * .12, top[1] + Math.sin(k * 2.1) * .12, top[2] - .1, .08, [120, 140, 60], 'solid');
  }
  function beach() {
    // palms along the calçadão's sand edge, two kiosks, lamps on the avenue's median
    const edge = x => shoreY(x) - B.kerb - .25;
    for (let x = -6.4; x < 9; x += 3.7) coconut(x, edge(x) + .45, 3.2 + hash(x * 9 | 0, 2) * .8, x * 3 | 0, [(hash(x * 9 | 0, 4) - .5) * .5, .35 + hash(x * 9 | 0, 3) * .3]);
    kiosk(-2.6, edge(-2.6) + .1);
    kiosk(5.4, edge(5.4) + .1);
    for (let x = -6.2; x < 9; x += 3.4) lamp(x, shoreY(x) - (B.cal + B.road) / 2, 2.2, { arm: [0, .35], iron: [60, 62, 68], r: 2.8 });
    // umbrellas and towels in loose rows on the dry sand
    let k = 0;
    for (let x = -7; x < 9.4; x += .95) for (const dd of [1.2, 2.1, 2.9]) {
      k++;
      const xx = x + (hash(k, 1) - .5) * .5, y = shoreY(xx) - dd + (hash(k, 2) - .5) * .5;
      if (!ISL(xx + .7, y + .7) || hash(k, 3) < .5 || hills(xx, y) > .1) continue;
      if (Math.abs(xx - 2.2) < 1.7 && dd < 2.5) continue; // room for the footvolley court
      if (Math.abs(xx + 4.6) < .9) continue;              // and the lifeguard post
      if (hash(k, 4) > .5) umbrella(xx, y, k); else towel(xx - .3, y - .2, k);
    }
    lifeguardPost(-4.6, shoreY(-4.6) - 1.6, 4);
    volleyNet(2.2, shoreY(2.2) - 1.7);
  }

  /* ---------- build ---------- */
  let statueLight = 0, cabinLight = 0;
  function build() {
    statueLight = emitter([255, 250, 236], 'lamp');
    cabinLight = emitter([255, 230, 170], 'lamp');
    ground();
    PX.curTag = tagOf('sugarloaf');
    solid(SUGAR.cx - SUGAR.rx * 1.2, SUGAR.cx + SUGAR.rx * 1.2, SUGAR.cy - SUGAR.ry * 1.2, SUGAR.cy + SUGAR.ry * 1.2, sugarH, sugarPaint);
    PX.curTag = 0;
    solid(URCA.cx - URCA.rx, URCA.cx + URCA.rx, URCA.cy - URCA.ry, URCA.cy + URCA.ry, urcaH, urcaPaint);
    PX.curTag = tagOf('cristo');
    solid(CORC.cx - CORC.rx, CORC.cx + CORC.rx, CORC.cy - CORC.ry, CORC.cy + CORC.ry, corcH, corcPaint, 1.0);
    PX.curTag = 0;
    // forest crowns at the feet of the hills and on the saddle between them
    treeBlobs(70, [-6, 10, -12.5, -3.6], 5);
    treeBlobs(30, [-13, -6.5, -9, 0], 9);
    // the stations and the cables between them
    PX.curTag = tagOf('bondinho');
    STA.urca[2] = urcaH(STA.urca[0], STA.urca[1]) - .05;
    STA.sugar[2] = sugarH(STA.sugar[0], STA.sugar[1]) - .05;
    station(...STA.urca, 1.0, .8, .55);
    station(...STA.sugar, 1.0, .8, .55);
    station(STA.vermelha[0], STA.vermelha[1], H(STA.vermelha[0], STA.vermelha[1]) + .3, 1.2, .9, .7);
    CAB.a = [STA.vermelha[0] - .1, STA.vermelha[1] - .2, H(STA.vermelha[0], STA.vermelha[1]) + 1.0];
    CAB.b = [STA.urca[0] + .3, STA.urca[1] + .1, STA.urca[2] + .45];
    CAB.c = [STA.sugar[0] - .3, STA.sugar[1], STA.sugar[2] + .45];
    cables(CAB.a, CAB.b, .35);
    cables(CAB.b, CAB.c, .7);
    PX.curTag = 0;
    const cz = corcH(CORC.cx, CORC.cy);
    tagged('cristo', () => cristo(CORC.cx, CORC.cy, cz - .05));
    tagged('city', city);
    tagged('copacabana', beach);
    // the Christ is floodlit at night
    light(CORC.cx + .6, CORC.cy + .6, cz + .4, 1.4, [255, 250, 230], 1);
  }
  const CAB = { a: null, b: null, c: null };

  /* ---------- what moves ---------- */
  let walkers = null, swimmers = null;
  const CARS = [[236, 196, 40], [236, 196, 40], [240, 240, 236], [180, 40, 40], [60, 90, 150], [236, 196, 40]];
  function vehicle(x, y, c, bus) { // a car or a bus driving along x
    const L = bus ? 1.6 : .8, W = .42, hh = bus ? .55 : .28, z = .1, x0 = x - L / 2, x1 = x + L / 2;
    withKind(K.ACTOR, () => {
      box(x0, y - W / 2, z + .06, x1, y + W / 2, z + hh, c);
      if (bus) wall('y', y + W / 2 + .01, x0 + .1, x1 - .1, z + .3, z + .48, [60, 76, 96], { k: K.GLASS });
      else {
        box(x0 + .22, y - W / 2 + .04, z + hh, x1 - .2, y + W / 2 - .04, z + hh + .18, c);
        wall('y', y + W / 2 - .03, x0 + .24, x1 - .22, z + hh + .02, z + hh + .15, [60, 76, 96], { k: K.GLASS });
        wall('x', x1 - .2, y - W / 2 + .06, y + W / 2 - .06, z + hh + .02, z + hh + .15, [70, 90, 110], { k: K.GLASS });
      }
    });
    contact(x, y, z, 3, 1);
  }
  function life(t) {
    if (!walkers) {
      const along = (d, z) => path([[-7.4, shoreY(-7.4) - d, z], [0, shoreY(0) - d, z], [9.2, shoreY(9.2) - d, z]]);
      walkers = LIFE.crowd([along(3.9, .16), along(4.5, .16), along(4.85, .16), along(.9, -.05), along(7.65, .15)], 16, { pace: .55, lane: .3, seed: 21,
        pal: k => (k % 4 === 0 ? { coat: [236, 70, 60], legs: [214, 164, 128] } : k % 4 === 1 ? { legs: [214, 164, 128] } : {}) });
      swimmers = Array.from({ length: 7 }, (_, k) => [-6 + hash(k, 1) * 14, hash(k, 2) * 6.28]);
    }
    walkers.draw(t);
    // the bondinho: two stages, cabins shuttling on each
    const p1 = Math.sin(t * .11) * .5 + .5, p2 = Math.sin(t * .08 + 1) * .5 + .5;
    PX.curTag = tagOf('bondinho');
    car(cablePoint([CAB.a[0], CAB.a[1] - .11, CAB.a[2]], [CAB.b[0], CAB.b[1] - .11, CAB.b[2]], .06 + p1 * .88, .35));
    car(cablePoint([CAB.b[0], CAB.b[1] + .11, CAB.b[2]], [CAB.c[0], CAB.c[1] + .11, CAB.c[2]], .05 + p2 * .9, .7));
    car(cablePoint([CAB.b[0], CAB.b[1] - .11, CAB.b[2]], [CAB.c[0], CAB.c[1] - .11, CAB.c[2]], .05 + (1 - p2) * .9, .7));
    PX.curTag = 0;
    // traffic on Avenida Atlântica, each carriageway its own way
    const m = (B.cal + B.road) / 2;
    for (let k = 0; k < 6; k++) {
      const dir = k % 2 ? 1 : -1, span = 21, x = ((t * (1.0 + k * .15) * dir + k * 4.1) % span + span) % span - 8.5;
      const d = dir > 0 ? (B.cal + m) / 2 : (m + B.road) / 2, y = shoreY(x) - d;
      if (x > -7.2 && x < 9.2) vehicle(x, y, CARS[k], k === 3);
    }
    // footvolley: four players and a ball over the net
    PX.curTag = tagOf('footvolley');
    const vy = shoreY(2.2) - 1.7, nz = H(2.2, vy), ph = (t * .55) % 2, side = ph < 1 ? 1 : -1, u = ph % 1;
    for (const [dx, dy, kk] of [[-.75, .3, 0], [-.6, -.35, 1], [.7, .25, 2], [.6, -.3, 3]]) {
      const jump = Math.max(0, Math.sin((t * 2.2 + kk) * 1.3)) ** 6 * .25;
      person(2.2 + dx, vy + dy, nz + jump, palette(40 + kk, { coat: kk < 2 ? [240, 200, 50] : [50, 110, 190], legs: [214, 164, 128] }), Math.floor(t * 6) + kk, dx < 0 ? 1 : -1, { still: jump > .02 });
    }
    sphere(2.2 - side * .75 * Math.cos(u * Math.PI), vy + .05, nz + .7 + Math.sin(u * Math.PI) * 1.1, .07, [250, 236, 80], 'solid');
    PX.curTag = 0;
    // swimmers bobbing beyond the break, and a surfer riding in
    for (const [x, ph2] of swimmers) {
      const y = shoreY(x) + 1.5 + Math.sin(t * .3 + ph2) * .2;
      if (!ISL(x, y)) continue;
      PX.project(x, y, WL + .02 + Math.max(0, Math.sin(t * 1.4 + ph2)) * .03);
      const ix = Math.round(PX.P.sx), iy = Math.round(PX.P.sy), d = PX.P.d + .05;
      dot(ix, iy, d, rgb(120, 80, 60)); dot(ix, iy - 1, d, rgb(60, 40, 34));
    }
    waves(t);
  }
  // waves roll in parallel to the shore, break into foam as they reach the sand, and a lace of foam washes up and back
  const SURF = { period: 1.3, speed: .36, reach: 4.4 };
  function waves(t) {
    const foam = ramp([240, 246, 244]), s = PX.step() * 1.4;
    for (let w = 0; w < 4; w++) {
      const off = SURF.reach - ((t * SURF.speed + w * SURF.period) % (SURF.period * 4));
      if (off < 0) continue;
      const breaking = off < 1.4;
      for (let x = -13; x < 13; x += s) {
        const sy = shoreY(x), y = sy + off + Math.sin(x * .7 + w) * .12;
        if (!ISL(x, y) || !isWater(x, y)) continue;
        const n = noise(x * 1.6 + w * 7, t * .5);
        if ((!breaking && n < .55) || (breaking && n < .2)) continue;
        plot(x, y, WL + .015, foam[breaking ? 4 : 3], F.UP, K.SOLID);
        if (breaking && n > .5) plot(x, y - .07, WL + .02, foam[4], F.UP, K.SOLID);
        if (off < .6 && n > .4) plot(x, y + .1, WL + .015, foam[3], F.UP, K.SOLID);
      }
      // the surfer rides the second wave in
      if (w === 1 && !breaking) {
        const sx = ((t * .25) % 14) - 6, sy2 = shoreY(sx) + off;
        if (ISL(sx, sy2)) {
          box(sx - .28, sy2 - .07, WL + .02, sx + .28, sy2 + .07, WL + .05, [246, 240, 226], { k: K.ACTOR });
          person(sx, sy2, WL + .05, palette(77, { coat: [30, 30, 36], legs: [30, 30, 36] }), 0, 1, { still: true, noShadow: true });
        }
      }
    }
    const sw = (Math.sin(t * .9) * .5 + .5) * .42;
    for (let x = -13; x < 13; x += PX.step() * 1.6) {
      const y = shoreY(x) - sw + Math.sin(x * 1.3 + t) * .05;
      if (!ISL(x, y) || hills(x, y) > .05 || noise(x * 2.5, t * .4) < .35) continue;
      plot(x, y, H(x, y) + .02, foam[4], F.UP, K.SOLID);
    }
  }

  CITIES.register({
    landmarks: LMK,
    alt: "里约热内卢",
    blurb: "Sugarloaf with the bondinho on its cables, Christ on Corcovado, the wave mosaic of the Copacabana promenade, umbrellas, footvolley and breaking surf, towers along Avenida Atlântica and a favela on the hill.",
    id: 'rio', name: 'Rio de Janeiro', title: 'RIO DE\nJANEIRO', native: 'Rio de Janeiro', country: 'Brazil', lat: -22.9068, lon: -43.1729,
    note: 'Sugarloaf · Bondinho · Copacabana', birds: 'white',
    skyTint: [90, 170, 220], hazeColor: [210, 222, 226], haze: .15,
    camera: { S: 9.2, cx: .8, cy: -.8, lift: -42, near: 13, far: -13 },
    layout: { phoneTop: 52, webLeft: 72, webTop: 11 },
    signature: { code: 1, temp: 31, feels: 35, hum: 70, clouds: 20, wind: 3.5, dir: 150, m: 15 * 60 + 30, rise: 5 * 60 + 5, set: 18 * 60 + 20, note: 'Summer on the calçadão', season: 'summer' },
    build, life,
  });
})();
