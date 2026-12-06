'use strict';
/* Hong Kong — the harbour front where the city's density meets the water: a wall of thin pastel towers
   and tong-lau tenements packed with windows, air-conditioners and laundry poles, neon signboards hung
   out over the street, a double-decker "ding ding" tram and a red Crown taxi below them, a promenade with
   railings and lamps, and Victoria Harbour crossed by the Star Ferry and a red-sailed junk. A green
   hillside climbs behind the towers. (The trams run on the Island side: this corner is a composite of
   both shores.) */
(function () {
  const LMK = [
    { id: "towers", name: "Towers", local: "大廈", stat: "built up, not out", text: "Thin towers stacked with air-conditioners, laundry poles and water tanks on the roofs." },
    { id: "neon", name: "Neon signs", local: "霓虹燈", stat: "fading since the 2010s", text: "Signboards hung out over the street once lit whole districts; most have been taken down for safety." },
    { id: "tram", name: "Ding-ding tram", local: "叮叮", stat: "since 1904", text: "Double-decker trams named for the sound of their bell." },
    { id: "ferry", name: "Star Ferry", local: "天星小輪", stat: "since 1888", text: "Green-and-white ferries have crossed Victoria Harbour since 1888." },
    { id: "junk", name: "Junk", local: "帆船", stat: "red batten sails", text: "The old trading ship of the South China Sea, now sailing the harbour for visitors." },
    { id: "taxi", name: "Red taxi", local: "的士", stat: "urban taxi", text: "City taxis are red; the fleet is mostly Toyota Crown Comfort." },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, tone, plot, plotL, wall, slab, box, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit, step, project, P, W, H, KZ, EMPTY } = PX;
  const { paint, lamp, palm, tree, bush, person, palette, path, contact, light, onWall, bench, parapet } = KIT;

  /* ---------- the plan: everything runs along x; the camera looks across it ---------- */
  const WL = -.6;                    // harbour water level
  const YF = -4.2;                   // the street wall (front of the tenement row)
  const YK = -3.3;                   // sidewalk kerb
  const YP = .9;                     // promenade kerb
  const YH = 4.6;                    // sea wall
  const TRACK = [-2.55, -1.3], LANE = .12, WIRE = 3.05;
  const FY = 9.7, JY = 6.5;          // the ferry's and the junk's courses
  const ISL = (x, y) => (Math.abs(x) / 13.6) ** 5 + (Math.abs(y) / 12.8) ** 5 <= 1 - (noise(x * .7, y * .7) - .5) * .05;
  const xEdge = y => 13.6 * Math.max(0, 1 - (Math.abs(y) / 12.8) ** 5) ** .2 - .2;
  // a green shoulder of the Peak climbs out of the back-left corner, behind the towers
  const onHill = (x, y) => x < -8.7 && y < -7.4;
  const hillH = (x, y) => {
    const f = Math.max(0, 1 - Math.hypot((x + 13.2) / 4.5, (y + 12.4) / 5));
    return f ** .8 * 12 + (noise(x * .55, y * .55) - .5) * .9 * f;
  };

  const C = {
    mint: [164, 206, 184], pink: [230, 172, 170], butter: [234, 214, 150], sky: [160, 192, 218], lilac: [196, 178, 212],
    salmon: [226, 150, 122], cream: [226, 216, 192], grey: [184, 182, 176], teal: [116, 170, 166], ochre: [214, 174, 110],
    greyblue: [150, 166, 182], peach: [236, 192, 160], seafoam: [150, 200, 196], rose: [214, 130, 128],
  };
  const ROOF = [168, 164, 158];
  const NEON = { pink: [255, 84, 184], cyan: [70, 232, 255], red: [255, 66, 58], amber: [255, 178, 54], green: [96, 255, 140], violet: [176, 110, 255], white: [236, 240, 255] };
  const SCHEMES = [
    { panel: [236, 230, 218], ink: [196, 36, 40], neon: NEON.red, tube: NEON.amber },
    { panel: [178, 34, 42], ink: [248, 214, 96], neon: NEON.amber, tube: NEON.red },
    { panel: [34, 52, 104], ink: [236, 236, 230], neon: NEON.cyan, tube: NEON.pink },
    { panel: [244, 206, 72], ink: [70, 40, 40], neon: NEON.pink, tube: NEON.amber },
    { panel: [32, 104, 72], ink: [240, 236, 220], neon: NEON.green, tube: NEON.white },
    { panel: [36, 32, 44], ink: [236, 92, 168], neon: NEON.pink, tube: NEON.cyan },
    { panel: [232, 232, 226], ink: [40, 76, 166], neon: NEON.violet, tube: NEON.cyan },
    { panel: [210, 60, 120], ink: [250, 240, 230], neon: NEON.white, tube: NEON.pink },
  ];
  // 5x5 glyph-like marks (they suggest characters; they are not meant to be read)
  const GLYPHS = [
    '11111100011000110001111111', '11111100011111110001111111', '11111101011111110101111111', '00100001001111100100001000',
    '11111001001111100100111110', '00100111110010001010100010', '00100111111010111111001000', '11111001000010000100111110',
    '00100101011010110101111110', '10111100011011110001101110', '01110001001111101010110110', '11110000101111101000011110',
    '10010111111001011111100100', '00100111110101011111001000', '11011010101111101010110110', '11111101001111100101111110',
  ].map(s => s.slice(0, 25));
  const GLYPH3 = ['111101111', '010111010', '111010111', '101111101', '111100111', '110011110', '111001111', '101010101'];

  /* ---------- emitters made at bake time and reused by life() ---------- */
  const POOL = [];
  let E = {};
  function makeEmitters() {
    POOL.length = 0;
    for (let k = 0; k < 40; k++) POOL.push(emitter([255, 188 + (k % 4) * 10, 110 + (k % 5) * 10], 'window', { p: .62 }));
    for (let k = 0; k < 26; k++) POOL.push(emitter([196 + (k % 3) * 12, 236, 230 + (k % 2) * 14], 'window', { p: .58 }));
    for (let k = 0; k < 8; k++) POOL.push(emitter([[140, 170, 255], [255, 140, 190], [180, 150, 255], [120, 230, 200]][k % 4], 'window', { p: .5 }));
    E = {
      tram: emitter([246, 236, 190], 'lamp'), head: emitter([255, 246, 210], 'lamp'), tail: emitter([255, 40, 40], 'lamp'),
      taxi: emitter([255, 236, 190], 'lamp'), ferry: emitter([255, 228, 168], 'lamp'), mast: emitter([255, 255, 236], 'lamp'),
      sail: emitter([214, 70, 56], 'lamp'), lantern: emitter([255, 170, 80], 'lamp'), beacon: emitter([255, 40, 40], 'lamp'),
      dest: emitter([255, 200, 70], 'lamp'), chase: emitter([255, 240, 140], 'neon'),
    };
  }
  const winEmit = (a, b) => POOL[(hash(a, b) * POOL.length) | 0];

  /* ---------- a shared scratch for hand-painted faces ---------- */
  const ST = { rp: null, L: 0, e: 0, k: 0 };
  function facePaint(axis, at, a0, a1, z0, z1, fn) {
    const s = step(), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      if (!fn(a, z)) continue;
      PX.curEmit = ST.e;
      if (axis === 'y') plotL(a, at, z, ST.rp, ST.L, f, ST.k); else plotL(at, a, z, ST.rp, ST.L, f, ST.k);
    }
    PX.curEmit = 0;
  }
  function leafBlob(x, y, z, r, c, k) {
    PX.capture = [];
    sphere(x, y, z, r, c, 'leaf');
    KIT.leaves.push({ pix: PX.capture, x, y, z, k });
    PX.capture = null;
  }

  /* ---------- ground: the street, the promenade, the harbour and the hill ---------- */
  function ground() {
    const SIDE = [190, 186, 178], ASPH = [100, 102, 112], GRANITE = [212, 206, 196], RAIL = [182, 184, 190];
    const PROM = [[186, 150, 128], [162, 160, 164], [204, 186, 160]];
    const fr = v => ((v % 1) + 1) % 1;
    terrain({
      x0: -14, x1: 14, y0: -13.2, y1: YH, inside: (x, y) => ISL(x, y) && y <= YH && !onHill(x, y),
      h: () => 0, skirt: { color: [126, 106, 92], lip: [178, 172, 162], bottom: -2.8, fray: true },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        if (y < YF - .02) return tone(ramp([126, 122, 120]), 2.1 + (noise(x, y) - .5) * .8, ix, iy);   // back lanes
        PX.TK.k = K.ROAD;
        if (y < YK) {                                       // square pavers, a few in brick red
          const cx = Math.floor(x / .42), cy = Math.floor((y - YF) / .42);
          if (fr(x / .42) < .1 || fr((y - YF) / .42) < .12) return tone(ramp(SIDE), 1.9, ix, iy);
          return tone(ramp(hash(cx, cy) < .12 ? [196, 150, 140] : SIDE), 2.6 + (hash(cx, cy) - .5) * .7, ix, iy);
        }
        if (y < YK + .14 || (y > YP - .14 && y < YP)) return tone(ramp(GRANITE), 2.9 + (hash(ix, iy) - .5) * .4, ix, iy);
        if (y < YP) {                                       // the carriageway
          for (const tc of TRACK) for (const sd of [-.36, .36]) {
            const d = Math.abs(y - tc - sd);
            if (d < .045) return tone(ramp(RAIL), 3.5, ix, iy);
            if (d < .1) return tone(ramp(ASPH), 1.3, ix, iy);
          }
          if (Math.abs(y - (YK + .3)) < .035 || Math.abs(y - (YK + .4)) < .035 || Math.abs(y - (YP - .3)) < .035 || Math.abs(y - (YP - .4)) < .035) return tone(ramp([236, 196, 70]), 3, ix, iy);
          if (x > 1.75 && x < 3.05 && fr((y - YK) / .36) < .5) return tone(ramp([232, 230, 222]), 3.1, ix, iy);   // zebra
          if (Math.abs(y + .62) < .04 && fr(x / 1.2) < .55) return tone(ramp([232, 230, 222]), 3, ix, iy);
          return tone(ramp(ASPH), 2.3 + (noise(x * 1.3, y * 1.3) - .5) * .8 + (hash(ix, iy) - .5) * .3, ix, iy);
        }
        if (y > YH - .28) return tone(ramp(GRANITE), 3 + (hash(ix, iy) - .5) * .4, ix, iy);   // sea-wall coping
        // the promenade: bands of pavers laid across it
        const band = Math.floor((x + 20) / 1.3), u = fr((x + 20) / 1.3);
        if (u < .05 || fr((y - YP) / .55) < .08) return tone(ramp(PROM[1]), 1.9, ix, iy);
        return tone(ramp(PROM[band % 3 === 1 ? 2 : band % 3 === 2 ? 1 : 0]), 2.6 + (hash(band, Math.floor(y / .55)) - .5) * .6, ix, iy);
      },
    });
    // Victoria Harbour
    const HARB = [[34, 74, 92], [44, 92, 108], [58, 112, 124], [84, 138, 146]];
    terrain({
      x0: -14, x1: 14, y0: YH, y1: 13.2, inside: (x, y) => ISL(x, y) && y > YH, h: () => WL, k: K.WATER,
      skirt: { bottom: -2.8, band: zz => (zz > WL - 1.0 ? [40, 92, 108] : zz > WL - 1.4 ? [70, 80, 78] : [126, 106, 92]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const v = .28 + clamp((y - YH) / 6, 0, 1) * .38 + (noise(x * .4, y * 1.1) - .5) * .4;
        return rgb(...HARB[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
    // the sea wall, its tide line and fenders
    const xe = xEdge(YH);
    wall('y', YH + .015, -xe, xe, WL, 0, [186, 180, 168], { tex: 'ashlar' });
    wall('y', YH + .02, -xe, xe, WL, WL + .16, [80, 96, 88], { tex: 'stone' });
    for (let x = -xe + .8; x < xe; x += 2.6) box(x, YH, WL + .1, x + .22, YH + .12, -.12, [52, 50, 54]);
    // a sampan moored off the sea wall, and two channel buoys
    sampan(-10.4, 5.5);
    for (const [bx, by, bc] of [[-4.6, 12.0, [56, 150, 80]], [10.6, 8.4, [204, 52, 46]]]) {
      if (!ISL(bx, by)) continue;
      cylinder(bx, by, WL - .05, WL + .3, .24, bc);
      cone(bx, by, WL + .3, WL + .75, .2, .04, bc);
      withEmit(emitter(bc[0] > bc[1] ? [255, 70, 60] : [90, 255, 120], 'flicker'), () => sphere(bx, by, WL + .82, .07, [240, 240, 220], 'solid'));
    }
    // the hill behind the towers
    terrain({
      x0: -14, x1: -8.7, y0: -13.2, y1: -7.4, inside: (x, y) => ISL(x, y) && onHill(x, y), h: hillH,
      skirt: { color: [184, 180, 166], bottom: 0, band: (zz, z) => (z - zz < .25 ? [128, 140, 98] : [186, 182, 168]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        PX.TK.k = K.GRASS;
        return tone(ramp([72, 112, 64]), 1.5 + nz * 1.2 + (noise(x * 2, y * 2) - .5) * 1.2, ix, iy);
      },
    });
    const GREENS = [[34, 86, 56], [58, 122, 64], [96, 150, 74], [126, 170, 86]];
    for (let gx = -13.6; gx < -8.8; gx += .55) for (let gy = -12.9; gy < -7.5; gy += .55) {
      const x = gx + (hash(gx * 10 | 0, gy * 10 | 0) - .5) * .4, y = gy + (hash(gy * 10 | 0, gx * 10 | 0) - .5) * .4;
      if (!ISL(x, y) || !onHill(x, y)) continue;
      const z = hillH(x, y), kk = (gx * 31 + gy * 17) | 0;
      for (let n = 0; n < 3; n++) {
        const r = .36 + hash(kk, n) * .26, c = GREENS[clamp(Math.floor(hash(kk, n + 5) * 3.2 + (n === 2 ? 1 : 0)), 0, 3)];
        leafBlob(x + (hash(kk, n + 9) - .5) * .5, y + (hash(kk, n + 13) - .5) * .5, z + .3 + n * .2 + hash(kk, n + 2) * .3, r, c, kk + n);
      }
    }
    // the Peak Tower's upturned bowl on the summit
    const px = -11.55, py = -10.75, pz = hillH(px, py) + .55;
    box(px - .45, py - .45, pz - 1.2, px + .45, py + .45, pz + .2, [196, 194, 188]);
    revolve(px, py, [[pz + .2, .45], [pz + .5, .5], [pz + .75, .9], [pz + .88, 1.02], [pz + .88, .82], [pz + .72, .5]], [222, 220, 214]);
  }

  function sampan(x, y) {
    const s = step(), hw = u => .42 * Math.sqrt(Math.max(0, 1 - (u / 1.25) ** 2)), dz = u => WL + .26 + .14 * (u / 1.25) ** 2;
    const rH = ramp([120, 90, 62]), rT = ramp([170, 130, 84]);
    for (let u = -1.25; u <= 1.25; u += s) {
      const w = hw(u), d = dz(u);
      for (let z = WL; z <= d; z += s) plotL(x + u, y + w, z, z > d - .05 ? rT : rH, level(0, 1, 0) - (z < WL + .06 ? .8 : 0), F.LEFT, K.SOLID);
      for (let v = -w; v <= w; v += s) plotL(x + u, y + v, d, rT, 2.6, F.UP, K.SOLID);
    }
    // its arched canopy of matting
    for (let a = 0; a <= Math.PI; a += .08) quadArc(x, y, a);
    line([x - 1.25, y, WL + .3], [x - 1.9, y - .4, 0], rgb(170, 160, 140));    // the mooring rope
  }
  function quadArc(x, y, a) {
    const r = .38, s = step(), yy = y - Math.cos(a) * r, zz = WL + .36 + Math.sin(a) * r, L = level(0, -Math.cos(a), Math.sin(a));
    for (let u = -.45; u <= .4; u += s) plotL(x + u, yy, zz, ramp([150, 124, 84]), L + ((((u + 1) / .12) | 0) % 2 ? -.3 : 0), F.ROUND, K.SOLID);
  }

  /* ---------- facades: a tight grid of windows, stains, slab lines ---------- */
  const GLASS = [[48, 56, 72], [60, 68, 84], [200, 192, 172], [146, 164, 176]];
  function bays(a0, a1, o) {
    const m = o.margin != null ? o.margin : .2, n = Math.max(1, Math.round((a1 - a0 - 2 * m) / (o.bay || .52)));
    return { m, n, bw: (a1 - a0 - 2 * m) / n };
  }
  function grid(axis, at, a0, a1, z0, z1, wallC, o = {}) {
    const s = step(), rw = ramp(wallC), f = axis === 'y' ? F.LEFT : F.RIGHT, gr = GLASS.map(ramp);
    const base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0);
    const st = o.storey || .62, ww = o.ww || .28, wh = o.wh || .32, zb = o.zb != null ? o.zb : z0, top = o.top != null ? o.top : z1;
    const { m, n, bw } = bays(a0, a1, o), seed = o.seed || 0, sill = (st - wh) * .6;
    for (let a = a0; a <= a1 + 1e-6; a += s) {
      const ca = (a - a0 - m) / bw, c = Math.floor(ca), fa = (ca - c) * bw, dc = Math.abs(fa - bw / 2);
      const inCol = c >= 0 && c < n && dc < ww / 2, nearCol = c >= 0 && c < n && dc < ww / 2 + .05;
      const streak = (noise(a * 1.9 + seed * 3.7, 1.3) - .5) * .7;
      for (let z = z0; z <= z1 + 1e-6; z += s) {
        const cz = (z - zb) / st, r = Math.floor(cz), fz = (cz - r) * st;
        let rp = rw, L = base, k = K.SOLID, e = 0;
        if (o.slot && a > o.slot[0] && a < o.slot[1]) {       // a deep light well: dark, a few small windows
          const ins = Math.min(a - o.slot[0], o.slot[1] - a);
          L = base - (ins < .05 ? .2 : 1.25) + (noise(a * 3, z * .5) - .5) * .4;
          if (ins > .07 && r >= 0 && z < top && fz > sill + .04 && fz < sill + wh - .04 && hash(r, seed + 3) < .55) { rp = gr[0]; k = K.GLASS; e = winEmit(seed * 5 + 99, r); L = base - .6; }
        } else if (inCol && r >= 0 && z < top && fz > sill && fz < sill + wh && !(o.skip && o.skip(r, c))) {
          const g = hash(seed * 31 + c, r * 7 + 11);
          rp = gr[g < .55 ? 0 : g < .75 ? 1 : g < .9 ? 2 : 3]; k = K.GLASS; e = winEmit(seed * 17 + c, r * 3 + seed);
          L = base + (fz > sill + wh * .55 ? .5 : 0);
        } else {
          L += streak * clamp((z1 - z) / 4, .3, 1) * .6 + (noise(a * .7 + seed, z * .35) - .5) * .5;
          if (o.tile) L += ((((a / .13) % 1) + 1) % 1 < .2 || (((z / .13) % 1) + 1) % 1 < .2) ? -.3 : (hash(a * 8 | 0, z * 8 | 0) - .5) * .3;
          if (r >= 0 && z < top && fz < .07) L -= .35;                                     // floor slab lines
          if (nearCol && r >= 0 && z < top && fz < sill && fz > sill - .3) L -= .3 * hash(seed + c, r); // stains under the sills
        }
        PX.curEmit = e;
        if (axis === 'y') plotL(a, at, z, rp, L, f, k); else plotL(at, a, z, rp, L, f, k);
      }
    }
    PX.curEmit = 0;
  }
  // air-conditioners, laundry poles and window cages on the same window grid
  const AC_C = [222, 222, 214], POLE = rgb(70, 66, 64);
  const CLOTH = [[240, 240, 236], [214, 64, 60], [70, 110, 186], [242, 204, 84], [236, 150, 176], [88, 150, 110], [240, 240, 236], [60, 60, 72]];
  function clutter(axis, at, a0, a1, rows, o) {
    const { m, n, bw } = bays(a0, a1, o), st = o.storey || .62, ww = o.ww || .28, wh = o.wh || .32, sill = (st - wh) * .6, seed = o.seed || 0, zb = o.zb;
    for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) {
      if (o.skip && o.skip(r, c)) continue;
      const ac = a0 + m + (c + .5) * bw, zw = zb + r * st + sill, h1 = hash(seed * 13 + c, r * 5 + 3), pa = o.ac != null ? o.ac : .22;
      if (o.slot && ac > o.slot[0] - .25 && ac < o.slot[1] + .25) continue;
      if (h1 < pa) {
        const side = hash(c, r + seed) < .5 ? -1 : 1, aa = ac + side * (ww / 2 + .16), z0 = zw + .02, z1 = z0 + .2;
        if (axis === 'y') box(aa - .13, at, z0, aa + .13, at + .2, z1, AC_C); else box(at, aa - .13, z0, at + .2, aa + .13, z1, AC_C);
      } else if (h1 < pa + (o.laundry || .05)) {
        const zp = zw + wh * .6, len = .55 + hash(c, r) * .25;
        line(onWall(axis, at, ac, zp, 0), onWall(axis, at + len, ac, zp, 0), POLE);
        for (let q = 0; q < 3; q++) {
          const d = .16 + q * (len - .2) / 2.5, col = CLOTH[(hash(c * 3 + q, r + seed) * CLOTH.length) | 0], hl = .14 + hash(q, c + r) * .14;
          line(onWall(axis, at + d, ac, zp - .02, 0), onWall(axis, at + d, ac, zp - hl, 0), ramp(col)[3]);
          line(onWall(axis, at + d + .06, ac, zp - .02, 0), onWall(axis, at + d + .06, ac, zp - hl, 0), ramp(col)[2]);
        }
      }
      if (o.cage && hash(seed + c * 5, r * 11) < o.cage) cage(axis, at, ac, zw, ww, wh);
    }
  }
  function cage(axis, at, ac, zw, ww, wh) {
    const d = .17, c = ramp([104, 108, 110]), a0 = ac - ww / 2 - .05, a1 = ac + ww / 2 + .05, z0 = zw - .06, z1 = zw + wh + .06;
    if (axis === 'y') box(a0 - .02, at, z1, a1 + .02, at + d + .03, z1 + .05, [126, 128, 124]); else box(at, a0 - .02, z1, at + d + .03, a1 + .02, z1 + .05, [126, 128, 124]);
    for (let a = a0; a <= a1 + 1e-6; a += .17) line(onWall(axis, at + d, a, z0, 0), onWall(axis, at + d, a, z1, 0), c[1]);
    line(onWall(axis, at + d, a0, z0, 0), onWall(axis, at + d, a1, z0, 0), c[2]);
  }
  function roofJunk(x0, y0, x1, y1, z, seed) {
    const R = k => hash(seed, k);
    const hw = .7 + R(1) * .4, hx = lerp(x0 + .25, x1 - hw - .25, R(2)), hy = lerp(y0 + .25, y1 - hw - .25, R(3));
    box(hx, hy, z, hx + hw, hy + hw * .9, z + .72, [206, 200, 188], { tex: 'plaster' });
    paint('y', hy + hw * .9, hx + .14, hx + .42, z, z + .55, [92, 80, 70], null, { off: .02 });
    // water tanks on legs
    const tx = R(4) < .5 ? x0 + .55 : x1 - .55, ty = lerp(y0 + .55, y1 - .55, R(5));
    for (const [dx, dy] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) line([tx + dx, ty + dy, z], [tx + dx, ty + dy, z + .32], rgb(80, 80, 84));
    cylinder(tx, ty, z + .32, z + .9, .33, R(6) < .5 ? [196, 214, 226] : [228, 222, 206]);
    cone(tx, ty, z + .9, z + 1.0, .33, .05, [180, 192, 198]);
    // antennas with their crossbars
    const na = 1 + (R(7) * 2.4 | 0);
    for (let k = 0; k < na; k++) {
      const ax = lerp(x0 + .25, x1 - .25, hash(seed + k, 8)), ay = lerp(y0 + .25, y1 - .25, hash(seed + k, 9)), ah = .9 + hash(seed, k + 10) * 1.3;
      line([ax, ay, z], [ax, ay, z + ah], rgb(92, 94, 102));
      for (let q = 1; q <= 3; q++) line([ax - .26 + q * .04, ay, z + ah - q * .2], [ax + .26 - q * .04, ay, z + ah - q * .2], rgb(120, 122, 130));
    }
    // a rooftop hut with a corrugated roof
    if (R(12) < .55) {
      const sx = lerp(x0 + .2, x1 - 1.3, R(13)), sy = y1 - 1.1;
      box(sx, sy, z, sx + 1.1, sy + .9, z + .55, [[120, 160, 150], [196, 120, 96], [150, 160, 190]][R(14) * 3 | 0], { tex: 'corrugated', noTop: true });
      slab(sx - .06, sy - .06, sx + 1.16, sy + .96, z + .58, [150, 150, 154], { tex: (x) => ((x * 6 % 1 + 1) % 1 < .3 ? .4 : -.2) });
    }
  }

  /* ---------- signs ---------- */
  // a board on a plane: axis 'x' = the plane x = at seen on its +x face (a runs along y);
  // axis 'y' = the plane y = at seen on its +y face (a runs along x). Border tube, panel, glyph strokes.
  function board(axis, at, a0, a1, z0, z1, o) {
    const s = step(), Wd = a1 - a0, Ht = z1 - z0, f = axis === 'y' ? F.LEFT : F.RIGHT;
    const rP = ramp(o.panel), rI = ramp(o.ink), rT = ramp(o.tubeDay || o.ink);
    const small = Math.min(Wd, Ht) < .75, gs = small ? 3 : 5, g = o.g || (small ? .11 : .15), cell = g * gs, gap = g * 1.4;
    const pad = small ? .09 : .16, tb = .07;
    const vert = Ht > Wd * 1.2;
    const span = (vert ? Ht : Wd) - 2 * pad, count = Math.max(1, Math.floor((span + gap) / (cell + gap)));
    const off = (span - (count * (cell + gap) - gap)) / 2 + pad, cross = ((vert ? Wd : Ht) - cell) / 2;
    const L0 = o.L != null ? o.L : (axis === 'y' ? 2.35 : 1.9), seed = o.seed || 0;
    const set = small ? GLYPH3 : GLYPHS;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      const u = a - a0, v = z1 - z;
      let rp = rP, L = L0, e = o.ePanel || 0, k = o.ePanel ? K.GLASS : K.SOLID;
      if (u < tb || u > Wd - tb || v < tb || v > Ht - tb) { rp = rT; L = L0 + .5; e = o.eTube || 0; k = K.SOLID; }
      else {
        const along = vert ? v : u, acr = vert ? u : v;
        const q = (along - off) / (cell + gap), idx = Math.floor(q), ga = (q - idx) * (cell + gap), gc = acr - cross;
        if (idx >= 0 && idx < count && ga < cell && gc >= 0 && gc < cell) {
          const G = set[(hash(seed, idx) * set.length) | 0];
          const row = Math.floor((vert ? ga : gc) / g), col = Math.floor((vert ? gc : ga) / g);
          if (G[row * gs + col] === '1') { rp = rI; L = L0 + .35; e = o.eInk || 0; k = K.SOLID; }
        }
      }
      PX.curEmit = e;
      if (axis === 'y') plotL(a, at, z, rp, L, f, k); else plotL(at, a, z, rp, L, f, k);
    }
    PX.curEmit = 0;
  }
  const signLights = [];
  function signEmitters(sc, seed, lightbox) {
    const mode = hash(seed, 3) < .22 ? 'flicker' : 'neon';
    return {
      eInk: lightbox ? 0 : emitter(sc.neon, mode),
      eTube: emitter(sc.tube, hash(seed, 4) < .12 ? 'flicker' : 'neon'),
      ePanel: lightbox ? emitter(lightbox, 'neon') : 0,
    };
  }
  // a signboard hung at right angles to the street wall, out over the street
  function blade(X, depth, z0, z1, si, seed, lightbox) {
    const sc = SCHEMES[si % SCHEMES.length], y0 = YF + .12, y1 = y0 + depth;
    const em = signEmitters(sc, seed, lightbox);
    board('x', X, y0, y1, z0, z1, { panel: lightbox ? [244, 240, 226] : sc.panel, ink: sc.ink, tubeDay: [150, 150, 156], seed, ...em });
    const iron = rgb(58, 56, 60);
    line([X, YF, z1 + .35], [X, y1 - .12, z1 + .02], iron);
    line([X, YF, z1 + .02], [X, y0, z1 + .02], iron);
    if (depth > 1.4) line([X, YF, z0 + .1], [X, y0, z0 + .1], iron);
    signLights.push([X + .25, (y0 + y1) / 2, z0 - .3, 2.0 + depth * .4, lightbox ? lightbox : sc.neon]);
  }

  /* ---------- the shops at the foot of the tenements ---------- */
  function shops(x0, x1, seed) {
    const n = Math.max(1, Math.round((x1 - x0) / 1.15)), w = (x1 - x0) / n, s = step();
    for (let k = 0; k < n; k++) {
      const a0 = x0 + k * w, a1 = a0 + w, hh = hash(seed + k, 5), type = hash(seed + k, 9);
      const glow = hh < .6 ? [255, 212, 150] : hh < .88 ? [222, 244, 236] : [255, 176, 160];
      const inner = hh < .6 ? [228, 204, 164] : [204, 216, 212];
      const e = emitter(glow, 'always');
      paint('y', YF, a0, a0 + .12, 0, 1.54, [150, 146, 140], null, { off: .02 });
      withEmit(e, () => paint('y', YF, a0 + .12, a1, 0, 1.5, inner, (a, z) => (z > 1.36 ? .45 : 0), { off: .015, k: K.GLASS }));
      // what is in the window, as silhouettes against the light
      const yy = YF + .03, gp = [[214, 64, 52], [240, 200, 80], [70, 120, 190], [90, 160, 100], [236, 236, 228], [200, 120, 160]];
      for (let a = a0 + .18; a <= a1 - .06; a += s) for (let z = .04; z <= 1.32; z += s) {
        let c = null, L = 2.2;
        if (type < .3) {                                       // roast geese hanging in a row over a counter
          const ra = ((a - a0) / .26) % 1, rz = z - 1.02;
          if (z < .62) { c = [104, 62, 44]; L = 1.6 + (z > .55 ? .8 : 0); }
          else if (rz > -.32 && rz < .22 && Math.abs(ra - .5) < .34 - Math.max(0, -rz) * .5) { c = [204, 112, 48]; L = 2.4 + (ra < .45 ? .6 : 0); }
          else if (z > 1.22 && Math.abs(ra - .5) < .05) { c = [60, 56, 56]; L = 1.2; }
        } else if (type < .7) {                                // shelves of goods
          const sh = ((z / .38) % 1);
          if (sh < .1) { c = [96, 90, 86]; L = 1.6; }
          else if (sh < .62 && z < 1.18) { const gi = hash(Math.floor(a / .1) + seed * 7, Math.floor(z / .38) + k * 5); if (gi < .78) { c = gp[(gi * 7.7 | 0) % gp.length]; L = 2.2 + (sh > .5 ? .5 : 0); } }
        } else if (type < .85) {                               // a roller shutter half down
          if (z > .78) { c = [158, 160, 166]; L = 2.4 + ((((z * 7) % 1) < .3) ? -.7 : 0); }
          else if (z < .45 && hash(Math.floor(a / .2), k) < .5) { c = [92, 80, 72]; L = 1.6; }
        } else {                                               // a cha chaan teng: counter, stools, menu boards
          if (z < .5) { c = [150, 70, 54]; L = 1.8; }
          else if (z > 1.05 && z < 1.3 && ((a - a0) % .5) < .38) { c = [244, 220, 110]; L = 2.8; }
        }
        if (c) plotL(a, yy, z, ramp(c), L, F.LEFT, K.SOLID);
      }
      light((a0 + a1) / 2, YF + .6, .3, 1.9, glow, .9);
    }
  }

  /* ---------- the street wall: tenements with shops, canopies, signs ---------- */
  const ROW_A = [
    [-13.1, -10.9, 6.2, C.grey, 'plain'], [-10.9, -8.5, 7.6, C.salmon, 'balcony'], [-8.5, -6.3, 5.6, C.mint, 'plain'],
    [-6.3, -3.5, 8.4, C.butter, 'tile'], [-3.5, -1.2, 6.6, C.pink, 'plain'], [-1.2, 1.4, 7.8, C.greyblue, 'balcony'],
    [1.4, 3.6, 5.8, C.ochre, 'plain'], [3.6, 6.6, 8.8, C.seafoam, 'tile'], [6.6, 8.9, 6.4, C.lilac, 'plain'],
    [8.9, 11.2, 7.4, C.cream, 'balcony'], [11.2, 13.2, 6.2, C.rose, 'plain'],
  ];
  function tenement(b, i) {
    const [x0, x1, h, c, style] = b, y0 = YF - 3, seed = 40 + i * 7;
    const g = { storey: .66, bay: .62, ww: .36, wh: .38, seed, zb: 2.3, margin: .18, top: h - .3, tile: style === 'tile' };
    const rows = Math.floor((h - .3 - 2.3) / .66);
    grid('y', YF, x0, x1, 1.5, h, c, g);
    grid('x', x1, y0, YF, 0, h, c, { ...g, seed: seed + 3 });
    shops(x0, x1, seed);
    box(x0 + .04, YF, 1.52, x1 - .04, YF + .55, 1.62, [196, 192, 184]);           // the canopy
    // the shop sign band above the canopy
    const sc = SCHEMES[(i * 3 + 1) % SCHEMES.length], lb = hash(i, 77) < .5 ? [250, 244, 220] : null;
    board('y', YF + .04, x0 + .1, x1 - .1, 1.68, 2.16, { panel: lb ? [240, 236, 222] : sc.panel, ink: sc.ink, tubeDay: [140, 140, 146], seed: seed + 1, ...signEmitters(sc, seed + 1, lb) });
    if (style === 'balcony') {
      for (let r = 0; r < rows; r++) {
        const z = 2.3 + r * .66;
        box(x0 + .08, YF, z - .06, x1 - .08, YF + .32, z, [200, 196, 188]);
        for (let a = x0 + .1; a <= x1 - .1; a += .2) line([a, YF + .3, z], [a, YF + .3, z + .3], rgb(84, 86, 90));
        line([x0 + .08, YF + .3, z + .32], [x1 - .08, YF + .3, z + .32], ramp([200, 196, 188])[3]);
      }
      clutter('y', YF, x0, x1, rows, { ...g, ac: .2, laundry: .12 });
    } else {
      clutter('y', YF, x0, x1, rows, { ...g, ac: .26, laundry: .14, cage: .18 });
    }
    clutter('x', x1, y0, YF, rows, { ...g, seed: seed + 3, ac: .2, laundry: .1 });
    slab(x0, y0, x1, YF, h, ROOF, { tex: (x, y) => (noise(x * 1.3, y * 1.3) - .5) * .7 });
    parapet(x0, y0, x1, YF, h, .26, c);
    roofJunk(x0 + .15, y0 + .15, x1 - .15, YF - .15, h, seed);
  }
  // the signboards, out over the street
  function streetSigns() {
    let si = 0;
    ROW_A.forEach((b, i) => {
      const [x0, x1, h] = b, w = x1 - x0, seed = 300 + i * 11;
      const X1 = x0 + .3 + hash(seed, 1) * .2;
      // toward the left the tall boards climb to the top floors: high enough for the harbour below to mirror them
      const z0 = 2.45 + hash(seed, 2) * .5, z1 = i <= 5 && i !== 2 ? h - .45 : Math.min(h - .5, z0 + 2.4 + hash(seed, 3) * 1.8);
      blade(X1, .95 + hash(seed, 4) * .25, z0, z1, si++, seed, hash(seed, 5) < .3 ? [255, 246, 214] : null);
      if (w > 2.1) {
        const X2 = x0 + w * .62 + hash(seed, 6) * .2;
        const zz0 = 3.3 + hash(seed, 7) * Math.max(0, h - 5.6), zz1 = zz0 + .8 + hash(seed, 8) * .3;
        blade(X2, 1.9 + hash(seed, 9) * 1.3, zz0, zz1, si++, seed + 5, hash(seed, 10) < .25 ? [255, 240, 200] : null);
        if (zz0 > 4.4) blade(X2 + .02, 1.1 + hash(seed, 11) * .5, 2.6, Math.min(zz0 - .4, 2.6 + 1.6), si++, seed + 9, null);
      }
    });
  }

  /* ---------- the towers behind ---------- */
  const ROW_B = [
    { x0: -8.5, x1: -5.6, y0: -11.0, y1: -7.6, h: 13.0, c: C.pink, wing: [-7.6, -6.2, .5, 11.6, C.peach] },
    { x0: -5.2, x1: -2.0, y0: -12.2, y1: -7.8, h: 16.2, c: C.mint, wing: [-4.6, -3.0, .5, 15.0, C.seafoam] },
    { x0: -1.6, x1: 1.6, y0: -11.6, y1: -7.6, h: 14.6, c: C.butter, slot: [-.22, .22] },
    { x0: 2.0, x1: 5.0, y0: -11.0, y1: -7.8, h: 15.4, c: C.sky, wing: [2.6, 4.2, .5, 13.8, C.greyblue] },
    { x0: 5.4, x1: 8.4, y0: -10.2, y1: -7.6, h: 12.6, c: C.lilac, slot: [6.7, 7.1] },
    { x0: 8.8, x1: 11.6, y0: -9.4, y1: -7.6, h: 10.8, c: C.peach, wing: [9.6, 10.8, .4, 9.6, C.salmon] },
  ];
  function tower(t, i) {
    const seed = 100 + i * 13, g = { storey: .6, bay: .5, ww: .27, wh: .3, seed, zb: .5, margin: .22, top: t.h - .4 };
    const rows = Math.floor((t.h - .4 - .5) / .6);
    const ym = (t.y0 + t.y1) / 2, sideSlot = t.y1 - t.y0 > 3 ? [ym - .22, ym + .22] : null;
    grid('y', t.y1, t.x0, t.x1, 0, t.h, t.c, { ...g, slot: t.slot });
    grid('x', t.x1, t.y0, t.y1, 0, t.h, t.c, { ...g, seed: seed + 5, slot: sideSlot });
    clutter('y', t.y1, t.x0, t.x1, rows, { ...g, ac: .2, laundry: .06, slot: t.slot });
    clutter('x', t.x1, t.y0, t.y1, rows, { ...g, seed: seed + 5, ac: .18, laundry: .08, slot: sideSlot });
    slab(t.x0, t.y0, t.x1, t.y1, t.h, ROOF, { tex: (x, y) => (noise(x * 1.3, y * 1.3) - .5) * .7 });
    parapet(t.x0, t.y0, t.x1, t.y1, t.h, .3, t.c);
    if (t.wing) {
      const [a0, a1, d, wh, wc] = t.wing, wg = { ...g, seed: seed + 9, top: wh - .3 };
      grid('y', t.y1 + d, a0, a1, 0, wh, wc, wg);
      grid('x', a1, t.y1, t.y1 + d, 0, wh, wc, { ...wg, margin: .1, bay: .5 });
      clutter('y', t.y1 + d, a0, a1, Math.floor((wh - .8) / .6), { ...wg, ac: .24, laundry: .1 });
      slab(a0, t.y1, a1, t.y1 + d, wh, ROOF);
    }
    // the roof: a lift room, tanks, antennas
    box(t.x0 + .5, t.y0 + .6, t.h, t.x0 + 1.7, t.y0 + 1.8, t.h + 1.0, [200, 196, 186], { tex: 'plaster' });
    roofJunk(t.x0 + .2, t.y0 + .2, t.x1 - .2, t.y1 - .2, t.h, seed);
  }

  /* ---------- street furniture ---------- */
  function furniture() {
    const xe = xEdge(YH) - .1, steel = [196, 204, 204];
    // harbour railing: posts and two rails
    const rp = ramp(steel);
    for (let x = -xe; x <= xe; x += .5) line([x, YH - .14, 0], [x, YH - .14, .95], rp[2]);
    line([-xe, YH - .14, .95], [xe, YH - .14, .95], rp[4]);
    line([-xe, YH - .14, .55], [xe, YH - .14, .55], rp[3]);
    // promenade lamps and a few benches
    for (const x of [-10.6, -4.8, 1.0, 6.8, 11.6]) lamp(x, YH - .5, 2.5, { iron: [52, 70, 72], lit: [255, 226, 170], r: 3.6 });
    for (const x of [-7.6, -1.9, 4.2, 9.4]) bench(x, YH - .75, 'x', [118, 88, 62]);
    palm(-8.6, 2.4, { h: 3.6, lean: [.4, -.2], seed: 2 });
    palm(3.2, 2.3, { h: 3.9, lean: [-.3, .3], seed: 5 });
    palm(9.8, 2.5, { h: 3.4, lean: [.3, .2], seed: 8 });
    for (const [x, y] of [[-8.6, 2.4], [3.2, 2.3], [9.8, 2.5]]) { box(x - .5, y - .5, 0, x + .5, y + .5, .35, [190, 184, 172]); bush(x, y, .45, [70, 120, 66], (x * 9) | 0, [230, 110, 150]); }
    tree(-12.0, 2.6, { leaves: 'tropic', scale: .9, seed: 4, h: 2.2 });
    // kerbside pedestrian railings, broken at the crossing
    const rk = ramp([170, 178, 178]);
    for (let x = -12.6; x <= 12.6; x += .5) { if (x > 1.5 && x < 3.3) continue; line([x, YK - .12, 0], [x, YK - .12, .7], rk[2]); }
    line([-12.6, YK - .12, .7], [1.5, YK - .12, .7], rk[4]); line([3.3, YK - .12, .7], [12.6, YK - .12, .7], rk[4]);
    line([-12.6, YK - .12, .42], [1.5, YK - .12, .42], rk[3]); line([3.3, YK - .12, .42], [12.6, YK - .12, .42], rk[3]);
    // tall street lamps reaching over the road
    for (const x of [-9.2, -1.4, 6.0, 12.0]) lamp(x, YK - .3, 3.7, { arm: [0, 1.4], iron: [86, 92, 96], lit: [255, 214, 150], r: 4.2 });
    // the overhead tram wires and their poles
    const wire = rgb(40, 40, 46);
    for (const tc of TRACK) line([-11.9, tc, WIRE], [12.2, tc, WIRE], wire);
    for (const x of [-11.9, -5.9, .2, 6.3, 12.2]) {
      capsule([x, YK - .2, 0], [x, YK - .2, 3.5], .06, .05, [70, 92, 84], 'solid');
      line([x, YK - .2, 3.35], [x, TRACK[1] + .2, WIRE + .12], wire);
      for (const tc of TRACK) line([x, tc, WIRE], [x, tc, WIRE + .1], wire);
    }
    // traffic lights at the crossing
    for (const [x, y] of [[1.6, YK - .25], [3.2, YP + .2]]) {
      capsule([x, y, 0], [x, y, 1.8], .05, .04, [60, 64, 66], 'solid');
      box(x - .1, y - .08, 1.4, x + .1, y + .08, 1.85, [40, 42, 46]);
      withEmit(emitter([80, 255, 140], 'always'), () => plot(x, y + .09, 1.5, rgb(80, 220, 120), F.LEFT));
      withEmit(emitter([255, 60, 50], 'always'), () => plot(x, y + .09, 1.75, rgb(120, 40, 40), F.LEFT));
    }
    // a green newspaper kiosk and a red post box on the promenade
    box(-5.8, 1.5, 0, -4.4, 2.4, 1.3, [54, 110, 78]);
    paint('y', 2.4, -5.7, -4.5, .5, 1.1, [236, 226, 196], (a) => (((a * 7) | 0) % 2 ? -.5 : .3), { off: .03 });
    box(-5.95, 1.35, 1.3, -4.25, 2.55, 1.4, [44, 92, 64]);
    capsule([-3.4, 1.4, 0], [-3.4, 1.4, .8], .2, .2, [196, 40, 44], 'solid');
  }

  /* ---------- big signs up high: rooftop boards and tall boards down the towers ---------- */
  function rooftopSign(x0, x1, y, zr, si, seed, chase) {
    const z0 = zr + .4, z1 = z0 + 1.15, sc = SCHEMES[si % SCHEMES.length], em = signEmitters(sc, seed, null);
    for (let x = x0 + .2; x < x1; x += .55) { line([x, y, zr], [x, y, z0], rgb(70, 70, 76)); line([x, y - .5, zr], [x, y, z0 + .3], rgb(70, 70, 76)); }
    board('y', y, x0, x1, z0, z1, { panel: sc.panel, ink: sc.ink, tubeDay: [150, 150, 160], seed, ...em, eTube: chase ? E.chase : em.eTube });
    signLights.push([(x0 + x1) / 2, y + .6, z0, 2.2, sc.neon]);
    if (chase) chaseBox = [x0, x1, y, z0, z1];
  }
  function towerSign(x0, x1, y, z0, z1, si, seed) {
    const sc = SCHEMES[si % SCHEMES.length];
    board('y', y + .05, x0, x1, z0, z1, { panel: sc.panel, ink: sc.ink, tubeDay: [150, 150, 160], seed, ...signEmitters(sc, seed, null) });
    signLights.push([(x0 + x1) / 2, y + .5, (z0 + z1) / 2, 2.4, sc.neon]);
  }
  function highSigns() {
    rooftopSign(3.9, 6.3, YF - .9, 8.8, 2, 901, true);
    rooftopSign(-10.6, -8.8, YF - 1.1, 7.6, 7, 911, false);
    rooftopSign(-6.0, -3.9, YF - 1.0, 8.4, 3, 921, false);
    towerSign(-8.46, -7.64, -7.6, 6.2, 10.8, 5, 931);
    towerSign(-4.45, -3.55, -7.3, 9.0, 14.2, 1, 941);
    towerSign(-1.5, -.95, -7.6, 7.6, 12.2, 4, 951);
  }
  let chaseBox = null;

  /* ---------- build ---------- */
  function build() {
    makeEmitters();
    signLights.length = 0;
    ground();
    tagged('towers', () => { ROW_B.forEach(tower); ROW_A.forEach(tenement); });
    tagged('neon', () => { streetSigns(); highSigns(); });
    furniture();
    for (const l of signLights) light(l[0], l[1], l[2], l[3], l[4], .85);
    bakeExtras();
  }

  /* ---------- reflections in the wet street, and the haze around neon ---------- */
  let RP = null, RW = null, NE = null, NEF = null, GL = null;
  const KER = [];
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const d = Math.hypot(dx, dy * 1.1);
    if (d > 0 && d < 3.2) KER.push(dx, dy, (1 - d / 3.2) ** 2 * .45);
  }
  function bakeExtras() {
    const { zb, wz, wx, wy, kind, face, emit } = PX, S = PX.cam.S, pairs = [], wts = [];
    for (let iy = 2; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
      const i = iy * W + ix;
      if (kind[i] !== K.ROAD || face[i] !== F.GROUND) continue;
      const w0 = wz[i];
      for (let k = 2; k < iy; k++) {
        const j = i - k * W;
        if (zb[j] === EMPTY) break;
        const hz = wz[j] - w0;
        if (hz <= .1) continue;
        if (Math.abs(k - 2 * hz * KZ * S) < 1.2 + k * .03) { pairs.push(i, j); wts.push(.35 + .65 * clamp((noise(wx[i] * .8 + 3, wy[i] * 1.6) - .25) * 2, 0, 1)); break; }
      }
    }
    RP = Int32Array.from(pairs); RW = Float32Array.from(wts);
    const ne = [];
    NEF = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) {
      const e = emit[i];
      if (!e) continue;
      const m = PX.emitters[e];
      if (m && (m.mode === 'neon' || m.mode === 'flicker')) { ne.push(i); NEF[i] = 1; }
    }
    NE = Int32Array.from(ne);
    if (!GL) GL = new Float32Array(W * H * 3);
  }
  function overlay(t, out) {
    const V = WX.V;
    if (V.wet > .04 && RP) {
      const amt = V.wet * (.45 + .5 * V.night), tq = Math.floor(t * 8);
      for (let p = 0, q = 0; p < RP.length; p += 2, q++) {
        const i = RP[p], sc = out[RP[p + 1]];
        if (!(sc >>> 24)) continue;
        // only what is brighter than the wet ground shows in it: neon and lit windows streak, the rest stays dark
        const dc = out[i], dr = dc & 255, dg = dc >> 8 & 255, db = dc >> 16 & 255, sr = sc & 255, sg = sc >> 8 & 255, sb = sc >> 16 & 255;
        const lift = Math.max(sr, sg, sb) - Math.max(dr, dg, db) - 20;
        if (lift <= 0) continue;
        const k = amt * RW[q] * clamp(lift / 80, 0, 1) * ((((i / W) | 0) + tq) % 4 === 0 ? .45 : 1);
        out[i] = rgb(lerp(dr, sr * .92, k), lerp(dg, sg * .9, k), lerp(db, sb * .95, k));
      }
    }
    const amt = V.lamps * (.16 + .7 * V.fog + .5 * V.drizzle + .3 * V.rain + .2 * V.storm);
    if (amt > .03 && NE) {
      GL.fill(0);
      for (let n = 0; n < NE.length; n++) {
        const i = NE[n], c = out[i], r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255;
        if (Math.max(r, g, b) < 120) continue;
        const ix = i % W, iy = (i / W) | 0;
        for (let q = 0; q < KER.length; q += 3) {
          const x = ix + KER[q], y = iy + KER[q + 1];
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const j = (y * W + x) * 3, w = KER[q + 2];
          GL[j] += r * w; GL[j + 1] += g * w; GL[j + 2] += b * w;
        }
      }
      const a = amt * .42;
      for (let i = 0, j = 0; i < W * H; i++, j += 3) {
        const gr = GL[j], gg = GL[j + 1], gb = GL[j + 2];
        if (gr + gg + gb < 6 || NEF[i]) continue;
        const o = out[i];
        if ((o >>> 24) === 255) out[i] = rgb((o & 255) + gr * a, (o >> 8 & 255) + gg * a, (o >> 16 & 255) + gb * a);
        else {
          const mx = Math.max(gr, gg, gb), al = clamp(mx * a / 255 * .9, 0, .55), oa = (o >>> 24) / 255;
          if (al <= oa) continue;
          out[i] = ((Math.round(al * 255) << 24) | (clamp(gb / mx * 255, 0, 255) << 16) | (clamp(gg / mx * 255, 0, 255) << 8) | clamp(gr / mx * 255, 0, 255)) >>> 0;
        }
      }
    }
  }

  /* ---------- what moves ---------- */
  const Ly = level(0, 1, 0), Lx = level(1, 0, 0);
  const LIVERY = [
    { body: [36, 112, 70], trim: [234, 224, 192], band: [36, 112, 70] },
    { body: [200, 52, 48], trim: [244, 232, 200], band: [246, 196, 64] },
  ];
  function tram(x, yc, dir, liv) {
    const hl = 2.55, xe = xEdge(yc + .5), xa = x - hl, xb = x + hl, x0 = Math.max(xa, -xe), x1 = Math.min(xb, xe);
    if (x1 - x0 < .08) return;
    const y0 = yc - .48, y1 = yc + .48;
    const rB = ramp(liv.body), rT = ramp(liv.trim), rN = ramp(liv.band), rG = ramp([54, 62, 78]), rD = ramp([40, 42, 46]);
    facePaint('y', y1, x0, x1, .16, 2.26, (a, z) => {
      const u = a - xa; ST.k = K.SOLID; ST.e = 0;
      if (z < .3) { ST.rp = rD; ST.L = Ly - .7; return true; }
      const lower = z > .66 && z < 1.06 && u > .45 && u < 4.65, upper = z > 1.5 && z < 1.92 && u > .2 && u < 4.9;
      if (lower || upper) {
        const pf = lower ? ((u - .45) % .52) : ((u - .2) % .47);
        if (pf > .08) { ST.rp = rG; ST.L = Ly + (lower ? (z > .92 ? .4 : 0) : (z > 1.8 ? .4 : 0)); ST.e = E.tram; ST.k = K.GLASS; return true; }
        ST.rp = rT; ST.L = Ly; return true;
      }
      if ((z > .6 && z < 1.12 && u > .35 && u < 4.75) || (z > 1.44 && z < 1.98)) { ST.rp = rT; ST.L = Ly; return true; }
      if (z > 1.16 && z < 1.4) { ST.rp = rN; ST.L = Ly + .2; return true; }          // the advertising band between decks
      if (z > 2.14) { ST.rp = rT; ST.L = Ly + .4; return true; }
      if (u > 4.72 && z < 1.3 && dir > 0) { ST.rp = rG; ST.L = Ly - .4; return true; } // the exit door at the front
      ST.rp = rB; ST.L = Ly + (z < .45 ? -.3 : 0); return true;
    });
    if (x1 >= xb - 1e-3) {
      facePaint('x', x1, y0, y1, .16, 2.26, (a, z) => {
        const v = a - y0; ST.k = K.SOLID; ST.e = 0;
        if (z < .3) { ST.rp = rD; ST.L = Lx - .5; return true; }
        if ((z > .66 && z < 1.08 && v > .1 && v < .86) || (z > 1.5 && z < 1.9 && v > .1 && v < .86)) { ST.rp = rG; ST.L = Lx + .5; ST.e = E.tram; ST.k = K.GLASS; return true; }
        if (z > 1.96 && z < 2.12 && v > .2 && v < .76) { ST.rp = ramp([60, 50, 40]); ST.L = Lx + 1; ST.e = E.dest; return true; }
        if (z > .36 && z < .46 && (v < .2 || v > .76)) { ST.rp = ramp([250, 240, 200]); ST.L = 3.5; ST.e = dir > 0 ? E.head : E.tail; return true; }
        ST.rp = z > 1.12 && z < 1.44 ? rN : (z > .6 && z < 1.1) || (z > 1.44 && z < 1.98) ? rT : rB; ST.L = Lx + .3; return true;
      });
    } else box(x1 - .02, y0, .16, x1, y1, 2.26, liv.body);
    slab(x0, y0 + .04, x1, y1 - .04, 2.3, [204, 206, 200]);
    const px = x - dir * .7, tx = px - dir * 1.25;
    if (Math.abs(px) < xe && Math.abs(tx) < xe) line([px, yc, 2.34], [tx, yc, WIRE], rgb(36, 36, 40));
    for (let a = x0 + .4; a < x1 - .2; a += .8) contact(a, yc + .35, 0, 3, 1);
  }
  function taxi(x, y, dir) {
    const xe = xEdge(y + .4) - .05, xa = x - 1, xb = x + 1, x0 = Math.max(xa, -xe), x1 = Math.min(xb, xe);
    if (x1 - x0 < .08) return;
    const RED = [204, 36, 40], SILVER = [214, 214, 220], rR = ramp(RED), rS = ramp(SILVER), rG = ramp([50, 58, 72]), rK = ramp([30, 30, 34]);
    const y0 = y - .37, y1 = y + .37, c0 = x - .5 - dir * .12, c1 = x + .42 - dir * .12;
    facePaint('y', y1, x0, x1, .12, .88, (a, z) => {
      ST.k = K.SOLID; ST.e = 0;
      if (z < .5) { ST.rp = rR; ST.L = Ly + (z < .24 ? -.6 : z > .44 ? .5 : 0); return true; }
      if (a < c0 || a > c1) return false;
      if (z > .84) { ST.rp = rS; ST.L = Ly + .6; return true; }
      const pf = (a - c0) / (c1 - c0);
      if (pf < .07 || pf > .93 || Math.abs(pf - .5) < .05) { ST.rp = rS; ST.L = Ly; return true; }
      ST.rp = rG; ST.L = Ly + (z > .72 ? .5 : 0); ST.k = K.GLASS; ST.e = E.taxi; return true;
    });
    if (x1 >= xb - 1e-3) facePaint('x', x1, y0, y1, .12, .5, (a, z) => {
      const v = a - y0; ST.k = K.SOLID; ST.e = 0; ST.rp = rR; ST.L = Lx + .3;
      if (z > .3 && z < .42 && (v < .16 || v > .58)) { ST.rp = ramp(dir > 0 ? [250, 240, 200] : [220, 40, 40]); ST.L = 3.4; ST.e = dir > 0 ? E.head : E.tail; }
      else if (z < .22) { ST.rp = rS; ST.L = Lx; }
      return true;
    });
    if (x1 >= c1) facePaint('x', c1, y0 + .05, y1 - .05, .5, .86, (a, z) => { ST.k = K.GLASS; ST.e = E.taxi; ST.rp = z > .82 ? rS : rG; ST.L = Lx + .6; return true; });
    slab(x0, y0, x1, y1, .5, RED);
    if (c1 > x0 && c0 < x1) slab(Math.max(c0, x0), y0 + .04, Math.min(c1, x1), y1 - .04, .88, SILVER);
    if (x > -xe && x < xe) withEmit(E.taxi, () => box(x - .14 - dir * .12, y - .1, .88, x + .14 - dir * .12, y + .1, 1.0, [244, 236, 214]));
    for (const wxp of [x - .62, x + .62]) if (wxp > -xe && wxp < xe) sphere(wxp, y1, .14, .15, rK, 'solid');
    contact(x, y + .3, 0, 5, 1);
  }
  // a red-topped public light bus
  function minibus(x, y) {
    const xe = xEdge(y + .45) - .05, xa = x - 1.05, xb = x + 1.05, x0 = Math.max(xa, -xe), x1 = Math.min(xb, xe);
    if (x1 - x0 < .08) return;
    const y0 = y - .42, y1 = y + .42, rC = ramp([236, 228, 198]), rR = ramp([200, 40, 40]), rG = ramp([50, 58, 72]), rK = ramp([30, 30, 34]);
    facePaint('y', y1, x0, x1, .14, 1.12, (a, z) => {
      const u = a - xa; ST.k = K.SOLID; ST.e = 0;
      if (z > .98) { ST.rp = rR; ST.L = Ly + .2; return true; }
      if (z > .6 && z < .92 && u > .25 && u < 1.95) { if (((u - .25) % .42) > .06) { ST.rp = rG; ST.L = Ly + (z > .8 ? .5 : 0); ST.e = E.taxi; ST.k = K.GLASS; return true; } }
      if (z < .3) { ST.rp = rK; ST.L = Ly; return true; }
      ST.rp = rC; ST.L = Ly + (z > .5 && z < .56 ? -.6 : 0); return true;
    });
    if (x1 >= xb - 1e-3) facePaint('x', x1, y0, y1, .14, 1.12, (a, z) => {
      const v = a - y0; ST.k = K.SOLID; ST.e = 0; ST.rp = z > .98 ? rR : rC; ST.L = Lx + .3;
      if (z > .6 && z < .95 && v > .08 && v < .76) { ST.rp = rG; ST.L = Lx + .6; ST.k = K.GLASS; ST.e = E.taxi; }
      else if (z > .32 && z < .42 && (v < .16 || v > .68)) { ST.rp = ramp([250, 240, 200]); ST.L = 3.4; ST.e = E.head; }
      return true;
    });
    slab(x0, y0, x1, y1, 1.12, [226, 222, 210]);
    for (const wxp of [x - .66, x + .66]) if (wxp > -xe && wxp < xe) sphere(wxp, y1, .15, .16, rK, 'solid');
    contact(x, y + .3, 0, 5, 1);
  }
  function ferry(x) {
    const s = step(), Lh = 2.9, B = .84;
    const hw = u => B * Math.sqrt(Math.max(0, 1 - (Math.abs(u) / Lh) ** 3));
    const dz = u => WL + .5 + .1 * (u / Lh) ** 2;
    const rG = ramp([40, 112, 76]), rR = ramp([150, 48, 44]), rW = ramp([240, 238, 228]), rD = ramp([120, 134, 124]);
    for (let u = -Lh; u <= Lh; u += s) {
      const w = hw(u), d = dz(u), dw = (hw(u + .02) - hw(u - .02)) / .04, nl = Math.hypot(dw, 1);
      for (const sd of [-1, 1]) {
        const nx = -dw / nl, ny = sd / nl;
        if (nx + ny < -.1) continue;
        const L = level(nx, ny, 0);
        for (let z = WL; z <= d; z += s) plotL(x + u, FY + sd * w, z, z < WL + .09 ? rR : z > d - .07 ? rW : rG, L + (z > d - .07 ? .3 : 0), F.ROUND, K.SOLID);
      }
      for (let v = -w; v <= w; v += s) plotL(x + u, FY + v, d, rD, 3.1, F.UP, K.SOLID);
    }
    const z0 = WL + .52;
    const deck = (xa, xb, ya, yb, za, zb, wa, wbz, pitch) => {
      facePaint('y', yb, xa, xb, za, zb, (a, z) => {
        ST.k = K.SOLID; ST.e = 0; ST.rp = rW; ST.L = Ly;
        if (z > wa && z < wbz) { const pf = ((a - xa) % pitch); if (pf > .07) { ST.rp = ramp([52, 66, 70]); ST.L = Ly + (z > (wa + wbz) / 2 ? .4 : 0); ST.e = E.ferry; ST.k = K.GLASS; } else { ST.rp = rG; } }
        else if (z < za + .06) { ST.rp = rG; ST.L = Ly - .2; }
        return true;
      });
      facePaint('x', xb, ya, yb, za, zb, (a, z) => {
        ST.k = K.SOLID; ST.e = 0; ST.rp = rW; ST.L = Lx + .2;
        if (z > wa && z < wbz && ((a - ya) % pitch) > .07) { ST.rp = ramp([52, 66, 70]); ST.L = Lx + .6; ST.e = E.ferry; ST.k = K.GLASS; }
        return true;
      });
    };
    deck(x - 2.35, x + 2.35, FY - .66, FY + .66, z0, z0 + .72, z0 + .24, z0 + .56, .34);
    slab(x - 2.4, FY - .7, x + 2.4, FY + .7, z0 + .74, [214, 222, 212]);
    deck(x - 1.95, x + 1.95, FY - .58, FY + .58, z0 + .74, z0 + 1.34, z0 + .94, z0 + 1.22, .3);
    box(x - 2.15, FY - .72, z0 + 1.34, x + 2.15, FY + .72, z0 + 1.42, [226, 230, 222], { left: [44, 116, 80], right: [44, 116, 80] });
    for (const e of [-1, 1]) {
      box(x + e * 1.55 - .25, FY - .38, z0 + 1.42, x + e * 1.55 + .25, FY + .38, z0 + 1.76, [240, 238, 228]);
      paint('y', FY + .38, x + e * 1.55 - .2, x + e * 1.55 + .2, z0 + 1.52, z0 + 1.68, [40, 50, 60], null, { off: .02 });
      line([x + e * 1.55, FY, z0 + 1.76], [x + e * 1.55, FY, z0 + 2.4], rgb(60, 62, 64));
      withEmit(E.mast, () => plot(x + e * 1.55, FY, z0 + 2.42, rgb(240, 240, 232)));
    }
    cylinder(x, FY, z0 + 1.42, z0 + 1.86, .16, [236, 228, 200]);
    cylinder(x, FY, z0 + 1.86, z0 + 1.98, .16, [40, 40, 44]);
    for (const a of [-1.3, -.4, .5, 1.4]) sphere(x + a, FY + .67, z0 + .14, .07, [236, 110, 50], 'solid');
  }
  function junk(x) {
    const s = step(), Lh = 2.3;
    const hw = u => .6 * (u < 0 ? 1 - (-u / 2.4) ** 4 * .3 : Math.sqrt(Math.max(0, 1 - (u / 2.45) ** 2)));
    const dz = u => WL + .4 + (u < -.8 ? .5 * ((-u - .8) / 1.5) ** 1.6 : 0) + (u > 1.3 ? .18 * ((u - 1.3) / 1) ** 2 : 0);
    const xe = xEdge(JY + .6);
    const rH = ramp([116, 58, 38]), rL = ramp([200, 150, 86]), rDk = ramp([70, 40, 30]), rDeck = ramp([150, 110, 76]);
    for (let u = -Lh; u <= Lh; u += s) {
      const px = x + u;
      if (Math.abs(px) > xe) continue;
      const w = hw(u), d = dz(u), dw = (hw(u + .02) - hw(u - .02)) / .04, nl = Math.hypot(dw, 1);
      for (const sd of [-1, 1]) {
        const nx = -dw / nl, ny = sd / nl;
        if (nx + ny < -.1) continue;
        const L = level(nx, ny, 0);
        for (let z = WL; z <= d; z += s) plotL(px, JY + sd * w, z, z < WL + .08 ? rDk : z > d - .07 ? rL : rH, L + (z > d - .07 ? .3 : 0) + (((z - WL) / .12 | 0) % 2 ? -.2 : 0), F.ROUND, K.SOLID);
      }
      for (let v = -w; v <= w; v += s) plotL(px, JY + v, d, rDeck, 3, F.UP, K.SOLID);
    }
    // the stern house with lanterns
    const sx0 = Math.max(x - 2.2, -xe), sx1 = Math.min(x - 1.2, xe);
    if (sx1 > sx0) {
      box(sx0, JY - .42, dz(-1.7), sx1, JY + .42, dz(-1.7) + .5, [130, 70, 44], { tex: 'wood' });
      withEmit(E.lantern, () => { if (Math.abs(x - 1.5) < xe) sphere(x - 1.5, JY + .45, dz(-1.7) + .35, .07, [255, 190, 100], 'solid'); });
    }
    // three masts and their battened fan sails, in deep red: each sail in its own plane, the fore one nearest
    // [mast u, height, foot length, head length, yard rise, plane offset, shade]
    const sails = [[-1.75, 2.0, .6, .78, .45, -.3, -.35], [.3, 3.25, 1.55, 1.85, .75, .1, 0], [1.75, 2.4, .95, 1.15, .5, .5, .3]];
    const rS = ramp([178, 44, 40]), batten = rgb(64, 30, 32), spar = rgb(88, 56, 36);
    for (const [mu, top, lf, lh, rise, off, shade] of sails) {
      const mx = x + mu, zf = dz(mu) + .42, zh = dz(mu) + top, yy = JY + off, nb = mu > 0 && top > 3 ? 7 : 5, bs = (zh - zf) / nb;
      const lenAt = t => lerp(lf, lh, t) + .2 * Math.sin(Math.PI * t);
      const slope = k => .1 + .35 * (k / nb) ** 1.4;                // the battens fan upward toward the leech
      if (Math.abs(mx) < xe) line([mx, yy - .02, dz(mu)], [mx + .04, yy - .02, zh + .35], spar);
      PX.curEmit = E.sail;
      for (let a = -.24; a <= lh + .3; a += s) {
        const px = mx - a;
        if (Math.abs(px) > xe) continue;
        for (let z = zf; z <= zh + rise + .05; z += s) {
          const t = clamp((z - zf) / (zh - zf), 0, 1);
          if (a > lenAt(t) || z > zh + rise * Math.max(0, a) / lh) continue;
          const kz = (z - zf - Math.max(0, a) * slope(clamp(t * nb, 0, nb))) / bs, fb = kz - Math.floor(kz);
          plotL(px, yy, z, rS, Ly + shade + Math.sin(fb * Math.PI) * .7 - .3 - (a > lenAt(t) - .08 ? .5 : 0), F.LEFT, K.SAIL);
        }
      }
      PX.curEmit = 0;
      // battens, the boom and the yard as dark hairlines in front of the cloth
      for (let k = 0; k <= nb; k++) {
        const z0 = zf + k * bs, t = k / nb, len = k === nb ? lh : lenAt(t) - .02, z1 = k === nb ? zh + rise : z0 + len * slope(k);
        const p0 = mx + .24, p1 = mx - len;
        const q0 = clamp(p0, -xe, xe), q1 = clamp(p1, -xe, xe);
        if (q0 - q1 < .05) continue;
        const zz = p => lerp(z0, z1, (p0 - p) / (p0 - p1));
        line([q0, yy + .3, zz(q0)], [q1, yy + .3, zz(q1)], k === 0 || k === nb ? spar : batten);
      }
    }
  }
  // what moves on the water mirrors in it too (the bake only mirrors what stands still)
  function mirrorBox(x0, x1, y0, y1, z0, z1, t) {
    let sx0 = 1e9, sx1 = -1e9, sy0 = 1e9, sy1 = -1e9;
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) {
      project(x, y, z);
      sx0 = Math.min(sx0, P.sx); sx1 = Math.max(sx1, P.sx); sy0 = Math.min(sy0, P.sy); sy1 = Math.max(sy1, P.sy);
    }
    const S = PX.cam.S, zb = PX.zb, bZ = RENDER.bZ, kind = PX.kind, pix = PX.pix, emit = PX.emit, ts = Math.floor(t * 10) / 10;
    for (let iy = Math.max(0, sy0 | 0); iy <= Math.min(H - 1, Math.ceil(sy1)); iy++) for (let ix = Math.max(0, sx0 | 0); ix <= Math.min(W - 1, Math.ceil(sx1)); ix++) {
      const i = iy * W + ix;
      if (zb[i] === bZ[i] || kind[i] === K.ACTOR || kind[i] === K.LEAF) continue;
      const hz = PX.wz[i] - WL;
      if (hz <= 0) continue;
      const iy2 = iy + Math.round(2 * hz * KZ * S), ix2 = ix + Math.round(Math.sin(ts * 2.2 + iy2 * .9) * .8);
      if (iy2 >= H || ix2 < 0 || ix2 >= W) continue;
      const j = iy2 * W + ix2;
      if (kind[j] !== K.WATER || zb[j] !== bZ[j] || (iy2 + Math.floor(ts * 3)) % 4 === 0) continue;
      const c = pix[i];
      pix[j] = rgb((c & 255) * .74, (c >> 8 & 255) * .78, (c >> 16 & 255) * .86); emit[j] = emit[i];
    }
  }

  let walkers = null, watchers = null;
  function life(t) {
    const V = WX.V;
    if (!walkers) {
      const prom = path([[-12.4, 3.6], [12.4, 3.6]]), prom2 = path([[-11.6, 2.05], [12, 2.05]]);
      const side = path([[-12.6, -3.75], [12.6, -3.75]]), cross = path([[2.4, -3.75], [2.4, 1.5], [2.4, 2.6]]);
      walkers = LIFE.crowd([prom, prom, prom2, side, side, side, cross], 22, { pace: .45, lane: .5, seed: 8 });
      watchers = [[-6.6, 1], [-6.1, -1], [5.4, 1], [7.9, -1]].map(([x, d], k) => ({ x, d, pal: palette(90 + k) }));
    }
    walkers.draw(t);
    const rainy = V.rain + V.drizzle > .25 || V.storm > .5;
    for (const w of watchers) person(w.x, YH - .4, 0, rainy ? { ...w.pal, umbrella: KIT.COATS[(w.x * 7 & 7) % KIT.COATS.length] } : w.pal, 0, w.d, { still: true, rain: rainy });
    // two trams the opposite ways, a taxi in the near lane
    PX.curTag = tagOf('tram');
    tram(((t * .85 + 20) % 44) - 22, TRACK[0], 1, LIVERY[0]);
    tram(22 - ((t * .7 + 7) % 44), TRACK[1], -1, LIVERY[1]);
    PX.curTag = tagOf('taxi');
    taxi(((t * 2.1 + 6) % 46) - 23, LANE, 1);
    PX.curTag = 0;
    minibus(((t * 2.1 + 29) % 46) - 23, LANE);
    // the Star Ferry shuttles across; the junk sails through
    const fx = 7.5 * Math.sin(t * .06 + .27);
    tagged('ferry', () => ferry(fx));
    mirrorBox(fx - 3, fx + 3, FY - .9, FY + .9, WL, WL + 2.5, t);
    const jx = ((t * .42 + 12) % 36) - 18;
    if (Math.abs(jx) < 16.5) { tagged('junk', () => junk(jx)); mirrorBox(jx - 2.6, jx + 2.6, JY - .7, JY + .7, WL, WL + 4.4, t); }
    // the rooftop sign's border lights chase; the aviation light on the tallest tower blinks
    if (chaseBox && V.lamps > .3) {
      const [x0, x1, y, z0, z1] = chaseBox, per = 2 * (x1 - x0 + z1 - z0), ph = (t * 1.6) % .5;
      for (let d = ph; d < per; d += .5) {
        let x, z;
        if (d < x1 - x0) { x = x0 + d; z = z1; } else if (d < x1 - x0 + z1 - z0) { x = x1; z = z1 - (d - (x1 - x0)); }
        else if (d < 2 * (x1 - x0) + z1 - z0) { x = x1 - (d - (x1 - x0 + z1 - z0)); z = z0; } else { x = x0; z = z0 + (d - 2 * (x1 - x0) - (z1 - z0)); }
        PX.curEmit = 0; plot(x, y + .02, z, rgb(40, 36, 50), F.LEFT, K.SOLID);
      }
    }
    if (V.night > .3 && Math.floor(t * 1.1) % 2 === 0) withEmit(E.beacon, () => sphere(-4.1, -11, 17.35, .1, [255, 60, 60], "solid"));
  }

  CITIES.register({
    landmarks: LMK,
    alt: "香港",
    blurb: "Victoria Harbour: thin towers stacked with air-conditioners and laundry poles, neon signboards hung over a tram street, ding-ding trams and a red taxi, the Star Ferry shuttling across and a junk with deep-red sails. Neon reflects in the wet street and the harbour.",
    id: 'hongkong', name: 'Hong Kong', native: '香港', country: 'Hong Kong SAR', lat: 22.2934, lon: 114.1694,
    title: 'HONG\nKONG', note: 'Victoria Harbour · Star Ferry · Neon', birds: 'dark',
    skyTint: [150, 186, 196], nightTint: [150, 44, 160], hazeColor: [214, 208, 198], haze: .1,
    camera: { S: 8.6, cx: 0, cy: 0, lift: 18, near: 14, far: -16 },
    layout: { phoneTop: 40, webLeft: 63, webTop: 2 },
    signature: { code: 51, temp: 19, feels: 19, hum: 86, clouds: 90, wind: 3, dir: 70, m: 21 * 60 + 20, rise: 6 * 60 + 42, set: 17 * 60 + 41, note: 'Neon in the drizzle', season: 'winter' },
    build, life, overlay,
  });
})();
