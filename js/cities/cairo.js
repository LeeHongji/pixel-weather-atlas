'use strict';
/* Cairo — the Giza plateau from the south-east, the Nile's side. Khufu, Khafre still wearing its cap
   of casing stones, and little Menkaure with its queens stand in a row on the plateau; below the scarp
   the Sphinx lies in its quarry facing the river, with its temples, and Khafre's causeway climbs past it.
   Mastabas and dunes in the sand, a caravan crossing them; on the bank fields, date palms and a mud-brick
   village with its minaret; a felucca on the Nile. World: x runs south, y runs east. */
(function () {
  const LMK = [
    { id: "khufu", name: "Great Pyramid of Khufu", local: "هرم خوفو", stat: "146.6 m · c. 2560 BC", text: "The tallest structure built by people for some 3,800 years, raised from about 2.3 million blocks." },
    { id: "khafre", name: "Pyramid of Khafre", local: "هرم خفرع", stat: "136 m today", text: "It looks the tallest because it stands on higher ground; its top still keeps the smooth limestone casing." },
    { id: "menkaure", name: "Pyramid of Menkaure", local: "هرم منكاورع", stat: "61 m today", text: "The smallest of the three, with red granite in its lowest courses and the queens’ pyramids beside it." },
    { id: "sphinx", name: "Great Sphinx", local: "أبو الهول", stat: "73 m long · 20 m high", text: "A lion with a king’s head, carved from the bedrock of the plateau and facing the sunrise." },
    { id: "caravan", name: "Camel caravan", local: "قافلة", stat: "across the plateau", text: "Camels still carry visitors across the sand between the pyramids." },
    { id: "felucca", name: "Felucca", local: "فلوكة", stat: "Nile sailing boat", text: "A wooden boat with a single lateen sail that has worked the Nile for centuries." },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, tone, plot, plotL, wall, slab, box, quad, tri, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit, withKind, project, P } = PX;
  const { windowAt, windows, door, paint, palm, bush, rock, lamp, light, person, palette, path, screenDir, contact, dot } = KIT;

  const RX = 13.4, RY = 13.2, WL = -.55, PZ = 1.1;     // island radii, the Nile's level, the plateau's height
  const ISL = (x, y) => (Math.abs(x) / RX) ** 4 + (Math.abs(y) / RY) ** 4 <= 1 - (noise(x * .7, y * .7) - .5) * .05;
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const riverY = x => 10.35 + Math.sin(x * .3 + .5) * .35;
  const bankY = x => 8.05 + Math.sin(x * .55 + 1.3) * .25 + (noise(x * .7, 3.3) - .5) * .35;

  // the three pyramids: centre, half base, slope; Khufu has lost its apex, Khafre keeps its cap
  const KHUFU = { cx: -8.4, cy: 2.2, h: 4.4, deg: 51.84, cut: .945, stone: [206, 170, 118] };
  const KHAFRE = { cx: 1.6, cy: -7.7, h: 5.0, deg: 53.13, cap: .74, stone: [210, 172, 120] };
  const MENKAURE = { cx: 9.8, cy: -6.6, h: 2.2, deg: 51.34, granite: .2, stone: [200, 164, 114] };
  const SX = 0, SY = -1.2, KS = 1.18;                  // the Sphinx: its centre line, its rump, its scale; it faces +y

  const SAND = [238, 206, 150], GRAVEL = [206, 182, 146], ROCK = [192, 158, 114], PAVE = [226, 208, 170];
  const NILE = [[42, 82, 92], [54, 102, 106], [72, 124, 118], [100, 148, 136]];
  const LIME = [190, 134, 84], FACE = [226, 184, 126];

  /* ---------- the land, sampled once onto a grid (the analytic shape is too costly per sample) ---------- */
  const CW = { ax: 3.1, ay: 3.5, bx: 1.6, by: -2.7 };  // Khafre's causeway: valley temple -> mortuary temple
  function causeway(x, y) {
    const vx = CW.bx - CW.ax, vy = CW.by - CW.ay, t = clamp(((x - CW.ax) * vx + (y - CW.ay) * vy) / (vx * vx + vy * vy), 0, 1);
    return [Math.hypot(x - CW.ax - vx * t, y - CW.ay - vy * t), t];
  }
  // 1 on the plateau, 0 in the Sphinx's lowland: two scarps meet behind the Sphinx's left shoulder
  function plateau(x, y) {
    const ex = -2.6 + (noise(y * .9, 7.1) - .5) * .7, ey = -1.6 + (noise(x * .9, 2.3) - .5) * .7, eb = bankY(x) - .75;
    return Math.max(sm(-.3, .3, ey - y), sm(-.3, .3, ex - x) * sm(-.35, .35, eb - y));
  }
  // transverse dunes in the south-east sands: crests across the north wind, gentle windward, steep slip face
  function duneZone(x, y) { return Math.max(sm(8.0, 9.6, x) * sm(-3, -1, y), sm(6.5, 9, x) * sm(-8.5, -10.5, y)); }
  function duneH(x, y) {
    const zone = duneZone(x, y);
    if (zone <= 0) return 0;
    const p = (x * .92 - y * .3) / 2.4 + (noise(x * .22, y * .3) - .5) * 1.4;
    const f = p - Math.floor(p), prof = f < .76 ? f / .76 : (1 - f) / .24;
    return zone * (.36 + noise(x * .2 + 4, y * .2) * .34) * prof * prof * (3 - 2 * prof);
  }
  function H0(x, y) {
    const rv = riverY(x);
    if (y >= rv) return Math.max(WL - .1, -.34 - (y - rv) * .4);   // carry the bank on under the water, so the grid keeps the edge gentle
    const b = bankY(x);
    if (y > b) return -.04 - .3 * sm(.55, 1, (y - b) / (rv - b));
    const pl = plateau(x, y);
    let z = PZ * pl + duneH(x, y) * (1 - pl) + (noise(x * .45 + 3, y * .45) - .5) * .08;
    z = lerp(z, -.04, sm(b - .6, b, y));
    const [d, t] = causeway(x, y);
    if (d < .5) z = lerp(z, Math.max(z, .14 + PZ * sm(.62, .9, t)), sm(.5, .36, d));
    return z;
  }
  const G = .08, GX0 = -13.6, GY0 = -13.4, GN = 342;
  let grid = null;
  function H(x, y) {
    const fx = (x - GX0) / G, fy = (y - GY0) / G;
    const i = clamp(Math.floor(fx), 0, GN - 2), j = clamp(Math.floor(fy), 0, GN - 2), u = fx - i, v = fy - j, k = j * GN + i;
    return (grid[k] * (1 - u) + grid[k + 1] * u) * (1 - v) + (grid[k + GN] * (1 - u) + grid[k + GN + 1] * u) * v;
  }

  function groundPaint(x, y, z, nx, ny, nz, ix, iy) {
    const b = bankY(x), L = level(nx, ny, nz);
    if (y > b + .02) {
      const t = (y - b) / (riverY(x) - b);
      if (t > .86) return tone(ramp([124, 98, 70]), 2.2 + (hash(ix, iy) - .5) * .8 + (t > .95 ? -.6 : 0), ix, iy);   // the mud lip
      if (t < .2) { PX.TK.k = K.ROAD; return tone(ramp([196, 160, 112]), L - .3 + (hash(ix * 3, iy) - .5) * .7, ix, iy); } // the track
      if (x < -6.2) return tone(ramp([182, 148, 106]), L - .4 + (hash(ix, iy * 5) - .5) * .8, ix, iy); // the village's packed earth
      // fields of berseem, wheat and cane, with furrows
      PX.TK.k = K.GRASS;
      const plotN = Math.floor((x + 30) / 1.9 + (noise(x * .3, 1) - .5) * .6), crop = hash(plotN, 5);
      const c = crop < .4 ? [98, 142, 64] : crop < .65 ? [138, 158, 70] : crop < .85 ? [70, 112, 58] : [150, 120, 84];
      const edge = ((x + 30) / 1.9 + (noise(x * .3, 1) - .5) * .6) % 1 < .06;
      const fur = ((y * 7.5 + plotN) | 0) % 2 ? -.35 : .15;
      return tone(ramp(c), L - .2 + (edge ? -.8 : fur) + (hash(ix, iy) - .5) * .6, ix, iy);
    }
    if (nz < .72) { // scarp faces: bedded limestone
      const band = Math.floor(z * 6 + noise(x * .5, y * .5) * 1.4);
      return tone(ramp(ROCK), L + (band & 1 ? -.45 : .15) + (hash(ix, iy) - .5) * .5, ix, iy);
    }
    const [d, t] = causeway(x, y);
    if (d < .44) { // the causeway's paving, broken toward the edges
      PX.TK.k = K.ROAD;
      const a = t * 6.3 / .62, row = Math.floor(a), joint = a - row < .1 || d > .34;
      return tone(ramp(PAVE), L + (joint ? -.7 : (hash(row, 3) - .5) * .6), ix, iy);
    }
    const pl = plateau(x, y);
    if (pl > .55) { // gravelly plateau with bedrock patches
      const hh = hash(ix * 3 + 1, iy * 5 + 2), patch = noise(x * .55 + 9, y * .55);
      const c = patch > .64 ? [224, 202, 160] : GRAVEL;
      return tone(ramp(c), L - .2 + (hh > .97 ? -1.1 : hh > .95 ? .5 : 0) + (noise(x * 1.4, y * 1.4) - .5) * .25, ix, iy, .35);
    }
    // sand: wind ripples across the north wind, softer on the dunes' slip faces
    PX.TK.k = K.SAND;
    const r = ((x * 2.4 + Math.sin(y * 1.1 + x * .4) * .45 + noise(x * .7, y * .7) * 1.2) % 1 + 1) % 1;
    const rip = (r < .16 ? -.55 : r < .28 ? .3 : 0) * (.25 + duneZone(x, y) * .75);
    return tone(ramp(SAND), L + rip, ix, iy, .4);
  }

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
      x0: -14, x1: 14, y0: -14, y1: 12, inside: (x, y) => ISL(x, y) && y < riverY(x), h: H,
      skirt: {
        bottom: -2.8, fray: true,
        band(zz, z, x, y) {
          if (y > riverY(x) - .45) return zz > z - .3 ? [126, 100, 72] : [104, 84, 64];       // the mud bank
          if (z - zz < .22) return y > bankY(x) ? [110, 92, 64] : [214, 180, 128];          // topsoil or sand
          const k = Math.floor(zz * 2.6 + noise(x * .4 + y * .4, zz) * .8);
          return [[198, 162, 114], [178, 140, 98], [208, 174, 126], [164, 128, 92]][((k % 4) + 4) % 4];
        },
      },
      paint: groundPaint,
    });
    // the Nile, with its cut face where it meets the island's edge
    terrain({
      x0: -14, x1: 14, y0: 9, y1: 14, inside: (x, y) => ISL(x, y) && y >= riverY(x), h: () => WL, k: K.WATER,
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const mid = Math.abs(y - (riverY(x) + 13) / 2) / 1.6;
        const v = .62 - (1 - clamp(mid, 0, 1)) * .3 + (noise(x * .35, y * 1.4) - .5) * .4;
        return rgb(...NILE[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
    waterSkirt((x, y) => y >= riverY(x), -14, 14, 9, 14, zz => (zz > WL - .8 ? [56, 100, 104] : zz > WL - 1.25 ? [100, 84, 64] : [176, 138, 98]));
  }

  /* ---------- solids that are heightfields over a footprint, with their steep sides filled ---------- */
  function solid(x0, x1, y0, y1, h, paintFn, base = 0) {
    const s = PX.step() * .9, e = .02;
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
        const nx = side ? ax / al * .9 - gx / nl * .1 : -gx / nl, ny = side ? ay / al * .9 - gy / nl * .1 : -gy / nl, nz = side ? .15 : 1 / nl;
        project(x, y, zz);
        PX.TK.k = K.SOLID;
        const c = paintFn(x, y, zz, nx, ny, nz, P.sx | 0, P.sy | 0, z, side);
        if (c) plot(x, y, zz, c, !side && nz > .6 ? F.UP : side ? (ax > ay ? F.RIGHT : F.LEFT) : F.ROUND, PX.TK.k);
      }
    }
  }

  /* ---------- pyramids: stepped courses, a cap of smooth casing where it survives ---------- */
  function blockTex(a, k, seed) { // block joints along a course, staggered row to row; a few blocks robbed
    const w = .7 + hash(k, seed) * .35, fa = a / w + hash(k, seed + 1), col = Math.floor(fa);
    if (fa - col < .07) return -.6;
    const hb = hash(col, k * 7 + seed);
    return (hb - .5) * .35 + (hb > .95 ? -1 : 0);
  }
  function pyramid(p, z0) {
    const t = Math.tan(p.deg * Math.PI / 180), Hh = p.h * t, top = Hh * (p.cut || 1);
    const n = Math.max(3, Math.round(top / (p.dz || .36))), dz = top / n, rp = ramp(p.stone), s = PX.step(), D = .3;
    const { cx, cy, h } = p, seed = (cx * 7 | 0) & 255;
    const capZ = a => (p.cap ? z0 + Hh * p.cap + (hash(Math.floor(a * 3.3), seed) - .5) * .45 + (noise(a * .9, seed) - .5) * .4 : 1e9);
    const graniteTop = p.granite ? z0 + Hh * p.granite : -1;
    const rG = ramp([186, 112, 96]);
    for (let k = 0; k < n; k++) {
      const za = z0 + k * dz, zt = za + dz;
      const r = h * (1 - k * dz / Hh), r2 = Math.max(0, h * (1 - (k + 1) * dz / Hh));
      const low = k < 2 ? -.3 : 0; // the bottom courses are battered and darker
      // risers: the east face (+y, lit) and the south face (+x, shade); the top lip of each course catches the sun
      for (let a = -r; a <= r; a += s) {
        const capY = capZ(cx + a), capX = capZ(cy + a + 40);
        for (let z = za; z < zt; z += s) {
          const u = (z - za) / dz, lip = u > .74 ? .55 : u < .2 ? -.35 : 0;
          const g = z < graniteTop && hash(Math.floor((cx + a) * 2.2), k) > .25;
          if (z < capY) plotL(cx + a, cy + r, z, g ? rG : rp, 3.0 + low + lip + blockTex(cx + a, k, seed), F.LEFT, K.SOLID, D);
          const g2 = z < graniteTop && hash(Math.floor((cy + a) * 2.2), k + 9) > .25;
          if (z < capX) plotL(cx + r, cy + a, z, g2 ? rG : rp, 1.7 + low + lip * .8 + blockTex(cy + a, k, seed + 5) * .8, F.RIGHT, K.SOLID, D);
        }
      }
      // treads: the narrow tops of the courses
      for (let a = -r; a <= r; a += s) {
        if (zt < capZ(cx + a)) for (let q = r2 - s; q <= r; q += s) plotL(cx + a, cy + q, zt, rp, 3.9 + low, F.UP, K.SOLID, D);
        if (zt < capZ(cy + a + 40)) for (let q = r2 - s; q <= r; q += s) plotL(cx + q, cy + a, zt, rp, 3.5 + low, F.UP, K.SOLID, D);
      }
    }
    if (p.cap) { // the surviving casing: smooth pale limestone above a ragged line
      const rc = ramp([238, 220, 186]), cs = Math.cos(p.deg * Math.PI / 180), sn = Math.sin(p.deg * Math.PI / 180);
      const LY = level(0, sn, cs), LX = level(sn, 0, cs), out = h * dz / Hh;
      for (let z = z0 + Hh * p.cap - .5; z <= z0 + Hh; z += s * .8) {
        const r = h * (1 - (z - z0) / Hh) + out;
        for (let a = -r; a <= r; a += s) {
          const sp = (hash(Math.floor((cx + a) * 4), Math.floor(z * 5)) - .5) * .3;
          if (z >= capZ(cx + a)) plotL(cx + a, cy + r, z, rc, LY - .3 + sp, F.UP, K.SOLID, .4);
          if (z >= capZ(cy + a + 40)) plotL(cx + r, cy + a, z, rc, LX - .2 + sp, F.UP, K.SOLID, .4);
        }
      }
    }
    if (p.cut) { // Khufu's flat summit and the mast that marks where the apex was
      const rt = h * (1 - top / Hh) + .05;
      slab(cx - rt, cy - rt, cx + rt, cy + rt, z0 + top + .01, p.stone, { L: 3.6 });
      line([cx, cy, z0 + top], [cx, cy, z0 + Hh + .15], rgb(96, 72, 56));
      line([cx + .04, cy + .04, z0 + top], [cx + .04, cy + .04, z0 + Hh - .4], rgb(122, 92, 66));
    }
    // rubble along the foot of the two visible faces
    for (let k = 0; k < Math.round(h * 7); k++) {
      const a = (hash(k, seed + 20) * 2 - 1) * h, side = hash(k, seed + 21) > .5, o = hash(k, seed + 22) * .45;
      const x = side ? cx + h + o : cx + a, y = side ? cy + a : cy + h + o;
      sphere(x, y, z0 + .08, .09 + hash(k, seed + 23) * .13, p.stone, 'rough');
    }
  }
  // a stepped queen's pyramid: a few tall tiers
  function stepPyramid(cx, cy, z0, h, tiers, c) {
    const th = h * 1.25 / tiers;
    for (let k = 0; k < tiers; k++) {
      const r = h * (1 - k / (tiers + .6));
      box(cx - r, cy - r, z0 + k * th, cx + r, cy + r, z0 + (k + 1) * th, c, { tex: 'ashlar' });
    }
  }

  /* ---------- the Sphinx ---------- */
  // the Sphinx in local units (c across, +x its right side; f forward from the rump), as two heightfield solids:
  // the lion's body with its neck, and the head under the nemes standing on it, so the chest sits back under the chin
  const local = fn => (x, y) => KS * fn((x - SX) / KS, (y - SY) / KS);
  const sphinxBody = local((c, f) => {
    const ac = Math.abs(c);
    let z = -1;
    if (f > 0 && f < 5.0 && ac < 1) { // long and low, the back rising a little to the shoulders
      const end = f < .7 ? Math.sqrt(Math.max(0, 1 - ((.7 - f) / .7) ** 2)) : 1;
      const front = f > 4.6 ? Math.sqrt(Math.max(0, 1 - ((f - 4.6) / .4) ** 2)) : 1;
      const u = ac / (.64 * (.6 + .4 * end));
      if (u < 1) z = (.92 + .22 * sm(1.6, 4.0, f)) * Math.min(end, front) ** .4 * (1 - u ** 3) ** .45;
    }
    for (const sg of [-1, 1]) { // haunches folded under the rear, and the shoulders of the forelegs
      let dc = (c - sg * .58) / .3, df = (f - 1.15) / .95, q = 1 - dc * dc - df * df;
      if (q > 0) z = Math.max(z, .68 * Math.sqrt(q));
      dc = (c - sg * .5) / .26; df = (f - 4.25) / .5; q = 1 - dc * dc - df * df;
      if (q > 0) z = Math.max(z, .86 * Math.sqrt(q));
      dc = (c - sg * .48) / .2; // forelegs stretched out in front, rounded paws
      if (Math.abs(dc) < 1 && f > 4.3 && f < 7.0) {
        const tip = f > 6.75 ? Math.sqrt(Math.max(0, 1 - ((f - 6.75) / .25) ** 2)) : 1;
        z = Math.max(z, .36 * tip * Math.sqrt(1 - dc ** 4));
      }
    }
    const nq = 1 - (c / .42) ** 2 - ((f - 4.62) / .44) ** 2; // neck and chest under the head
    if (nq > 0) z = Math.max(z, 1.6 * nq ** .3);
    return z;
  });
  const sphinxHead = local((c, f) => {
    const ac = Math.abs(c);
    if (f < 3.75 || f > 5.25 || ac > .9) return -1;
    let z = -1;
    const cr = 1 - (c / .44) ** 2 - ((f - 4.7) / .46) ** 2;
    if (cr > 0) z = Math.max(z, 2.45 + .5 * Math.sqrt(cr));                                   // the crown of the headcloth
    if (f > 4.45 && f < 4.98) z = Math.max(z, 2.66 - Math.max(0, ac - .4) / .5 * .98);         // lappets flaring to the chest
    if (ac < .36 && f < 4.6) z = Math.max(z, 1.4 + (f - 3.75) / .85 * .95);                    // the flap down the neck
    if (ac < .33 && f > 4.6 && f < 5.22) z = Math.max(z, 2.6 - (ac / .33) ** 4 * .18);          // the face
    return z;
  });
  const NEMES = [224, 178, 116];
  function sphinxPaint(x, y, z, nx, ny, nz, ix, iy, top, side) {
    const c = (x - SX) / KS, f = (y - SY) / KS, ac = Math.abs(c), L = level(nx, ny, nz);
    z /= KS;
    if (ac < .34 && f > 4.95 && z < 1.88 && z > 1.3) return tone(ramp(LIME), L - 1.1, ix, iy, .3); // in the shadow of the chin
    if (ac < .34 && f > 4.95 && z > 1.9) { // the face on its front plane
      let o = .25;
      if (z > 2.24 && z < 2.35 && ac > .08 && ac < .22) o = -1.8;        // eyes
      else if (ac < .07 && z > 2.03 && z < 2.2) o = -1.0;                 // the lost nose
      else if (ac < .15 && z > 1.97 && z < 2.02) o = -1.4;                // mouth
      else if (z > 2.5) o = .6;                                           // the headband
      return tone(ramp(FACE), L + o, ix, iy, .35);
    }
    if (f > 3.65 && z > 1.55 && ac < .93) { // the nemes: pleats in bands round the lappets, front to back over the crown
      const st = nz > .7 ? ((c * 11 + 20) | 0) % 2 : ((z * 9.5) | 0) % 2;
      return tone(ramp(NEMES), L + (st ? -.65 : .3), ix, iy, .35);
    }
    if (f > 4.9 && ac < .45) return tone(ramp(LIME), L - .7 + (hash(ix, iy) - .5) * .3, ix, iy, .4); // the chest under the chin
    // the body: weathered in bands, the soft middle layer cut back, lower courses restored in blocks
    let o = (noise(x * 2.2, z * 3) - .5) * .4 + (((z * 5.5 + noise(f * 1.5, c) * .6) | 0) % 2 ? -.35 : .15);
    if (z > .5 && z < .85) o -= .35 + (noise(f * 3, z * 9) > .62 ? .35 : 0);
    if (ac > .3 && Math.abs(Math.hypot((f - 1.15) / .95, (ac - .58) / .3) - .92) < .09 && z < .7) o -= .7;   // the hind leg's outline
    else if (z <= .5) { const row = Math.floor(z / .16), fa = f / .32 + (row & 1) * .5; o = (z / .16 - row < .18 || fa % 1 < .1) ? -.7 : (hash(Math.floor(fa), row) - .5) * .4 + .25; }
    if (c > .5 && f > .3 && f < 2.6 && Math.abs(z - (.42 + Math.sin(f * 2.2) * .08)) < .055) o += .8; // the tail curled on the right haunch
    return tone(ramp(LIME), L - (nz < .7 ? .35 : 0) + o, ix, iy, .45);
  }
  function sphinx() {
    solid(SX - 1.3, SX + 1.3, SY - .1, SY + 8.5, sphinxBody, sphinxPaint);
    solid(SX - 1.1, SX + 1.1, SY + 4.2, SY + 6.2, sphinxHead, sphinxPaint, 1.45 * KS);
    // the Dream Stele between the paws
    const sy = SY + 5.42 * KS;
    box(SX - .24, sy, 0, SX + .24, sy + .12, 1.05, [150, 112, 100]);
    paint('y', sy + .12, SX - .2, SX + .2, .7, 1.0, [120, 90, 84], (a, z) => (Math.hypot(a - SX, z - .78) < .1 ? -.5 : 0), { off: .01 });
  }

  /* ---------- temples, tombs, village ---------- */
  function valleyTemple() { // Khafre's valley temple: walls of huge blocks round a roofless T-shaped hall of granite pillars
    const x0 = 1.9, x1 = 4.9, y0 = 3.5, y1 = 6.9, h = 1.35, C = [214, 182, 136], t = .45;
    const tex = (a, z) => { const row = Math.floor(z / .45), fa = a / 1.1 + (row & 1) * .5; return (z / .45 - row < .1 || fa % 1 < .05) ? -.8 : (hash(Math.floor(fa), row) - .5) * .5; };
    box(x0, y1 - t, 0, x1, y1, h, C, { tex });
    box(x1 - t, y0, 0, x1, y1, h, C, { tex });
    box(x0, y0, 0, x1, y0 + t, h, C, { tex });
    box(x0, y0, 0, x0 + t, y1, h, C, { tex });
    for (const ac of [x0 + .75, x1 - .75]) paint('y', y1, ac - .2, ac + .2, 0, .9, [52, 40, 40], () => 0, { off: .02 });
    slab(x0 + t, y0 + t, x1 - t, y1 - t, .02, [150, 124, 104], { tex: (a, b) => ((a * 3 | 0) + (b * 3 | 0)) % 2 ? -.3 : 0 });
    // the pillars and their architraves, red granite
    const G = [168, 98, 86];
    for (let a = x0 + .75; a < x1 - .5; a += .52) for (const b of [y0 + 1.15, y0 + 1.95]) box(a - .1, b - .1, 0, a + .1, b + .1, 1.0, G);
    for (const b of [y0 + 1.15, y0 + 1.95]) box(x0 + .6, b - .11, 1.0, x1 - .6, b + .11, 1.16, G);
  }
  function sphinxTemple() { // the ruined Sphinx temple, low walls and pillar stumps before the paws
    const x0 = -1.8, x1 = 1.7, y0 = 7.15, y1 = 7.8, C = [204, 174, 130];
    for (let a = x0; a < x1; a += .25) box(a, y1 - .18, 0, a + .26, y1, .18 + hash(a * 9 | 0, 2) * .32, C);
    for (let a = y0; a < y1; a += .25) box(x1 - .18, a, 0, x1, a + .26, .2 + hash(a * 9 | 0, 3) * .3, C);
    for (let k = 0; k < 5; k++) box(x0 + .3 + k * .7, y0 + .15, 0, x0 + .48 + k * .7, y0 + .33, .3 + hash(k, 4) * .25, [176, 110, 96]);
  }
  function mortuaryTemple() {
    const C = [198, 168, 126], z0 = PZ;
    for (let a = -.2; a < 3.4; a += .3) box(a, -2.0, z0, a + .3, -1.8, z0 + .2 + hash(a * 7 | 0, 5) * .35, C);
    for (let a = -2.6; a < -1.8; a += .3) box(3.2, a, z0, 3.4, a + .3, z0 + .2 + hash(a * 7 | 0, 6) * .3, C);
  }
  function mastaba(x0, y0, x1, y1, h, c) {
    const z0 = H((x0 + x1) / 2, (y0 + y1) / 2) - .05, bt = .1;
    const tex = (a, z) => (z > h - .07 ? .4 : (hash(Math.floor(a / .45), Math.floor(z / .2)) - .5) * .3);
    quad([x0, y1, z0], [x1 - x0, 0, 0], [0, -bt, h], c, { tex });
    quad([x1, y0, z0], [0, y1 - y0 - bt, 0], [-bt, 0, h], c, { tex });
    slab(x0, y0, x1 - bt, y1 - bt, z0 + h, c, { L: 3.25 });
    paint('y', y1 - bt * .6, x0 + (x1 - x0) * .65, x0 + (x1 - x0) * .65 + .18, z0, z0 + h * .7, [70, 54, 48], () => 0, { off: .02 }); // the false door
  }
  function tombs() {
    const C = [[214, 186, 142], [200, 170, 128], [222, 196, 152]];
    let k = 0;
    // the central field, south of the causeway
    for (const x of [5.1, 7.0]) for (const y of [-.9, .8, 2.5]) {
      const w = 1.3 + hash(k, 1) * .4, d = .8 + hash(k, 2) * .3;
      mastaba(x, y, x + w, y + d, .45 + hash(k, 3) * .25, C[k % 3]);
      k++;
    }
    // the western cemetery: streets of mastabas behind Khufu, in neat rows
    for (let x = -12.2; x < -4.2; x += 2.35) for (let y = -12.4; y < -3.6; y += 1.75) {
      const w = 1.6 + hash(k, 1) * .3, d = .95 + hash(k, 2) * .2;
      const ok = (px, py) => (Math.abs(px) / RX) ** 4 + (Math.abs(py) / RY) ** 4 < .9;
      if (!ok(x, y) || !ok(x + w, y + d) || x + w > KHAFRE.cx - KHAFRE.h - .3) { k++; continue; }
      mastaba(x, y, x + w, y + d, .5 + hash(k, 3) * .3, C[k % 3]);
      k++;
    }
  }
  function flatHouse(x0, y0, x1, y1, h, c, o = {}) {
    box(x0, y0, 0, x1, y1, h, c, { tex: 'plaster' });
    const fr = o.frame || [236, 226, 204], sh = o.shutters || [92, 118, 92];
    windows('y', y1, x0 + .15, x1 - .15, { cols: Math.max(1, Math.round((x1 - x0) / .75)), rows: Math.max(1, Math.floor(h / 1.05)), z0: .55, dz: 1.0, w: .3, h: .42, frame: fr, shutters: sh, skip: o.skipY });
    windows('x', x1, y0 + .15, y1 - .15, { cols: Math.max(1, Math.round((y1 - y0) / .75)), rows: Math.max(1, Math.floor(h / 1.05)), z0: .55, dz: 1.0, w: .3, h: .42, frame: fr, shutters: sh });
    if (o.door) door('y', y1, x0 + (x1 - x0) * .7, .36, .62, [86, 62, 46], { frame: fr });
    KIT.parapet(x0, y0, x1, y1, h, .16, c);
  }
  function satDish(x, y, z) {
    capsule([x, y, z], [x, y, z + .2], .03, .03, [90, 90, 96]);
    sphere(x + .05, y + .05, z + .3, .13, [226, 226, 222], 'solid');
  }
  function tank(x, y, z, c = [70, 70, 78]) { cylinder(x, y, z, z + .32, .17, c); disc(x, y, z + .32, .17, c); }
  const disc = PX.disc;
  function minaret(x, y) {
    const W = [228, 214, 186];
    box(x - .32, y - .32, 0, x + .32, y + .32, 1.7, W, { tex: 'plaster' });
    box(x - .37, y - .37, 1.7, x + .37, y + .37, 1.82, [210, 196, 168]);
    revolve(x, y, [[1.82, .25], [3.3, .21]], W, { tex: 'plaster' });
    revolve(x, y, [[3.3, .2], [3.36, .36], [3.44, .36], [3.46, .2]], [200, 186, 160]);
    for (let a = 0; a < 6.28; a += .5) line([x + Math.cos(a) * .35, y + Math.sin(a) * .35, 3.44], [x + Math.cos(a) * .35, y + Math.sin(a) * .35, 3.62], rgb(120, 104, 90));
    revolve(x, y, [[3.46, .17], [4.1, .15]], W, { tex: 'plaster' });
    revolve(x, y, [[4.1, .2], [4.2, .2], [4.32, .16], [4.42, .08], [4.5, 0]], [176, 186, 170]);
    line([x, y, 4.5], [x, y, 4.85], rgb(214, 178, 84));
    sphere(x, y, 4.86, .07, [230, 196, 96], 'solid');
    // its gallery lamp
    const id = emitter([140, 230, 150], 'lamp');
    withEmit(id, () => { for (let a = 0; a < 6.28; a += .7) sphere(x + Math.cos(a) * .3, y + Math.sin(a) * .3, 3.52, .05, [210, 236, 200], 'solid'); });
  }
  function village() { // Nazlet el-Samman at the foot of the plateau: flat roofs, bare brick upper floors, a minaret
    const OCH = [214, 176, 122], BLUE = [150, 176, 186], PINK = [214, 156, 132];
    flatHouse(-12.3, 8.45, -11.0, 9.8, 1.7, OCH, { door: true });
    tank(-11.9, 8.8, 1.7); satDish(-11.4, 9.2, 1.7);
    // the house with a raw brick top floor and rebar waiting for the next one
    flatHouse(-10.8, 8.4, -9.2, 9.9, 1.5, PINK, { door: true });
    box(-10.8, 8.4, 1.5, -9.2, 9.9, 2.6, [178, 98, 70], { tex: 'brick' });
    for (const [px, py] of [[-10.8, 9.9], [-9.2, 9.9], [-9.2, 8.4], [-10, 9.9]]) {
      box(px - .08, py - .08, 1.5, px + .08, py + .08, 2.62, [184, 180, 172]);
      line([px, py, 2.62], [px + .02, py, 2.95], rgb(70, 56, 50));
    }
    paint('y', 9.9, -10.5, -10.1, 1.75, 2.15, [40, 34, 34], () => 0, { off: .02 });
    paint('y', 9.9, -9.8, -9.45, 1.75, 2.15, [40, 34, 34], () => 0, { off: .02 });
    flatHouse(-8.95, 8.6, -7.9, 9.7, 1.35, BLUE, { door: true });
    satDish(-8.5, 9.0, 1.35);
    // the mosque and its minaret
    box(-7.7, 8.35, 0, -6.1, 9.75, 1.45, [232, 220, 196], { tex: 'plaster' });
    for (let k = 0; k < 3; k++) windowAt('y', 9.75, -7.4 + k * .5, .55, .26, .6, { arch: 'pointed', frame: [214, 200, 172], mode: 'window', p: .9 });
    windowAt('x', -6.1, 8.7, .55, .26, .6, { arch: 'pointed', frame: [214, 200, 172], p: .9 });
    windowAt('x', -6.1, 9.4, .55, .26, .6, { arch: 'pointed', frame: [214, 200, 172], p: .9 });
    revolve(-6.9, 9.05, [[1.45, .5], [1.7, .48], [1.9, .4], [2.05, .26], [2.14, .1], [2.18, 0]], [190, 204, 196]);
    KIT.parapet(-7.7, 8.35, -6.1, 9.75, 1.45, .1, [232, 220, 196]);
    minaret(-7.35, 8.65);
  }

  /* ---------- the bank ---------- */
  function cluster(fn, x, y, z, k) { PX.capture = []; fn(); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null; }
  // a date palm: a tall scaly trunk and a tight crown of stiff feathered fronds, dates hanging beneath
  const FRONDS = [[66, 94, 62], [98, 126, 80], [136, 156, 100], [150, 128, 78]];
  function datePalm(x, y, h, seed, lean) {
    const z0 = H(x, y) - .04, pt = t => [x + lean[0] * t * t, y + lean[1] * t * t, z0 + h * t];
    for (let k = 0; k < 22; k++) capsule(pt(k / 22), pt((k + 1) / 22), .14 - k * .002, .13 - k * .002, k % 2 ? [138, 108, 76] : [108, 84, 62], 'solid');
    const top = pt(1), n = 16;
    for (let fr = 0; fr < n; fr++) {
      const a = fr / n * 6.283 + seed * 1.3, up = .85 - hash(fr, seed) * 1.15, len = 1.05 + hash(fr, seed + 1) * .4;
      const old = up < -.1;
      for (let q = 1; q <= 9; q++) {
        const t = q / 9, rr = len * t, cu = Math.cos(up);
        const px = top[0] + Math.cos(a) * cu * rr, py = top[1] + Math.sin(a) * cu * rr, pz = top[2] + Math.sin(up) * rr - t * t * .45;
        const c = old ? FRONDS[3] : FRONDS[q % 4 === 0 ? 2 : t > .5 ? 1 : (hash(fr, q) > .5 ? 1 : 0)];
        cluster(() => sphere(px, py, pz, .11 - t * .045, c, 'leaf'), px, py, pz, fr * 31 + q + seed * 7);
        if (q % 2 === 0 && q < 9) for (const sd of [-1, 1]) {
          const lx = px - Math.sin(a) * .15 * sd, ly = py + Math.cos(a) * .15 * sd;
          cluster(() => sphere(lx, ly, pz - .07, .06, c, 'leaf'), lx, ly, pz, fr * 31 + q + sd + seed * 7);
        }
      }
    }
    sphere(top[0], top[1], top[2] - .05, .2, [112, 90, 60], 'rough');
    for (let k = 0; k < 3; k++) { // bunches of dates
      const a = k * 2.1 + seed;
      capsule([top[0] + Math.cos(a) * .16, top[1] + Math.sin(a) * .16, top[2] - .14], [top[0] + Math.cos(a) * .22, top[1] + Math.sin(a) * .22, top[2] - .34], .06, .045, k % 2 ? [222, 140, 52] : [204, 104, 44], 'solid');
    }
  }
  function bank() {
    // date palms in clumps, leaving the Sphinx's gaze to the river open
    const spots = [[-12.3, 8.1, 3.4], [-5.5, 9.5, 3.7], [-4.4, 9.0, 3.0], [-9.6, 8.0, 2.8], [6.6, 9.8, 3.5], [7.4, 9.2, 2.8], [11.4, 8.7, 2.7], [10.6, 9.8, 3.6]];
    spots.forEach(([x, y, h], k) => datePalm(x, y, h, k * 3 + 1, [(hash(k, 1) - .5) * .6, (hash(k, 2) - .3) * .5]));
    for (const [x, y] of [[1.3, 8.8], [5.5, 8.7], [7.8, 8.6], [-3.3, 8.8], [3.2, 9.9]]) bush(x, y, .32, [84, 120, 62], x * 3 | 0);
    // a moored felucca and the landing
    box(-3.9, 10.0, -.36, -2.6, 10.75, -.26, [128, 96, 66], { tex: 'planks' });
    feluccaGeom(-3.4, 11.5, 1, true);
    // lamps along the track
    for (const x of [-4.8, .8, 6.2]) lamp(x, 8.35, 2.2, { iron: [48, 46, 50], r: 2.6 });
  }

  /* ---------- the felucca ---------- */
  const HULLC = [238, 234, 222], TRIM = [44, 102, 150], SAILC = [246, 242, 230], WOOD = [118, 84, 56];
  function feluccaGeom(x, y, dir, furled, clip, lantern) {
    const L = 2.5, hw = .44, s = PX.step();
    const ok = px => !clip || ISL(px, y);
    const wAt = u => hw * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.4)) + .02;
    const sheer = u => WL + .3 + .17 * Math.max(0, u) ** 2 + .07 * Math.max(0, -u) ** 2;
    const rH = ramp(HULLC), rT = ramp(TRIM), rW = ramp(WOOD);
    for (let a = -1; a <= 1; a += s / (L / 2)) {
      const px = x + a * L / 2 * dir;
      if (!ok(px)) continue;
      const w = wAt(a), top = sheer(a);
      for (let z = WL - .02; z <= top; z += s) plotL(px, y + w, z, top - z < .08 ? rT : rH, 2.5 + (z - WL) * 1.4, F.LEFT, K.SOLID);
      for (let q = -w + s; q < w; q += s) plotL(px, y + q, top - .08, rW, 2.7 + (Math.abs(a) < .6 && ((a * 9) | 0) % 2 ? -.4 : 0), F.UP, K.SOLID);
    }
    const P3 = (a, z) => [x + a * L / 2 * dir, y, WL + z];
    const mast = .32, mTop = 2.45;
    if (ok(P3(mast, 0)[0])) line(P3(mast, .28), P3(mast + .03, mTop), rW[1]);
    if (furled) { // sail lashed along the yard, the yard lowered along the hull
      const a = P3(.95, .55), b = P3(-1.05, 1.25);
      if (ok(a[0]) && ok(b[0])) capsule(a, b, .07, .05, [232, 226, 210], 'solid');
      return;
    }
    const tack = P3(.92, .62), peak = P3(-.42, 4.45), clew = P3(-.88, .72);
    if (ok(tack[0]) && ok(x - .62 * L / 2 * dir)) line(tack, P3(-.62, 5.0), rW[1]);   // the long yard
    const rS = ramp(SAILC), n1 = Math.ceil(Math.hypot(peak[0] - tack[0], peak[2] - tack[2]) / s), n2 = Math.ceil(Math.hypot(clew[0] - tack[0], clew[2] - tack[2]) / s);
    withKind(K.SAIL, () => {
      for (let i = 0; i <= n1; i++) for (let j = 0; i / n1 + j / n2 <= 1.0001; j++) {
        const al = i / n1, be = j / n2, ga = 1 - al - be;
        const px = tack[0] + (peak[0] - tack[0]) * al + (clew[0] - tack[0]) * be;
        if (!ok(px)) continue;
        const pz = tack[2] + (peak[2] - tack[2]) * al + (clew[2] - tack[2]) * be;
        const belly = 27 * al * be * ga;                                  // 0 at the edges, 1 in the middle
        const seam = ((al * 11) % 1) < .09 ? -.3 : 0;
        plotL(px, y + .08 + belly * .32, pz, rS, 2.85 + belly * .6 - (1 - al) * .25 + seam, F.LEFT, K.SAIL);
      }
    });
    if (ok(clew[0])) line(clew, P3(-.6, .55), rW[2]);
    if (lantern && ok(x - .9 * L / 2 * dir)) withEmit(lantern, () => sphere(...P3(-.9, .5), .07, [255, 220, 150], 'solid'));
  }

  function couchedCamel(x, y, dx, dy, k) {
    const z = H(x, y), sx = -dy, sy = dx, Q = (f, s2, hh) => [x + dx * f + sx * s2, y + dy * f + sy * s2, z + hh];
    sphere(...Q(-.3, 0, .3), .26, CAMEL, 'solid');
    sphere(...Q(0, 0, .34), .3, CAMEL, 'solid');
    sphere(...Q(.26, 0, .3), .24, CAMEL, 'solid');
    sphere(...Q(-.02, 0, .58), .2, CAMEL, 'solid');
    sphere(...Q(-.02, 0, .68), .15, BLANKETS[k % 4], 'solid');
    capsule(Q(.4, 0, .38), Q(.66, 0, .82), .1, .07, CAMEL, 'solid');
    capsule(Q(.66, 0, .84), Q(.86, 0, .78), .08, .055, CAMEL, 'solid');
  }
  function camelStop(x, y) { // a tent of dark goat-hair cloth on poles, a rug, two camels couched in the sand
    const z = H(x, y), T = [88, 62, 50], R = [168, 54, 46];
    for (const [px, py] of [[x, y], [x + 1.4, y], [x, y + 1.0], [x + 1.4, y + 1.0]]) line([px, py, z], [px, py, z + .75], rgb(70, 52, 40));
    quad([x - .1, y - .15, z + .62], [1.6, 0, 0], [0, 1.3, .18], T, { tex: (a, b) => ((a * 4 | 0) % 2 ? -.3 : .1) });
    quad([x - .1, y + 1.15, z + .8], [1.6, 0, 0], [0, 0, -.25], [170, 50, 44], { tex: (a) => ((a * 6 | 0) % 2 ? -.4 : .3) });
    slab(x + .15, y + .15, x + 1.25, y + .85, z + .02, R, { tex: (a, b) => (((a * 5 | 0) + (b * 5 | 0)) % 3 ? 0 : -.8) });
    couchedCamel(x + 2.2, y + .3, 0, 1, 1);
    couchedCamel(x + .6, y + 1.9, 1, 0, 2);
  }
  const CAMEL = [196, 150, 100], BLANKETS = [[176, 48, 44], [44, 92, 150], [214, 160, 52], [60, 120, 84]];
  function scrub() { // desert tufts and loose blocks in the sand
    for (let k = 0; k < 26; k++) {
      const x = 6 + hash(k, 41) * 6.5, y = -1.2 + hash(k, 42) * 8.5;
      if (!ISL(x, y) || (x > 8.3 && x < 11.2 && y > -1.5 && y < 6.5)) continue;
      if (k % 3) bush(x, y, .16 + hash(k, 43) * .1, [128, 132, 92], k);
      else sphere(x, y, H(x, y) + .08, .13, [214, 190, 150], 'rough');
    }
  }

  /* ---------- build ---------- */
  let lanternId = 0;
  function build() {
    ground();
    // the plateau's rocky lip and scattered outcrops
    for (const [x, y, r, k] of [[-2.4, 7.0, .45, 1], [-3.2, -1.4, .55, 2], [5.6, -1.4, .4, 3], [-1.8, -1.9, .35, 4], [10.6, -1.2, .5, 5], [12.0, -2.4, .4, 6],
      [-12.4, -4.4, .5, 7], [11.4, 4.2, .35, 8], [-2.9, 3.4, .4, 9]]) rock(x, y, r, [208, 182, 140], k);
    tagged('khafre', () => pyramid(KHAFRE, PZ));
    tagged('khufu', () => pyramid(KHUFU, PZ));
    PX.curTag = tagOf('menkaure');
    pyramid(MENKAURE, PZ);
    // Menkaure's queens, east of it: one true pyramid, two stepped
    pyramid({ cx: 8.4, cy: -2.95, h: .6, deg: 51, stone: [204, 168, 118] }, PZ);
    stepPyramid(10.0, -2.95, PZ, .6, 3, [198, 164, 116]);
    stepPyramid(11.55, -2.95, PZ, .55, 3, [204, 170, 122]);
    PX.curTag = 0;
    tagged('sphinx', sphinx);
    valleyTemple();
    sphinxTemple();
    mortuaryTemple();
    tombs();
    village();
    bank();
    camelStop(11.0, 1.6);
    scrub();
    // floodlights for the sound and light show
    light(SX + .2, SY + 8.6, 1.2, 4.2, [255, 196, 120], 1.1);
    light(KHAFRE.cx + 2.2, KHAFRE.cy + 6.4, PZ + 1.5, 7.5, [255, 186, 110], 1);
    light(KHUFU.cx + 5.4, KHUFU.cy + 4.4, PZ + 1.5, 6.5, [255, 206, 140], .9);
    light(MENKAURE.cx + 3, MENKAURE.cy + 2.5, PZ + .8, 4.5, [220, 200, 255], .8);
    lanternId = emitter([255, 206, 130], 'lamp');
  }

  /* ---------- what moves ---------- */
  let caravan = null, walkers = null;
  function camel(x, y, dx, dy, ph, k) {
    const z = H(x, y), sx = -dy, sy = dx;
    const bob = Math.abs(Math.sin(ph)) * .05;
    const Q = (f, s2, hh) => [x + dx * f + sx * s2, y + dy * f + sy * s2, z + hh];
    const legC = ramp([150, 112, 76]);
    for (const [lf, ls, off] of [[.3, .1, 0], [.3, -.1, Math.PI], [-.3, .1, Math.PI], [-.3, -.1, 0]]) {
      const sw = Math.sin(ph + off) * .16, knee = Q(lf + sw * .35, ls, .3);
      line(Q(lf, ls, .62 + bob), knee, legC[ls > 0 ? 1 : 2], K.ACTOR);
      line(knee, Q(lf + sw, ls, .02), legC[ls > 0 ? 1 : 2], K.ACTOR);
    }
    withKind(K.ACTOR, () => {
      sphere(...Q(-.28, 0, .76 + bob), .24, CAMEL, 'solid');
      sphere(...Q(.02, 0, .8 + bob), .29, CAMEL, 'solid');
      sphere(...Q(.26, 0, .78 + bob), .23, CAMEL, 'solid');
      sphere(...Q(-.02, 0, 1.04 + bob), .19, CAMEL, 'solid');
      sphere(...Q(-.02, 0, 1.12 + bob), .14, BLANKETS[k % 4], 'solid');
      capsule(Q(.38, 0, .86 + bob), Q(.62, 0, 1.16 + bob * 1.5), .1, .07, CAMEL, 'solid');
      capsule(Q(.62, 0, 1.18 + bob * 1.5), Q(.82, 0, 1.1 + bob * 1.5), .08, .055, CAMEL, 'solid');
    });
    contact(x, y, z, 3, 1);
    return Q(.82, 0, 1.08 + bob * 1.5);
  }
  // the engine mixes the dust haze in at full strength after dark; dim its colour with the light instead
  const HAZE = [228, 196, 150];
  function dimHaze() {
    const n = WX.V.night, g = WX.V.golden;
    HAZE[0] = lerp(lerp(228, 236, g), 62, n); HAZE[1] = lerp(lerp(196, 178, g), 60, n); HAZE[2] = lerp(lerp(150, 136, g), 92, n);
  }
  function life(t) {
    dimHaze();
    if (!caravan) {
      caravan = path([[10.7, 6.0], [10.9, -.9], [8.9, -1.2], [8.6, 6.2]], true);
      const bankP = path([[-5.8, 8.35, 0], [10.5, 8.3, 0]]);
      const sphinxP = path([[-2.4, 8.05, 0], [2.2, 8.1, 0]]);
      const tour = path([[1.7, 7.5, 0], [5.2, 7.4, 0], [5.4, 3.3, 0]]);
      walkers = LIFE.crowd([bankP, bankP, sphinxP, tour], 10, { pace: .4, lane: .5, seed: 11, pal: k => (k % 3 === 0 ? { coat: [236, 232, 220], hat: [240, 240, 236] } : {}) });
    }
    walkers.draw(t);
    // the caravan: a guide in a galabeya leads four camels on a rope
    const pace = .3, d0 = t * pace;
    PX.curTag = tagOf('caravan');
    const g = caravan.at(d0 + 1.1);
    const gz = H(g[0], g[1]);
    person(g[0], g[1], gz, palette(7, { coat: [238, 234, 222], hat: [240, 240, 236], legs: [226, 220, 208] }), Math.floor(t * 5), screenDir(g[3], g[4]));
    let hand = [g[0], g[1], gz + .5];
    for (let k = 0; k < 4; k++) {
      const q = caravan.at(d0 - k * 1.15);
      const head = camel(q[0], q[1], q[3], q[4], (d0 - k * 1.15) * 7 + k, k);
      line(hand, head, rgb(92, 70, 50), K.ACTOR);
      hand = [q[0] - q[3] * .45, q[1] - q[4] * .45, H(q[0], q[1]) + .72];
    }
    PX.curTag = 0;
    // the felucca sails downstream, slipping off the island's edge and back on
    const span = 30, fx = ((t * .45 + 13) % span) - 15;
    tagged('felucca', () => feluccaGeom(fx, 11.75, 1, false, true, lanternId));
  }

  /* ---------- dust drifting in the khamsin ---------- */
  const motes = Array.from({ length: 46 }, (_, k) => ({ x: hash(k, 1) * 384, y: 30 + hash(k, 2) * 260, v: .5 + hash(k, 3), ph: hash(k, 4) * 6.28, big: hash(k, 5) > .8 }));
  function overlay(t, out) {
    const V = WX.V, amt = clamp(.35 + V.haze * .9 + V.wind / 12 - V.rain - V.snow, 0, 1);
    if (amt <= 0) return;
    const c = V.night > .5 ? [120, 116, 140] : [240, 222, 182], dir = V.windX >= 0 ? 1 : -1;
    for (const m of motes) {
      const x = Math.round(((m.x + t * (6 + 10 * m.v) * dir) % 404 + 404) % 404 - 10), y = Math.round(m.y + Math.sin(t * .7 + m.ph) * 4);
      const a = amt * (.25 + m.v * .2);
      blend(out, x, y, c, a);
      if (m.big) blend(out, x + 1, y, c, a * .6);
    }
  }
  function blend(out, ix, iy, c, a) {
    if (ix < 0 || iy < 0 || ix >= PX.W || iy >= PX.H) return;
    const i = iy * PX.W + ix, o = out[i];
    if (!(o >>> 24)) { out[i] = ((Math.round(a * 180) & 255) << 24 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; return; }
    out[i] = rgb(lerp(o & 255, c[0], a), lerp(o >> 8 & 255, c[1], a), lerp(o >> 16 & 255, c[2], a));
  }

  CITIES.register({
    landmarks: LMK,
    alt: "开罗",
    blurb: "The Giza plateau: three pyramids at their true slopes, the Sphinx below its scarp, temples and mastabas, a camel caravan crossing the dunes, and palms, a village and a felucca on the Nile.",
    id: 'cairo', name: 'Cairo', native: 'القاهرة', country: 'Egypt', lat: 29.9792, lon: 31.1342,
    note: 'Giza Pyramids · Sphinx · Felucca', birds: 'dark',
    skyTint: [250, 172, 84], hazeColor: HAZE, haze: .5,
    camera: { S: 9.4, cx: 0, cy: 0, lift: -60, near: 13, far: -13 },
    layout: { phoneTop: 59, webLeft: 66, webTop: 10 },
    signature: { code: 0, temp: 27, feels: 28, hum: 32, clouds: 5, wind: 4, dir: 340, m: 12 * 60 + 10, rise: 6 * 60 + 30, set: 16 * 60 + 58, note: 'Khamsin haze over Giza', season: 'winter' },
    build, life, overlay,
  });
})();
