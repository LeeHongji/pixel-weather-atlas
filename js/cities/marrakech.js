'use strict';
/* Marrakech — the Red City at dusk, the smoke rising over Jemaa el-Fnaa, the snow on the High Atlas behind.
   The Koutoubia minaret stands at the back on its true Almohad plan: a square shaft of rose-red stone five
   times as tall as it is wide, its faces carved each in its own way (small horseshoe windows lighting the
   ramp inside, framed lobed arches, blind arcades, the darj w ktaf lozenge net), a band of green glazed tiles
   under the cornice, stepped merlons, and the small lantern tower with its ribbed dome and three gilded
   balls on the spire. Beside it the prayer hall under parallel green-tiled roofs, a stork on the wall, the
   palm garden. In front the square: rows of food stalls under white canopies with smoke pouring off their
   grills, green orange-juice carts with pyramids of oranges, a snake charmer with his cobra and parasol,
   musicians, a water seller, crowds in djellabas; a café terrace; at the souk's edge hanging rugs, brass
   lanterns and cones of paprika, turmeric and cumin; a riad round a zellige fountain and an orange tree;
   date palms; a green calèche on the avenue; and the snowy ridge of the High Atlas along the back edge.
   World: x runs east, y runs south (the Atlas lie to the south-east here, along the back edge). */
(function () {
  const LMK = [
    { id: 'koutoubia', name: 'Koutoubia Mosque', local: 'جامع الكتبية', stat: '77 m · c. 1195', text: 'Named after the booksellers (kutubiyyin) who once traded at its foot; finished under the Almohad caliph Yaqub al-Mansur.' },
    { id: 'stalls', name: 'Jemaa el-Fnaa', local: 'ساحة جامع الفنا', stat: 'food stalls at dusk', text: 'Every evening rows of food stalls go up under white canopies, and the smoke of their grills drifts over the square.' },
    { id: 'juice', name: 'Orange-juice carts', local: 'عصير البرتقال', stat: 'pressed while you wait', text: 'Green carts heaped with pyramids of oranges line the square, each with its own number painted on.' },
    { id: 'charmer', name: 'Snake charmer', local: 'Charmeur de serpents', stat: 'cobra · pipe · parasol', text: 'Charmers sit on mats under parasols, playing a reedy pipe beside cobras raised from baskets.' },
    { id: 'souk', name: 'The souks', local: 'السوق', stat: 'spices · rugs · lanterns', text: 'North of the square the lanes of the souks sell spices, rugs and pierced brass lanterns, each trade in its own quarter.' },
    { id: 'riad', name: 'Riad', local: 'رياض', stat: 'a house round a garden', text: 'Behind blank walls a riad opens onto a courtyard garden with a tiled fountain and orange trees; the word means gardens.' },
    { id: 'caleche', name: 'Horse carriage', local: 'Calèche', stat: 'by the Koutoubia gardens', text: 'Green horse-drawn carriages wait beside the gardens to take visitors along the city walls.' },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);

  const { F, K, ramp, rgb, level, hash, noise, fbm, clamp, lerp, tone, plot, plotL, wall, slab, box, quad, tri, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit, withKind, project, P } = PX;
  const { windowAt, windows, door, awning, gable, hip, paint, lamp, light, bush, person, palette, path, screenDir, contact, dot } = KIT;
  const TAU = Math.PI * 2, VIEW = [PX.R2 * PX.KZ, PX.R2 * PX.KZ, .5];
  const fr = v => ((v % 1) + 1) % 1;
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- materials ---------- */
  const KST = [198, 124, 94], KREL = [222, 156, 116], KDARK = [62, 36, 38];           // Koutoubia stone, its relief, openings
  const RED = [204, 110, 80], RED2 = [214, 132, 98], PINK = [220, 146, 116], OCHRE = [218, 160, 104];
  const GTILE = [44, 124, 94], TURQ = [60, 160, 156], WHITE = [240, 234, 222], GOLD = [240, 196, 80];
  const PAVE = [200, 160, 126], DUST = [210, 178, 140], GLASSD = [50, 40, 46];
  const rK = ramp(KST), rKr = ramp(KREL), rKd = ramp(KDARK), rG = ramp(GTILE), rTq = ramp(TURQ), rW = ramp(WHITE), rGold = ramp(GOLD), rGl = ramp(GLASSD);

  /* ---------- helpers ---------- */
  // a surface of revolution painted point by point: fn(a, z, r) -> [ramp, levelOffset, emit?] or null
  function lathe(x, y, prof, fn, o = {}) {
    const s = PX.step() * (o.fine || .85), a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, kk = o.k ?? K.SOLID, was = PX.curEmit;
    for (let j = 0; j < prof.length - 1; j++) {
      const [z0, r0] = prof[j], [z1, r1] = prof[j + 1];
      const dz = z1 - z0, dr = r1 - r0, sl = Math.hypot(dz, dr) || 1e-3, nr = dz / sl, nzz = -dr / sl;
      const nt = Math.max(1, Math.ceil(sl / s));
      for (let q = 0; q <= nt; q++) {
        const t = q / nt, z = z0 + dz * t, r = r0 + dr * t, da = r > 1e-3 ? s / r : 7;
        for (let a = a0; a <= a1 + 1e-6; a += da) {
          const ca = Math.cos(a), sa = Math.sin(a), nx = ca * nr, ny = sa * nr;
          if (nx * VIEW[0] + ny * VIEW[1] + nzz * VIEW[2] < -.08) continue;
          const v = fn(a, z, r);
          if (!v) continue;
          PX.curEmit = v[2] || was;
          plotL(x + ca * r, y + sa * r, z, v[0], level(nx, ny, nzz) + v[1], nzz > .6 ? F.UP : F.ROUND, kk);
        }
      }
    }
    PX.curEmit = was;
  }
  // a wall painted from a function: fn(a, z) -> [ramp, levelOffset, emit?, kind?] or null
  function facade(axis, at, a0, a1, z0, z1, fn, off = 0, kk = K.SOLID) {
    const s = PX.step(), base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0), f = axis === 'y' ? F.LEFT : F.RIGHT, was = PX.curEmit;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      const r = fn(a, z);
      if (!r) continue;
      PX.curEmit = r[2] || was;
      if (axis === 'y') plotL(a, at + off, z, r[0], base + r[1], f, r[3] ?? kk); else plotL(at + off, a, z, r[0], base + r[1], f, r[3] ?? kk);
    }
    PX.curEmit = was;
  }
  // a horizontal patch painted per point: fn(x, y) -> [ramp, levelOffset, emit?, kind?] or null
  function floor(x0, y0, x1, y1, z, fn) {
    const s = PX.step(), was = PX.curEmit;
    for (let x = x0; x <= x1 + 1e-6; x += s) for (let y = y0; y <= y1 + 1e-6; y += s) {
      const r = fn(x, y);
      if (!r) continue;
      PX.curEmit = r[2] || was;
      plotL(x, y, z, r[0], 3.4 + r[1], F.UP, r[3] ?? K.SOLID);
    }
    PX.curEmit = was;
  }
  function cluster(fn, x, y, z, k) { PX.capture = []; fn(); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null; }

  /* ---------- the land ---------- */
  const RX = 13.4, RY = 12.9;
  const ISL = (x, y) => Math.abs(x - y) < 21.4 + (noise(x * .7, y * .9) - .5) * .3 && (Math.abs(x) / RX) ** 4 + (Math.abs(y) / RY) ** 4 <= 1 - (noise(x * .7 + 5, y * .7) - .5) * .05;
  const YR = -9.9;                                   // where the Atlas ridge starts rising, along the back edge
  const ridgeEnv = x => sm(-6.6, -4.4, x) * (1 - sm(8.6, 11.4, x));
  const PEAKS = [[-3.6, 3.3, 2.4], [.2, 4.4, 2.6], [3.4, 3.8, 2.0], [6.2, 4.2, 2.4], [9.2, 3.0, 2.0]];
  function ridgeH(x, y) {
    const e = ridgeEnv(x), back = sm(YR, YR - 2.9, y);
    if (e <= 0 || back <= 0) return 0;
    let p = 2.4 + Math.sin(x * 1.3) * .2;
    for (const [px, ph, pw] of PEAKS) p = Math.max(p, ph * Math.exp(-(((x - px) / pw) ** 2)) + .3);
    const crag = (.5 - Math.abs(noise(x * 1.2 + 4, y * 1.4) - .5)) * .9 + (fbm(x * 1.9, y * 1.9) - .5) * .35;
    return e * (back * p + crag * back * back);
  }
  const inRidge = (x, y) => y < YR + .05 && ridgeEnv(x) > 0;
  const ROADY = [YR, YR + 1.25];                     // the avenue along the foot of the ridge
  const SQ = { x0: -3.4 };                           // the square runs from here to the right edge

  function groundPaint(x, y, z, nx, ny, nz, ix, iy) {
    const Lv = level(nx, ny, nz);
    if (y < ROADY[1] && x > -5.6) { // the avenue: asphalt, a dusty kerb
      PX.TK.k = K.ROAD;
      if (y > ROADY[1] - .18 || y < ROADY[0] + .1) return tone(ramp([214, 196, 170]), Lv - .3, ix, iy, .4);
      return tone(ramp([110, 100, 100]), Lv - .45 + (hash(ix, iy * 3) - .5) * .4, ix, iy);
    }
    if (x < -5.2 && y < 3.0) { // the Koutoubia gardens: rose beds and orange trees between paths of red earth
      const path1 = Math.abs(x + 9.3) < .32 || Math.abs(y + .2) < .3 || Math.abs((x + y) + 8.6) < .3;
      if (path1) { PX.TK.k = K.ROAD; return tone(ramp([196, 128, 92]), Lv - .3 + hash(ix, iy) * .5, ix, iy, .4); }
      PX.TK.k = K.GRASS;
      return tone(ramp([110, 132, 70]), Lv - 1.0 + noise(x * .8, y * .8) * 1.0 + (hash(ix, iy) - .5) * .5, ix, iy);
    }
    PX.TK.k = K.ROAD;
    if (x < SQ.x0) { // the lanes of the medina: packed red earth
      return tone(ramp([196, 136, 100]), Lv - .45 + (noise(x * 1.5, y * 1.5) - .5) * .6 + (hash(ix, iy) - .5) * .4, ix, iy);
    }
    // Jemaa el-Fnaa: big terracotta slabs under a film of dust
    const a = x / 1.25, b = y / 1.25, dust = noise(x * .35 + 7, y * .35) * .8;
    const joint = fr(a) < .05 || fr(b) < .05;
    return tone(ramp(dust > .5 ? DUST : PAVE), Lv - .35 + (joint ? -.5 : (hash(Math.floor(a), Math.floor(b)) - .5) * .35) + (hash(ix, iy) - .5) * .3, ix, iy, .5);
  }
  function ground() {
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: (x, y) => ISL(x, y) && !inRidge(x, y), h: () => 0,
      skirt: {
        bottom: -2.7, fray: true,
        band(zz, z, x, y) {
          if (z - zz < .22) return [150, 96, 70];
          const k = Math.floor(zz * 2.4 + noise(x * .4 + y * .4, zz) * .8);
          return [[176, 104, 74], [156, 90, 66], [190, 120, 86], [140, 82, 62]][((k % 4) + 4) % 4];
        },
      },
      paint: groundPaint,
    });
  }
  // the High Atlas: a heightfield whose steep faces are filled down to their neighbours, so nothing gapes
  function atlas() {
    const s = PX.step() * .8, e = .03;
    const rRock = ramp([138, 122, 150]), rRock2 = ramp([116, 104, 136]), rSnow = ramp([236, 240, 252]), rFoot = ramp([176, 134, 110]), rScrub = ramp([118, 120, 84]);
    for (let x = -7; x <= 12; x += s) for (let y = -13.5; y <= YR + .05; y += s) {
      if (!ISL(x, y) || !inRidge(x, y)) continue;
      const z = ridgeH(x, y);
      const gx = (ridgeH(x + e, y) - ridgeH(x - e, y)) / (2 * e), gy = (ridgeH(x, y + e) - ridgeH(x, y - e)) / (2 * e);
      const nl = Math.hypot(gx, gy, 1), nx = -gx / nl, ny = -gy / nl, nz = 1 / nl;
      const below = Math.max(0, Math.min(ridgeH(x + s, y), ridgeH(x, y + s), z));
      const right = !ISL(x + s * 2, y), front = !ISL(x, y + s * 2);
      const lo = right || front ? -2.7 : below - s;
      for (let zz = z; zz >= lo; zz -= s) {
        const side = zz < z - s * .5;
        project(x, y, zz);
        const ix = P.sx | 0, iy = P.sy | 0;
        if (side && (right || front) && zz < z - .3) { // the island's cut face: strata of red rock and soil
          const k = Math.floor(zz * 2.4 + noise(x * .4 + y * .4, zz) * .8), c = [[176, 104, 74], [156, 90, 66], [190, 120, 86], [140, 82, 62]][((k % 4) + 4) % 4];
          plotL(x, y, zz, ramp(c), (right ? 1.3 : 2.3) - (z - zz) * .2 + (noise(x + y, zz * 3) - .5) * .6, right ? F.RIGHT : F.LEFT, K.SOLID);
          if (zz < -1.6 && hash(x * 97 | 0, zz * 91 | 0) < .2 + (-1.6 - zz) * .5) break;
          continue;
        }
        const L = side ? level(nx * .5 + (right ? .5 : 0), ny * .5 + .4, .2) : level(nx, ny, nz);
        const snowLine = 2.25 + (noise(x * .7, y * .7) - .5) * .8;
        let rp, o = 0;
        const gully = noise(x * 3.1, y * 1.2) > .5;
        if ((zz > snowLine || (zz > snowLine - .8 && gully)) && (nz > .28 || zz > snowLine + .9)) { rp = rSnow; o = (hash(ix, iy) - .5) * .25 + (nz < .62 ? -.7 : 0) + (gully ? 0 : -.2); }
        else if (zz < .9) { rp = zz < .4 && noise(x * 1.2, y * 1.2) > .55 ? rScrub : rFoot; o = (hash(ix, iy) - .5) * .5; }
        else { rp = noise(x * .9 + zz, y * .5) > .55 ? rRock2 : rRock; o = (Math.floor(zz * 3 + noise(x * .7, y * .7) * 2) & 1 ? -.35 : .1) + (hash(ix, iy) - .5) * .4; }
        plotL(x, y, zz, rp, L + o, side ? F.ROUND : nz > .55 ? F.GROUND : F.ROUND, side ? K.SOLID : K.GROUND);
      }
    }
  }

  /* ---------- the Koutoubia (faces drawn in metres: u across a face, Z up) ---------- */
  const KU = 4.5, KX = -7.3, KY = -7.6, KW = 12.8 / KU / 2, kz = Z => Z / KU;
  const stoneAt = (u, Z) => [rK, (fr(Z / .66) < .1 ? -.3 : 0) + (noise(u * .7, Z * .5) - .5) * .55 + (hash(u * 4 | 0, Z * 3 | 0) > .94 ? -.3 : 0)];
  // a lobed (multifoil) arch: 2 = its moulded edge, 1 = inside, 0 = outside
  function lobed(du, dz, R, n, edge = .35) {
    const ad = Math.abs(du);
    if (dz < 0) return ad < R - edge ? 1 : ad < R ? 2 : 0;
    const ang = Math.atan2(dz, du), lr = R - .2 * R * Math.abs(Math.sin(ang * n)), d = Math.hypot(du, dz);
    return d < lr - edge ? 1 : d < lr ? 2 : 0;
  }
  // a horseshoe arch: the circle closes a little below its springing
  function horse(du, dz, R, edge = .3) {
    const ad = Math.abs(du), Rc = R * 1.14;
    if (dz < -R * .45) return ad < R - edge ? 1 : ad < R ? 2 : 0;
    const d = Math.hypot(du, dz);
    return d < Rc - edge ? 1 : d < Rc ? 2 : 0;
  }
  // the darj w ktaf net: interlaced lobed arcs make a lattice of lozenges
  function sebka(u, Z, w, h) {
    const p = fr(u / w + Z / h), q = fr(u / w - Z / h);
    if (Math.min(Math.abs(p - .5), Math.abs(q - .5)) < .07) return 2;
    const lp = Math.abs(Math.sin((p + q) * Math.PI * 2)) * .05;
    return Math.min(Math.abs(p - .5), Math.abs(q - .5)) < .1 + lp ? 3 : 1;
  }
  const frameBox = (u, Z, u0, u1, z0, z1, t = .45) => u >= u0 && u <= u1 && Z >= z0 && Z <= z1 ? (u - u0 < t || u1 - u < t || Z - z0 < t || z1 - Z < t ? 2 : 1) : 0;
  const REL = (o = 0) => [rKr, .25 + o], REC = (o = 0) => [rK, -.75 + o], HOLE = [rKd, -.3];
  // the band of glazed tiles under the cornice: green ground, an interlace of turquoise and white
  function tileBand(u, Z, z0, z1) {
    if (Z < z0 + .25 || Z > z1 - .25) return [rW, -.1];
    const p = fr(u / 1.6 + (Z - z0) / 1.25), q = fr(u / 1.6 - (Z - z0) / 1.25);
    if (Math.min(Math.abs(p - .5), Math.abs(q - .5)) < .1) return [rW, .2];
    if (Math.hypot(fr(u / 1.6) - .5, fr((Z - z0) / 2.5) - .5) < .14) return [rTq, .3];
    return [rG, -.1];
  }
  function cornice(u, Z, z0) { return Z - z0 < .35 ? REL(.3) : fr(u / .55) < .45 ? [rK, -.5] : REL(.1); }
  // the lit face (+y): windows low down, a lobed arch round a pair of windows, a blind arcade, the net
  function faceA(u, Z) {
    if (Z < 1.1) return [rK, -.3];
    if (Z > 61.3) return cornice(u, Z, 61.3);
    if (Z > 58.4) return tileBand(u, Z, 58.4, 61.3);
    if (u < .85 || u > 11.95) return stoneAt(u, Z);
    for (const [wu, zs] of [[6.4, 7.6], [6.4, 17.6]]) { const h = horse(u - wu, Z - zs, .55, .22); if (h && Z > zs - 1.9) return h === 2 ? REL() : HOLE; }
    let f = frameBox(u, Z, 3.0, 9.8, 24, 36.2);
    if (f) {
      if (f === 2) return REL();
      const l = lobed(u - 6.4, Z - 31, 2.6, 4.5);
      if (l === 2) return REL(-.1);
      if (l === 1) { for (const wu of [5.3, 7.5]) { const h = horse(u - wu, Z - 29.6, .5, .2); if (h && Z > 26.4) return h === 2 ? REL(.1) : HOLE; } return REC(.2); }
      return REC(-.1);
    }
    f = frameBox(u, Z, 1.5, 11.3, 38, 48.6);
    if (f) {
      if (f === 2) return REL();
      for (const cu of [3.4, 6.4, 9.4]) { const l = lobed(u - cu, Z - 45, 1.25, 3.5, .28); if (l) return l === 2 ? REL(-.05) : (Math.abs(u - cu) < .38 && Z < 43.6 && Z > 40 ? HOLE : REC(.15)); }
      if ([4.9, 7.9].some(cu => Math.abs(u - cu) < .2) && Z < 45) return REL(-.1);
      return REC(-.1);
    }
    f = frameBox(u, Z, 1.4, 11.4, 50.3, 57.8);
    if (f) { if (f === 2) return REL(); const sb = sebka(u - 1.4, Z - 50.3, 2.0, 2.4); return sb === 2 ? REL(.05) : sb === 3 ? [rKr, -.4] : REC(); }
    return stoneAt(u, Z);
  }
  // the shaded face (+x): windows staggered up the ramp, the net low, a great horseshoe arch, a little arcade
  function faceB(u, Z) {
    if (Z < 1.1) return [rK, -.3];
    if (Z > 61.3) return cornice(u, Z, 61.3);
    if (Z > 58.4) return tileBand(u, Z, 58.4, 61.3);
    if (u < .85 || u > 11.95) return stoneAt(u, Z);
    for (const [wu, zs] of [[4.6, 11.2], [8.2, 21.4]]) { const h = horse(u - wu, Z - zs, .55, .22); if (h && Z > zs - 1.9) return h === 2 ? REL() : HOLE; }
    let f = frameBox(u, Z, 2.4, 10.4, 26.5, 36.8);
    if (f) { if (f === 2) return REL(); const sb = sebka(u - 2.4, Z - 26.5, 2.0, 2.6); return sb === 2 ? REL(.05) : sb === 3 ? [rKr, -.45] : REC(); }
    f = frameBox(u, Z, 2.8, 10.0, 39.4, 49.6);
    if (f) {
      if (f === 2) return REL();
      const h = horse(u - 6.4, Z - 45.6, 2.7, .4);
      if (h === 2) return REL(-.1);
      if (h === 1) {
        // two interlaced lobed arcs inside, and a pair of windows
        for (const cu of [5.3, 7.5]) if (Math.abs(Math.hypot(u - cu, Z - 45.2) - 1.55) < .17 && Z > 44) return REL(-.05);
        for (const wu of [5.6, 7.2]) { const w = horse(u - wu, Z - 43.4, .42, .15); if (w && Z > 41.2) return w === 2 ? REL(.1) : HOLE; }
        return REC(.2);
      }
      return REC(-.1);
    }
    f = frameBox(u, Z, 1.2, 11.6, 50.6, 57.8);
    if (f) {
      if (f === 2) return REL();
      for (let k = 0; k < 5; k++) { const cu = 2.3 + k * 2.05, l = lobed(u - cu, Z - 55.2, .82, 3, .22); if (l) return l === 2 ? REL(-.05) : Math.abs(u - cu) < .3 && Z < 54.6 ? HOLE : REC(.2); }
      return REC(-.15);
    }
    return stoneAt(u, Z);
  }
  // stepped Almohad merlons along one side of a roof: from p0 to p1 (world), facing axis
  function merlons(axis, at, a0, a1, z0, n, w, h, back) {
    for (let k = 0; k < n; k++) {
      const ac = lerp(a0, a1, (k + .5) / n), steps = [[0, .62, 1], [.62, .86, .66], [.86, 1, .32]];
      for (const [h0, h1, ww] of steps) {
        const hw = w * ww / 2, za = z0 + h * h0, zb = z0 + h * h1;
        if (axis === 'y') box(ac - hw, at - .12, za, ac + hw, at, zb, KREL, { tex: () => (back ? -.4 : 0) });
        else box(at - .12, ac - hw, za, at, ac + hw, zb, KREL, { tex: () => (back ? -.4 : 0) });
      }
    }
  }
  function koutoubia() {
    const x0 = KX - KW, x1 = KX + KW, y0 = KY - KW, y1 = KY + KW, H = kz(63);
    facade('y', y1, x0, x1, 0, H, (a, z) => faceA((a - x0) * KU, z * KU));
    facade('x', x1, y0, y1, 0, H, (a, z) => faceB((y1 - a) * KU, z * KU));
    slab(x0, y0, x1, y1, H, [176, 116, 92], { tex: (x, y) => (fr(x * 3) < .1 || fr(y * 3) < .1 ? -.4 : 0) });
    // the merlons round the roof (the far rows show their inner faces)
    merlons('y', y0 + .12, x0, x1, H, 5, kz(1.6), kz(2.7), true);
    merlons('x', x0 + .12, y0, y1, H, 5, kz(1.6), kz(2.7), true);
    merlons('y', y1, x0, x1, H, 5, kz(1.6), kz(2.7));
    merlons('x', x1, y0, y1, H, 5, kz(1.6), kz(2.7));
    // the lantern: a small tower with its own arches, tiles and merlons, a ribbed dome, the jamur
    const lw = kz(2.85), lx0 = KX - lw, lx1 = KX + lw, ly0 = KY - lw, ly1 = KY + lw, LH = kz(71.4);
    const lant = (u, Z) => {
      if (Z > 70.6) return cornice(u, Z, 70.6);
      if (Z > 68.4) return tileBand(u, Z, 68.4, 70.6);
      if (u < .55 || u > 5.15) return stoneAt(u, Z);
      const f = frameBox(u, Z, 1.0, 4.7, 64.2, 67.8, .35);
      if (f === 2) return REL();
      if (f === 1) { const l = lobed(u - 2.85, Z - 66.4, 1.3, 3.5, .22); return l === 2 ? REL(-.05) : l === 1 ? (Math.abs(u - 2.85) < .42 && Z < 66.2 && Z > 64.6 ? HOLE : REC(.2)) : REC(-.1); }
      return stoneAt(u, Z);
    };
    facade('y', ly1, lx0, lx1, H, LH, (a, z) => lant((a - lx0) * KU, z * KU));
    facade('x', lx1, ly0, ly1, H, LH, (a, z) => lant((ly1 - a) * KU, z * KU));
    slab(lx0, ly0, lx1, ly1, LH, [176, 116, 92]);
    merlons('y', ly0 + .12, lx0, lx1, LH, 3, kz(1.2), kz(1.8), true);
    merlons('x', lx0 + .12, ly0, ly1, LH, 3, kz(1.2), kz(1.8), true);
    merlons('y', ly1, lx0, lx1, LH, 3, kz(1.2), kz(1.8));
    merlons('x', lx1, ly0, ly1, LH, 3, kz(1.2), kz(1.8));
    const prof = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push([LH + kz(.9) + kz(2.6) * Math.sin(t * Math.PI / 2), kz(2.2) * Math.cos(t * Math.PI / 2)]); }
    lathe(KX, KY, [[LH, kz(2.2)], [LH + kz(.9), kz(2.2)]], (a, z) => [rKr, fr(a / TAU * 12) < .3 ? -.6 : .2]);
    lathe(KX, KY, prof, (a) => [rKr, fr(a / TAU * 12) < .22 ? -.55 : .15], { k: K.ROOF });
    const zs = LH + kz(3.4);
    line([KX, KY, zs], [KX, KY, kz(78.6)], rgb(170, 136, 60));
    for (const [Z, r] of [[75.0, .2], [76.5, .16], [77.7, .12]]) sphere(KX, KY, kz(Z), r, GOLD, 'solid');
    sphere(KX, KY, kz(78.6), .05, GOLD, 'solid');
  }
  // the prayer hall beside it: blank red walls with buttresses, and parallel roofs of green glazed tiles
  function prayerHall() {
    const x0 = -12.7, x1 = -8.8, y0 = -10.6, y1 = -3.2, h = 1.9, n = 6, rS = ramp(RED2);
    box(x0, y0, 0, x1, y1, h, RED2, { tex: 'plaster', noTop: true });
    for (const [axis, at, a0, a1] of [['y', y1, x0, x1], ['x', x1, y0, y1]]) {
      facade(axis, at, a0, a1, 0, h, (a, z) => {
        const u = fr((a - a0) / 1.24);
        if (u < .1) return [rS, .35];
        if (Math.abs(u - .55) < .1 && z > .5 && z < 1.25 && (z < 1.12 || Math.abs(u - .55) < .05)) return [rKd, -.2];
        if (z > h - .12) return [rS, .3];
        return null;
      }, .02);
    }
    const bw = (y1 - y0) / n;
    for (let k = 0; k < n; k++) gable(x0, y0 + k * bw, x1, y0 + (k + 1) * bw, h, .5, 'x', GTILE, { wall: RED2, over: .06, tex: (a, b) => (fr(a / .18) < .25 ? -.5 : 0) + (fr(b / .2) < .2 ? -.3 : 0) });
    // a door in a horseshoe arch facing the gardens, and the stork's nest on the corner
    facade('y', y1, x1 - 1.5, x1 - .7, 0, 1.4, (a, z) => { const h2 = horse((a - (x1 - 1.1)) * 4.5, (z - 1.0) * 4.5, 1.6, .3); return h2 === 1 ? [ramp([96, 60, 44]), (fr(z * 5) < .2 ? -.3 : 0)] : h2 === 2 ? [ramp(KREL), .3] : null; }, .03);
    stork(x1 - .2, y1 - .2, h + .55);
  }
  function stork(x, y, z) {
    lathe(x, y, [[z - .25, .42], [z - .05, .46], [z, .3], [z, 0]], () => [ramp([110, 86, 62]), 0], { k: K.ROOF });
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; line([x + Math.cos(a) * .3, y + Math.sin(a) * .3, z - .02], [x + Math.cos(a) * .5, y + Math.sin(a) * .5, z - .18], rgb(96, 72, 52)); }
    line([x, y, z], [x, y, z + .3], rgb(220, 80, 50));
    capsule([x - .08, y, z + .38], [x + .12, y + .06, z + .45], .1, .09, [244, 242, 236]);
    capsule([x - .12, y - .02, z + .38], [x - .02, y + .02, z + .4], .08, .07, [36, 34, 40]);
    capsule([x + .14, y + .07, z + .48], [x + .18, y + .08, z + .66], .035, .03, [244, 242, 236]);
    line([x + .2, y + .08, z + .66], [x + .34, y + .12, z + .56], rgb(226, 90, 50));
  }

  /* ---------- palms and orange trees ---------- */
  const FRONDS = [[56, 96, 62], [88, 128, 74], [132, 160, 92], [150, 128, 78]];
  function datePalm(x, y, h, seed, lean = [0, 0], z0 = 0) {
    const pt = t => [x + lean[0] * t * t, y + lean[1] * t * t, z0 + h * t];
    for (let k = 0; k < 20; k++) capsule(pt(k / 20), pt((k + 1) / 20), .13 - k * .002, .12 - k * .002, k % 2 ? [140, 108, 76] : [112, 86, 64], 'solid');
    const top = pt(1), n = 15;
    for (let f = 0; f < n; f++) {
      const a = f / n * TAU + seed * 1.3, up = .8 - hash(f, seed) * 1.1, len = 1.0 + hash(f, seed + 1) * .4, old = up < -.1;
      for (let q = 1; q <= 8; q++) {
        const t = q / 8, rr = len * t, cu = Math.cos(up);
        const px = top[0] + Math.cos(a) * cu * rr, py = top[1] + Math.sin(a) * cu * rr, pz = top[2] + Math.sin(up) * rr - t * t * .42;
        const c = old ? FRONDS[3] : FRONDS[q % 4 === 0 ? 2 : t > .5 ? 1 : (hash(f, q) > .5 ? 1 : 0)];
        cluster(() => sphere(px, py, pz, .11 - t * .045, c, 'leaf'), px, py, pz, f * 31 + q + seed * 7);
        if (q % 2 === 0 && q < 8) for (const sd of [-1, 1]) {
          const lx = px - Math.sin(a) * .14 * sd, ly = py + Math.cos(a) * .14 * sd;
          cluster(() => sphere(lx, ly, pz - .07, .06, c, 'leaf'), lx, ly, pz, f * 31 + q + sd + seed * 7);
        }
      }
    }
    sphere(top[0], top[1], top[2] - .05, .18, [120, 92, 60], 'rough');
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + seed; capsule([top[0] + Math.cos(a) * .15, top[1] + Math.sin(a) * .15, top[2] - .12], [top[0] + Math.cos(a) * .2, top[1] + Math.sin(a) * .2, top[2] - .32], .055, .04, k % 2 ? [222, 140, 52] : [196, 100, 44], 'solid'); }
  }
  // a bitter-orange tree: a clipped round crown dotted with fruit
  function orangeTree(x, y, r = .7, z0 = 0, seed = 0) {
    capsule([x, y, z0], [x, y, z0 + .7], .08, .06, [100, 76, 56], 'rough');
    for (let n = 0; n < 38; n++) {
      const a = hash(n, seed) * TAU, t = hash(n, seed + 1) * 2 - 1, d = Math.cbrt(hash(n, seed + 2)) * r, f = Math.sqrt(1 - t * t);
      const px = x + Math.cos(a) * f * d, py = y + Math.sin(a) * f * d, pz = z0 + .7 + r * .8 + t * d * .8;
      const fruit = hash(n, seed + 3) > .82;
      cluster(() => sphere(px, py, pz, fruit ? .07 : .17 + hash(n, seed + 4) * .1, fruit ? [244, 150, 40] : (t > .2 ? [74, 116, 62] : [46, 84, 52]), fruit ? 'solid' : 'leaf'), px, py, pz, n + seed * 100);
    }
  }

  /* ---------- the square ---------- */
  const STALLS = [[.9, -6.0], [4.1, -6.0], [7.3, -6.0], [.9, -2.4], [4.1, -2.4], [7.3, -2.4]];
  const GRILLS = [];
  let glowIds = [];
  // a food stall: a counter heaped with dishes, benches round it, a grill at the back, a white canvas canopy
  function stall(x, y, k) {
    const hw = 1.05, hd = .62, rT = ramp([236, 230, 216]);
    // the counter, its top laid out with bowls, tagines, salads and skewers
    box(x - hw, y - hd, 0, x + hw, y + hd, .72, [226, 222, 212], { noTop: true, tex: (a, z) => (z < .1 ? -.4 : fr(a / .5) < .06 ? -.3 : 0) });
    floor(x - hw, y - hd, x + hw, y + hd, .72, (px, py) => {
      const u = fr((px - x + hw) / .3), v = fr((py - y + hd) / .3), cell = hash(Math.floor((px - x + hw) / .3), Math.floor((py - y + hd) / .3) + k * 7);
      if (Math.hypot(u - .5, v - .5) < .36) return [ramp([[214, 80, 50], [236, 196, 80], [110, 150, 70], [176, 108, 64], [236, 228, 210]][(cell * 5) | 0]), (Math.hypot(u - .3, v - .3) < .15 ? .4 : 0)];
      return [rT, -.1];
    });
    // conical tagine lids on the front edge
    for (let j = 0; j < 4; j++) lathe(x - .7 + j * .45, y + hd - .18, [[.72, .12], [.78, .13], [.98, .04], [1.02, 0]], () => [ramp([170, 92, 60]), .1]);
    // benches on the three open sides
    box(x - hw, y + hd + .3, .32, x + hw, y + hd + .55, .42, [150, 110, 80]);
    box(x + hw + .3, y - hd, .32, x + hw + .55, y + hd, .42, [150, 110, 80]);
    for (const bx of [x - hw + .1, x + hw - .1]) line([bx, y + hd + .5, 0], [bx, y + hd + .5, .32], rgb(90, 70, 56));
    // the grill and the cook's corner behind the counter
    box(x - .5, y - hd - .45, .5, x + .5, y - hd - .05, .78, [70, 66, 70]);
    floor(x - .48, y - hd - .43, x + .48, y - hd - .07, .79, (px, py) => [ramp([255, 140, 60]), (hash(px * 40 | 0, py * 40 | 0) > .6 ? .5 : -.6)]);
    GRILLS.push([x, y - hd - .25, .9]);
    // poles and the canopy: a shallow tent roof of white canvas with a valance
    for (const [dx, dy] of [[-hw, -hd - .5], [hw, -hd - .5], [-hw, hd + .55], [hw, hd + .55]]) line([x + dx, y + dy, 0], [x + dx, y + dy, 1.75], rgb(150, 150, 154));
    gable(x - hw - .1, y - hd - .6, x + hw + .1, y + hd + .65, 1.75, .55, 'x', [244, 240, 232], { over: .12, tex: (a, b) => (fr(a / .35) < .1 ? -.35 : 0) + (b < .12 ? -.5 : 0), wall: [244, 240, 232] });
    // a string of bulbs along the front edge, a number plate on the front (marks, not letters)
    const bulbs = emitter([255, 214, 140], 'lamp'), canvasGlow = emitter([255, 232, 196], 'lamp');
    glowIds.push(bulbs);
    facade('y', y + hd + .77, x - hw - .2, x + hw + .2, 1.5, 1.66, (a) => [rT, fr(a / .25) < .5 ? -.1 : .2, canvasGlow], 0);
    for (let j = 0; j < 7; j++) withEmit(bulbs, () => sphere(x - hw + .05 + j * .33, y + hd + .62, 1.52 - Math.sin(j / 6 * Math.PI) * .08, .05, [255, 236, 180], 'solid'));
    facade('y', y + hd + .78, x - .2, x + .2, 1.26, 1.48, (a, z) => [ramp([36, 66, 110]), (Math.abs(a - x + .06) < .025 || (Math.abs(a - x - .08) < .02 && z > 1.3)) ? 1.4 : 0], .01);
    light(x, y + .4, 1.4, 2.6, [255, 200, 130], 1);
  }
  // an orange-juice cart: green body on two wheels, a glass front, a pyramid of oranges, a little sunshade
  function juiceCart(x, y, k) {
    const G = [46, 118, 84], rO = [244, 146, 40];
    box(x - .55, y - .32, .3, x + .55, y + .32, .86, G, { tex: (a, z) => (Math.abs(z - .6) < .04 ? .6 : 0) });
    for (const sx of [-.32, .32]) { for (let a = 0; a < TAU; a += .1) plot(x + sx + Math.cos(a) * .18, y + .34, .19 + Math.sin(a) * .18, rgb(220, 200, 120), F.LEFT, K.SOLID); line([x + sx - .18, y + .34, .19], [x + sx + .18, y + .34, .19], rgb(200, 180, 110)); }
    // the stacked fruit
    for (let lv = 0; lv < 4; lv++) {
      const n = 4 - lv;
      for (let i = 0; i < n; i++) for (let j = 0; j < Math.max(1, n - 1); j++) sphere(x - (n - 1) * .1 + i * .2, y - (n - 2) * .08 + j * .16, .92 + lv * .13, .09, rO, 'solid');
    }
    // a row of juice glasses and the press
    for (let i = 0; i < 4; i++) { project(x + .38, y - .2 + i * .13, .9); dot(Math.round(P.sx), Math.round(P.sy), P.d + .05, rgb(250, 170, 60), K.SOLID); dot(Math.round(P.sx), Math.round(P.sy) - 1, P.d + .05, rgb(250, 246, 236), K.SOLID); }
    capsule([x - .45, y + .25, .86], [x - .45, y + .25, 1.3], .03, .03, [150, 150, 160]);
    // poles and a flat shade with a number plate
    for (const [dx, dy] of [[-.5, -.28], [.5, -.28], [-.5, .28], [.5, .28]]) line([x + dx, y + dy, .86], [x + dx, y + dy, 1.65], rgb(70, 90, 80));
    box(x - .6, y - .36, 1.65, x + .6, y + .36, 1.72, G);
    facade('y', y + .37, x - .14, x + .14, 1.4, 1.62, (a, z) => [ramp([250, 246, 236]), Math.abs(a - x + (k % 2 ? .04 : -.04)) < .03 && z > 1.44 && z < 1.58 ? -2 : 0], .0);
    const id = emitter([255, 220, 150], 'lamp');
    glowIds.push(id);
    withEmit(id, () => sphere(x, y + .3, 1.58, .06, [255, 240, 200], 'solid'));
    light(x, y + .5, 1.4, 1.6, [255, 210, 140], .8);
  }
  // the snake charmer's pitch: a rug, a basket, a striped parasol
  const CHARM = [-1.0, 4.4];
  function charmerPitch() {
    const [x, y] = CHARM;
    floor(x - .7, y - .5, x + .7, y + .5, .02, (px, py) => {
      const u = (px - x) / .7, v = (py - y) / .5;
      if (Math.abs(u) > .9 || Math.abs(v) > .86) return [ramp([230, 196, 110]), 0];
      return [ramp(Math.abs(fr(u * 2 + v * 2) - .5) < .14 ? [40, 60, 120] : [170, 44, 40]), (fr(u * 6) < .2 ? -.3 : 0)];
    });
    lathe(x + .35, y - .15, [[0, .18], [.24, .22], [.28, .2], [.28, 0]], (a, z) => [ramp([196, 160, 100]), fr(z * 18) < .3 ? -.4 : 0]);
    capsule([x - .55, y - .3, 0], [x - .55, y - .3, 1.55], .025, .025, [90, 80, 70]);
    lathe(x - .55, y - .3, [[1.4, 1.0], [1.58, .7], [1.7, 0]], (a) => [ramp(fr(a / TAU * 10) < .5 ? [240, 232, 214] : [214, 90, 50]), 0]);
  }
  // a seller's pitch under a parasol: a mat and wares (henna pots, baskets, pottery)
  const PITCHES = [[3.0, 9.2, 0], [8.4, 8.6, 1], [10.8, 3.0, 2], [-1.2, 10.6, 1]];
  function pitch(x, y, kind) {
    const mat = [[170, 44, 40], [40, 60, 120], [214, 150, 50]][kind];
    floor(x - .55, y - .4, x + .55, y + .4, .02, (px, py) => [ramp(fr((px - x) * 3) < .5 ? mat : [236, 220, 180]), 0]);
    for (let k = 0; k < 6; k++) {
      const gx = x - .35 + (k % 3) * .3, gy = y + .05 + Math.floor(k / 3) * .25;
      if (kind === 0) lathe(gx, gy, [[0, .05], [.1, .07], [.16, .04], [.18, 0]], () => [ramp([[200, 80, 60], [60, 120, 90], [230, 200, 120]][k % 3]), .2]);
      else if (kind === 1) lathe(gx, gy, [[0, .07], [.12, .1], [.2, .06], [.24, .07], [.24, 0]], () => [ramp([[176, 96, 60], [60, 110, 150], [214, 170, 80]][k % 3]), 0]);
      else lathe(gx, gy, [[0, .1], [.08, .12], [.1, 0]], (a, z) => [ramp([206, 176, 110]), fr(a * 4) < .4 ? -.3 : .1]);
    }
    capsule([x - .5, y - .35, 0], [x - .5, y - .35, 1.5], .02, .02, [90, 80, 70]);
    const c = [[[236, 226, 200], [40, 90, 150]], [[236, 226, 200], [200, 60, 50]], [[240, 200, 80], [200, 90, 40]]][kind];
    lathe(x - .5, y - .35, [[1.36, .85], [1.52, .55], [1.62, 0]], (a) => [ramp(c[fr(a / TAU * 8) < .5 ? 0 : 1]), 0]);
  }
  // a souk front: a shop's red wall hung with rugs, an awning of cane, lanterns, cones of spices in front
  const LANTERNS = [];
  function souk() {
    const y1 = 9.9, x0 = -7.4, x1 = -1.2, h = 1.9;
    box(x0, y1 - 1.3, 0, x1, y1, h, RED, { tex: 'plaster' });
    slab(x0, y1 - 1.3, x1, y1, h, [190, 120, 92]);
    KIT.parapet(x0, y1 - 1.3, x1, y1, h, .14, RED);
    // three shop openings; rugs hung on the walls between them
    facade('y', y1, x0 + .1, x1 - .1, 0, h - .1, (a, z) => {
      const u = a - x0, sh = fr(u / 2.07);
      if (sh > .25 && sh < .75 && z < 1.35) return [ramp([70, 46, 40]), -.2 + (z > 1.2 ? .3 : 0)];
      // rugs: lozenges and stripes in madder red, indigo and saffron
      if (z > .12 && z < 1.65 && (sh < .2 || sh > .8)) {
        const ru = Math.floor(u / 1.035), c = [[170, 40, 40], [40, 60, 130], [214, 150, 50], [130, 40, 70], [60, 110, 90], [180, 70, 40]][ru % 6];
        const lu = fr(u / 1.035 * 5), lz = (z - .12) / 1.53;
        if (lz < .05 || lz > .95) return [ramp([236, 226, 200]), 0];
        const dmd = Math.abs(lu - .5) * 2 + Math.abs(fr(lz * 3) - .5) * 2 < .6;
        return [ramp(dmd ? [236, 214, 160] : c), (fr(lz * 12) < .3 ? -.25 : 0)];
      }
      return null;
    }, .02);
    // a cane awning over the shop fronts
    for (let k = 0; k < 3; k++) awning('y', y1, x0 + .5 + k * 2.07, x0 + 1.6 + k * 2.07, 1.5, [[196, 160, 110], [176, 140, 96]], .62, .2);
    // brass lanterns hanging from the awnings
    const brass = emitter([255, 200, 110], 'lamp');
    glowIds.push(brass);
    for (let k = 0; k < 9; k++) {
      const lx = x0 + .35 + k * .7, ly = y1 + .45, lz = 1.12 - (k % 2) * .14;
      line([lx, ly, lz + .2], [lx, ly, 1.36], rgb(80, 70, 50));
      withEmit(brass, () => lathe(lx, ly, [[lz - .12, 0], [lz - .08, .07], [lz + .04, .1], [lz + .14, .05], [lz + .2, 0]], (a, z) => [ramp([214, 170, 80]), (hash(a * 9 | 0, z * 40 | 0) > .55 ? .5 : -.4)]));
      LANTERNS.push([lx, ly, lz]);
    }
    light(x0 + 3, y1 + 1, 1.2, 4, [255, 196, 110], .9);
    // cones of spices on trays: paprika, turmeric, cumin, ras el hanout, dried mint
    const SP = [[200, 60, 40], [232, 172, 40], [150, 100, 60], [176, 96, 50], [120, 140, 70], [214, 120, 50], [96, 70, 50]];
    for (let k = 0; k < 7; k++) {
      const sx = x0 + 3.6 + (k % 4) * .6 + (k > 3 ? .3 : 0), sy = y1 + .55 + (k > 3 ? .55 : 0);
      box(sx - .26, sy - .26, 0, sx + .26, sy + .26, .3, [150, 110, 80], { tex: 'planks' });
      lathe(sx, sy, [[.3, .24], [.34, .24], [.72, .02], [.74, 0]], () => [ramp(SP[k]), 0]);
    }
    // more rugs draped over a rail at the corner
    for (let k = 0; k < 3; k++) {
      const rx = x0 + .4 + k * .62;
      quad([rx, y1 + .7, 0], [.55, 0, 0], [0, 0, .95], [[170, 40, 40], [40, 60, 130], [214, 150, 50]][k], { tex: (u, v) => (fr(v * 6) < .25 ? -.4 : Math.abs(u / .55 - .5) + Math.abs(fr(v * 2) - .5) < .35 ? .6 : 0) });
    }
    line([x0 + .3, y1 + .7, .97], [x0 + 2.3, y1 + .7, .97], rgb(70, 50, 40));
  }
  // the riad: walls of red plaster round a courtyard of zellige, a fountain, an orange tree, galleries
  const RIAD = { x0: -12.4, x1: -7.6, y0: 2.4, y1: 8.0 };
  function riad() {
    const { x0, x1, y0, y1 } = RIAD, H2 = 2.5, H1 = .85, t = .62, rR = ramp(PINK);
    const cx0 = x0 + t, cx1 = x1 - t, cy0 = y0 + t, cy1 = y1 - t;
    // the far wings, two storeys; their courtyard faces carry arcades and a dado of tiles
    box(x0, y0, 0, x1, cy0, H2, PINK, { tex: 'plaster', noTop: true });
    box(x0, cy0, 0, cx0, y1, H2, PINK, { tex: 'plaster', noTop: true });
    const arcade = (a, z, a0, n, span) => {
      const u = (a - a0) / span * n, k = Math.floor(u), f = u - k;
      if (z < .55) return [ramp(fr((a - a0) / .14) < .5 === fr(z / .14) < .5 ? [40, 110, 90] : [236, 230, 214]), .1];
      if (z < 1.2 && Math.abs(f - .5) < .32 && (z < 1.0 || Math.hypot((f - .5) * 1.6, (z - 1.0) * 2.2) < .5)) return [ramp([70, 46, 42]), -.1];
      if (z > 1.45 && z < 2.1 && Math.abs(f - .5) < .2 && (z < 1.9 || Math.abs(f - .5) < .2 - (z - 1.9))) return [rGl, .1, 0, K.GLASS];
      return [rR, PX.TEX.plaster(a * 3, z * 3) * .5 + (Math.abs(z - 1.3) < .05 ? .4 : 0)];
    };
    facade('y', cy0, cx0, cx1, 0, H2, (a, z) => arcade(a, z, cx0, 3, cx1 - cx0), .02);
    facade('x', cx0, cy0, cy1, 0, H2, (a, z) => arcade(a, z, cy0, 3, cy1 - cy0), .02);
    // the near wings, one storey, so the courtyard shows over them; small windows outside, a door
    box(cx1, cy0, 0, x1, y1, H1, PINK, { tex: 'plaster', noTop: true });
    box(cx0, cy1, 0, cx1, y1, H1, PINK, { tex: 'plaster', noTop: true });
    facade('y', y1, x0, x1, 0, H2, (a, z) => {
      if (z > H1 && a > cx0) return null;
      if (Math.abs(a - (x1 - 1.3)) < .3 && z < .95 && (z < .78 || Math.hypot(a - (x1 - 1.3), (z - .78) * 1.2) < .3)) return [ramp([60, 90, 120]), fr((a - x1) / .1) < .3 ? -.3 : 0];
      if (Math.abs(z - .9) < .2 && Math.abs(fr((a - x0) / 1.4) - .5) < .06) return [ramp([40, 34, 36]), 0];
      return null;
    }, .02);
    facade('x', x1, y0, y1, 0, H2, (a, z) => (z > H1 && a < cy0 + .02 ? null : (Math.abs(z - .9) < .2 && Math.abs(fr((a - y0) / 1.5) - .5) < .06 ? [ramp([40, 34, 36]), 0] : null)), .02);
    // roof terraces with parapets
    for (const [a, b, c, d, hh] of [[x0, y0, x1, cy0, H2], [x0, cy0, cx0, y1, H2], [cx1, cy0, x1, y1, H1], [cx0, cy1, cx1, y1, H1]]) {
      slab(a, b, c, d, hh, [214, 168, 130], { tex: (p, q) => (fr(p * 2.5) < .08 || fr(q * 2.5) < .08 ? -.4 : 0) });
      KIT.parapet(a, b, c, d, hh, .12, PINK, .1);
    }
    // the courtyard floor: an eight-pointed star zellige in green, white, blue and ochre
    floor(cx0, cy0, cx1, cy1, .02, (px, py) => {
      const u = fr((px - cx0) / .8) - .5, v = fr((py - cy0) / .8) - .5, r = Math.max(Math.abs(u), Math.abs(v)), d = (Math.abs(u) + Math.abs(v)) / Math.SQRT2;
      const star = Math.min(r, d);
      if (star < .16) return [ramp([46, 90, 160]), .2];
      if (star < .22) return [rW, .2];
      if (star < .36) return [ramp([40, 120, 92]), 0];
      return [ramp(hash(Math.floor((px - cx0) / .4), Math.floor((py - cy0) / .4)) > .5 ? [236, 228, 210] : [220, 170, 90]), -.1];
    });
    // the fountain: a basin of tiles with a jet in a shallow bowl
    const fx = (cx0 + cx1) / 2, fy = (cy0 + cy1) / 2;
    lathe(fx, fy, [[0, .62], [.24, .62], [.28, .68], [.32, .68], [.32, .56]], (a, z) => (z < .25 ? [ramp(fr(a / TAU * 16) < .5 ? [40, 120, 92] : [236, 230, 214]), .1] : [rW, .3]));
    withKind(K.WATER, () => { for (let r = .05; r < .56; r += PX.step() * .7) for (let a = 0; a < TAU; a += PX.step() / Math.max(r, .05)) plot(fx + Math.cos(a) * r, fy + Math.sin(a) * r, .26, rgb(70, 140, 150), F.UP, K.WATER); });
    lathe(fx, fy, [[.26, .1], [.5, .07], [.54, .2], [.58, .2], [.58, 0]], () => [rW, .2]);
    orangeTree(cx0 + .55, cy1 - .5, .55, 0, 3);
    orangeTree(cx1 - .5, cy0 + .55, .5, 0, 7);
    for (const [px, py] of [[cx0 + .3, cy0 + .3], [cx1 - .3, cy1 - .3]]) { lathe(px, py, [[0, .12], [.3, .18], [.34, .15]], () => [ramp([190, 100, 70]), 0]); bush(px, py, .22, [60, 110, 60], 5, [220, 80, 110], .3); }
  }
  // the café on the square: three storeys of red plaster, arched windows, a terrace of parasols on top
  function cafe() {
    const x0 = 9.4, x1 = 12.5, y0 = -8.3, y1 = -3.9, h = 3.3, rC = ramp(RED2);
    box(x0, y0, 0, x1, y1, h, RED2, { tex: 'plaster', noTop: true });
    const em = emitter([255, 200, 130], 'window', { p: .8 });
    for (const [axis, at, a0, a1] of [['y', y1, x0, x1], ['x', x1, y0, y1]]) {
      const cols = Math.round((a1 - a0) / .78);
      facade(axis, at, a0 + .1, a1 - .1, 0, h, (a, z) => {
        const u = fr((a - a0) / (a1 - a0) * cols), fl = Math.floor(z / 1.1), fz = fr(z / 1.1);
        if (fl === 0 && Math.abs(u - .5) < .34 && fz < .78 && (fz < .58 || Math.hypot(u - .5, (fz - .58) * 1.2) < .34)) return [ramp([60, 44, 40]), .2, em, K.GLASS];
        if (fl > 0 && Math.abs(u - .5) < .17 && fz > .25 && fz < .8 && (fz < .66 || Math.hypot(u - .5, (fz - .66) * 1.3) < .17)) return [ramp([40, 90, 80]), (u < .5 ? .3 : 0), em, K.GLASS];
        if (fl > 0 && Math.abs(u - .5) < .25 && Math.abs(fz - .22) < .04) return [rC, .5];
        return null;
      }, .02);
    }
    awning('y', y1, x0 + .2, x1 - .2, .95, [[236, 226, 200], [196, 60, 44]], .7, .25);
    slab(x0, y0, x1, y1, h, [210, 166, 128], { tex: (p, q) => (fr(p * 2) < .08 || fr(q * 2) < .08 ? -.4 : 0) });
    KIT.parapet(x0, y0, x1, y1, h, .26, RED2, .12);
    for (const [px, py, c] of [[10.2, -7.2, [236, 226, 200]], [11.6, -7.0, [196, 60, 44]], [10.4, -5.2, [196, 60, 44]], [11.7, -5.0, [236, 226, 200]]]) {
      capsule([px, py, h], [px, py, h + 1.0], .025, .025, [90, 80, 70]);
      lathe(px, py, [[h + .9, .55], [h + 1.05, .35], [h + 1.12, 0]], (a) => [ramp(c), fr(a / TAU * 8) < .5 ? .2 : -.2]);
      lathe(px, py, [[h, .25], [h + .42, .25], [h + .44, 0]], () => [ramp([236, 232, 222]), 0]);
    }
    light(11, -3.2, .9, 2.4, [255, 200, 130], .9);
  }
  // a medina house: flat roof, small windows, a parapet, a satellite dish or a water tank
  function medinaHouse(x0, y0, x1, y1, h, c, k) {
    box(x0, y0, 0, x1, y1, h, c, { tex: 'plaster', noTop: true });
    const em = emitter([255, 200, 130], 'window', { p: .6 });
    for (const [axis, at, a0, a1] of [['y', y1, x0, x1], ['x', x1, y0, y1]]) {
      const cols = Math.max(1, Math.round((a1 - a0) / .9));
      facade(axis, at, a0 + .1, a1 - .1, 0, h, (a, z) => {
        const u = fr((a - a0) / (a1 - a0) * cols), fl = Math.floor((z - .3) / 1.0), fz = fr((z - .3) / 1.0);
        if (fl >= 0 && z < h - .3 && Math.abs(u - .5) < .12 && fz > .3 && fz < .7) return [ramp([50, 40, 40]), 0, em, K.GLASS];
        if (fl >= 0 && z < h - .3 && Math.abs(u - .5) < .16 && fz > .26 && fz < .74 && hash(k, fl) > .5) return [ramp([60, 110, 100]), .2];
        return null;
      }, .02);
    }
    slab(x0, y0, x1, y1, h, [206, 160, 124]);
    KIT.parapet(x0, y0, x1, y1, h, .14, c, .1);
    if (k % 2) { sphere(x0 + .4, y0 + .4, h + .3, .16, [230, 230, 226], 'solid'); line([x0 + .4, y0 + .4, h], [x0 + .4, y0 + .4, h + .2], rgb(90, 90, 96)); }
    else { lathe(x0 + .45, y0 + .45, [[h, .2], [h + .35, .2], [h + .36, 0]], () => [ramp([90, 96, 110]), 0]); }
  }
  // a street lamp in the square: a tall pole with a cluster of lanterns
  function squareLamp(x, y) {
    capsule([x, y, 0], [x, y, 2.6], .05, .04, [50, 56, 60]);
    const id = emitter([255, 214, 150], 'lamp');
    for (const [dx, dy] of [[.25, -.25], [-.25, .25], [.25, .25]]) {
      line([x, y, 2.55], [x + dx, y + dy, 2.5], rgb(50, 56, 60));
      withEmit(id, () => lathe(x + dx, y + dy, [[2.25, .04], [2.32, .09], [2.46, .08], [2.52, 0]], () => [ramp([236, 220, 180]), .2]));
    }
    light(x, y, 2.4, 3.0, [255, 204, 130], 1);
  }

  /* ---------- the build ---------- */
  let calecheEm = 0;
  function build(look) {
    GRILLS.length = 0; LANTERNS.length = 0; glowIds = []; glowList = null;
    ground();
    atlas();
    tagged('koutoubia', () => { koutoubia(); prayerHall(); });
    // floodlights wash the minaret gold after dark
    for (const [z, r] of [[1.5, 5.2], [5.5, 5.4], [9.5, 5.4], [13.5, 5.2], [16.5, 4]]) light(KX + 2.2, KY + 2.2, z, r, [255, 186, 104], 1.35);
    // the Koutoubia gardens: palms and orange trees, rose beds, a low wall along the avenue
    for (const [x, y, h, s, lx, ly] of [[-11.4, -1.6, 3.6, 1, .3, .2], [-10.0, .9, 3.0, 2, -.2, .3], [-6.0, -2.4, 3.9, 3, .3, -.2], [-12.0, 1.6, 2.7, 4, .2, .3], [-5.4, -9.8, 3.4, 5, .2, .1], [-4.6, .6, 3.1, 6, .25, .3], [12.0, -2.4, 3.2, 7, -.2, .3], [-2.7, -8.6, 2.6, 8, .2, .2]]) datePalm(x, y, h, s, [lx, ly]);
    for (const [x, y, k] of [[-8.1, -1.4, 1], [-7.0, 1.4, 2], [-11.0, -.2, 3], [-8.6, 2.2, 4]]) orangeTree(x, y, .5, 0, k * 11);
    for (let k = 0; k < 10; k++) bush(-12 + hash(k, 3) * 6, -2.6 + hash(k, 4) * 5, .22, [70, 110, 60], k, hash(k, 5) > .4 ? [214, 60, 80] : [236, 200, 210]);
    tagged('stalls', () => STALLS.forEach(([x, y], k) => stall(x, y, k)));
    tagged('juice', () => [[0.0, 1.5], [2.2, 1.5], [4.4, 1.5], [6.6, 1.5], [8.8, 1.5]].forEach(([x, y], k) => juiceCart(x, y, k)));
    tagged('charmer', charmerPitch);
    for (const [x, y, k] of PITCHES) pitch(x, y, k);
    tagged('souk', souk);
    tagged('riad', riad);
    cafe();
    medinaHouse(-6.6, 3.0, -4.6, 6.4, 2.1, OCHRE, 1);
    for (const [x, y] of [[-2.6, -7.6], [-2.4, 2.4], [-2.6, 8.4], [9.6, 4.6], [3.0, 7.2], [10.6, -1.0], [-.6, -7.8]]) squareLamp(x, y);
    // a rank of calèches waiting by the gardens
    calecheEm = emitter([255, 220, 160], 'lamp');
    tagged('caleche', () => caleche(-4.95, -6.4, 0, 1, 0, true));
  }

  /* ---------- what moves ---------- */
  // a calèche: green carriage body with a folding hood, big yellow wheels, a horse with a coloured harness
  function caleche(x, y, dx, dy, t, parked) {
    const along = Math.abs(dx) >= Math.abs(dy), d = along ? Math.sign(dx) || 1 : Math.sign(dy) || 1;
    const at = (f, l, z) => (along ? [x + d * f, y + l, z] : [x + l, y + d * f, z]);
    const B = (f0, f1, l0, l1, z0, z1, c, o = {}) => { const a = at(f0, l0, z0), b = at(f1, l1, z1); box(Math.min(a[0], b[0]), Math.min(a[1], b[1]), z0, Math.max(a[0], b[0]), Math.max(a[1], b[1]), z1, c, { k: parked ? K.SOLID : K.ACTOR, ...o }); };
    const G = [40, 104, 74], step = parked ? 0 : Math.floor(t * 6) % 2;
    // wheels
    for (const [f, r] of [[-.55, .32], [.35, .24]]) for (const l of [-.38, .38]) {
      const c = at(f, l, r);
      for (let a = 0; a < TAU; a += .12) { const p = along ? [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r] : [c[0], c[1] + Math.cos(a) * r, c[2] + Math.sin(a) * r]; plot(p[0], p[1], p[2], rgb(232, 196, 80), F.ROUND, parked ? K.SOLID : K.ACTOR); }
      line(along ? [c[0] - r, c[1], c[2]] : [c[0], c[1] - r, c[2]], along ? [c[0] + r, c[1], c[2]] : [c[0], c[1] + r, c[2]], rgb(200, 170, 70));
    }
    // body, seat, hood
    B(-.85, .45, -.33, .33, .42, .82, G);
    B(-.85, -.3, -.33, .33, .82, 1.05, [150, 40, 40]);
    const h0 = at(-.85, 0, 1.05);
    for (let k = 0; k < 7; k++) { const a = k / 6 * Math.PI, p = at(-.85 + (1 - Math.cos(a)) * .25, 0, 1.05 + Math.sin(a) * .42); B(-.85 + (1 - Math.cos(a)) * .25 - .05, -.85 + (1 - Math.cos(a)) * .25 + .05, -.35, .35, p[2] - .05, p[2] + .05, G, { tex: () => -.2 }); }
    withEmit(calecheEm, () => { const p = at(.45, .34, .9); sphere(p[0], p[1], p[2], .05, [255, 230, 170], 'solid'); });
    // the coachman on his box
    const cb = at(.25, 0, .82);
    if (!parked) person(cb[0], cb[1], cb[2], palette(91, { coat: [120, 90, 70], hat: [200, 40, 40] }), 0, along ? d : -d, { sit: true, noShadow: true });
    // the horse
    const hc = [200, 150, 110];
    const hp = (f, l, z) => at(1.1 + f, l, z);
    for (const [f, l, ph] of [[-.3, -.1, 0], [-.3, .1, 1], [.3, -.1, 1], [.3, .1, 0]]) { const sw = parked ? 0 : (step ^ ph) * .12 - .06; line(hp(f, l, .62), hp(f + sw, l, 0), rgb(120, 86, 60), parked ? K.SOLID : K.ACTOR); }
    capsule(hp(-.38, 0, .72), hp(.32, 0, .76), .2, .19, hc, 'solid');
    capsule(hp(.34, 0, .8), hp(.55, 0, 1.15), .1, .08, hc, 'solid');
    capsule(hp(.55, 0, 1.15), hp(.72, 0, 1.08), .08, .06, hc, 'solid');
    capsule(hp(-.1, 0, .9), hp(.1, 0, .92), .06, .06, [200, 50, 60], 'solid');
    line(hp(-.38, 0, .78), hp(-1.4, .25, .7), rgb(90, 60, 40), parked ? K.SOLID : K.ACTOR);
    line(hp(-.38, 0, .78), hp(-1.4, -.25, .7), rgb(90, 60, 40), parked ? K.SOLID : K.ACTOR);
  }

  // smoke and glow are blended after grading, so the smoke is translucent and catches the low sun
  let glowList = null, puffT = -99, nowT = 0;
  function blend(out, i, c, a) {
    const o = out[i];
    if (!(o >>> 24)) { out[i] = ((Math.round(a * 230) & 255) << 24 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; return; }
    out[i] = rgb(lerp(o & 255, c[0], a), lerp(o >> 8 & 255, c[1], a), lerp(o >> 16 & 255, c[2], a));
  }
  // after dark the Koutoubia is floodlit warm orange from its own stone colour (lamp pools stay faint on a 63 m shaft)
  let flood = null;
  function floodlight(out, V) {
    const tg = tagOf('koutoubia');
    if (!flood) {
      const ids = [], ws = [];
      for (let i = 0; i < PX.N; i++) if (RENDER.bTag[i] === tg) { ids.push(i); ws.push(PX.face[i] === F.UP ? .5 : clamp(1.02 - PX.wz[i] / 60, .8, 1)); }
      flood = { ids: Int32Array.from(ids), ws: Float32Array.from(ws) };
    }
    if (V.lamps < .05) return;
    const { ids, ws } = flood, lev = RENDER.lampEmit;
    for (let n = 0; n < ids.length; n++) {
      const i = ids[n];
      if (PX.tag[i] !== tg) continue;
      const e = PX.emit[i];
      if (e && lev[e] > .5) continue;
      const b = RENDER.bPix[i], o = out[i], k = V.lamps * .82 * ws[n];
      const r = Math.min(255, (b & 255) * 1.16 + 26), g = Math.min(255, (b >> 8 & 255) * .94 + 10), bl = (b >> 16 & 255) * .62;
      out[i] = rgb(lerp(o & 255, r, k), lerp(o >> 8 & 255, g, k), lerp(o >> 16 & 255, bl, k));
    }
  }
  function overlay(t, out) {
    const V = WX.V, W = PX.W, H = PX.H, zb = PX.zb;
    floodlight(out, V);
    // lanterns and bulbs begin to glow as the sun goes down, before the engine's lamps come on
    if (!glowList) { glowList = []; const ids = new Set(glowIds); for (let i = 0; i < PX.N; i++) if (ids.has(RENDER.bEmit ? RENDER.bEmit[i] : PX.emit[i])) glowList.push(i); }
    const g = clamp(Math.max(V.golden * .85, V.night) - V.lamps * .6, 0, 1) * (1 - V.fog * .5);
    if (g > .02) for (const i of glowList) if (zb[i] === RENDER.bZ[i]) blend(out, i, [255, 214, 140], g * (.55 + PX.bay(i % W, (i / W) | 0) * .4));
    // smoke off the grills: pale plumes that lean with the wind, warm at sunset, lit from below at night
    const big = clamp(1 - (t - puffT) / 4.5, 0, 1);
    const night = V.night, gold = V.golden;
    const cBase = [lerp(lerp(236, 255, gold), 150, night), lerp(lerp(234, 232, gold), 140, night), lerp(lerp(232, 214, gold), 150, night)];
    const wx = (V.windX >= 0 ? 1 : -1) * (.5 + clamp(V.wind / 8, 0, 1.2)), wet = 1 - clamp(V.rain * .7, 0, .7);
    GRILLS.forEach(([gx, gy, gz], k) => {
      const n = 26 + Math.round(big * 14);
      for (let j = 0; j < n; j++) {
        const life = 6.5 + (j % 3) * .8, age = ((t + j * life / n + k * 1.37) % life) / life;
        const rise = age * (8.2 + big * 2.5), sx = gx + wx * age * age * 2.6 + Math.sin(t * .7 + j * 2.1 + k) * .2 * age, sy = gy - age * .9 + Math.cos(t * .5 + j * 1.7) * .15 * age;
        project(sx, sy, gz + rise);
        const cx = P.sx, cy = P.sy, d = P.d, R = 1.3 + age * (5.5 + big * 5);
        const a0 = .84 * Math.pow(1 - age, .75) * Math.min(1, age * 10) * wet * (1 + big * .25);
        if (a0 < .03) continue;
        const nightGlow = night * Math.max(0, 1 - age * 1.6);
        const c = [lerp(cBase[0], 255, nightGlow * .7), lerp(cBase[1], 176, nightGlow * .6), lerp(cBase[2], 110, nightGlow * .6)];
        for (let iy = Math.max(0, (cy - R) | 0); iy <= Math.min(H - 1, cy + R); iy++) for (let ix = Math.max(0, (cx - R) | 0); ix <= Math.min(W - 1, cx + R); ix++) {
          const q = ((ix - cx) ** 2 + ((iy - cy) * 1.2) ** 2) / (R * R);
          if (q > 1) continue;
          const i = iy * W + ix;
          if (zb[i] > d + .6) continue;
          const a = a0 * (1 - q * q) * (.75 + noise(ix * .25 + t * .4, iy * .25 - t * .9) * .5);
          const st = Math.min(.8, Math.floor((a + PX.bay(ix, iy) * .18) * 5) / 5);
          if (st > 0) blend(out, i, c, st);
        }
      }
    });
  }

  let walkers = null, onlookers = null;
  function life(t) {
    nowT = t;
    const V = WX.V, rainy = V.rain + V.drizzle > .25 || V.storm > .5;
    if (!walkers) {
      const robe = k => ({ coat: [[120, 96, 72], [236, 230, 214], [94, 104, 130], [150, 120, 90], [70, 80, 60], [200, 186, 160], [140, 60, 50], [60, 60, 70]][k % 8], legs: k % 3 ? [110, 90, 70] : [60, 56, 60], hat: hash(k, 7) > .55 ? [[120, 96, 72], [236, 230, 214], [200, 60, 60], [60, 70, 120]][k % 4] : null });
      const P1 = path([[-3.0, -8.2], [-2.9, 9.6]]), P2 = path([[-2.2, 6.4], [11.4, 6.0]]), P3 = path([[-.4, -.4], [10.2, -.6]]);
      const P7 = path([[1.0, 4.2], [6.0, 5.0], [9.6, 7.2]]), P4 = path([[-7.2, 10.8], [-1.6, 11.2], [4.0, 10.6], [10.6, 8.2]]), P5 = path([[9.0, -3.2], [9.2, 3.2], [2.0, 3.4]]), P6 = path([[-11.6, -2.9], [-5.6, -3.0], [-5.4, 2.6]]);
      walkers = LIFE.crowd([P1, P2, P2, P3, P4, P4, P5, P6, P7, P7], 20, { pace: .38, lane: .5, seed: 52, pal: robe });
      onlookers = Array.from({ length: 7 }, (_, k) => { const a = -1.9 + k * .62; return { x: CHARM[0] + Math.cos(a) * 1.25, y: CHARM[1] + .2 + Math.sin(a) * 1.1, pal: palette(120 + k, robe(k + 3)), d: Math.cos(a) > 0 ? -1 : 1 }; });
    }
    walkers.draw(t);
    // the cooks behind their grills, the diners on the benches
    PX.curTag = tagOf('stalls');
    STALLS.forEach(([x, y], k) => {
      person(x + .3, y - .65, 0, palette(140 + k, { coat: [244, 242, 236], hat: [244, 242, 236] }), 0, k & 1 ? 1 : -1, { still: true });
      for (let j = 0; j < 3; j++) if (hash(k, j) > .35) person(x - .8 + j * .75, y + 1.05, 0, palette(150 + k * 3 + j), 0, j & 1 ? 1 : -1, { sit: true, rain: rainy });
    });
    PX.curTag = tagOf('juice');
    for (let k = 0; k < 5; k++) person(k * 2.2 - .1, 1.5 - .55, 0, palette(160 + k, { coat: [236, 236, 230], hat: [200, 60, 50] }), Math.floor(t * 2 + k) % 4 === 0 ? 2 : 0, 1, { still: true });
    PX.curTag = 0;
    // the snake charmer plays; his cobra rises from the basket and sways
    PX.curTag = tagOf('charmer');
    const [cx, cy] = CHARM;
    person(cx - .2, cy + .1, .02, palette(170, { coat: [236, 226, 200], hat: [200, 60, 50], legs: [236, 226, 200] }), 0, 1, { sit: true, noShadow: true });
    project(cx - .2, cy + .1, .5);
    dot(Math.round(P.sx) + 2, Math.round(P.sy) - 2, P.d + .2, rgb(170, 120, 60)); dot(Math.round(P.sx) + 3, Math.round(P.sy) - 1, P.d + .2, rgb(170, 120, 60));
    const sw = Math.sin(t * 1.7) * .1, bx = cx + .35, by = cy - .15;
    const cob = [[bx, by, .28], [bx + sw * .3, by + .02, .45], [bx + sw * .8, by + .04, .62], [bx + sw, by + .06, .76]];
    for (let k = 0; k < cob.length - 1; k++) capsule(cob[k], cob[k + 1], .045, .04, [34, 32, 36], 'solid');
    sphere(bx + sw, by + .08, .8, .07, [40, 38, 42], 'solid');
    project(bx + sw, by + .1, .78); dot(Math.round(P.sx), Math.round(P.sy), P.d + .2, rgb(214, 196, 150));
    PX.curTag = 0;
    for (const o of onlookers) person(o.x, o.y, 0, rainy ? { ...o.pal, umbrella: [60, 70, 100] } : o.pal, 0, o.d, { still: true, rain: rainy });
    PITCHES.forEach(([x, y, k], j) => person(x - .1, y - .1, .02, palette(200 + j, { coat: [[236, 230, 214], [110, 70, 90], [60, 80, 120], [140, 110, 80]][j], hat: [[236, 230, 214], [110, 70, 90], [200, 60, 50], [140, 110, 80]][j] }), 0, j & 1 ? -1 : 1, { sit: true, noShadow: true }));
    // a water seller in red with his wide fringed hat and brass cups, ringing his bell as he walks
    const wq = waterPath.pingpong(t * .25), wd = screenDir(wq[3], wq[4]);
    person(wq[0], wq[1], 0, palette(180, { coat: [190, 40, 40], legs: [190, 40, 40], hat: [214, 170, 80] }), Math.floor(t * 5), wd);
    project(wq[0], wq[1], 0);
    const hx = Math.round(P.sx), hy = Math.round(P.sy) - 9;
    for (let k = -3; k <= 3; k++) dot(hx + k, hy, P.d + .3, k % 2 ? rgb(214, 170, 80) : rgb(200, 60, 50));
    if (Math.floor(t * 3) % 2) dot(hx + wd * 2, hy + 5, P.d + .3, rgb(250, 220, 120));
    // musicians in a ring, one beating a drum
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * TAU + .3, mx = 5.8 + Math.cos(a) * .7, my = 7.4 + Math.sin(a) * .55;
      person(mx, my, 0, palette(190 + k, { coat: [236, 232, 220], hat: k === 0 ? [40, 40, 44] : [200, 50, 50] }), k === 1 && Math.floor(t * 4) % 2 ? 2 : 0, Math.cos(a) > 0 ? -1 : 1, { sit: k > 2, rain: rainy });
    }
    // a calèche trots along the avenue and back
    const cq = calPath.pingpong(t * .5);
    tagged('caleche', () => caleche(cq[0], cq[1], cq[3], cq[4], t, false));
    // pigeons on the square
    for (let k = 0; k < 9; k++) {
      const x0 = -1.5 + hash(k, 1) * 3, y0 = 5.5 + hash(k, 2) * 2.5, ph = hash(k, 3) * 6;
      project(x0 + Math.sin(t * .2 + ph) * .3, y0, 0);
      const ix = Math.round(P.sx), iy = Math.round(P.sy) - (Math.floor(t * 3 + ph) % 7 === 0 ? 1 : 0), d = P.d + .02, pc = ramp([150, 150, 160]);
      dot(ix, iy, d, pc[3]); dot(ix + 1, iy, d, pc[2]); dot(ix - 1, iy - 1, d, pc[4]);
    }
  }
  const waterPath = path([[-.8, 8.6], [4.0, 9.4], [8.4, 4.4]]);
  const calPath = path([[12.0, ROADY[0] + .6], [-3.85, ROADY[0] + .6], [-3.85, 7.4]]);

  CITIES.register({
    landmarks: LMK,
    alt: '马拉喀什',
    blurb: 'The Red City at dusk: the Koutoubia minaret, each face carved in its own pattern under a band of green tiles, with three gilded balls on its spire. Smoke from the food stalls rises over Jemaa el-Fnaa among orange-juice carts, a snake charmer and musicians, beside a souk hung with rugs and lanterns and a riad round its fountain. A calèche trots past the palms, and the snowy High Atlas stand behind.',
    id: 'marrakech', name: 'Marrakech', native: 'مراكش', country: 'Morocco', lat: 31.6258, lon: -7.9891,
    note: 'Koutoubia · Jemaa el-Fnaa · Atlas',
    birds: 'dark', skyTint: [236, 168, 120], nightTint: [60, 40, 100], hazeColor: [232, 196, 160], haze: .18,
    camera: { S: 8.0, cx: 0, cy: 0, lift: 34, near: 13, far: -20 },
    layout: { phoneTop: 31, webLeft: 64, webTop: 2 },
    signature: { code: 0, temp: 17, feels: 16, hum: 40, clouds: 5, wind: 2, dir: 300, m: 17 * 60 + 13, rise: 7 * 60 + 17, set: 17 * 60 + 28, note: 'Smoke over Jemaa el-Fnaa', season: 'winter' },
    build, life, overlay,
    react(id) {
      if (id === 'stalls') puffT = nowT;
      if (id === 'koutoubia') for (const [x, y, z] of [[KX, KY, kz(66)], [KX + .8, KY + .8, kz(63)], [KX, KY, kz(74)], [-9.6, -4, 2.2]]) { project(x, y, z); INTERACT.scatter(Math.round(P.sx), Math.round(P.sy)); }
    },
  });
})();
