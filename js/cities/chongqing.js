'use strict';
/* Chongqing — the mountain city stacked in layers above its river: the Line 2 monorail coming out of a tunnel in
   the hill and running straight through a 19-storey block of flats at Liziba, Hongyadong's stilted houses stacked
   down the cliff in tiers of upturned eaves, the long stairs between the levels, a hot-pot shop, a red cable car
   leaving over the river, and the fog the city is named for, with every light glowing in it.

   What it is made of (a composite of places a few kilometres apart on the Yuzhong peninsula):
   - The ground is layers, not a plain: the river at the bottom, a riverside road, the cliff, the upper street on the
     hill top 7 units up, and a lower terrace on the right. Stone retaining walls (堡坎) hold every level; trees grow
     out of their tops. Stairs, not streets, join the levels.
   - Liziba: a residential slab of 19 storeys standing on the lower terrace; the station fills its 6th to 9th floors
     and the two concrete beams of the straddle monorail pass straight through it. Trains enter on one side and
     leave from the other; through the open station band you can see them stop inside. Grey-white trains,
     rubber-tyred, riding the beams on tall concrete piers.
   - Hongyadong: diaojiaolou (stilted houses) stacked in six tiers down the cliff from the upper street to the
     river road: dark timber posts, lattice windows, white plaster, balconies, grey tiled roofs whose corners turn
     up; after dark every eave is outlined in gold light and the whole cliff glows, doubled in the river.
   - The river with a red cable car crossing on its ropes (two cabins shuttling), a sightseeing boat, mid-rise
     towers packed on the slopes with air-conditioners and red rooftop signs, a hot-pot shop under a red signboard
     with steam rising from the pots. */
(function () {
  const LMK = [
    { id: 'liziba', name: 'Liziba Station', local: '李子坝站', stat: 'Line 2 · 19 storeys', text: 'The monorail runs straight through a block of flats; the station shares the building with the homes around it.' },
    { id: 'monorail', name: 'Line 2 monorail', local: '轻轨2号线', stat: 'straddle-beam monorail', text: 'China’s first monorail line: its trains ride on rubber tyres along a concrete beam.' },
    { id: 'hongyadong', name: 'Hongyadong', local: '洪崖洞', stat: 'stilted houses on a cliff', text: 'Diaojiaolou-style houses stacked down the cliff above the Jialing River; at night it lights up gold.' },
    { id: 'cablecar', name: 'Yangtze River Cableway', local: '长江索道', stat: 'since 1987', text: 'Two red cabins have shuttled commuters over the Yangtze since 1987; now it is one of the city’s sights.' },
    { id: 'stairs', name: 'Mountain-city stairs', local: '山城步道', stat: 'stairs, not streets', text: 'In a city built on hills, long flights of steps are the shortcuts between levels.' },
    { id: 'hotpot', name: 'Hot pot', local: '重庆火锅', stat: 'numbing and spicy', text: 'Beef tallow, chillies and Sichuan pepper simmer in one shared pot.' },
    { id: 'river', name: 'Two rivers', local: '两江', stat: 'Jialing and Yangtze', text: 'The Jialing River meets the Yangtze at Chaotianmen, the tip of the peninsula the old city stands on.' },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);

  const { F, K, ramp, rgb, level, hash, noise, fbm, clamp, lerp, tone, plot, plotL, slab, box, quad, sphere, capsule, line, terrain, emitter, withEmit, project, P, step, W, H, KZ, EMPTY } = PX;
  const { light, person, palette, path, screenDir, contact, dot } = KIT;
  const fr = v => ((v % 1) + 1) % 1;

  /* ---------- the plan: levels ---------- */
  const WL = -.6, YQ0 = 5.6, YQ1 = 6.3;        // the quay runs between the lower terrace's wall and the river
  const XH = -.8, YC = 1.6, ZH = 7.2, ZR = 2.0;  // the hill (x < XH, y < YC) is ZH high; the lower terrace ZR
  const YB = [-2.0, -3.2], ZB = 5.3;             // the two monorail beams and the height of their running surface
  const TW = { x0: 3.6, x1: 6.6, y0: -4.4, y1: -.8, st: .52, n: 19 };   // the Liziba block of flats
  const ST0 = 5, ST1 = 9;                        // station floors (0-based 5..8: the 6th to 9th)
  const zFloor = f => ZR + f * TW.st;
  const ISL = (x, y) => (Math.abs(x) / 13.2) ** 4 + (Math.abs(y) / 13.2) ** 4 <= 1 - (noise(x * .7 + 5, y * .7) - .5) * .05;
  const xEdge = y => 13.2 * Math.max(0, 1 - (Math.abs(y) / 13.2) ** 4) ** .25 - .15;
  const yEdge = x => 13.2 * Math.max(0, 1 - (Math.abs(x) / 13.2) ** 4) ** .25 - .15;
  // Hongyadong: six tiers stepping back up the cliff
  const HY = { x0: -12.3, x1: -1.3, n: 6, y0: 5.35, dy: .62, z0: 1.0, dz: 1.03, hw: .8 };
  const tierY = k => (k >= HY.n ? YC : HY.y0 - k * HY.dy), tierZ = k => HY.z0 + k * HY.dz;
  function G(x, y) {
    if (y > YQ1) return WL;
    if (y >= YQ0) return .25;
    if (x < XH) return y <= YC ? ZH : lerp(ZH, .25, (y - YC) / (YQ0 - YC));
    return ZR;
  }

  /* ---------- materials ---------- */
  const STONE = [170, 152, 130], CONC = [196, 194, 188], CONC_D = [150, 150, 150], WOOD = [92, 60, 44], WOOD_D = [56, 38, 32];
  const PLASTER = [234, 228, 214], TILE = [104, 106, 116], GOLDL = [255, 194, 92], RED = [196, 40, 40], ROCK = [150, 128, 104];
  const GLASS = [[52, 60, 76], [64, 72, 88], [188, 186, 170], [140, 156, 170]];

  /* ---------- painters ---------- */
  const Q = { rp: null, L: 0, k: 0, e: 0, d: .7 };
  const set = (rp, L, k = K.SOLID, e = 0, d = .7) => { Q.rp = rp; Q.L = L; Q.k = k; Q.e = e; Q.d = d; return true; };
  function face(axis, at, a0, a1, z0, z1, fn) {
    const s = step(), base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      if (!fn(a, z)) continue;
      PX.curEmit = Q.e;
      if (axis === 'y') plotL(a, at, z, Q.rp, base + Q.L, f, Q.k, Q.d); else plotL(at, a, z, Q.rp, base + Q.L, f, Q.k, Q.d);
    }
    PX.curEmit = 0;
  }
  // a tiled roof plane, tube tiles shed snow, the channels hold it
  function tiles(p0, U, V, color, o = {}) {
    const n = PX.normalOf(p0, [p0[0] + U[0], p0[1] + U[1], p0[2] + U[2]], [p0[0] + V[0], p0[1] + V[1], p0[2] + V[2]]);
    const rp = ramp(color), lu = Math.hypot(...U), lv = Math.hypot(...V), s = step() * .9, du = s / lu, dv = s / lv;
    const L0 = level(n[0], n[1], n[2]), fc = n[2] > .6 ? F.UP : n[1] > Math.abs(n[0]) ? F.LEFT : n[0] > .3 ? F.RIGHT : F.ROUND, pitch = o.pitch || .3;
    for (let u = 0; u <= 1 + 1e-6; u += du) for (let v = 0; v <= 1 + 1e-6; v += dv) {
      const a = u * lu, ph = fr(a / pitch), tube = ph < .36, seam = !tube && ph < .5, lift = o.lift ? o.lift(u, v) : 0;
      const L = L0 + (v * lv < .08 ? (tube ? .6 : -.6) : tube ? .4 : seam ? -.7 : -.05);
      plotL(p0[0] + U[0] * u + V[0] * v, p0[1] + U[1] * u + V[1] * v, p0[2] + U[2] * u + V[2] * v + lift, rp, L, fc, tube || seam ? K.SNOWLESS : K.ROOF, .25);
    }
  }
  function leafBlob(x, y, z, r, c, k) { PX.capture = []; sphere(x, y, z, r, c, 'leaf'); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null; }

  /* ---------- emitters shared by the facades ---------- */
  const POOL = [];
  let E = {};
  function makeEmitters() {
    POOL.length = 0;
    for (let k = 0; k < 36; k++) POOL.push(emitter([255, 186 + (k % 4) * 12, 106 + (k % 5) * 10], 'window', { p: .66 }));
    for (let k = 0; k < 18; k++) POOL.push(emitter([200 + (k % 3) * 10, 232, 236], 'window', { p: .6 }));
    E = {
      gold: emitter(GOLDL, 'lamp'), hyWin: emitter([255, 186, 96], 'window', { p: .95 }), hyWin2: emitter([255, 160, 80], 'always'),
      lantern: emitter([255, 70, 50], 'lamp'), station: emitter([236, 244, 255], 'always'), ad: emitter([120, 210, 255], 'neon'),
      head: emitter([255, 250, 220], 'lamp'), tail: emitter([255, 40, 40], 'lamp'), cab: emitter([255, 230, 180], 'lamp'),
      boat: emitter([255, 210, 130], 'lamp'), boatGold: emitter([255, 196, 90], 'lamp'), hot: emitter([255, 90, 60], 'neon'),
      beacon: emitter([255, 40, 40], 'lamp'), cableLamp: emitter([255, 220, 160], 'lamp'), stWall: emitter([196, 214, 236], 'lamp'),
    };
  }
  const winEmit = (a, b) => POOL[(hash(a, b) * POOL.length) | 0];

  /* ---------- the ground and the retaining walls ---------- */
  function ground(season) {
    const rQ = ramp([176, 170, 160]), rRoad = ramp([118, 116, 120]), rPave = ramp([186, 176, 162]), rRock = ramp(ROCK), rMoss = ramp([92, 120, 72]), rTop = ramp([172, 166, 156]);
    const green = season === 'winter' ? [86, 110, 70] : [74, 120, 64], rG = ramp(green);
    terrain({
      x0: -14, x1: 14, y0: -14, y1: YQ1, inside: (x, y) => ISL(x, y) && y <= YQ1, h: G,
      skirt: { color: [132, 106, 86], lip: [170, 160, 146], bottom: -2.8, fray: true },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        if (y >= YQ0) {                                         // the river road: slabs, a kerb of granite
          PX.TK.k = K.ROAD;
          if (y > YQ1 - .16) return tone(rQ, 3.3, ix, iy, .3);
          if (fr(x / .7) < .06 || fr(y / .35) < .08) return tone(rQ, 2.1, ix, iy, .4);
          return tone(rQ, 2.8 + (hash(Math.floor(x / .7), Math.floor(y / .35)) - .5) * .5, ix, iy, .5);
        }
        if (x < XH && y > YC) {                                 // the cliff under Hongyadong: sandstone and creepers
          const m = fbm(x * .8, y * 1.6);
          if (m > .58) { PX.TK.k = K.GRASS; return tone(rMoss, 2.0 + (m - .58) * 3 + (hash(ix, iy) - .5) * .8, ix, iy); }
          return tone(rRock, 1.8 + nz * .8 + (fr(z / .35) < .15 ? -.5 : 0) + (hash(ix, iy) - .5) * .5, ix, iy);
        }
        if (x < XH) {                                           // the hill top: the upper street and plazas
          PX.TK.k = K.ROAD;
          if (y > -1.3) { if (fr(x / .5) < .08 || fr(y / .5) < .08) return tone(rTop, 2.1, ix, iy, .4); return tone(rTop, 2.85 + (hash(Math.floor(x / .5), Math.floor(y / .5)) - .5) * .4, ix, iy, .5); }
          if (fbm(x * .4 + 3, y * .4) > .62) { PX.TK.k = K.GRASS; return tone(rG, 2.3 + (hash(ix, iy) - .5) * .8, ix, iy); }
          return tone(rRoad, 2.6 + (noise(x * .5, y * .5) - .5) * .6, ix, iy, .5);
        }
        PX.TK.k = K.ROAD;                                      // the lower terrace: a street, pavements
        if (y > 1.4 && y < 2.6) { if (Math.abs(y - 2.0) < .03 && fr(x / 1.2) < .5) return tone(ramp([236, 232, 220]), 3.2, ix, iy, .3); return tone(rRoad, 2.5 + (noise(x * .8, y) - .5) * .5, ix, iy, .5); }
        if (fr(x / .45) < .08 || fr(y / .45) < .08) return tone(rPave, 2.15, ix, iy, .4);
        return tone(rPave, 2.85 + (hash(Math.floor(x / .45), Math.floor(y / .45)) - .5) * .5, ix, iy, .5);
      },
    });
    // the river, with a cut-away band and the stone embankment above it
    const RIV = [[52, 74, 78], [62, 88, 90], [76, 104, 102], [96, 124, 118]];
    terrain({
      x0: -14, x1: 14, y0: YQ1, y1: 14, inside: (x, y) => ISL(x, y) && y > YQ1, h: () => WL, k: K.WATER,
      skirt: { bottom: -2.8, band: zz => (zz > WL - 1.0 ? [58, 84, 86] : zz > WL - 1.4 ? [80, 78, 72] : [132, 106, 86]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const v = .25 + clamp((y - YQ1) / 6, 0, 1) * .4 + (noise(x * .35, y * 1.2) - .5) * .4;
        return rgb(...RIV[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
    const xe = xEdge(YQ1);
    face('y', YQ1, -xe, xe, WL, .25, (a, z) => set(ramp([168, 160, 148]), z < WL + .18 ? -.8 : PX.TEX.ashlar(a, z) * .6, K.SOLID, 0, .4));
    // the retaining walls: the lower terrace over the river road, and the hill over the lower terrace
    const xr = xEdge(YQ0);
    face('y', YQ0, XH, xr, .25, ZR, (a, z) => wallStone(a, z));
    face('x', XH, -yEdge(XH) + .1, 4.55, ZR, ZH, (a, z) => {
      if (z > G(XH - .01, a) + .02) return false;
      const ph = portal(a, z);
      return ph === 2 ? false : ph === 1 ? true : wallStone(a, z);
    });
  }
  // the 堡坎: big blocks of grey-brown stone, weep holes, a stain of moss under each
  function wallStone(a, z) {
    const row = Math.floor(z / .42), u = a / .74 + (row & 1) * .5;
    const rS = ramp(STONE);
    if (fr(z / .42) < .1 || fr(u) < .06) return set(rS, -.6, K.SOLID, 0, .3);
    if (fr(u * 2) > .45 && fr(u * 2) < .55 && fr(z / .42) > .45 && fr(z / .42) < .62 && (row % 3 === 1)) return set(ramp([40, 36, 36]), 0, K.SOLID, 0, .2);
    const moss = noise(a * .9, z * .5) > .66;
    return set(moss ? ramp([96, 114, 78]) : rS, (hash(Math.floor(u), row) - .5) * .5, K.SOLID, 0, .4);
  }
  // the tunnel portal the monorail comes out of
  const PY0 = YB[1] - .62, PY1 = YB[0] + .62, PZ0 = ZB - 1.1, PZ1 = ZB + 1.45;
  function portal(a, z) {
    if (a < PY0 - .25 || a > PY1 + .25 || z < PZ0 - .2 || z > PZ1 + .3) return 0;
    const c = (PY0 + PY1) / 2, hw = (PY1 - PY0) / 2, zc = PZ1 - hw * .45, arch = z > zc ? Math.hypot((a - c) / hw, (z - zc) / (hw * .45)) : 0;
    if (a > PY0 && a < PY1 && z > PZ0 && arch < 1) return 2;
    const arch2 = z > zc ? Math.hypot((a - c) / (hw + .22), (z - zc) / (hw * .45 + .22)) : 0;
    if (a > PY0 - .22 && a < PY1 + .22 && z > PZ0 - .1 && arch2 < 1) { set(ramp(CONC), .35 + (fr(a / .5) < .08 ? -.4 : 0), K.SOLID, 0, .3); return 1; }
    return 0;
  }
  function tunnel() {
    const xb = XH - 1.6;
    face('x', xb, PY0, PY1, PZ0, PZ1, () => set(ramp([40, 40, 46]), 0, K.SOLID, 0, .3));
    face('y', PY0 + .01, xb, XH, PZ0, PZ1, (a, z) => set(ramp([70, 68, 70]), fr(a / .6) < .1 ? -.6 : -.2, K.SOLID, 0, .3));
    for (let x = xb + .3; x < XH; x += .6) withEmit(E.station, () => plot(x, PY0 + .02, PZ1 - .3, rgb(240, 240, 220), F.LEFT, K.SOLID));
  }

  /* ---------- facade grids (towers, blocks of flats) ---------- */
  function grid(axis, at, a0, a1, z0, z1, wallC, o = {}) {
    const s = step(), rw = ramp(wallC), f = axis === 'y' ? F.LEFT : F.RIGHT, gr = GLASS.map(ramp), base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0);
    const st = o.st || .52, ww = o.ww || .26, wh = o.wh || .28, zb = o.zb != null ? o.zb : z0, top = o.top != null ? o.top : z1, seed = o.seed || 0;
    const m = o.margin || .18, n = Math.max(1, Math.round((a1 - a0 - 2 * m) / (o.bay || .5))), bw = (a1 - a0 - 2 * m) / n, sill = (st - wh) * .55;
    for (let a = a0; a <= a1 + 1e-6; a += s) {
      const ca = (a - a0 - m) / bw, c = Math.floor(ca), dc = Math.abs((ca - c) * bw - bw / 2), inCol = c >= 0 && c < n && dc < ww / 2;
      for (let z = z0; z <= z1 + 1e-6; z += s) {
        if (o.hole && o.hole(a, z)) continue;
        const r = Math.floor((z - zb) / st), fz = (z - zb) - r * st;
        let rp = rw, L = base, k = K.SOLID, e = 0;
        if (inCol && r >= 0 && z < top && fz > sill && fz < sill + wh && !(o.skip && o.skip(r, c))) {
          const g = hash(seed * 31 + c, r * 7 + 11);
          rp = gr[g < .5 ? 0 : g < .72 ? 1 : g < .88 ? 2 : 3]; k = K.GLASS; e = winEmit(seed * 17 + c, r * 3 + seed); L = base + (fz > sill + wh * .55 ? .5 : 0);
        } else {
          L += (noise(a * .7 + seed, z * .3) - .5) * .5 + (noise(a * 2.3 + seed, 1.7) - .5) * .4 * clamp((z1 - z) / 4, .3, 1);
          if (r >= 0 && z < top && fz < .07) L -= .4;
          if (o.balc && r >= 0 && z < top && fz > sill + wh + .02 && fz < sill + wh + .1) L += .5;
        }
        PX.curEmit = e;
        if (axis === 'y') plotL(a, at, z, rp, L, f, k); else plotL(at, a, z, rp, L, f, k);
      }
    }
    PX.curEmit = 0;
  }
  // air-conditioners and laundry on a grid
  const CLOTH = [[240, 240, 236], [214, 64, 60], [70, 110, 186], [242, 204, 84], [236, 150, 176], [88, 150, 110]];
  function clutter(axis, at, a0, a1, rows, o) {
    const m = o.margin || .18, n = Math.max(1, Math.round((a1 - a0 - 2 * m) / (o.bay || .5))), bw = (a1 - a0 - 2 * m) / n, st = o.st || .52, seed = o.seed || 0, P3 = (a, d, z) => (axis === 'y' ? [a, at + d, z] : [at + d, a, z]);
    for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) {
      if (o.skip && o.skip(r, c)) continue;
      const ac = a0 + m + (c + .5) * bw, zw = o.zb + r * st + .06, h1 = hash(seed * 13 + c, r * 5 + 3);
      if (h1 < (o.ac ?? .22)) { const aa = ac + (hash(c, r + seed) < .5 ? -1 : 1) * .2; if (axis === 'y') box(aa - .12, at, zw, aa + .12, at + .18, zw + .17, [222, 222, 214]); else box(at, aa - .12, zw, at + .18, aa + .12, zw + .17, [222, 222, 214]); }
      else if (h1 < (o.ac ?? .22) + (o.laundry ?? .06)) {
        const zp = zw + .3; line(P3(ac, 0, zp), P3(ac, .5, zp), rgb(70, 66, 64));
        for (let q = 0; q < 3; q++) { const col = CLOTH[(hash(c * 3 + q, r + seed) * CLOTH.length) | 0]; line(P3(ac, .12 + q * .14, zp - .02), P3(ac, .12 + q * .14, zp - .16 - hash(q, c) * .1), ramp(col)[3]); }
      }
    }
  }
  function roofJunk(x0, y0, x1, y1, z, seed) {
    const R = k => hash(seed, k);
    const tx = lerp(x0 + .5, x1 - .5, R(4)), ty = lerp(y0 + .5, y1 - .5, R(5));
    for (const [dx, dy] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) line([tx + dx, ty + dy, z], [tx + dx, ty + dy, z + .3], rgb(80, 80, 84));
    PX.cylinder(tx, ty, z + .3, z + .82, .3, R(6) < .5 ? [196, 210, 220] : [226, 220, 204]);
    if (R(7) < .6) box(x0 + .3, y0 + .3, z, x0 + 1.3, y0 + 1.2, z + .7, [198, 194, 184]);
    const ax = lerp(x0 + .3, x1 - .3, R(8)), ay = lerp(y0 + .3, y1 - .3, R(9));
    line([ax, ay, z], [ax, ay, z + 1.1 + R(10)], rgb(92, 94, 102));
  }
  // a red rooftop sign of glyph-like marks (they suggest characters; they are not meant to be read)
  const GLYPHS = ['1111110001100011000111111', '1111110001111111000111111', '0010000100111110010000100', '1111100100111110010011111',
    '0010011111001000101010001', '1111100100001000010011111', '1011110001101111000110111', '0111000100111110101011011'];
  function roofSign(x0, x1, y, z, n, seed, col = [255, 60, 48]) {
    const g = .1, cell = g * 5, gap = .12, e = emitter(col, hash(seed, 2) < .3 ? 'flicker' : 'neon');
    for (let x = x0 + .2; x < x1; x += .6) line([x, y - .05, z], [x, y - .05, z + .2], rgb(70, 70, 76));
    for (let k = 0; k < n; k++) {
      const gx = x0 + k * (cell + gap), G1 = GLYPHS[(hash(seed, k) * GLYPHS.length) | 0];
      withEmit(e, () => face('y', y, gx, gx + cell, z + .2, z + .2 + cell, (a, zz) => {
        const c = Math.floor((a - gx) / g), r = 4 - Math.floor((zz - z - .2) / g);
        if (c < 0 || c > 4 || r < 0 || r > 4 || G1[r * 5 + c] !== '1') return false;
        return set(ramp(col.map(v => v * .8)), .4, K.SOLID, e, .2);
      }));
    }
  }
  function tower(x0, y0, x1, y1, z0, h, c, seed, o = {}) {
    const g = { st: .5, bay: .5, ww: .26, wh: .28, seed, zb: z0 + .3, top: z0 + h - .3, balc: o.balc };
    grid('y', y1, x0, x1, z0, z0 + h, c, g);
    grid('x', x1, y0, y1, z0, z0 + h, c, { ...g, seed: seed + 5 });
    const rows = Math.floor((h - .6) / .5);
    clutter('y', y1, x0, x1, rows, { ...g, ac: .2, laundry: .07 });
    clutter('x', x1, y0, y1, rows, { ...g, seed: seed + 5, ac: .16, laundry: .05 });
    slab(x0, y0, x1, y1, z0 + h, [176, 172, 166], { tex: (x, y) => (noise(x * 1.3, y * 1.3) - .5) * .6 });
    PX.withKind(K.SOLID, () => { box(x0, y1 - .14, z0 + h, x1, y1, z0 + h + .26, c); box(x1 - .14, y0, z0 + h, x1, y1, z0 + h + .26, c); });
    roofJunk(x0 + .2, y0 + .2, x1 - .2, y1 - .2, z0 + h, seed);
    if (o.sign) roofSign(x0 + .3, x1 - .3, y1 - .4, z0 + h + .1, o.sign, seed, o.signCol);
  }

  /* ---------- Hongyadong ---------- */
  // a pent roof over one module: tiles up the slope, the eave corners turned up, the edges outlined in gold light
  function pentRoof(a0, a1, ye, ze, yt, zt, seed) {
    const ov = .14, w = a1 - a0 + 2 * ov, up = (u) => { const d = Math.min(u, 1 - u) * w; return .2 * Math.max(0, 1 - d / .45) ** 2; };
    tiles([a0 - ov, ye, ze], [w, 0, 0], [0, yt - ye, zt - ze], TILE, { lift: (u, v) => up(u) * (1 - v) * (1 - v) });
    // the eave line and the two rakes in gold
    const s = step() * .7, gl = ramp(WOOD_D)[1];
    PX.curEmit = E.gold;
    for (let u = 0; u <= 1; u += s / w) plot(a0 - ov + u * w, ye + .02, ze + up(u) - .04, gl, F.LEFT, K.SNOWLESS);
    for (const u of [0, 1]) for (let v = 0; v <= 1; v += s / Math.abs(yt - ye)) plot(a0 - ov + u * w, lerp(ye, yt, v) + .01, lerp(ze, zt, v) + up(u) * (1 - v) * (1 - v) + .02, gl, F.LEFT, K.SNOWLESS);
    PX.curEmit = 0;
    void seed;
  }
  function hyModule(k, a0, a1, seed) {
    const yf = tierY(k), yb = tierY(k + 1), zf = tierZ(k), h = HY.hw + (hash(seed, 3) < .18 ? .55 : 0), tall = h > HY.hw;
    const rW = ramp(WOOD), rWd = ramp(WOOD_D), rP = ramp(PLASTER), rG = ramp([60, 50, 46]), rL = ramp([255, 214, 150]);
    const style = hash(seed, 5), we = hash(seed, 6) < .8 ? E.hyWin : E.hyWin2;
    face('y', yf, a0, a1, zf, zf + h, (a, z) => {
      const u = a - a0, hz = z - zf, bay = fr(u / .46);
      if (bay < .12) return set(rWd, -.1, K.SOLID, 0, .3);                                 // posts
      if (hz < .08 || (hz > h - .12)) return set(rW, hz < .08 ? -.3 : .1, K.SOLID, 0, .3);
      if (hz > h - .3) return set(rP, .2, K.SOLID, 0, .25);                                 // a white frieze under the eave
      if (style < .45) {                                                                    // lattice windows, lit from inside
        if (hz > .18) { const lat = fr(u / .11) < .25 || fr(hz / .11) < .25; return lat ? set(rW, .25, K.SOLID, 0, .2) : set(rL, -.25, K.GLASS, we, .2); }
        return set(rW, -.2, K.SOLID, 0, .3);
      }
      if (style < .75) {                                                                    // plaster panels in a timber frame, a shop below
        if (hz > .46) return Math.abs(fr(u / .46) - .56) < .05 || Math.abs(hz - .5) < .03 ? set(rW, 0, K.SOLID, 0, .3) : set(rP, (noise(a * 3, z * 3) - .5) * .2, K.SOLID, 0, .25);
        return set(rL, -.6, K.GLASS, we, .2);
      }
      if (hz > .2 && hz < h - .34 && bay > .24 && bay < .88) return set(rL, -.25, K.GLASS, we, .2);  // windows in timber boards
      return set(rW, fr(u / .1) < .2 ? -.3 : 0, K.SOLID, 0, .3);
    });
    face('x', a1, yb, yf, zf, zf + h, (a, z) => set(rWd, fr(a / .4) < .15 ? -.3 : 0, K.SOLID, 0, .3));
    // a balcony along the front on the upper tiers
    if (k > 0 && hash(seed, 7) < .7) {
      box(a0, yf, zf - .04, a1, yf + .26, zf + .02, [80, 56, 44]);
      for (let a = a0 + .05; a < a1; a += .16) line([a, yf + .26, zf], [a, yf + .26, zf + .26], ramp(WOOD)[1]);
      line([a0, yf + .26, zf + .28], [a1, yf + .26, zf + .28], ramp(WOOD)[3]);
    }
    // the roof: a pent roof back to the next tier, or a hipped pavilion roof on a taller module
    if (tall) {
      pentRoof(a0, a1, yf + .38, zf + h - .06, yb + .04, zf + h + .4, seed);
      box(a0 - .1, yb + .02, zf + h + .36, a1 + .1, yb + .16, zf + h + .5, TILE);
    } else {
      pentRoof(a0, a1, yf + .38, zf + h - .06, yb, tierZ(k + 1) + .02, seed);
    }
    // red lanterns under some eaves
    if (hash(seed, 8) < .55) for (const s of [.25, .75]) {
      const lx = lerp(a0, a1, s), lz = zf + h - .3;
      line([lx, yf + .3, lz + .25], [lx, yf + .3, lz + .1], rgb(40, 30, 30));
      withEmit(E.lantern, () => sphere(lx, yf + .3, lz, .1, [220, 46, 38], 'solid'));
    }
    return { yf, zf, h };
  }
  function hongyadong() {
    for (let k = 0; k < HY.n; k++) {
      let a = HY.x0 + (k % 2) * .5 + hash(k, 1) * .4, n = 0;
      while (a < HY.x1 - .8) {
        const w = Math.min(HY.x1 - a, 1.3 + hash(k * 13 + n, 2) * 1.2);
        hyModule(k, a, a + w, k * 31 + n);
        a += w + .1; n++;
      }
      // stilts and the open undercroft beneath the lowest tier
      if (k === 0) {
        for (let x = HY.x0 + .2; x < HY.x1; x += .55) capsule([x, tierY(0) - .05, .25], [x, tierY(0) - .05, tierZ(0)], .05, .05, WOOD_D, 'solid');
        face('y', tierY(0) - .4, HY.x0, HY.x1, .25, tierZ(0), (a, z) => (fr(a / 1.7) > .55 && z > .35 && z < .85 ? set(ramp([236, 190, 130]), 0, K.GLASS, E.hyWin, .3) : set(ramp([52, 44, 42]), 0, K.SOLID, 0, .3)));
        box(HY.x0, tierY(1), tierZ(0) - .08, HY.x1, tierY(0) + .02, tierZ(0), WOOD_D);
      }
    }
    // a gateway arch at the river road and a big lit sign board at the top
    const sg = emitter([255, 210, 120], 'neon');
    withEmit(sg, () => face('y', tierY(5) + .45, -8.4, -5.6, tierZ(5) + 1.0, tierZ(5) + 1.42, (a, z) => {
      const u = a + 8.4, v = z - tierZ(5) - 1.0;
      if (u < .05 || u > 2.75 || v < .04 || v > .38) return set(ramp([200, 150, 60]), .3, K.SOLID, sg, .2);
      const gi = Math.floor((u - .2) / .65), gu = fr((u - .2) / .65) * .65;
      if (gi >= 0 && gi < 4 && gu < .3) { const G1 = GLYPHS[(gi * 3 + 1) % GLYPHS.length], c = Math.floor(gu / .06), r = 4 - Math.floor((v - .05) / .06); if (c >= 0 && c < 5 && r >= 0 && r < 5 && G1[r * 5 + c] === '1') return set(ramp([255, 226, 160]), .5, K.SOLID, sg, .2); }
      return set(ramp([120, 40, 30]), -.2, K.SOLID, 0, .2);
    }));
    for (const x of [-8.2, -5.8]) line([x, tierY(5) + .44, tierZ(5) + .8], [x, tierY(5) + .44, tierZ(5) + 1.0], rgb(60, 50, 40));
    light(-6.5, 7.2, -.4, 6, [255, 190, 100], .9);
    for (let k = 0; k < HY.n; k += 2) light(-6.8, tierY(k) + .8, tierZ(k) + .2, 4.2, [255, 190, 100], .7);
  }

  // a hipped roof whose corners sweep up, its eaves and hips outlined in gold
  function hipUp(X0, Y0, X1, Y1, z0, rise, glow) {
    const hx = (X1 - X0) / 2, hy = (Y1 - Y0) / 2, m = Math.min(hx, hy), cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, Wd = X1 - X0, D = Y1 - Y0;
    const up = (u, w) => { const d = Math.min(u, 1 - u) * w; return .22 * Math.max(0, 1 - d / .5) ** 2; };
    const clipW = (u, v) => u * Wd >= v * m - 1e-3 && (1 - u) * Wd >= v * m - 1e-3, clipD = (u, v) => u * D >= v * m - 1e-3 && (1 - u) * D >= v * m - 1e-3;
    const fx = (u, v) => up(u, Wd) * (1 - v) * (1 - v), fy = (u, v) => up(u, D) * (1 - v) * (1 - v);
    tilesClip([X0, Y1, z0], [Wd, 0, 0], [0, -hy, rise], clipW, fx);
    tilesClip([X1, Y0, z0], [0, D, 0], [-hx, 0, rise], clipD, fy);
    tilesClip([X0, Y0, z0], [Wd, 0, 0], [0, hy, rise], clipW, fx);
    tilesClip([X0, Y0, z0], [0, D, 0], [hx, 0, rise], clipD, fy);
    const gl = ramp(WOOD_D)[1], s = step() * .7;
    PX.curEmit = glow ? E.gold : 0;
    for (let u = 0; u <= 1; u += s / Wd) plot(X0 + u * Wd, Y1 + .02, z0 + up(u, Wd) - .03, gl, F.LEFT, K.SNOWLESS);
    for (let u = 0; u <= 1; u += s / D) plot(X1 + .02, Y0 + u * D, z0 + up(u, D) - .03, gl, F.RIGHT, K.SNOWLESS);
    const ra = [cx - (hx - m), cy - (hy - m), z0 + rise], rb = [cx + (hx - m), cy + (hy - m), z0 + rise];
    for (const [a, b] of [[[X0, Y1, z0 + .22], ra], [[X1, Y1, z0 + .22], rb], [[X1, Y0, z0 + .22], rb]]) line(a, b, gl);
    PX.curEmit = 0;
    box(Math.min(ra[0], rb[0]) - .05, Math.min(ra[1], rb[1]) - .05, z0 + rise - .03, Math.max(ra[0], rb[0]) + .05, Math.max(ra[1], rb[1]) + .05, z0 + rise + .08, TILE);
  }
  function tilesClip(p0, U, V, clip, lift) {
    const n = PX.normalOf(p0, [p0[0] + U[0], p0[1] + U[1], p0[2] + U[2]], [p0[0] + V[0], p0[1] + V[1], p0[2] + V[2]]);
    const rp = ramp(TILE), lu = Math.hypot(...U), lv = Math.hypot(...V), s = step() * .9, L0 = level(n[0], n[1], n[2]), fc = n[2] > .6 ? F.UP : F.ROUND;
    for (let u = 0; u <= 1 + 1e-6; u += s / lu) for (let v = 0; v <= 1 + 1e-6; v += s / lv) {
      if (!clip(u, v)) continue;
      const ph = fr(u * lu / .3), tube = ph < .36, seam = !tube && ph < .5;
      plotL(p0[0] + U[0] * u + V[0] * v, p0[1] + U[1] * u + V[1] * v, p0[2] + U[2] * u + V[2] * v + lift(u, v), rp, L0 + (v * lv < .08 ? (tube ? .6 : -.6) : tube ? .4 : seam ? -.7 : -.05), fc, tube || seam ? K.SNOWLESS : K.ROOF, .25);
    }
  }
  // a pavilion of two sweeping roofs, as on the top of Hongyadong
  function pavilion(cx, cy, z, s) {
    const rW = ramp(WOOD), rL = ramp([255, 214, 150]);
    const body = (r, z0, z1) => {
      box(cx - r, cy - r, z0, cx + r, cy + r, z1, WOOD, { noTop: true });
      for (const axis of ['y', 'x']) face(axis, (axis === 'y' ? cy : cx) + r + .01, (axis === 'y' ? cx : cy) - r + .08, (axis === 'y' ? cx : cy) + r - .08, z0 + .1, z1 - .12, (a, zz) => (fr(a / .12) < .25 || fr(zz / .12) < .25 ? set(rW, .25, K.SOLID, 0, .2) : set(rL, -.25, K.GLASS, E.hyWin, .2)));
    };
    body(s, z, z + .9);
    hipUp(cx - s - .4, cy - s - .4, cx + s + .4, cy + s + .4, z + .9, .42, true);
    body(s * .62, z + 1.15, z + 1.8);
    hipUp(cx - s * .62 - .34, cy - s * .62 - .34, cx + s * .62 + .34, cy + s * .62 + .34, z + 1.8, .7, true);
    sphere(cx, cy, z + 2.62, .09, [220, 180, 90], 'solid');
    line([cx, cy, z + 2.5], [cx, cy, z + 2.85], ramp([220, 180, 90])[3]);
  }

  /* ---------- the hill top: the upper street, its shops and the towers behind ---------- */
  function hillTop() {
    // a row of shops facing the upper street
    let x = -12.4;
    while (x < -1.6) {
      const w = Math.min(-1.4 - x, 1.4 + hash(x * 7 | 0, 1) * 1.1), c = [[214, 196, 170], [190, 178, 166], [226, 214, 196], [176, 160, 150]][(hash(x * 3 | 0, 2) * 4) | 0];
      const h = 1.6 + hash(x * 5 | 0, 3) * .9, y1 = -1.3, y0 = -3.0;
      box(x, y0, ZH, x + w, y1, ZH + h, c, { tex: 'plaster', noTop: true });
      slab(x, y0, x + w, y1, ZH + h, [168, 164, 158]);
      const e = winEmit(x * 9 | 0, 4);
      face('y', y1 + .01, x + .12, x + w - .12, ZH + .1, ZH + .95, (a, z) => set(ramp([236, 220, 186]), z > ZH + .8 ? .4 : -.2, K.GLASS, e, .3));
      const sc = [[200, 40, 40], [40, 90, 170], [230, 180, 40], [40, 130, 90]][(hash(x * 11 | 0, 5) * 4) | 0], se = emitter(sc.map(v => Math.min(255, v + 60)), hash(x * 7 | 0, 6) < .25 ? 'flicker' : 'neon');
      face('y', y1 + .03, x + .15, x + w - .15, ZH + 1.0, ZH + 1.3, (a, z) => set(ramp(sc), fr((a - x) / .22) < .45 && Math.abs(z - ZH - 1.15) < .07 ? .9 : 0, K.SOLID, se, .2));
      windows2('y', y1, x + .15, x + w - .15, ZH + 1.45, ZH + h - .15, x);
      x += w + .02;
    }
    // railings along the cliff edge, lamps
    const rk = ramp([200, 196, 188]);
    for (let a = -12.2; a < XH - .1; a += .4) line([a, YC - .08, ZH], [a, YC - .08, ZH + .55], rk[2]);
    line([-12.2, YC - .08, ZH + .56], [XH - .1, YC - .08, ZH + .56], rk[4]);
    for (let a = -11.4; a < -1; a += 3.2) KIT.lamp(a, YC - .4, 2.2 + ZH, { iron: [60, 64, 70], r: 2.8 });
    // the towers on the hill
    tower(-11.8, -9.6, -8.8, -4.0, ZH, 3.6, [214, 206, 196], 201, { sign: 3, balc: true });
    tower(-8.2, -12.2, -4.8, -6.6, ZH, 4.6, [196, 206, 214], 211, { sign: 4, signCol: [255, 210, 70] });
    tower(-4.2, -9.2, -1.3, -4.0, ZH, 2.6, [222, 212, 190], 221, { balc: true, sign: 2, signCol: [80, 220, 255] });
    huangjue(-1.6, -4.8, ZH, 1.0, 3); huangjue(-12.4, -1.8, ZH, .9, 4);
  }
  function windows2(axis, at, a0, a1, z0, z1, seed) {
    const n = Math.max(1, Math.round((a1 - a0) / .55));
    for (let c = 0; c < n; c++) for (let z = z0; z + .4 < z1; z += .62) {
      const ac = a0 + (c + .5) * (a1 - a0) / n, e = winEmit(seed * 7 + c, z * 10 | 0);
      face(axis, at + .01, ac - .14, ac + .14, z, z + .34, (a, zz) => set(ramp(GLASS[(hash(c, z * 9 | 0) * 2) | 0]), zz > z + .22 ? .5 : 0, K.GLASS, e, .2));
    }
  }
  // the huangjue tree (Ficus virens), the city tree, spreading over retaining walls
  function huangjue(x, y, z, sc, seed) {
    const bark = [118, 104, 90];
    capsule([x, y, z], [x + .2 * sc, y, z + 1.4 * sc], .24 * sc, .16 * sc, bark, 'rough');
    for (let b = 0; b < 4; b++) { const a = b * 1.6 + seed; capsule([x + .1, y, z + 1.0 * sc], [x + Math.cos(a) * 1.1 * sc, y + Math.sin(a) * 1.1 * sc, z + 1.9 * sc], .08 * sc, .05 * sc, bark, 'rough'); }
    // aerial roots hanging over the wall
    for (let r = 0; r < 5; r++) line([x + .3 + r * .08, y + .1, z + .1], [x + .45 + r * .1, y + .15, z - .8 - hash(r, seed) * 1.2], ramp(bark)[1]);
    const set3 = [[44, 84, 54], [72, 120, 64], [118, 160, 84]];
    for (let k = 0; k < 90; k++) {
      const kk = k + seed * 300, a = hash(kk, 1) * 6.283, d = Math.sqrt(hash(kk, 2)) * 1.6 * sc, t = hash(kk, 3);
      leafBlob(x + Math.cos(a) * d, y + Math.sin(a) * d, z + (1.9 + t * .9 - d * .2) * sc, (.24 + hash(kk, 4) * .14) * sc, set3[t + hash(kk, 5) * .4 > .85 ? 2 : hash(kk, 6) > .4 ? 1 : 0], kk);
    }
  }

  /* ---------- the monorail: beams, piers, Liziba ---------- */
  function beams() {
    const rC = ramp(CONC);
    for (const yb of YB) {
      const x1 = xEdge(yb) - .05;
      box(XH - 1.6, yb - .22, ZB - .72, x1, yb + .22, ZB, CONC, { tex: (a, z) => (z > ZB - .08 ? .35 : fr(a / 1.8) < .03 ? -.6 : 0) });
      // the cut end where the line leaves the island
      face('x', x1 + .01, yb - .22, yb + .22, ZB - .72, ZB, () => set(ramp([110, 108, 106]), 0, K.SOLID, 0, .3));
      for (let x = XH; x < x1; x += .14) plot(x, yb + .23, ZB - .3, rC[1], F.LEFT, K.SOLID);   // the guide-rail groove
    }
    for (let x = 1.1; x < xEdge(YB[1]) - .3; x += 2.3) {
      if (x > TW.x0 - .5 && x < TW.x1 + .5) continue;
      const yc = (YB[0] + YB[1]) / 2;
      box(x - .24, yc - .3, ZR, x + .24, yc + .3, ZB - .95, CONC, { tex: (a, z) => (fr(z / 1.0) < .04 ? -.4 : 0) });
      box(x - .3, YB[1] - .34, ZB - .95, x + .3, YB[0] + .34, ZB - .72, CONC);
    }
  }
  function liziba() {
    const { x0, x1, y0, y1, st } = TW, zt = zFloor(TW.n), zs0 = zFloor(ST0) - .06, zs1 = zFloor(ST1) + .02;
    const wallC = [228, 196, 172], g = { st, bay: .5, ww: .28, wh: .28, seed: 77, zb: ZR, top: zt - .1, balc: true };
    const holeX = (a, z) => z > zs0 - .3 && z < zs1 && YB.some(yb => Math.abs(a - yb) < .52);
    // the +y face: flats above and below, the station band open behind its columns
    grid('y', y1, x0, x1, ZR + st, zt, wallC, { ...g, hole: (a, z) => z > zs0 && z < zs1 && fr((a - x0) / 1.0) > .14 });
    grid('x', x1, y0, y1, ZR + st, zt, wallC, { ...g, seed: 78, hole: holeX });
    clutter('y', y1, x0, x1, TW.n - 1, { ...g, zb: ZR + .1, skip: r => r + 1 >= ST0 - 1 && r + 1 <= ST1, ac: .24, laundry: .1 });
    clutter('x', x1, y0, y1, TW.n - 1, { ...g, seed: 78, zb: ZR + .1, skip: (r, c) => (r + 1 >= ST0 - 1 && r + 1 <= ST1) || c === 2 || c === 4, ac: .2, laundry: .06 });
    // the ground floor: shops in glass
    const shopE = emitter([255, 220, 160], 'always');
    face('y', y1, x0, x1, ZR, ZR + st, (a, z) => (fr((a - x0) / .75) < .1 ? set(ramp(CONC_D), 0) : set(ramp([236, 226, 200]), z > ZR + .38 ? .4 : -.2, K.GLASS, shopE, .3)));
    face('x', x1, y0, y1, ZR, ZR + st, (a) => (fr(a / .75) < .1 ? set(ramp(CONC_D), 0) : set(ramp([60, 64, 76]), 0, K.GLASS, 0, .3)));
    // the station band: concrete lips, a name board
    box(x0 - .05, y1, zs0 - .12, x1 + .05, y1 + .12, zs0, CONC); box(x0 - .05, y1, zs1, x1 + .05, y1 + .12, zs1 + .14, CONC);
    const nb = emitter([255, 255, 255], 'always');
    face('y', y1 + .13, x0 + .9, x1 - .9, zs1 + .02, zs1 + .12, (a) => set(ramp([40, 110, 190]), fr((a - x0) / .16) < .5 ? .9 : 0, K.SOLID, nb, .2));
    // inside the station: platforms with yellow edges, the back wall with lit adverts, ceiling lights
    const zp = ZB - .32;
    for (const [ya, yb2] of [[YB[0] + .38, y1], [YB[1] + .36, YB[0] - .36], [y0 + .3, YB[1] - .38]]) {
      withEmit(E.stWall, () => slab(x0 + .1, ya, x1 - .1, yb2, zp, [206, 210, 214], { tex: (x, y) => (Math.abs(y - ya) < .06 ? 1.2 : fr(x / .4) < .06 ? -.3 : 0) }));
    }
    face('y', y0 + .3, x0 + .1, x1 - .1, zp, zs1, (a, z) => {
      const ad = fr((a - x0) / 1.0) > .2 && fr((a - x0) / 1.0) < .8 && z > zp + .4 && z < zp + .9;
      return ad ? set(ramp([90, 170, 220]), .2, K.SOLID, E.ad, .2) : set(ramp([200, 206, 214]), -.1, K.SOLID, E.stWall, .3);
    });
    face('x', x0 + .1, y0 + .3, y1, zp, zs1, () => set(ramp([140, 140, 146]), -.3, K.SOLID, 0, .3));
    for (let x = x0 + .4; x < x1; x += .7) for (const yy of [y1 - .4, (YB[0] + YB[1]) / 2, y0 + .6]) withEmit(E.station, () => box(x - .14, yy - .05, zs1 - .1, x + .14, yy + .05, zs1 - .04, [240, 244, 250]));
    light((x0 + x1) / 2, y1 - .6, zp + .9, 2.6, [220, 236, 255], .9);
    // the roof: parapet, tanks, a sign
    slab(x0, y0, x1, y1, zt, [176, 172, 166]);
    box(x0, y1 - .14, zt, x1, y1, zt + .3, wallC); box(x1 - .14, y0, zt, x1, y1, zt + .3, wallC);
    roofJunk(x0 + .2, y0 + .2, x1 - .2, y1 - .2, zt, 99);
    roofSign(x0 + .4, x1 - .5, y1 - .3, zt + .2, 3, 7, [255, 64, 48]);
    withEmit(E.beacon, () => sphere(x0 + .3, y0 + .3, zt + 1.4, .07, [255, 60, 60], 'solid'));
    line([x0 + .3, y0 + .3, zt], [x0 + .3, y0 + .3, zt + 1.35], rgb(90, 90, 96));
  }

  /* ---------- the lower terrace: stairs, hot pot, blocks, the cable car station ---------- */
  const STAIR = { x0: XH + .02, x1: XH + 1.1, y0: -.3, y1: 4.5 };
  const stairZ = y => clamp(ZH - (y - STAIR.y0) / (STAIR.y1 - STAIR.y0) * (ZH - ZR), ZR, ZH);
  function stairs() {
    const { x0, x1, y0, y1 } = STAIR, n = 30, run = (y1 - y0) / n, rise = (ZH - ZR) / n, rS = ramp([196, 188, 176]);
    for (let s = 0; s < n; s++) box(x0, y0 + s * run, ZR, x1, y0 + (s + 1) * run, ZH - s * rise, [196, 188, 176], { tex: (a, z) => (z > ZH - (s + 1) * rise - .02 + rise * .7 ? .4 : -.5), noTop: false });
    // the side wall of the flight and its railing
    face('x', x1, y0, y1, ZR, ZH, (a, z) => (z > stairZ(a) + .02 ? false : wallStone(a, z)));
    void rS;
    for (let y = y0; y <= y1; y += .4) line([x1 - .05, y, stairZ(y)], [x1 - .05, y, stairZ(y) + .5], rgb(70, 70, 76));
    for (let y = y0; y < y1; y += .1) line([x1 - .05, y, stairZ(y) + .52], [x1 - .05, y + .1, stairZ(y + .1) + .52], ramp([200, 60, 50])[3]);
    for (const y of [.8, 3.0]) KIT.lamp(x1 + .1, y, stairZ(y) + 2.0, { iron: [60, 64, 70], r: 2.4 });
  }
  // a second flight down the terrace wall to the river road
  function riverStairs() {
    const x0 = 4.7, x1 = 6.9, n = 11, run = (x1 - x0) / n, rise = (ZR - .25) / n;
    for (let s = 0; s < n; s++) box(x0 + s * run, YQ0, .25, x0 + (s + 1) * run, YQ0 + .42, ZR - s * rise, [196, 188, 176], { tex: (a, z) => (z > ZR - (s + 1) * rise + rise * .7 ? .4 : -.5) });
    for (let x = x0; x <= x1; x += .44) { const z = ZR - (x - x0) / (x1 - x0) * (ZR - .25); line([x, YQ0 + .4, z], [x, YQ0 + .4, z + .5], rgb(70, 70, 76)); }
    line([x0, YQ0 + .4, ZR + .52], [x1, YQ0 + .4, .77], ramp([200, 60, 50])[3]);
  }
  function hotpot() {
    const x0 = 1.5, x1 = 4.4, y0 = 2.9, y1 = 5.1, h = 2.3;
    box(x0, y0, ZR, x1, y1, ZR + h, [200, 170, 140], { tex: 'plaster', noTop: true });
    slab(x0, y0, x1, y1, ZR + h, [160, 150, 140]);
    const inside = emitter([255, 170, 110], 'always');
    face('y', y1 + .01, x0 + .1, x1 - .1, ZR, ZR + 1.05, (a, z) => (fr((a - x0) / .7) < .1 ? set(ramp([120, 40, 34]), 0) : set(ramp([236, 150, 110]), z > ZR + .8 ? .3 : -.3, K.GLASS, inside, .3)));
    windows2('y', y1, x0 + .2, x1 - .2, ZR + 1.5, ZR + h - .1, 41);
    windows2('x', x1, y0 + .2, y1 - .2, ZR + 1.5, ZR + h - .1, 43);
    // the big red signboard over the door, glyph marks in gold
    withEmit(E.hot, () => face('y', y1 + .16, x0 + .1, x1 - .1, ZR + 1.12, ZR + 1.46, (a, z) => {
      const u = a - x0 - .1, v = z - ZR - 1.12;
      if (u < .04 || u > x1 - x0 - .24 || v < .03 || v > .31) return set(ramp([250, 200, 80]), .4, K.SOLID, E.hot, .2);
      const gi = Math.floor((u - .15) / .55), gu = fr((u - .15) / .55) * .55;
      if (gi >= 0 && gi < 4 && gu < .27) { const G1 = GLYPHS[(gi * 5 + 2) % GLYPHS.length], c = Math.floor(gu / .054), r = 4 - Math.floor((v - .04) / .054); if (c >= 0 && c < 5 && r >= 0 && r < 5 && G1[r * 5 + c] === '1') return set(ramp([255, 220, 120]), .6, K.SOLID, E.hot, .2); }
      return set(ramp([200, 30, 30]), 0, K.SOLID, E.hot, .2);
    }));
    box(x0 + .1, y1, ZR + 1.1, x1 - .1, y1 + .15, ZR + 1.48, [160, 30, 30]);
    // tables outside under a red awning
    KIT.awning('y', y1, x0 + .1, x1 - .1, ZR + 1.08, [[210, 40, 36], [236, 226, 210]], .5, .1);
    for (let k = 0; k < 3; k++) {
      const tx = x0 + .6 + k * .9, ty = y1 + .32;
      box(tx - .2, ty - .14, ZR, tx + .2, ty + .14, ZR + .4, [120, 60, 40]);
      PX.cylinder(tx, ty, ZR + .4, ZR + .5, .12, [60, 50, 50]);
      withEmit(E.hot, () => PX.disc(tx, ty, ZR + .5, .1, [200, 40, 20]));
      POTS.push([tx, ty, ZR + .55]);
    }
    for (const lx of [x0 + .2, x1 - .2]) { line([lx, y1 + .5, ZR + 1.05], [lx, y1 + .5, ZR + .85], rgb(40, 30, 30)); withEmit(E.lantern, () => sphere(lx, y1 + .5, ZR + .75, .11, [220, 46, 38], 'solid')); }
    light((x0 + x1) / 2, y1 + .5, ZR + .6, 2.6, [255, 110, 70], 1);
  }
  const POTS = [];
  // the Yuzhong end of the cableway: a concrete station with the cabin bay opening over the river
  const CW = { x: [9.1, 10.2], y0: 5.1, z: ZR + 2.35 };
  function cableStation() {
    const x0 = 8.4, x1 = 11.0, y0 = 2.6, y1 = 5.2, h = 3.0;
    box(x0, y0, ZR, x1, y1, ZR + h, [206, 200, 190], { noTop: true, tex: (a, z) => (fr(z / .6) < .04 ? -.4 : 0) });
    slab(x0, y0, x1, y1, ZR + h, [172, 168, 162]);
    face('y', y1 + .01, x0 + .2, x1 - .2, ZR + 1.5, ZR + 2.75, (a, z) => (fr((a - x0) / .55) < .12 || z > ZR + 2.62 ? set(ramp([120, 118, 116]), 0, K.SOLID, 0, .3) : set(ramp([214, 196, 160]), z > ZR + 2.3 ? .3 : -.3, K.GLASS, E.cab, .3)));
    windows2('x', x1, y0 + .2, y1 - .2, ZR + .4, ZR + 2.6, 61);
    face('y', y1 + .01, x0 + .3, x0 + 1.2, ZR, ZR + 1.1, () => set(ramp([236, 220, 180]), 0, K.GLASS, E.cab, .3));
    // its name board in red
    const nb = emitter([255, 80, 60], 'neon');
    face('y', y1 + .03, x0 + .3, x1 - .3, ZR + 2.82, ZR + 2.98, (a) => set(ramp([200, 40, 40]), fr((a - x0) / .2) < .5 ? .6 : 0, K.SOLID, nb, .2));
    // the ropes: two tracks, each a pair of track ropes, out over the river
    for (const x of CW.x) {
      const ye = yEdge(x) - .1;
      for (const dx of [-.06, .06]) { let prev = null; for (let k = 0; k <= 16; k++) { const y = lerp(CW.y0, ye, k / 16), p = [x + dx, y, cableZ(y)]; if (prev) line(prev, p, rgb(44, 44, 50)); prev = p; } }
    }
    withEmit(E.cableLamp, () => { for (const x of CW.x) sphere(x, y1 + .05, CW.z + .5, .06, [255, 230, 180], 'solid'); });
  }
  const cableZ = y => CW.z + .2 - (y - CW.y0) * .16 - Math.sin(Math.PI * clamp((y - CW.y0) / 14, 0, 1)) * .5;
  function lowBlocks() {
    // blocks of flats packed onto the lower terrace and the slope behind
    tower(.6, -12.2, 3.4, -6.4, ZR, 5.6, [206, 200, 214], 301, { sign: 3, signCol: [255, 80, 60], balc: true });
    tower(4.4, -11.8, 7.6, -7.6, ZR, 3.2, [212, 204, 186], 311, { sign: 4, signCol: [80, 230, 255] });
    tower(8.6, -10.4, 11.4, -6.2, ZR, 5.2, [196, 210, 206], 321, { balc: true });
    tower(9.6, -1.3, 12.3, 1.1, ZR, 3.6, [226, 206, 186], 331, { sign: 3, signCol: [255, 210, 70] });
    tower(.5, -.6, 2.5, 1.2, ZR, 2.6, [214, 200, 180], 341, {});
    tower(5.2, 2.8, 7.6, 5.1, ZR, 1.9, [220, 214, 200], 351, {});
    huangjue(7.7, 3.9, ZR, .75, 7); huangjue(12.2, 3.4, ZR, .7, 8); huangjue(.6, 4.9, ZR, .6, 9);
    // the viewing deck under the line, where everyone stands to watch the train go in
    box(7.0, -1.4, ZR, 8.6, .6, ZR + .5, [190, 186, 180], { topTex: (x, y) => (fr(x / .4) < .08 ? -.4 : 0) });
    for (let a = 7.0; a <= 8.6; a += .3) line([a, .6, ZR + .5], [a, .6, ZR + 1.0], rgb(80, 84, 90));
    line([7.0, .6, ZR + 1.0], [8.6, .6, ZR + 1.0], ramp([200, 200, 206])[4]);
    for (const [x, y] of [[7.4, 2.0], [11.8, 2.0], [5.0, 2.0], [-6, 5.95], [-10, 5.95], [-2, 5.95], [2.6, 5.95], [12.0, 5.9]]) KIT.lamp(x, y, (y > 5.5 ? .25 : ZR) + 2.3, { iron: [60, 64, 70], r: 2.8 });
    // river road railing
    const xe = xEdge(YQ1) - .1, rp = ramp([196, 200, 204]);
    for (let a = -xe; a <= xe; a += .45) line([a, YQ1 - .1, .25], [a, YQ1 - .1, .8], rp[2]);
    line([-xe, YQ1 - .1, .8], [xe, YQ1 - .1, .8], rp[4]);
  }

  /* ---------- the fog glow: lights bloom when the air is thick ---------- */
  let NE = null, NEF = null, GL = null;
  const KER = [];
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const d = Math.hypot(dx, dy * 1.15); if (d > 0 && d < 3.3) KER.push(dx, dy, (1 - d / 3.3) ** 2 * .42); }
  function bakeExtras() {
    const ne = []; NEF = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) { const e = PX.emit[i]; if (!e) continue; const m = PX.emitters[e]; if (m && m.mode !== 'day') { ne.push(i); NEF[i] = 1; } }
    NE = Int32Array.from(ne);
    if (!GL) GL = new Float32Array(W * H * 3);
  }
  function overlay(t, out) {
    const V = WX.V, amt = V.lamps * (.12 + .75 * V.fog + .3 * V.drizzle + .2 * V.rain);
    if (V.fog > .15) mist(t, out, V);
    if (amt < .03 || !NE) return;
    GL.fill(0);
    for (let n = 0; n < NE.length; n++) {
      const i = NE[n], c = out[i], r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255;
      if (Math.max(r, g, b) < 150) continue;
      const ix = i % W, iy = (i / W) | 0;
      for (let q = 0; q < KER.length; q += 3) {
        const x = ix + KER[q], y = iy + KER[q + 1];
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const j = (y * W + x) * 3, w = KER[q + 2];
        GL[j] += r * w; GL[j + 1] += g * w; GL[j + 2] += b * w;
      }
    }
    const a = amt * .34;
    for (let i = 0, j = 0; i < W * H; i++, j += 3) {
      const gr = GL[j], gg = GL[j + 1], gb = GL[j + 2];
      if (gr + gg + gb < 8 || NEF[i]) continue;
      const o = out[i];
      if ((o >>> 24) === 255) out[i] = rgb((o & 255) + gr * a, (o >> 8 & 255) + gg * a, (o >> 16 & 255) + gb * a);
      else {
        const mx = Math.max(gr, gg, gb), al = clamp(mx * a / 255 * .8, 0, .5), oa = (o >>> 24) / 255;
        if (al <= oa) continue;
        out[i] = ((Math.round(al * 255) << 24) | (clamp(gb / mx * 255, 0, 255) << 16) | (clamp(gg / mx * 255, 0, 255) << 8) | clamp(gr / mx * 255, 0, 255)) >>> 0;
      }
    }
  }

  // the river fog: it lies low in the valley and over the water, drifting, and takes the colour of the lights in it
  function mist(t, out, V) {
    const n = V.night, mc = [lerp(222, 92, n), lerp(224, 98, n), lerp(228, 132, n)], ts = Math.floor(t * 8) / 8;
    const zb = PX.zb, wz = PX.wz, wy = PX.wy, emit = PX.emit;
    for (let iy = 0; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
      const i = iy * W + ix;
      if (zb[i] === EMPTY || emit[i]) continue;
      const z = wz[i], low = Math.max(.12 * n, clamp((3.8 - z) / 4.4, 0, 1) * (.55 + .45 * clamp((wy[i] - 2) / 6, 0, 1)));
      if (low <= 0) continue;
      let k = V.fog * low * (.5 + noise(ix * .03 + ts * .12, iy * .07 - ts * .03) * .6);
      k = Math.floor(k * 6 + PX.bay(ix, iy) * .9) / 6 * (.62 + .14 * n);
      if (k <= 0) continue;
      const c = out[i], j = i * 3, gl = GL ? .9 : 0;
      const r = mc[0] + (GL ? GL[j] * gl * n : 0), g = mc[1] + (GL ? GL[j + 1] * gl * n : 0), b = mc[2] + (GL ? GL[j + 2] * gl * n : 0);
      out[i] = rgb(lerp(c & 255, r, k), lerp(c >> 8 & 255, g, k), lerp(c >> 16 & 255, b, k));
    }
  }

  /* ---------- build ---------- */
  function build(look) {
    const season = look.season || 'winter';
    makeEmitters(); POTS.length = 0;
    ground(season);
    tunnel();
    tagged('hongyadong', () => { hongyadong(); pavilion(-10.0, .7, ZH, .62); pavilion(-4.0, .7, ZH, .55); });
    hillTop();
    tagged('monorail', beams);
    tagged('liziba', liziba);
    tagged('stairs', () => { stairs(); riverStairs(); });
    tagged('hotpot', hotpot);
    tagged('cablecar', cableStation);
    lowBlocks();
    bakeExtras();
  }

  /* ---------- what moves ---------- */
  const Ly = level(0, 1, 0), Lx = level(1, 0, 0);
  // a three-car monorail train on beam yb, its middle at xc; dir +1 runs toward +x
  function train(xc, yb, dir) {
    const Lc = 2.3, gap = .1, len = 3 * Lc + 2 * gap, xa = xc - len / 2, xb = xc + len / 2, xmin = XH - 1.5, xmax = xEdge(yb) - .05;
    const x0 = Math.max(xa, xmin), x1 = Math.min(xb, xmax);
    if (x1 - x0 < .05) return;
    const y0 = yb - .34, y1 = yb + .34, z0 = ZB - .42, z1 = ZB + 1.08, s = step();
    const rB = ramp([226, 228, 230]), rR = ramp([210, 50, 50]), rBl = ramp([50, 90, 170]), rG = ramp([46, 54, 70]), rK = ramp([70, 72, 80]);
    for (let x = x0; x <= x1 + 1e-6; x += s) {
      const u = x - xa, car = Math.floor(u / (Lc + gap)), cu = u - car * (Lc + gap);
      if (cu > Lc) continue;                                                     // the gangway gap
      const nose = (dir > 0 ? xb - x : x - xa), taper = nose < .5 ? (.5 - nose) * .5 : 0;   // the front slopes back
      for (let z = z0; z <= z1 - taper + 1e-6; z += s) {
        let rp = rB, L = Ly, e = 0, k = K.SOLID;
        if (z < z0 + .2) { rp = rK; L = Ly - .4; }
        else if (z > ZB + .42 && z < ZB + .82 && cu > .2 && cu < Lc - .2) {
          const w = fr((cu - .2) / .42);
          if (Math.abs(cu - Lc / 2) < .3 || Math.abs(cu - .55) < .16 || Math.abs(cu - Lc + .55) < .16) { rp = rG; L = Ly - .2; }   // doors
          else if (w > .12) { rp = rG; L = Ly + (z > ZB + .66 ? .5 : 0); k = K.GLASS; e = E.station; }
        } else if (z > ZB + .2 && z < ZB + .3) { rp = rR; L = Ly + .2; }
        else if (z > ZB + .32 && z < ZB + .38) { rp = rBl; L = Ly; }
        else if (z > z1 - taper - .08) { L = Ly + .5; }
        PX.curEmit = e;
        plotL(x, y1, z, rp, L, F.LEFT, k);
      }
      for (let y = y0; y <= y1; y += s) { PX.curEmit = 0; plotL(x, y, z1 - taper, rB, 3.3 + (fr(cu / .6) < .08 ? -.4 : 0), F.UP, K.SOLID); }
    }
    PX.curEmit = 0;
    // the visible end (+x): the cab front or the tail
    if (x1 >= xb - .02) {
      const front = dir > 0;
      for (let y = y0; y <= y1; y += s) for (let z = z0; z <= z1 - .25; z += s) {
        let rp = rB, L = Lx + .2, e = 0;
        if (front && z > ZB + .45 && z < ZB + .8 && Math.abs(y - yb) < .26) { rp = rG; L = Lx + .6; }
        else if (z > ZB + .05 && z < ZB + .15 && Math.abs(Math.abs(y - yb) - .22) < .06) { rp = ramp(front ? [255, 250, 220] : [255, 60, 50]); L = 3.6; e = front ? E.head : E.tail; }
        else if (z < z0 + .2) { rp = rK; L = Lx - .3; }
        PX.curEmit = e; plotL(xb, y, z, rp, L, F.RIGHT, K.SOLID);
      }
      PX.curEmit = 0;
    }
  }
  // two trains: each comes out of the tunnel (or in from the right edge), stops inside Liziba, runs on
  let trainKick = -99, cabKick = -6.5, lastT = 0;
  function trainX(t, phase, dir) {
    const per = 30, tt = ((t + phase) % per + per) % per, stopX = (TW.x0 + TW.x1) / 2, a = XH - 6, b = xEdge(YB[0]) + 5;
    const v = 3.2, t1 = (stopX - a) / v, t2 = t1 + 4, t3 = t2 + (b - stopX) / v;
    let x;
    if (tt < t1) x = a + tt * v; else if (tt < t2) x = stopX; else if (tt < t3) x = stopX + (tt - t2) * v; else x = b + 10;
    if (tt < t1 && t1 - tt < 1.2) x = stopX - (t1 - tt) ** 2 * v / 2.4;   // brake into the station
    if (tt >= t2 && tt - t2 < 1.2) x = stopX + (tt - t2) ** 2 * v / 2.4;
    return dir > 0 ? x : a + b - x;
  }
  function cabin(x, y, z, dir) {
    if (y > yEdge(x) - .5) return;
    const rR = ramp([206, 40, 40]), rW = ramp([236, 232, 222]), rG = ramp([50, 58, 72]), s = step();
    line([x, y, z + .62], [x, y, z + 1.2], rgb(50, 50, 56), K.ACTOR);
    box(x - .14, y - .2, z + 1.15, x + .14, y + .2, z + 1.3, [70, 70, 80], { k: K.ACTOR });
    const y0 = y - .55, y1 = y + .55, x0 = x - .36, x1 = x + .36;
    for (let a = y0; a <= y1; a += s) for (let zz = z; zz <= z + .62; zz += s) {
      let rp = rR, L = Lx + .2, e = 0, k = K.ACTOR;
      if (zz > z + .3 && zz < z + .52 && Math.abs(a - y) < .48 && fr((a - y0) / .27) > .14) { rp = rG; L = Lx + .6; e = E.cab; k = K.GLASS; }
      else if (zz < z + .08) { rp = rW; }
      PX.curEmit = e; plotL(x1, a, zz, rp, L, F.RIGHT, k);
    }
    for (let a = x0; a <= x1; a += s) for (let zz = z; zz <= z + .62; zz += s) {
      let rp = rR, L = Ly, e = 0, k = K.ACTOR;
      if (zz > z + .3 && zz < z + .52 && Math.abs(a - x) < .28) { rp = rG; L = Ly + .5; e = E.cab; k = K.GLASS; }
      else if (zz < z + .08) rp = rW;
      PX.curEmit = e; plotL(a, y1, zz, rp, L, F.LEFT, k);
    }
    PX.curEmit = 0;
    slab(x0, y0, x1, y1, z + .64, [214, 60, 56], { k: K.ACTOR });
    void dir;
  }
  function cableCars(t) {
    // jig-back: the two cabins swing out and back together on their own tracks; we see the Yuzhong end
    const span = 34, v = .62, dock = 7, trip = span / v, per = 2 * (trip + dock);
    const tt = ((t - cabKick) % per + per) % per;
    const legOf = q => (q < dock ? 0 : q < dock + trip ? (q - dock) / trip : 1);
    const first = tt < trip + dock, q = first ? legOf(tt) : legOf(tt - trip - dock);
    // first leg: cabin A leaves our station, B comes in at the end; second leg the other way round
    const sA = first ? q * span : (1 - q) * span, sB = span - sA;
    PX.curTag = tagOf('cablecar');
    for (const [s, x] of [[sA, CW.x[0]], [sB, CW.x[1]]]) {
      const y = CW.y0 + .7 + s, ye = yEdge(x) - .5;
      if (y > ye) continue;
      cabin(x, y, cableZ(y) - 1.3, 1);
    }
    PX.curTag = 0;
  }
  function boat(t) {
    const x = ((t * .5 + 6) % 34) - 17, y = 9.8;
    const xe = xEdge(y + .7);
    if (x < -xe - 3 || x > xe + 3) return;
    const xa = Math.max(x - 2.4, -xe), xb = Math.min(x + 2.4, xe);
    if (xb - xa < .1) return;
    const rH = ramp([236, 232, 222]), rT = ramp([60, 70, 90]), rGo = ramp([220, 170, 70]), s = step();
    PX.curTag = tagOf('river');
    for (let a = xa; a <= xb; a += s) {
      const u = (a - x) / 2.4, hw = .62 * Math.sqrt(Math.max(0, 1 - Math.max(0, u) ** 4)), d = WL + .4;
      for (let z = WL; z <= d; z += s) plotL(a, y + hw, z, z < WL + .1 ? rT : rH, Ly + (z > d - .06 ? .4 : 0), F.LEFT, K.ACTOR);
      for (let v = -hw; v <= hw; v += s) plotL(a, y + v, d, ramp([150, 120, 90]), 3.2, F.UP, K.ACTOR);
      // two decks of cabins with gold-lit windows
      if (Math.abs(u) < .8) for (let z = d; z <= d + .9; z += s) {
        const deck = z > d + .45 ? 1 : 0, zw = z - d - deck * .45;
        if (deck === 1 && Math.abs(u) > .6) continue;
        let rp = rH, L = Ly, e = 0;
        if (zw > .12 && zw < .32 && fr(a / .3) > .2) { rp = rGo; L = Ly + .3; e = E.boatGold; }
        PX.curEmit = e; plotL(a, y + .48 - deck * .1, z, rp, L, F.LEFT, K.ACTOR);
      }
    }
    PX.curEmit = 0;
    if (Math.abs(x) < xe) withEmit(E.boat, () => sphere(x + .4, y + .3, WL + 1.7, .06, [255, 230, 180], 'solid'));
    mirrorBox(xa, xb, y - .7, y + .7, WL, WL + 1.8, t);
    PX.curTag = 0;
  }
  function mirrorBox(x0, x1, y0, y1, z0, z1, t) {
    let sx0 = 1e9, sx1 = -1e9, sy0 = 1e9, sy1 = -1e9;
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { project(x, y, z); sx0 = Math.min(sx0, P.sx); sx1 = Math.max(sx1, P.sx); sy0 = Math.min(sy0, P.sy); sy1 = Math.max(sy1, P.sy); }
    const S = PX.cam.S, zb = PX.zb, bZ = RENDER.bZ, kind = PX.kind, pix = PX.pix, emit = PX.emit, ts = Math.floor(t * 10) / 10;
    for (let iy = Math.max(0, sy0 | 0); iy <= Math.min(H - 1, Math.ceil(sy1)); iy++) for (let ix = Math.max(0, sx0 | 0); ix <= Math.min(W - 1, Math.ceil(sx1)); ix++) {
      const i = iy * W + ix;
      if (zb[i] === bZ[i] || kind[i] !== K.ACTOR) continue;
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
  function steam(t) {
    for (const [x, y, z] of POTS) for (let k = 0; k < 4; k++) {
      const age = fr(t * .5 + k / 4 + x), px = x + Math.sin(t * 2 + k * 2) * .08 + age * .3 * WX.V.windX, pz = z + age * 1.3;
      project(px, y, pz);
      if (hash(k, Math.floor(t * 10) + (x * 10 | 0)) < .85 - age * .6) { const g = 240 - age * 30; dot(Math.round(P.sx), Math.round(P.sy), P.d + .1, rgb(g, g, g + 4), K.SNOWLESS); if (age > .4) dot(Math.round(P.sx) + 1, Math.round(P.sy), P.d + .1, rgb(g, g, g + 4), K.SNOWLESS); }
    }
  }
  let walkers = null, climbers = null, waiting = null;
  function life(t) {
    lastT = t;
    if (!walkers) {
      const quay = path([[-12.4, 6.08, .25], [12.4, 6.08, .25]]), top = path([[-12.0, .2, ZH], [-1.4, .2, ZH]]), lower = path([[.6, 2.0, ZR], [12.4, 2.0, ZR]]);
      const deck = path([[7.2, -.9, ZR + .5], [8.4, .2, ZR + .5]]);
      walkers = LIFE.crowd([quay, quay, quay, top, top, lower, deck], 15, { pace: .4, lane: .5, seed: 17 });
      const sp = []; for (let k = 0; k <= 12; k++) { const y = lerp(STAIR.y0 + .1, STAIR.y1 - .1, k / 12); sp.push([(STAIR.x0 + STAIR.x1) / 2, y, stairZ(y)]); }
      climbers = LIFE.crowd([path(sp)], 4, { pace: .22, lane: .4, seed: 33 });
      waiting = [[4.2, -1.2], [5.0, -1.1], [5.9, -1.25], [4.6, -3.7]].map(([x, y], k) => ({ x, y, pal: palette(70 + k) }));
    }
    walkers.draw(t);
    PX.curTag = tagOf('stairs'); climbers.draw(t); PX.curTag = 0;
    PX.curTag = tagOf('liziba');
    for (const w of waiting) person(w.x, w.y, ZB - .32, w.pal, 0, 1, { still: true });
    PX.curTag = 0;
    // the trains
    PX.curTag = tagOf('monorail');
    const kick = t - trainKick < 30 ? trainKick : null;
    train(kick != null ? trainX(t - kick, 0, 1) : trainX(t, 0, 1), YB[0], 1);
    train(trainX(t, 15, -1), YB[1], -1);
    PX.curTag = 0;
    cableCars(t);
    boat(t);
    steam(t);
  }

  CITIES.register({
    landmarks: LMK,
    alt: '',
    blurb: 'The mountain city in layers: the Line 2 monorail comes out of the hill and runs straight through a block of flats at Liziba, Hongyadong’s stilted houses step down the cliff to the river, long stairs climb between the levels, and a red cable car leaves over the water. In its signature fog only the lights remain: gold eaves, windows and signs glowing in the mist.',
    id: 'chongqing', name: 'Chongqing', native: '重庆', country: 'China', lat: 29.5630, lon: 106.5516,
    note: 'Liziba · Hongyadong · Cable car',
    birds: 'dark', skyTint: [150, 170, 180], nightTint: [120, 60, 110], hazeColor: [200, 200, 196], haze: .14,
    camera: { S: 9.2, cx: 0, cy: 0, lift: 40, near: 14, far: -16 },
    layout: { phoneTop: 27, webLeft: 66, webTop: 1 },
    signature: { code: 45, temp: 9, feels: 7, hum: 92, clouds: 95, wind: 1, dir: 30, m: 20 * 60 + 10, rise: 7 * 60 + 50, set: 18 * 60 + 5, note: '雾都 · Lights in the fog', season: 'winter' },
    build, life, overlay,
    react(id) {
      if (id === 'monorail' || id === 'liziba') {
        trainKick = lastT;
        project(XH + .2, YB[0], ZB + .5);
        INTERACT.spark(Math.round(P.sx), Math.round(P.sy), 10, [255, 240, 200]);
      }
      if (id === 'cablecar') { cabKick = lastT - 6.5; }
    },
  });
})();
