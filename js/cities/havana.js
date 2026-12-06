'use strict';
/* Havana — the Malecón on a windy afternoon: the seawall curves along the Florida Straits, waves break on the coral
   rock at its foot and throw spray high over the parapet onto the road, 1950s American cars in candy colours cruise
   the drive, and across it stands a row of colonnaded houses — arcades (portales) at street level, tall shuttered
   French windows and iron balconies above, pastel paint peeling to the render underneath. Behind the roofs and their
   water tanks rises the dome of El Capitolio; across the harbour channel El Morro and its lighthouse hold the point.

   What it is made of:
   - The Malecón: a concrete parapet about a metre high on the land side (people sit on it), its sea face dropping to
     sharp grey coral rock (dientes de perro); a wide promenade, then the drive.
   - Centro Habana fronts: eclectic and neoclassical, two to four storeys over an arcade of columns with round or flat
     arches; floor cornices, window hoods, louvred shutters (persianas) in green, blue or brown, iron balconies either
     continuous or one per window, a balustrade or a solid parapet with a pediment; flat roofs with water tanks.
   - El Capitolio (1929): long pale stone wings and a portico; the dome stands on a tall drum ringed by a colonnade,
     ribbed, with a lantern on top — the silhouette that rises over Havana.
   - El Morro: ochre limestone bastions on a rocky point at the harbour mouth, sentry boxes on the corners, the round
     lighthouse at the seaward tip.
   - The cars: long, low and two-tone, chrome bumpers and side spears, tail fins, whitewall tyres; convertibles open.
   World: x runs along the Malecón (screen right-down), y across it; the sea lies at +y, the harbour channel at x > XQ. */
(function () {
  const LMK = [
    { id: 'malecon', name: 'Malecón', local: 'El Malecón', stat: '8 km · begun 1901', text: 'The seawall drive runs from the harbour mouth to Vedado; on rough days the waves break over it onto the road.' },
    { id: 'cars', name: 'Classic cars', local: 'almendrones', stat: '1950s Detroit', text: 'American cars brought in before the trade embargo of the early 1960s are kept running with improvised parts, many as shared taxis.' },
    { id: 'capitolio', name: 'El Capitolio', local: 'Capitolio Nacional', stat: 'completed 1929', text: 'Built for Cuba’s Congress; a diamond set in the floor under the dome marks kilometre zero for the island’s roads.' },
    { id: 'morro', name: 'El Morro', local: 'Castillo de los Tres Reyes del Morro', stat: 'late 16th century', text: 'The Spanish fortress at the mouth of Havana Bay has guarded the harbour for more than four centuries; its lighthouse still marks the channel.' },
    { id: 'portales', name: 'Arcades', local: 'portales', stat: 'colonnaded fronts', text: 'Columned arcades in front of the houses shade the pavement from sun and rain along the streets of Centro Habana.' },
    { id: 'palma', name: 'Royal palm', local: 'palma real', stat: 'national tree', text: 'Cuba’s national tree, with its smooth grey trunk and green crownshaft; it appears on the country’s coat of arms.' },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, fbm, clamp, lerp, ease, tone, plot, plotL, slab, box, quad, tri, revolve, cylinder, cone, disc, sphere, capsule, line, terrain, emitter, withEmit, withKind, project, P } = PX;
  const { light, person, palette, path, screenDir, contact, dot } = KIT;

  /* ---------- the plan ---------- */
  // life on the flat roofs: a hut with a painted door, washing on a line, plants in tins
  function roofLife(x0, y0, x1, y1, h, seed) {
    if (hash(seed, 31) > .45) {
      const bx = x1 - 1.0, by = y0 + .3;
      box(bx, by, h, bx + .8, by + .9, h + .7, [214, 204, 186], { tex: 'plaster' });
      face('y', by + .9, bx + .25, bx + .55, h, h + .55, () => [ramp([[44, 110, 170], [60, 140, 110], [200, 70, 60]][seed % 3]), .2], { off: .02 });
      slab(bx - .05, by - .05, bx + .85, by + .95, h + .7, [150, 140, 130]);
    }
    if (hash(seed, 32) > .4) {
      const ly = y1 - .5, lz = h + .55;
      for (const x of [x0 + .3, x1 - .3]) line([x, ly, h], [x, ly, lz], rgb(90, 90, 96));
      line([x0 + .3, ly, lz], [x1 - .3, ly, lz], rgb(200, 200, 196));
      const G = [[246, 246, 240], [60, 98, 170], [214, 64, 60], [240, 200, 70], [236, 150, 170], [120, 190, 160]];
      for (let a = x0 + .45; a < x1 - .4; a += .22) if (hash(seed, a * 9 | 0) > .3) box(a, ly - .02, lz - .22 - hash(a * 7 | 0, seed) * .12, a + .14, ly + .02, lz, G[(((seed + (a * 9 | 0)) % G.length) + G.length) % G.length]);
    }
    for (let n = 0; n < 3; n++) if (hash(seed, 40 + n) > .5) { const px = x0 + .3 + hash(seed, 50 + n) * (x1 - x0 - .6), py = y0 + .3 + hash(seed, 60 + n) * .6; cylinder(px, py, h, h + .12, .07, [150, 120, 90]); sphere(px, py, h + .2, .11, [70, 120, 64], 'leaf'); }
  }
  const ISL = (x, y) => (Math.abs(x) / 13.4) ** 4 + (Math.abs(y) / 12.9) ** 4 <= 1 - (noise(x * .7, y * .7) - .5) * .05;
  const WL = -.8, ZR = .2, ZP = .32, ZW = 1.0, XQ = 7.5;
  const YW = x => 8.8 - .008 * (x + 3) ** 2;              // the land side of the parapet
  const rockW = x => .5 + noise(x * .6, 7) * .45;          // coral rock between the wall and the sea
  const YROAD1 = x => YW(x) - 1.2, YROAD0 = x => YW(x) - 4.0, YFRONT = x => YW(x) - 4.25;
  const XCH = 5.05, XT0 = 5.45, XT1 = 7.25, PORTY = 2.2;  // the drive turns here and dips into the harbour tunnel
  const rampZ = (x, y) => ZR - ease(clamp((YROAD0(x) - y) / (YROAD0(x) - PORTY), 0, 1)) * .8;
  const morroShore = y => 9.25 + (noise(y * .6, 1) - .5) * .6;
  const inMorro = (x, y) => x > morroShore(y) && y < 2.9 - ((x - 11.3) / 1.7) ** 2 + (noise(x * .8, 3) - .5) * .4;
  const fr = v => ((v % 1) + 1) % 1;
  function isSea(x, y) {
    if (inMorro(x, y)) return false;
    if (x > XQ) return true;
    return y > YW(x) + .4 + rockW(x);
  }
  function H(x, y) {
    if (inMorro(x, y)) { // the rocky point under El Morro
      const d = Math.min(x - morroShore(y), (2.9 - ((x - 11.3) / 1.7) ** 2) - y);
      return WL + .2 + Math.min(1.9, d * 1.3) + (noise(x * 1.7, y * 1.7) - .5) * .35;
    }
    if (isSea(x, y)) return WL;
    if (x <= XQ && y > YW(x) + .4) return WL + .12 + noise(x * 2.3, y * 2.3) * .32;   // coral rock
    if (y > YW(x)) return ZW;                                                   // the parapet
    if (y > YROAD1(x)) return ZP;                                               // the promenade
    if (x > XQ - .25) return ZP;                                                // the channel quay
    if (y > YROAD0(x)) return ZR;                                               // the drive
    if (x > XT0 && x < XT1) return y >= PORTY ? rampZ(x, y) : ZP + .3;          // the tunnel ramp, the bank over it
    return ZP;                                                                  // arcades and the city
  }

  /* ---------- colours ---------- */
  const SEA = [[18, 64, 112], [26, 90, 140], [42, 124, 166], [80, 166, 196]];
  const CONC = [214, 206, 188], ASPH = [96, 96, 104], CORAL = [126, 120, 112], OCH = [214, 190, 140];
  const ROOFS = [[178, 94, 74], [166, 162, 156], [196, 168, 128], [170, 104, 84], [150, 150, 150]];
  const IRON = [58, 66, 70], GLASSC = [46, 54, 72], STONE = [222, 218, 204];
  const swayCap = (fn, x, y, z, k) => { PX.capture = []; fn(); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null; };
  const onW = (axis, at, a, z) => (axis === 'y' ? [a, at, z] : [at, a, z]);

  /* ---------- painters ---------- */
  function face(axis, at, a0, a1, z0, z1, fn, o = {}) {
    const s = PX.step(), off = o.off || 0, k0 = o.k != null ? o.k : PX.curKind, dith = o.dith != null ? o.dith : .6;
    const base = (axis === 'y' ? level(0, 1, 0) : level(1, 0, 0)) + (o.dL || 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += s) {
      const za = typeof z0 === 'function' ? z0(a) : z0, zb = typeof z1 === 'function' ? z1(a) : z1;
      for (let z = za; z <= zb + 1e-6; z += s) {
        const x = axis === 'y' ? a : at + off, y = axis === 'y' ? at + off : a;
        const r = fn(a, z);
        if (!r) continue;
        plotL(x, y, z, r[0], base + r[1], f, r[2] != null ? r[2] : k0, dith);
      }
    }
  }
  function vpanel(p0, p1, z0, z1, fn, o = {}) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
    let nx = dy / len, ny = -dx / len;
    if (o.out && nx * o.out[0] + ny * o.out[1] < 0) { nx = -nx; ny = -ny; }
    if (nx * .61 + ny * .61 < -.02) return;
    const s = PX.step(), off = o.off || 0, L0 = level(nx, ny, 0) + (o.dL || 0), k0 = o.k != null ? o.k : PX.curKind;
    const f = ny > Math.abs(nx) ? F.LEFT : nx > .3 ? F.RIGHT : F.ROUND;
    for (let d = 0; d <= len + 1e-6; d += s) {
      const za = typeof z0 === 'function' ? z0(d) : z0, zb = typeof z1 === 'function' ? z1(d) : z1;
      for (let z = za; z <= zb + 1e-6; z += s) {
        const r = fn(d, z, len);
        if (!r) continue;
        plotL(p0[0] + dx * d / len + nx * off, p0[1] + dy * d / len + ny * off, z, r[0], L0 + r[1], f, r[2] != null ? r[2] : k0, o.dith != null ? o.dith : .45);
      }
    }
  }
  function prism(poly, z0, z1, fn, top) {
    const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    poly.forEach((p, e) => {
      const q = poly[(e + 1) % poly.length];
      vpanel(p, q, z0, z1, (d, z, len) => fn(e, d, z, len), { out: [(p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cy] });
    });
    if (top) polyTop(poly, z1, top);
  }
  function inPoly(poly, x, y) {
    let s = 0;
    for (let e = 0; e < poly.length; e++) {
      const p = poly[e], q = poly[(e + 1) % poly.length], c = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
      if (c !== 0) { if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; }
    }
    return true;
  }
  function polyTop(poly, z, fn) {
    const s = PX.step(), xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += s) for (let y = Math.min(...ys); y <= Math.max(...ys); y += s) {
      if (!inPoly(poly, x, y)) continue;
      const r = fn(x, y);
      if (r) plotL(x, y, z, r[0], 3.4 + r[1], F.UP, r[2] != null ? r[2] : PX.curKind);
    }
  }
  // a shape inset from a convex polygon by d
  function inset(poly, d) {
    const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    return poly.map(p => { const vx = p[0] - cx, vy = p[1] - cy, l = Math.hypot(vx, vy); return [p[0] - vx / l * d, p[1] - vy / l * d]; });
  }

  /* ---------- ground and sea ---------- */
  function groundPaint(x, y, z, nx, ny, nz, ix, iy) {
    const L = level(nx, ny, nz);
    PX.curTag = 0;
    if (inMorro(x, y)) { // grey-ochre limestone, pitted, a little scrub
      PX.curTag = tagOf('morro');
      if (nz > .8 && noise(x * 2, y * 2) > .68) { PX.TK.k = K.GRASS; return tone(ramp([110, 124, 74]), L + (PX.hash(ix, iy) - .5) * .8, ix, iy); }
      const wet = z < WL + .45;
      return tone(ramp(wet ? [74, 72, 76] : [104, 98, 92]), L + (noise(x * 5, y * 5) - .5) * 1.0 + (hash(ix, iy) > .88 ? -.9 : 0), ix, iy, .5);
    }
    if (isSea(x, y)) { // deep blue out in the straits, a turquoise band over the shelf, foam where it meets rock
      PX.TK.k = K.WATER;
      const dW = x <= XQ ? y - (YW(x) + .4 + rockW(x)) : (y < YW(XQ) + .4 ? x - XQ : Math.hypot(x - XQ, y - YW(XQ) - .4));
      const yTip = 2.9 - ((x - 11.3) / 1.7) ** 2, dM1 = y < 3 && x < morroShore(y) ? morroShore(y) - x : 99, dM2 = x > 9.2 && y > yTip ? y - yTip : 99;
      const off = Math.min(dW, dM1, dM2);
      if (off < .18 && hash(ix, iy * 3) > .35) return rgb(...(off < .09 ? [226, 238, 238] : [140, 206, 210]));
      const v = clamp(.95 - off * .2, .1, .98) + (noise(x * .5, y * .9) - .5) * .35;
      return rgb(...SEA[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
    }
    if (x <= XQ && y > YW(x) + .4) { // dientes de perro: sharp grey coral rock, wet and dark near the water
      PX.curTag = tagOf('malecon');
      const wet = y > YW(x) + .4 + rockW(x) - .2;
      return tone(ramp(wet ? [92, 92, 96] : CORAL), L + (hash(ix, iy) - .5) * 1.2 + (hash(ix * 3, iy) > .8 ? -.9 : 0), ix, iy, .5);
    }
    if (y > YW(x)) { PX.curTag = tagOf('malecon'); return tone(ramp([222, 214, 196]), 3.3 + (fr((x + 30) / 1.3) < .05 ? -.8 : 0) + (noise(x * 3, y) - .5) * .4, ix, iy, .3); }
    if (y > YROAD1(x)) { // the promenade: concrete slabs, darker and damp toward the wall
      PX.TK.k = K.ROAD; PX.curTag = tagOf('malecon');
      const damp = clamp((y - YROAD1(x)) / 1.2, 0, 1) * noise(x * .7, y * 2) * .9;
      if (y - YROAD1(x) < .12) return tone(ramp([236, 232, 222]), 3.5, ix, iy, .3);
      const joint = fr((x + 30) / 1.1) < .05 || fr((y - YROAD1(x)) / .6) < .07;
      return tone(ramp(CONC), L + (joint ? -.8 : 0) - damp + (hash(ix, iy) - .5) * .3, ix, iy, .4);
    }
    if (x > XQ - .25) { PX.TK.k = K.ROAD; return tone(ramp(CONC), L - .1 + (fr(y / .9) < .06 ? -.7 : 0), ix, iy, .4); }
    if (x > XT0 && x < XT1 && y < PORTY) { PX.TK.k = K.GRASS; return tone(ramp([98, 142, 74]), L - .1 + (noise(x * 2, y * 2) - .5) * .6 + (hash(ix, iy) - .5) * .6, ix, iy); }
    const inDrive = y > YROAD0(x) || (x > XT0 && x < XT1);
    if (inDrive) { // asphalt, worn; dashes down the middle of both carriageways
      PX.TK.k = K.ROAD;
      if (x > XT0 && y < YROAD0(x) - .1) {
        const dash = Math.abs(x - (XT0 + XT1) / 2) < .04 && fr(y / .7) < .5;
        return tone(ramp(dash ? [232, 228, 214] : ASPH), L - .25 + (dash ? .7 : (hash(ix, iy) - .5) * .5) + (noise(x * 2, y * 2) - .5) * .3, ix, iy, .4);
      }
      const m = (YROAD0(x) + YROAD1(x)) / 2, dash = Math.abs(y - m) < .04 && fr(x / .8) < .5;
      return tone(ramp(dash ? [232, 228, 214] : ASPH), L - .25 + (dash ? .7 : (hash(ix, iy) - .5) * .5) + (noise(x * 2, y * 3) - .5) * .3, ix, iy, .4);
    }
    // the kerb and the arcades' floors: cement tiles in red and cream; the little park at the end of the row
    PX.TK.k = K.ROAD;
    if (x < -9.95 && y > -1.3 && y < YFRONT(x) - .02) {
      PX.curTag = tagOf('palma');
      const pth = Math.abs(y - (1.0 + (x + 11) * .3)) < .3;
      if (pth) return tone(ramp([214, 196, 160]), L + (hash(ix, iy) - .5) * .5, ix, iy, .4);
      PX.TK.k = K.GRASS; return tone(ramp([96, 140, 72]), L - .1 + (noise(x * 2, y * 2) - .5) * .6 + (hash(ix, iy) - .5) * .6, ix, iy);
    }
    if (y > YFRONT(x) - .02) return tone(ramp([206, 198, 182]), L, ix, iy, .3);
    const cx = Math.floor((x + 30) / .3), cy = Math.floor((y + 30) / .3);
    return tone(ramp((cx + cy) & 1 ? [176, 76, 62] : [226, 214, 190]), L - .2, ix, iy, .3);
  }
  function ground() {
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: ISL, h: H, paint: groundPaint,
      skirt: {
        bottom: -3.0, fray: true,
        band(zz, z, x, y) {
          PX.curTag = 0;
          if (z <= WL + .01) return zz > WL - 1.2 ? [22, 72, 118] : zz > WL - 1.55 ? [52, 56, 66] : [128, 106, 86];
          if (inMorro(x, y)) return z - zz < .3 ? [112, 106, 98] : [[96, 90, 84], [84, 80, 78], [108, 100, 92]][((Math.floor(zz * 2.6) % 3) + 3) % 3];
          if (z - zz < .3) return [196, 190, 176];
          const k = Math.floor(zz * 2.2 + noise(x * .4 + y * .4, zz) * .8);
          return [[150, 128, 102], [134, 114, 94], [166, 144, 114], [122, 104, 90]][((k % 4) + 4) % 4];
        },
      },
    });
    PX.curTag = 0;
  }
  // the parapet's sea face, the channel quay, kerbs
  function seawall() {
    const rw = ramp([200, 192, 174]), rwet = ramp([104, 104, 108]);
    PX.curTag = tagOf('malecon');
    const st = .2;
    for (let x = -13.4; x < XQ; x += st) {
      const p0 = [x, YW(x) + .4], p1 = [x + st, YW(x + st) + .4];
      if (!ISL(x, p0[1] - .3)) continue;
      vpanel(p0, p1, WL, ZW, (d, z) => [z < WL + .7 ? rwet : rw, (z > ZW - .08 ? .5 : 0) + (fr((x + d + 30) / 1.3) < .04 ? -.7 : 0) + (z < WL + .7 ? (hash((x + d) * 9 | 0, z * 9 | 0) - .5) * .8 : (noise((x + d) * 2, z * 3) - .5) * .4)], { out: [0, 1] });
    }
    // the corner where the parapet turns into the channel quay
    for (let y = -12.5; y < YW(XQ) + .4; y += st) if (ISL(XQ, y)) vpanel([XQ, y], [XQ, y + st], WL, y > YW(XQ) ? ZW : ZP, (d, z) => [z < WL + .45 ? rwet : rw, (fr((y + d + 30) / 1.3) < .04 ? -.7 : 0)], { out: [1, 0] });
    PX.curTag = 0;
  }

  /* ---------- the houses of the Malecón ---------- */
  const RGL = ramp(GLASSC), RIRON = ramp(IRON);
  // one front: an arcade of columns at street level, floors of French windows with shutters and balconies, a parapet
  function casa(B) {
    const { x0, x1, floors, seed } = B, yf = B.yf, y0 = yf - (B.depth || 3.9), ZA = ZP, AH = 1.15, FH = 1.0;
    const top = ZA + AH + floors * FH, w = x1 - x0;
    const RW = ramp(B.color), RT = ramp(B.trim || [240, 236, 222]), RU = ramp(B.under || [178, 170, 158]), RS = ramp(B.shutter || [62, 122, 104]);
    const peel = B.peel != null ? B.peel : .35;
    const skin = (a, z) => {
      const n = fbm(a * .5 + seed * 3.1, z * .55 + seed * 1.7);
      const edge = 1 - peel * .42;
      if (n > edge) return [n > edge + .025 ? RU : ramp([120, 110, 100]), (hash(a * 9 | 0, z * 9 | 0) - .5) * .4 + (n > edge + .12 && noise(a * 3, z * 3) > .6 ? -.5 : 0)];
      const streak = noise(a * 4.5 + seed, 1.3) > .74 ? -.35 * clamp((top - z) / 1.5, 0, 1) : 0;
      return [RW, (noise(a * .9 + seed, z * .9) - .5) * .3 + streak];
    };
    const n = Math.max(2, Math.round(w / .95)), bay = w / n, bc = k => x0 + bay * (k + .5);
    // the body: side wall (with the arcade passing through), the inner wall of the arcade, the roof
    face('x', x1, y0, yf, 0, top, (a, z) => {
      if (a > yf - .9 && z < ZA + AH - .1 && !(z > ZA + AH - .45 && Math.hypot(a - (yf - .45), z - (ZA + AH - .45)) > .45)) return null;
      const r = skin(a + 40, z); return [r[0], r[1] - .1];
    });
    face('y', yf - .9, x0, x1, 0, ZA + AH, (a, z) => {
      const k = Math.min(n - 1, Math.floor((a - x0) / bay)), c = bc(k), dx = Math.abs(a - c);
      if (dx < .24 && z < ZA + .95) return (hash(seed, k) > .45) ? [ramp([96, 62, 44]), (Math.abs(a - c) < .02 ? -.8 : 0) + (fr((z - ZA) / .25) < .15 ? -.4 : .1)] : [ramp([40, 34, 36]), 0];
      return skin(a, z);
    });
    for (let k = 0; k < n; k++) if (hash(seed, k) <= .45) withEmit(emitter([255, 206, 140], 'window', { p: .8 }), () => face('y', yf - .9, bc(k) - .2, bc(k) + .2, ZA + .05, ZA + .85, () => [ramp([80, 60, 48]), .2, K.GLASS], { off: .01 }));
    slab(x0, y0, x1, yf, top, ROOFS[seed % ROOFS.length], { tex: (x, y) => (hash(x * 3 | 0, y * 3 | 0) > .9 ? -.5 : 0) + (noise(x * 1.5, y * 1.5) - .5) * .4 });
    // the front: arches between the columns, then the plastered floors
    const spring = ZA + AH - (B.flat ? .12 : .42);
    face('y', yf, x0, x1, 0, top, (a, z) => {
      const k = Math.min(n - 1, Math.floor((a - x0) / bay)), c = bc(k), dx = Math.abs(a - c), hw = bay / 2 - .1;
      if (z < ZA + AH) {
        const open = z > ZA && dx < hw && (z < spring || (!B.flat && Math.hypot(dx, z - spring) < hw));
        if (open) return null;
        const colEdge = dx > hw - .02, cap = z > spring - .08 && z < spring + .02, base = z < ZA + .12;
        if (colEdge || cap || base) return [RT, cap ? .55 : base ? .1 : .35];
        return skin(a, z);
      }
      const r = skin(a, z);
      for (let f = 0; f <= floors; f++) { const zf = ZA + AH + f * FH; if (z > zf - .07 && z < zf + .03) return [RT, z > zf - .02 ? .55 : .2]; }
      if (a - x0 < .1 || x1 - a < .1) return [RT, .3 + (fr(z / .3) < .12 ? -.4 : 0)];
      return r;
    });
    // upper floors: tall French windows, louvred shutters, hoods, balconies
    for (let f = 0; f < floors; f++) {
      const zf = ZA + AH + f * FH, cont = B.bal === 'cont' && (f === 0 || f === floors - 1);
      if (cont) balcony(x0 + .08, x1 - .08, yf, zf + .02, .42);
      for (let k = 0; k < n; k++) {
        const c = bc(k), kind = (hash(seed * 7 + f, k * 3) * 3) | 0;
        frenchWin(yf, c, zf + .1, .44, .78, RT, RS, kind, f === 0 && B.hoods);
        if (!cont && B.bal && (B.bal === 'each' || f === 0)) balcony(c - .34, c + .34, yf, zf + .02, .3);
        if (B.laundry === f && k === 1) laundryLine(c - .3, c + .5, yf + .38, zf + .78);
      }
    }
    // the top: a cornice, a balustrade or a solid parapet with a pediment over the middle
    box(x0 - .04, yf - .2, top - .02, x1 + .04, yf + .14, top + .1, B.trim || [240, 236, 222]);
    if (B.parapet === 'bal') {
      box(x0, yf - .14, top + .1, x1, yf, top + .18, B.trim || [240, 236, 222]);
      for (let a = x0 + .08; a < x1 - .05; a += .15) capsule([a, yf - .07, top + .18], [a, yf - .07, top + .42], .045, .03, B.trim || [240, 236, 222], 'solid');
      box(x0, yf - .16, top + .42, x1, yf, top + .5, B.trim || [240, 236, 222]);
    } else {
      const pc = (x0 + x1) / 2, ph = B.parapet === 'ped' ? .55 : 0;
      face('y', yf, x0, x1, top + .1, top + .5 + ph, (a, z) => {
        const u = (a - pc) / (w * .3);
        if (z > top + .5 && (Math.abs(u) > 1 || z > top + .5 + ph * (1 - u * u))) return null;
        return z > top + .42 && Math.abs(u) > 1 ? [RT, .5] : skin(a, z);
      });
      if (ph) face('y', yf, pc - .25, pc + .25, top + .55, top + .85, (a, z) => (Math.hypot(a - pc, z - (top + .7)) < .15 ? [RT, .6] : null), { off: .02 });
    }
    // a water tank and junk on the roof
    if (hash(seed, 20) > .3) { const tx = x0 + .5 + hash(seed, 21) * (w - 1), ty = y0 + .8 + hash(seed, 22) * 1.6; cylinder(tx, ty, top, top + .55, .3, hash(seed, 23) > .5 ? [52, 60, 74] : [70, 110, 170]); disc(tx, ty, top + .55, .3, [90, 96, 104]); }
    roofLife(x0, y0, x1, yf - .4, top, seed + 7);
    return top;
  }
  function frenchWin(at, ac, z0, w, h, RT, RS, kind, hood) {
    const hw = w / 2;
    face('y', at, ac - hw - .07, ac + hw + .07, z0 - .03, z0 + h + .07, () => [RT, .4], { off: .012 });
    if (hood) face('y', at, ac - hw - .14, ac + hw + .14, z0 + h + .07, z0 + h + .26, (a, z) => (z < z0 + h + .26 - Math.abs(a - ac) * .35 ? [RT, .6] : null), { off: .03 });
    else face('y', at, ac - hw - .12, ac + hw + .12, z0 + h + .07, z0 + h + .13, () => [RT, .6], { off: .03 });
    // 0 open (glass, lit at night), 1 shutters closed, 2 one leaf open
    if (kind !== 1) withEmit(emitter([255, 200, 128], 'window', { p: .78 }), () => face('y', at, ac - hw, ac + hw, z0, z0 + h, (a, z) => (kind === 2 && a > ac ? null : [RGL, z > z0 + h * .72 ? .5 : 0, K.GLASS]), { off: .02 }));
    if (kind !== 0) face('y', at, ac - hw, ac + hw, z0, z0 + h, (a, z) => (kind === 2 && a < ac ? null : [RS, (fr((z - z0) / .075) < .38 ? -.65 : .25) + (Math.abs(a - ac) < .02 ? -.6 : 0)]), { off: .024 });
    if (kind === 2) face('y', at, ac - hw - .26, ac - hw - .04, z0, z0 + h, (a, z) => [RS, fr((z - z0) / .075) < .38 ? -.65 : .25], { off: .03 });
  }
  function balcony(a0, a1, at, z, d) {
    box(a0, at, z - .07, a1, at + d, z, [208, 200, 186]);
    const fy = at + d - .02;
    for (let a = a0 + .02; a <= a1 - .01; a += .14) line([a, fy, z], [a, fy, z + .42], RIRON[2]);
    for (const zz of [z + .44, z + .1]) line([a0, fy, zz], [a1, fy, zz], RIRON[3]);
    line([a1, at, z + .44], [a1, fy, z + .44], RIRON[2]);
  }
  const LINES = [];
  function laundryLine(a0, a1, y, z) {
    line([a0, y, z], [a1, y, z], rgb(200, 200, 196));
    LINES.push({ a0, a1, y, z, seed: LINES.length * 5 + 2 });
  }
  // plain blocks behind: flat roofs, parapets, water tanks, a few windows, laundry on the roofs
  function block(x0, y0, x1, y1, h, c, seed) {
    const RW = ramp(c), RU = ramp([172, 164, 152]);
    const skin = (a, z) => { const n = fbm(a * .5 + seed, z * .5); return n > .72 ? [RU, (hash(a * 9 | 0, z * 9 | 0) - .5) * .4] : [RW, (noise(a, z) - .5) * .3]; };
    face('y', y1, x0, x1, 0, h, skin);
    face('x', x1, y0, y1, 0, h, (a, z) => { const r = skin(a + 20, z); return [r[0], r[1] - .1]; });
    slab(x0, y0, x1, y1, h, ROOFS[seed % ROOFS.length], { tex: (x, y) => (hash(x * 3 | 0, y * 3 | 0) > .9 ? -.5 : 0) + (noise(x * 1.5, y * 1.5) - .5) * .4 });
    roofLife(x0, y0, x1, y1, h, seed);
    for (let z = 1.4; z < h - .4; z += 1.0) {
      KIT.windows('y', y1, x0 + .2, x1 - .2, { cols: Math.max(1, Math.round((x1 - x0) / .9)), rows: 1, z0: z, dz: 1, w: .32, h: .6, frame: [232, 226, 210], glass: GLASSC, sill: false, p: .7, shutters: hash(seed, z * 3 | 0) > .5 ? [62, 112, 96] : null });
      KIT.windows('x', x1, y0 + .3, y1 - .3, { cols: Math.max(1, Math.round((y1 - y0) / 1.2)), rows: 1, z0: z, dz: 1, w: .3, h: .55, frame: [232, 226, 210], glass: GLASSC, sill: false, p: .5 });
    }
    KIT.parapet(x0, y0, x1, y1, h, .22, c);
    if (hash(seed, 2) > .25) { const tx = x0 + .4 + hash(seed, 3) * (x1 - x0 - .8), ty = y0 + .4 + hash(seed, 4) * (y1 - y0 - .8); cylinder(tx, ty, h, h + .5, .28, hash(seed, 5) > .5 ? [52, 60, 74] : [70, 110, 170]); disc(tx, ty, h + .5, .28, [96, 100, 110]); }
    if (hash(seed, 7) > .6) { line([x1 - .4, y1 - .4, h], [x1 - .4, y1 - .4, h + 1.1], rgb(60, 60, 64)); line([x1 - .7, y1 - .4, h + 1.0], [x1 - .1, y1 - .4, h + 1.0], rgb(60, 60, 64)); }
  }

  const ROW1 = [
    { x0: -9.9, x1: -7.8, floors: 2, color: [236, 156, 170], trim: [246, 238, 232], shutter: [70, 120, 160], bal: 'each', parapet: 'ped', seed: 2, peel: .45, laundry: 1 },
    { x0: -7.8, x1: -5.8, floors: 3, color: [240, 206, 112], shutter: [62, 122, 104], bal: 'cont', parapet: 'bal', seed: 3, flat: 1 },
    { x0: -5.8, x1: -3.2, floors: 4, color: [150, 176, 222], trim: [240, 238, 232], shutter: [236, 232, 222], bal: 'cont', parapet: 'ped', hoods: 1, seed: 4, peel: .3 },
    { x0: -3.2, x1: -1.2, floors: 2, color: [168, 216, 172], shutter: [120, 80, 56], bal: 'each', parapet: 'bal', seed: 5, peel: .6, laundry: 0 },
    { x0: -1.2, x1: .9, floors: 3, color: [240, 150, 112], shutter: [56, 104, 140], bal: 'each', parapet: 'ped', hoods: 1, seed: 6, flat: 1 },
    { x0: .9, x1: 3.0, floors: 3, color: [130, 204, 200], trim: [244, 240, 228], shutter: [236, 232, 222], bal: 'cont', parapet: 'bal', seed: 7, peel: .4, laundry: 2 },
    { x0: 3.0, x1: 5.1, floors: 2, color: [196, 164, 214], shutter: [62, 122, 104], bal: 'each', parapet: 'ped', seed: 8, peel: .55, hoods: 1 },
  ];
  function city() {
    PX.curTag = tagOf('portales');
    for (const B of ROW1) casa({ ...B, yf: Math.min(YFRONT(B.x0), YFRONT(B.x1)) });
    PX.curTag = 0;
    // second row, higher, with roofs full of tanks; the blocks behind the Capitolio
    const C = [[232, 200, 150], [222, 170, 150], [170, 200, 206], [236, 186, 160], [196, 214, 170], [240, 224, 190], [210, 160, 170], [200, 190, 220]];
    let k = 0;
    for (let x = -12.4; x < 5.1;) {
      const w = 1.8 + hash(k, 1) * 1.2, x1 = Math.min(5.1, x + w), yb = Math.min(YFRONT(x), YFRONT(x1)) - 4.35;
      if (ISL(x, yb - 3.6)) block(x, yb - 3.8, x1, yb, 3.1 + hash(k, 2) * 1.5, C[(hash(k, 3) * C.length) | 0], k + 40);
      x = x1 + .08; k++;
    }
    for (const [x0, y0, x1, y1, h] of [[-.5, -8.6, 1.9, -4.4, 3.2], [2.1, -7.8, 5.1, -4.4, 3.8], [-.3, -11.6, 2.6, -8.9, 2.8], [2.8, -10.6, 5.1, -8.1, 3.3], [-12.6, -8.6, -11.4, -4.4, 2.8]]) if (ISL(x0, y0)) block(x0, y0, x1, y1, h, C[k++ % C.length], k + 80);
  }

  /* ---------- El Capitolio ---------- */
  const CAP = { x: -6.0, y: -7.6 };
  function capitolio() {
    const ST = [226, 222, 208], DRUM = [204, 200, 188], DOME = [230, 228, 220], RST = ramp(ST);
    const { x: cx, y: cy } = CAP;
    const pil = (a, z, z1) => (fr((a + 30) / .55) < .14 ? .45 : 0) + (z > z1 - .25 ? .4 : 0);
    // the wings and the central block, pilastered, with tall windows
    for (const [x0, x1, y1, h] of [[-11.2, -8.4, -6.1, 2.6], [-3.6, -.8, -6.1, 2.6], [-8.4, -3.6, -5.7, 3.1]]) {
      face('y', y1, x0, x1, 0, h, (a, z) => [RST, pil(a, z, h) + (z < .5 ? -.3 : 0)]);
      face('x', x1, -10.4, y1, 0, h, (a, z) => [RST, pil(a, z, h) - .1]);
      slab(x0, -10.4, x1, y1, h, [190, 186, 176]);
      KIT.windows('y', y1, x0 + .2, x1 - .2, { cols: Math.round((x1 - x0) / .55), rows: 2, z0: .7, dz: 1.0, w: .2, h: .62, frame: false, glass: [70, 76, 90], sill: false, p: .4 });
      box(x0 - .05, y1 - .1, h - .14, x1 + .05, y1 + .08, h, ST);
    }
    // the portico: a row of columns under a pediment, steps up to it
    const px0 = -7.5, px1 = -4.5, py = -4.9;
    for (let k = 0; k <= 7; k++) { const x = px0 + .15 + k * (px1 - px0 - .3) / 7; cylinder(x, py + .15, .7, 2.8, .1, ST); }
    box(px0, py - .8, 2.8, px1, py + .3, 3.1, ST);
    tri([px0, py + .3, 3.1], [px1, py + .3, 3.1], [(px0 + px1) / 2, py + .3, 3.8], ST, { L: level(0, 1, 0) + .3 });
    quad([px0 - .05, py + .35, 3.08], [px1 - px0 + .1, 0, 0], [0, -1.15, .72], [176, 172, 162]);
    for (let s = 0; s < 4; s++) box(px0 - .3, py + .3 + s * .25, 0, px1 + .3, py + .55 + s * .25, .7 - s * .17, ST);
    // the drum on its square base, ringed by a colonnade
    box(cx - 2.0, cy - 2.0, 3.1, cx + 2.0, cy + 2.0, 3.6, ST);
    slab(cx - 2.0, cy - 2.0, cx + 2.0, cy + 2.0, 3.6, [196, 192, 180]);
    cylinder(cx, cy, 3.6, 5.6, 1.45, DRUM, { tex: (aR, z, a) => (Math.cos(a * 10) > .8 && z > 3.9 && z < 5.2 ? -1.0 : 0) });
    revolve(cx, cy, [[3.6, 1.92], [3.72, 1.92], [3.72, 1.75]], ST);
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * 6.2832;
      if (Math.cos(a) + Math.sin(a) < -.5) continue;
      cylinder(cx + Math.cos(a) * 1.78, cy + Math.sin(a) * 1.78, 3.72, 5.42, .085, ST);
    }
    revolve(cx, cy, [[5.42, 1.94], [5.62, 1.94], [5.66, 2.0], [5.72, 2.0], [5.72, 1.62]], ST);
    revolve(cx, cy, [[5.72, 1.6], [6.12, 1.6], [6.16, 1.64], [6.2, 1.5]], DRUM, { tex: (aR, z, a) => (Math.cos(a * 16) > .85 && z > 5.82 && z < 6.05 ? -1.1 : 0) });
    // the ribbed dome, a little taller than a half-sphere, the lantern and a gilded finial
    revolve(cx, cy, [[6.2, 1.5], [6.6, 1.47], [7.0, 1.36], [7.4, 1.16], [7.75, .9], [8.05, .6], [8.28, .32], [8.36, .2]], DOME, { tex: (aR, z, a) => (Math.cos(a * 16) > .86 ? -.55 : 0) + (z < 6.32 ? -.3 : 0) });
    cylinder(cx, cy, 8.3, 8.85, .3, ST, { tex: (aR, z, a) => (Math.cos(a * 8) > .6 && z > 8.4 && z < 8.75 ? -1.2 : 0) });
    revolve(cx, cy, [[8.85, .38], [8.92, .38], [9.0, .3], [9.15, .18], [9.25, .05]], DOME);
    capsule([cx, cy, 9.2], [cx, cy, 9.65], .05, .02, [222, 180, 70], 'solid');
    sphere(cx, cy, 9.38, .07, [230, 190, 80], 'solid');
    // floodlit after dark
    light(cx + 1.8, cy + 1.8, 5.2, 2.6, [255, 230, 190], 1.1);
    light(cx + 1.3, cy + 1.3, 8.4, 2.8, [255, 230, 190], 1.1);
  }

  /* ---------- El Morro ---------- */
  const MORRO = [[9.9, -9.6], [9.7, -3.0], [10.3, .4], [11.3, 1.9], [12.4, .2], [12.5, -5.8], [10.9, -9.6]];
  function garita(x, y, z) { // a round sentry box corbelled out from the corner of a bastion, with a small dome
    revolve(x, y, [[z - .5, .04], [z - .28, .17], [z, .31]], OCH, { tex: (aR, zz) => (fr(zz / .1) < .3 ? -.5 : .1) });
    revolve(x, y, [[z, .31], [z + .58, .31]], OCH, { tex: (aR, zz, a) => (Math.abs(Math.cos(a - .785)) > .98 && zz > z + .2 && zz < z + .46 ? -2.2 : (zz > z + .5 ? .4 : 0)) });
    revolve(x, y, [[z + .58, .36], [z + .64, .36], [z + .8, .29], [z + .94, .15], [z + .99, 0]], OCH, { tex: (aR, zz, a) => (Math.cos(a * 6) > .75 ? -.45 : .15) });
    sphere(x, y, z + 1.05, .06, OCH, 'solid');
  }
  let beamAt = null;
  function morro() {
    const RO = ramp(OCH), RD = ramp([60, 52, 50]);
    const base = MORRO.map(([x, y]) => H(x, y));
    const z0 = Math.min(...base) - .2, zc = 2.0, zp = 2.5;
    // a battered base, a rounded cordon, the parapet with its embrasures
    prism(inset(MORRO, -.22), z0, 1.05, (e, d, z) => [RO, -.1 + (fr(z / .3) < .1 ? -.4 : (hash(d * 3 | 0, z * 4 | 0) - .5) * .3) + (z < .2 ? -.5 : 0)]);
    prism(MORRO, 1.05, zc, (e, d, z) => [RO, (fr(z / .32) < .1 ? -.35 : (hash(d * 3 + e * 9 | 0, z * 3 | 0) - .5) * .25)]);
    prism(inset(MORRO, -.06), zc, zc + .1, () => [RO, .6]);
    prism(MORRO, zc + .1, zp, (e, d, z, len) => (fr(d / 1.1) < .18 && z > zc + .3 && d > .4 && d < len - .4 ? [RD, 0] : [RO, .15]), (x, y) => [ramp([186, 168, 132]), (fr(x / .6) < .06 || fr(y / .6) < .06 ? -.4 : 0)]);
    for (const [x, y] of [MORRO[1], MORRO[2], MORRO[4], MORRO[5]]) garita(x + .1, y + .1, zc + .05);
    // inside: barracks with a tiled roof, a ramp
    box(10.4, -8.0, zp, 12.0, -5.4, zp + .9, [222, 204, 160], { tex: 'plaster' });
    KIT.windows('y', -5.4, 10.5, 11.9, { cols: 4, rows: 1, z0: zp + .25, dz: 1, w: .2, h: .4, frame: false, glass: GLASSC, sill: false, p: .5 });
    KIT.windows('x', 12.0, -7.9, -5.5, { cols: 5, rows: 1, z0: zp + .25, dz: 1, w: .2, h: .4, frame: false, glass: GLASSC, sill: false, p: .5 });
    KIT.gable(10.4, -8.0, 12.0, -5.4, zp + .9, .6, 'y', [170, 92, 62], { wall: [222, 204, 160], over: .12 });
    box(10.6, -3.4, zp, 11.8, -1.6, zp + .55, [206, 184, 136], { tex: 'ashlar' });
    // the lighthouse at the seaward tip: a round stone tower, a corbelled gallery, the lantern, a little dome
    const lx = 11.25, ly = .6, lz = zp + .6, LH = [234, 216, 170];
    revolve(lx, ly, [[zp, .56], [lz, .52], [lz + 4.5, .36]], LH, { tex: (aR, z) => (fr((z - lz) / .55) < .05 ? -.3 : 0) + (z < lz + .25 ? -.25 : 0) });
    for (const z of [lz + 1.2, lz + 2.3, lz + 3.4]) face('x', lx + .44, ly - .05, ly + .05, z, z + .28, () => [RD, 0], { off: .01 });
    revolve(lx, ly, [[lz + 4.5, .36], [lz + 4.62, .54], [lz + 4.7, .54], [lz + 4.7, .3]], LH, { tex: (aR, z) => (z < lz + 4.62 && fr(aR / .12) < .4 ? -.6 : .2) });
    for (let a = 0; a < 6.283; a += .3) { const c = Math.cos(a), s = Math.sin(a); if (c + s > -.3) line([lx + c * .52, ly + s * .52, lz + 4.7], [lx + c * .52, ly + s * .52, lz + 4.92], rgb(40, 42, 48)); }
    revolve(lx, ly, [[lz + 4.92, .53], [lz + 4.92, .48]], [40, 42, 48]);
    withEmit(EM.beacon, () => withKind(K.GLASS, () => cylinder(lx, ly, lz + 4.7, lz + 5.25, .27, [206, 226, 214])));
    for (let a = 0; a < 6.283; a += .785) { const c = Math.cos(a), s = Math.sin(a); if (c + s > -.3) line([lx + c * .28, ly + s * .28, lz + 4.7], [lx + c * .28, ly + s * .28, lz + 5.25], rgb(36, 38, 44)); }
    revolve(lx, ly, [[lz + 5.25, .33], [lz + 5.33, .3], [lz + 5.46, .16], [lz + 5.52, 0]], [52, 56, 64]);
    capsule([lx, ly, lz + 5.5], [lx, ly, lz + 5.78], .025, .02, [52, 56, 64], 'solid');
    beamAt = [lx, ly, lz + 4.98];
    // the flag on the bastion
    capsule([11.6, -2.4, zp + .55], [11.6, -2.4, zp + 2.1], .025, .02, [220, 220, 214], 'solid');
    flagAt = [11.6, -2.4, zp + 2.05];
    light(12.9, .8, .8, 4.2, [255, 214, 160], .9);
    light(10.0, 2.2, .8, 4.2, [255, 214, 160], .9);
  }
  let flagAt = null;

  /* ---------- palms, lamps, the park ---------- */
  function royalPalm(x, y, z0, h, seed) {
    const lean = [(hash(seed, 1) - .5) * .35, (hash(seed, 2) - .5) * .35];
    const pt = t => [x + lean[0] * t * t, y + lean[1] * t * t, z0 + h * t];
    for (let k = 0; k < 26; k++) {
      const t0 = k / 26, r = .15 + Math.sin(Math.min(1, t0 * 1.8) * Math.PI) * .045 - t0 * .03;
      capsule(pt(t0), pt((k + 1) / 26), r, r, k % 4 === 0 ? [176, 172, 164] : [204, 200, 192], 'solid');
    }
    const top = pt(1);
    capsule(top, [top[0], top[1], top[2] + .85], .15, .12, [92, 150, 68], 'solid');
    const cz = top[2] + .9, G = KIT.LEAF_SETS.tropic;
    for (let f = 0; f < 12; f++) {
      const a = f / 12 * 6.283 + seed, len = 1.7 + hash(f, seed + 3) * .5, up = .7 - hash(f, seed + 4) * .9;
      for (let q = 1; q <= 13; q++) {
        const t = q / 13, rr = len * t, px = top[0] + Math.cos(a) * rr, py = top[1] + Math.sin(a) * rr, pz = cz + Math.sin(up) * rr * .7 - t * t * 1.25;
        swayCap(() => sphere(px, py, pz, .13 - t * .06, G[q % 3 === 0 ? 2 : t > .5 ? 1 : 0], 'leaf'), px, py, pz, f * 31 + q + seed * 7);
        if (q % 2 === 0 && q > 3) for (const sd of [-1, 1]) {
          const lx = px - Math.sin(a) * .2 * sd, ly = py + Math.cos(a) * .2 * sd;
          swayCap(() => sphere(lx, ly, pz - .16, .07, G[1], 'leaf'), lx, ly, pz, f * 31 + q + sd + seed * 7);
        }
      }
    }
  }
  function hLamp(x, y, z0, h, o = {}) { // a tall Malecón lamp: concrete post, curved arm, a lantern
    const post = [214, 208, 196];
    capsule([x, y, z0], [x, y, z0 + h], .07, .05, post, 'solid');
    const lx = x + (o.arm ? o.arm[0] : 0), ly = y + (o.arm ? o.arm[1] : 0);
    if (o.arm) capsule([x, y, z0 + h], [lx, ly, z0 + h + .12], .035, .035, post, 'solid');
    withEmit(emitter([255, 214, 150], 'lamp'), () => withKind(K.GLASS, () => sphere(lx, ly, z0 + h, .14, [240, 232, 210], 'solid')));
    light(lx, ly, z0 + h - .1, o.r || 3.6, [255, 206, 130], 1.15);
  }
  function park() { // a corner park at the end of the row: royal palms, benches, a statue on a plinth
    tagged('palma', () => { royalPalm(-11.2, .4, ZP, 4.6, 1); royalPalm(-12.2, 2.4, ZP, 4.0, 2); royalPalm(-10.6, 2.8, ZP, 4.3, 3); });
    for (const [x, y] of [[-11.6, 1.2], [-10.4, 1.7]]) { box(x - .55, y - .15, ZP + .3, x + .55, y + .15, ZP + .36, [120, 84, 56]); box(x - .55, y - .19, ZP + .36, x + .55, y - .12, ZP + .68, [120, 84, 56]); }
    box(-12.1, -.9, ZP, -11.3, -.1, ZP + .9, [214, 208, 196], { tex: 'ashlar' });
    box(-12.2, -1.0, ZP + .9, -11.2, 0, ZP + 1.0, [214, 208, 196]);
    capsule([-11.9, -.5, ZP + 1.25], [-11.4, -.5, ZP + 1.3], .16, .14, [60, 70, 62], 'solid');
    capsule([-11.7, -.5, ZP + 1.4], [-11.7, -.5, ZP + 1.85], .09, .07, [60, 70, 62], 'solid');
    sphere(-11.7, -.5, ZP + 1.95, .08, [60, 70, 62], 'solid');
    for (const [x, y] of [[-12.0, 3.6], [-10.0, 3.9]]) for (let n = 0; n < 12; n++) sphere(x + (hash(n, x * 9 | 0) - .5) * .8, y + (hash(n, 4) - .5) * .5, ZP + .2 + hash(n, 5) * .25, .2, n % 4 ? [70, 118, 64] : [226, 70, 90], 'leaf');
  }

  /* ---------- the tunnel mouth and La Punta ---------- */
  function punta() {
    const RC = ramp([200, 196, 186]), RO = ramp(OCH), RD = ramp([24, 22, 28]);
    // the ramp's retaining wall and the portal over the tunnel mouth
    face('x', XT0, PORTY, YROAD0(XT0), a => rampZ(XT0 + .05, a) - .05, ZP, (a, z) => [RC, (fr(a / 1.2) < .05 ? -.6 : 0) + (z > ZP - .06 ? .5 : 0)]);
    face('y', PORTY, XT0 - .25, XT1 + .25, rampZ(XT0 + .5, PORTY) - .05, ZP + 1.25, (a, z) => {
      if (a > XT0 + .06 && a < XT1 - .06 && z < ZP + .62) return [RD, z > ZP + .5 ? .4 : 0];
      return [RC, (z > ZP + 1.12 ? .5 : 0) + (z > ZP + .62 && z < ZP + .72 ? -.5 : 0) + (fr((a + 10) / .45) < .06 && z > ZP + .72 ? -.4 : 0)];
    });
    box(XT0 - .25, PORTY - .6, ZP + 1.12, XT1 + .25, PORTY, ZP + 1.25, [214, 210, 200]);
    face('x', XT1 + .25, PORTY - .6, PORTY, ZP, ZP + 1.25, () => [RC, -.1]);
    withEmit(emitter([255, 214, 150], 'lamp'), () => { for (const a of [XT0 + .5, XT1 - .5]) box(a - .1, PORTY, ZP + .5, a + .1, PORTY + .06, ZP + .56, [240, 230, 200], { k: K.GLASS }); });
    // La Punta: a small bastioned fort at the corner of the channel, sentry box, a flag
    const FP = [[5.55, -2.8], [5.55, .5], [6.0, 1.0], [7.25, 1.0], [7.25, -2.8]];
    prism(FP, ZP, ZP + 1.0, (e, d, z) => [RO, (fr(z / .3) < .1 ? -.35 : (hash(d * 3 | 0, z * 4 | 0) - .5) * .25) + (Math.abs(z - (ZP + .7)) < .05 ? .6 : 0)], (x, y) => [ramp([176, 160, 128]), 0]);
    prism(FP, ZP + 1.0, ZP + 1.35, (e, d, z, len) => (fr(d / .9) < .2 && z > ZP + 1.12 && d > .3 && d < len - .3 ? [ramp([60, 52, 50]), 0] : [RO, .2]));
    garita(7.3, 1.05, ZP + .8);
    box(5.9, -2.2, ZP + 1.0, 6.9, -.6, ZP + 1.6, [226, 210, 170], { tex: 'plaster' });
    // royal palms and benches along the channel
    for (const y of [-6.4, -10.2]) { box(6.5, y - .55, ZP + .6, 6.8, y + .55, ZP + .66, [120, 84, 56]); box(6.72, y - .55, ZP + .66, 6.8, y + .55, ZP + .98, [120, 84, 56]); }
  }

  /* ---------- build ---------- */
  const EM = { head: 0, tail: 0, beacon: 0 };
  function build() {
    LINES.length = 0;
    EM.head = emitter([255, 240, 200], 'lamp');
    EM.tail = emitter([255, 70, 60], 'lamp');
    EM.beacon = emitter([255, 244, 200], 'lamp');
    ground();
    seawall();
    city();
    tagged('capitolio', capitolio);
    tagged('morro', morro);
    park();
    punta();
    // lamps along the promenade and on the far side of the drive
    PX.curTag = tagOf('malecon');
    for (let x = -11.6; x < XQ - .5; x += 3.3) hLamp(x, YW(x) - .25, ZP, 2.6, { arm: [0, -.4] });
    PX.curTag = 0;
    for (let y = -11.5; y < 6; y += 3.4) if (y < -3.2 || y > 2.6) hLamp(XQ - .12, y, ZP, 2.4, { arm: [-.35, 0] });
  }

  /* ---------- the cars ---------- */
  const CARS = [
    { body: [236, 122, 164], roof: null, trim: [250, 244, 236], seat: [236, 228, 214] },             // pink convertible
    { body: [70, 196, 186], roof: [246, 244, 236], trim: [246, 244, 236] },                          // turquoise hardtop, white roof
    { body: [214, 44, 48], roof: null, trim: [250, 244, 236], seat: [236, 226, 206] },               // red convertible
    { body: [130, 190, 232], roof: [244, 236, 214], trim: [244, 236, 214] },                         // sky blue and cream
    { body: [252, 206, 70], roof: [40, 40, 46], trim: [40, 40, 46] },                                // yellow and black
    { body: [164, 98, 186], roof: null, trim: [250, 244, 236], seat: [250, 244, 236] },              // purple convertible
    { body: [126, 214, 140], roof: [246, 244, 236], trim: [246, 244, 236] },                         // mint hardtop
  ];
  const VIEWX = .61, VIEWY = .61;
  // a two-tone 1950s car on the road at (px, py) heading (hx, hy); s along it, w across, z up from the road
  function car(px, py, pz, hx, hy, C, t, k) {
    const LN = 2.3, WD = .92, z0 = pz, lx = -hy, ly = hx, st = PX.step();
    const hidden = p => (p[1] < PORTY + .02 && p[0] > XT0 - .1 && p[0] < XT1 + .1) || !ISL(p[0], p[1]);   // inside the tunnel, or off the island
    const RB = ramp(C.body), RR = ramp(C.roof || C.body), RTR = ramp(C.trim), RCH = ramp([226, 228, 232]), RDK = ramp([34, 34, 40]);
    const W3 = (s, w, z) => [px + hx * s + lx * w, py + hy * s + ly * w, z0 + z];
    // one face of a box in the car's frame: axis 's+', 's-', 'w+', 'w-' or 'top'
    function fc(kind, s0, s1, w0, w1, z0f, z1f, fn) {
      let nx = 0, ny = 0;
      if (kind === 's+') { nx = hx; ny = hy; } else if (kind === 's-') { nx = -hx; ny = -hy; } else if (kind === 'w+') { nx = lx; ny = ly; } else if (kind === 'w-') { nx = -lx; ny = -ly; }
      if (kind !== 'top' && nx * VIEWX + ny * VIEWY < .02) return;
      const L0 = kind === 'top' ? 3.4 : level(nx, ny, 0), f = kind === 'top' ? F.UP : ny > Math.abs(nx) ? F.LEFT : nx > .3 ? F.RIGHT : F.ROUND;
      if (kind === 'top') { for (let s = s0; s <= s1 + 1e-6; s += st) for (let w = w0; w <= w1 + 1e-6; w += st) { const z = typeof z1f === 'function' ? z1f(s, w) : z1f, r = fn(s, w, z); if (r) { const p = W3(s, w, z); if (!hidden(p)) plotL(p[0], p[1], p[2], r[0], L0 + r[1], f, r[2] || K.ACTOR, .35); } } return; }
      const sideW = kind === 'w+' ? w1 : kind === 'w-' ? w0 : 0, sideS = kind === 's+' ? s1 : kind === 's-' ? s0 : 0;
      const along = kind[0] === 'w' ? [s0, s1] : [w0, w1];
      for (let u = along[0]; u <= along[1] + 1e-6; u += st) {
        const s = kind[0] === 'w' ? u : sideS, w = kind[0] === 'w' ? sideW : u;
        const zt = typeof z1f === 'function' ? z1f(s, w) : z1f;
        for (let z = z0f; z <= zt + 1e-6; z += st) { const r = fn(s, w, z); if (r) { const p = W3(s, w, z); if (!hidden(p)) plotL(p[0], p[1], p[2], r[0], L0 + r[1], f, r[2] || K.ACTOR, .35); } }
      }
    }
    const h2 = LN / 2, w2 = WD / 2, conv = !C.roof;
    // fins: the body line rises toward the tail
    const beltZ = s => .58 + Math.max(0, (-s - (h2 - .5)) / .5) * .12;
    const body = (s, w, z) => {
      if (z < .16) return [RDK, 0];
      if (Math.abs(z - .44) < .025) return [RCH, 1.2];                              // the chrome spear
      if (z < .3 && (Math.abs(s - .72) < .26 || Math.abs(s + .72) < .26)) return [RDK, -.4]; // wheel arches
      return [z < .44 ? (C.roof ? RB : RB) : RB, (z > beltZ(s) - .05 ? .4 : 0)];
    };
    for (const kd of ['w+', 'w-']) fc(kd, -h2, h2, -w2, w2, .08, (s) => beltZ(s), body);
    fc('s+', -h2, h2, -w2, w2, .08, .56, (s, w, z) => (z < .3 ? [RCH, 1.0] : Math.abs(w) > w2 - .14 && z > .36 && z < .5 ? [ramp([250, 246, 230]), 1.4, K.GLASS] : z < .5 ? [RCH, fr(z / .05) < .5 ? .3 : 1.1] : [RB, .3]));
    fc('s-', -h2, h2, -w2, w2, .08, .62, (s, w, z) => (z < .28 ? [RCH, 1.0] : Math.abs(w) > w2 - .12 && z > .4 && z < .56 ? [ramp([230, 50, 50]), .8] : [RB, .2]));
    // hood and trunk decks, the fins' tops
    fc('top', h2 - .85, h2, -w2, w2, 0, .56, () => [RB, .2]);
    fc('top', -h2, -h2 + .6, -w2, w2, 0, (s, w) => (Math.abs(w) > w2 - .08 ? beltZ(s) : .58), (s, w) => [RB, Math.abs(w) > w2 - .08 ? .5 : .1]);
    if (conv) { // open: the tub, seats, a windscreen, the riders
      fc('top', -h2 + .6, h2 - .85, -w2, w2, 0, (s, w) => (Math.abs(w) > w2 - .07 ? .58 : .4), (s, w) => (Math.abs(w) > w2 - .07 ? [RB, .4] : [ramp(C.seat), fr((s + 5) / .5) < .3 ? -.6 : .2]));
      fc('s+', h2 - .9, h2 - .85, -w2 + .05, w2 - .05, .56, .82, (s, w, z) => (z > .79 || Math.abs(w) > w2 - .1 ? [RCH, .9] : [ramp([150, 190, 210]), .8, K.GLASS]));
      for (const [s, w] of [[.1, -.2], [.1, .2], [-.4, .15]]) { if (hash(k, s * 10 + w * 10 | 0) > .75 && s < 0) continue; const p = W3(s, w, .78); if (hidden(p)) continue; project(p[0], p[1], p[2]); const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .05; dot(ix, iy, d, ramp(KIT.SKIN[(k + (w > 0 ? 1 : 2)) % 4])[3]); dot(ix, iy - 1, d, ramp(KIT.HAIR[(k * 2 + (w > 0 ? 0 : 3)) % 5])[2]); }
    } else { // a hardtop: a glasshouse with thin pillars and a white or black roof
      const c0 = -h2 + .62, c1 = h2 - .88;
      for (const kd of ['w+', 'w-']) fc(kd, c0, c1, -w2 + .07, w2 - .07, .56, .94, (s, w, z) => (z > .9 ? [RR, .3] : (s - c0 < .07 || c1 - s < .1 || Math.abs(s - (c0 + c1) / 2 + .05) < .04) ? [RR, .4] : [RGL, z > .8 ? .5 : .1, K.GLASS]));
      fc('s+', c0, c1, -w2 + .07, w2 - .07, .56, .94, (s, w, z) => (z > .9 ? [RR, .3] : [ramp([120, 160, 186]), .6, K.GLASS]));
      fc('s-', c0, c1, -w2 + .07, w2 - .07, .56, .94, (s, w, z) => (z > .9 ? [RR, .3] : [RGL, .3, K.GLASS]));
      fc('top', c0, c1, -w2 + .07, w2 - .07, 0, .96, () => [RR, .2]);
      const p = W3((c0 + c1) / 2 + .2, 0, .72); project(p[0], p[1], p[2]); if (!hidden(p)) dot(Math.round(P.sx), Math.round(P.sy), P.d - .2, ramp(KIT.SKIN[k % 4])[2]);
    }
    // headlamps and tail lamps glow at dusk
    withEmit(EM.head, () => { for (const w of [-w2 + .1, w2 - .1]) { const p = W3(h2 + .01, w, .44); if (!hidden(p)) plot(p[0], p[1], p[2], rgb(250, 246, 220), F.ROUND, K.GLASS); } });
    withEmit(EM.tail, () => { for (const w of [-w2 + .08, w2 - .08]) { const p = W3(-h2 - .01, w, .48); if (!hidden(p)) plot(p[0], p[1], p[2], rgb(230, 50, 50), F.ROUND, K.GLASS); } });
    // whitewall tyres on the side the camera sees
    const sideW = lx * VIEWX + ly * VIEWY > 0 ? w2 + .01 : -w2 - .01;
    for (const s of [-.72, .72]) {
      const p = W3(s, sideW, .19); if (hidden(p)) continue; project(p[0], p[1], p[2]);
      const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .06;
      for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
        const m = Math.abs(q) + Math.abs(r);
        if (m > 2 || (m === 2 && q !== 0 && r !== 0)) continue;
        dot(ix + q, iy + r, d, m === 0 ? rgb(210, 212, 216) : m === 1 ? rgb(238, 236, 228) : rgb(26, 26, 30));
      }
    }
    if (!hidden([px, py])) contact(px, py, z0, 5, 2);
  }

  /* ---------- the waves, the spray ---------- */
  const groundAt = (x, y) => (y > YW(x) + .4 ? WL : y > YW(x) ? ZW : y > YROAD1(x) ? ZP : ZR);
  let bigT = -99, wantBig = false;
  function sea(t) {
    const V = WX.V, amp = clamp(V.wind / 7, .3, 1.7), P0 = clamp(2.7 - V.wind * .1, 1.5, 2.7), w0 = Math.floor(t / P0);
    const foam = ramp([236, 244, 244]), s = PX.step() * 1.3;
    // swells rolling in toward the wall, breaking white over the rock shelf
    for (let w = w0 + 1; w <= w0 + 4; w++) {
      const dist = (w * P0 - t) * 1.5;
      const breaking = dist < 1.0;
      for (let x = -13.2; x < XQ; x += s) {
        const y = YW(x) + .4 + rockW(x) + dist + Math.sin(x * .6 + w) * .15;
        if (!ISL(x, y) || !isSea(x, y)) continue;
        const n = noise(x * 1.3 + w * 5.1, w * .7);
        if (n < (breaking ? .25 : .55)) continue;
        plot(x, y, WL + .02, foam[breaking ? 4 : 3], F.UP, K.SOLID);
        if (breaking || n > .75) plot(x, y - .08, WL + .02, foam[breaking ? 4 : 2], F.UP, K.SOLID);
      }
    }
    // whitecaps out in the straits
    for (let k = 0; k < 24 * amp; k++) {
      const life = 2.4, ph = hash(k, 3) * life, c = Math.floor((t + ph) / life), u = ((t + ph) % life) / life;
      const x = -13 + hash(k, c) * 24, y = YW(x) + 2 + hash(c, k) * 5;
      if (!ISL(x, y) || !isSea(x, y) || u > .55) continue;
      for (let q = 0; q < 3; q++) plot(x + q * .08 - u * .3, y, WL + .02, foam[q === 1 ? 4 : 3], F.UP, K.SOLID);
    }
    // each wave that has arrived throws spray up off the wall; a big one on demand
    if (wantBig) { bigT = t; wantBig = false; }
    const crashes = [];
    for (let w = w0 - 2; w <= w0; w++) crashes.push({ t0: w * P0, w, spots: 3 + Math.round(amp * 2.5), a: amp, span: [-13, XQ - .4] });
    if (t - bigT < 3) crashes.push({ t0: bigT, w: 999 + Math.floor(bigT), spots: 14, a: 2.6, span: [-6.5, 3.5] });
    const sprayC = [rgb(246, 250, 250), rgb(214, 234, 240), rgb(186, 216, 226)];
    for (const C of crashes) {
      for (let j = 0; j < C.spots; j++) {
        if (hash(C.w, j + 50) > .3 + C.a * .5) continue;
        const tau = t - C.t0 - (C.w < 999 ? hash(C.w, j + 70) * P0 * .9 : hash(j, 71) * .3);   // the swell hits the wall a little later down the line
        if (tau < 0 || tau > 2.6) continue;
        const x0 = C.span[0] + hash(C.w, j) * (C.span[1] - C.span[0]), y0 = YW(x0) + .42;
        if (!ISL(x0, y0)) continue;
        // the burst: a plume of white water shooting up off the parapet and leaning inland with the wind
        const life = 1.3 + C.a * .2;
        if (tau < life) {
          const u = tau / life, hgt = (1.0 + C.a * 1.15) * Math.sin(Math.PI * Math.min(1, u * 1.25)) ** .6, lean = (.3 + C.a * .55) * u;
          const wid = .28 + C.a * .22 + u * .35, nq = Math.round(60 + C.a * 50);
          for (let q = 0; q < nq; q++) {
            const hk = C.w * 977 + j * 131 + q, v = hash(hk, 11), uu = hash(hk, 12) * 2 - 1;
            if (Math.abs(uu) > 1 - v * .55) continue;
            if (u > .62 && hash(hk, Math.floor(t * 12)) < (u - .62) * 2.2) continue;   // tearing apart as it falls
            const x = x0 + uu * wid * (1 - v * .35), y = y0 - v * v * lean, z = ZW - .1 + v * hgt + (hash(hk, 13) - .5) * .12;
            const i = plot(x, y, z, sprayC[v > .55 ? 0 : v > .25 ? 1 : 2], F.ROUND, K.SOLID);
            if (i >= 0 && v > .4 && hash(hk, 14) > .6) { project(x, y, z); dot(Math.round(P.sx) + 1, Math.round(P.sy), P.d, sprayC[0], K.SOLID); }
          }
          // the sheet of foam up the wall's face
          if (tau < .6) for (let q = 0; q < 30; q++) {
            const xx = x0 + (hash(j, q + C.w) - .5) * (.9 + C.a * .4), zz = WL + .25 + hash(q, j + 9) * (ZW - WL - .2);
            plot(xx, y0 + .03 + hash(q, j) * .1, zz, sprayC[q % 3], F.LEFT, K.SOLID);
          }
        }
        // droplets thrown up and over onto the promenade and the road
        const N = 8 + Math.round(C.a * 12);
        for (let q = 0; q < N; q++) {
          const hk = C.w * 131 + j * 17 + q;
          const vz = (1.4 + hash(hk, 1) * 2.2) * Math.sqrt(C.a), vy = -(.5 + hash(hk, 2) * 1.6) * C.a, vx = (hash(hk, 3) - .5) * .8 + V.windX * .3;
          const tt = tau - .25 - hash(hk, 4) * .3;
          if (tt < 0) continue;
          const x = x0 + vx * tt, y = y0 + vy * tt, z = ZW + .2 + vz * tt - 2.9 * tt * tt;
          if (z < groundAt(x, y) || !ISL(x, y)) continue;
          project(x, y, z);
          const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .02, c = sprayC[hk % 3];
          dot(ix, iy, d, c, K.SOLID);
          if (hash(hk, 5) > .75) dot(ix, iy + 1, d, sprayC[2], K.SOLID);
        }
        // foam bubbling over the rock shelf after the hit
        if (tau < 1.6) for (let q = 0; q < 16; q++) {
          const xx = x0 + (hash(j, q + 30) - .5) * 1.8, yy = YW(xx) + .45 + hash(q, j + 31) * rockW(xx);
          if (hash(q, Math.floor(t * 6)) > .7) continue;
          plot(xx, yy, H(xx, yy) + .03, sprayC[q % 2], F.UP, K.SOLID);
        }
      }
    }
  }

  /* ---------- what moves ---------- */
  let lanes = null, walkers = null, sitters = null, lastT = null, hornT = -99, wantHorn = false;
  function lanePath(d, dir) { // along the Malecón, round the corner and down the ramp into the harbour tunnel
    const pts = [];
    const yAt = x => YW(x) - d;
    for (let x = -13.6; x < XCH; x += .5) pts.push([x, yAt(x), ZR]);
    const cyr = yAt(XCH), xr = d > 2.6 ? 5.95 : 6.75, r = xr - XCH;
    for (let a = 0; a <= 8; a++) { const th = a / 8 * Math.PI / 2; pts.push([XCH + Math.sin(th) * r, cyr - (1 - Math.cos(th)) * r, ZR]); }
    for (let y = cyr - r - .3; y >= PORTY - 2.6; y -= .3) pts.push([xr, y, rampZ(xr, Math.max(y, PORTY))]);
    if (dir < 0) pts.reverse();
    return path(pts);
  }
  function life(t) {
    const dt = lastT == null ? 0 : clamp(t - lastT, 0, .2); lastT = t;
    if (!lanes) {
      lanes = [{ p: lanePath(3.35, 1), speed: 1.5, cars: [0, 1, 2] }, { p: lanePath(1.9, -1), speed: 1.7, cars: [3, 4, 5] }];
      for (const L of lanes) L.pos = L.cars.map((c, i) => i * L.p.total / L.cars.length + hash(c, 9) * 3);
      walkers = LIFE.crowd([
        path([[-12.6, YW(-12.6) - .6, ZP], [-3, YW(-3) - .6, ZP], [XQ - .5, YW(XQ - .5) - .6, ZP]]),
        path([[-9.8, YFRONT(-9.8) - .45, ZP], [5.0, YFRONT(5.0) - .45, ZP]]),
        path([[XQ - .12, -11, ZP], [XQ - .12, 5.6, ZP]]),
      ], 13, { pace: .4, lane: .3, seed: 23 });
      sitters = [[-8.6, 0], [-8.25, 1], [-2.0, 2], [-1.7, 3], [3.4, 4], [-5.2, 5]].map(([x, k]) => ({ x, k, pal: palette(70 + k, k === 1 ? { coat: [214, 40, 50] } : {}) }));
    }
    walkers.draw(t);
    // people on the wall: a couple, fishermen with lines out to sea, friends
    for (const S of sitters) person(S.x, YW(S.x) + .2, ZW, S.pal, 0, S.k % 2 ? -1 : 1, { sit: true, still: true });
    for (const x of [-2.0, 3.4]) {
      const a = [x + .1, YW(x) + .3, ZW + .45], b = [x + .5, YW(x) + .9, ZW + 1.05], c = [x + .9, YW(x) + 2.6, WL + .02];
      line(a, b, rgb(110, 90, 70), K.ACTOR);
      for (let q = 0; q < 24; q += 2) { const u = q / 24; project(lerp(b[0], c[0], u), lerp(b[1], c[1], u), lerp(b[2], c[2], Math.sqrt(u))); dot(Math.round(P.sx), Math.round(P.sy), P.d + .02, rgb(200, 214, 220)); }
    }
    // the cars, and the one that speeds by when asked
    PX.curTag = tagOf('cars');
    if (wantHorn) { hornT = t; wantHorn = false; }
    for (const L of lanes) for (let i = 0; i < L.cars.length; i++) {
      L.pos[i] = (L.pos[i] + dt * L.speed) % L.p.total;
      const q = L.p.at(L.pos[i]);
      if (!ISL(q[0], q[1])) continue;
      car(q[0], q[1], q[2], q[3], q[4], CARS[L.cars[i]], t, L.cars[i]);
      if (t - hornT < .1 && t - hornT >= 0) { project(q[0], q[1], ZR + 1.2); INTERACT.spark(Math.round(P.sx), Math.round(P.sy), 6, [255, 236, 150]); }
    }
    if (t - hornT < 9) {
      const u = (t - hornT) * 5.2, x = XCH - u, y = YW(x) - 2.62;
      if (x > -13.5 && ISL(x, y)) car(x, y, ZR, -1, 0, CARS[6], t, 6);
    }
    PX.curTag = 0;
    sea(t);
    // the flag on El Morro: blue and white stripes, a red triangle with a white star
    if (flagAt) {
      const ph = t * 6, w = clamp(WX.V.wind / 5, .4, 1.6);
      for (let u = 0; u < 8; u++) for (let v = 0; v < 5; v++) {
        project(flagAt[0], flagAt[1] - u * .1, flagAt[2] - v * .1);
        const tri2 = u < 3 - Math.abs(v - 2) * 1.1;
        const c = tri2 ? (u === 1 && v === 2 ? [250, 250, 250] : [206, 32, 40]) : v % 2 ? [250, 250, 250] : [30, 64, 150];
        dot(Math.round(P.sx), Math.round(P.sy + Math.sin(ph - u * .8) * w * (u / 7)), P.d + .1, ramp(c)[3]);
      }
    }
    // gulls and pelicans riding the wind over the wall
    for (let k = 0; k < 4; k++) {
      const a = t * (.25 + k * .04) + k * 1.7, x = -4 + k * 3 + Math.cos(a) * 2.2, y = YW(-2) + 1.5 + Math.sin(a) * 1.2, z = 3 + k * .5 + Math.sin(t + k) * .3;
      project(x, y, z);
      const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .1, up = Math.floor(t * 6 + k) & 1, c = rgb(244, 244, 240);
      dot(ix, iy, d, c); dot(ix - 1, iy - up, d, c); dot(ix + 1, iy - up, d, c); dot(ix - 2, iy - up * 2 + (1 - up), d, rgb(140, 146, 156)); dot(ix + 2, iy - up * 2 + (1 - up), d, rgb(140, 146, 156));
    }
    // the lighthouse sweeps its beam after dark
    if (beamAt && WX.V.lamps > .3) {
      const a = t * 1.6, dx = Math.cos(a), dy = Math.sin(a);
      if (dx * .61 + dy * .61 > -.3) withEmit(EM.beacon, () => { for (let r = .4; r < 3.4; r += .06) plot(beamAt[0] + dx * r, beamAt[1] + dy * r, beamAt[2], rgb(255, 246, 210), F.ROUND, K.GLASS); });
    }
    // washing on the balconies
    for (const Ln of LINES) for (let k = 0; k < 4; k++) {
      const a = lerp(Ln.a0 + .08, Ln.a1 - .08, k / 3);
      project(a, Ln.y, Ln.z);
      const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .03, c = ramp([[246, 246, 240], [60, 98, 170], [214, 64, 60], [240, 200, 70], [236, 150, 170]][(Ln.seed + k) % 5]);
      const sw = Math.round(Math.sin(t * 3 + k + Ln.seed) * clamp(WX.V.wind / 6, .3, 1.5));
      for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) dot(ix + q + (r === 2 ? sw : 0), iy + 1 + r, d, c[r === 0 ? 4 : 3]);
    }
  }

  // after dark El Capitolio is floodlit warm white: its own stone colour, lifted and warmed (lamp pools cannot reach the dome)
  let flood = null;
  function overlay(t, out) {
    const V = WX.V, tg = tagOf('capitolio');
    if (!flood) {
      const ids = [], ws = [];
      for (let i = 0; i < PX.W * PX.H; i++) if (RENDER.bTag[i] === tg) { ids.push(i); ws.push(clamp(1.08 - PX.wz[i] / 30, .72, 1) * (PX.face[i] === F.UP && PX.wz[i] < 6 ? .45 : 1)); }
      flood = { ids: Int32Array.from(ids), ws: Float32Array.from(ws) };
    }
    if (V.lamps < .05) return;
    const { ids, ws } = flood, lev = RENDER.lampEmit;
    for (let n = 0; n < ids.length; n++) {
      const i = ids[n];
      if (PX.tag[i] !== tg) continue;
      const e = PX.emit[i];
      if (e && lev[e] > .5) continue;
      const b = RENDER.bPix[i], o = out[i], k = V.lamps * .8 * ws[n];
      const r = Math.min(255, (b & 255) * 1.08 + 22), g = Math.min(255, (b >> 8 & 255) * 1.0 + 12), bl = (b >> 16 & 255) * .74;
      out[i] = rgb(lerp(o & 255, r, k), lerp(o >> 8 & 255, g, k), lerp(o >> 16 & 255, bl, k));
    }
  }

  CITIES.register({
    landmarks: LMK,
    alt: '哈瓦那',
    blurb: 'Waves break on the coral rock under the Malecón and throw spray over the parapet onto the drive, where pink, turquoise and red 1950s cars cruise past colonnaded houses with shuttered windows and peeling pastel paint. The dome of El Capitolio rises behind the roofs; El Morro and its lighthouse hold the harbour mouth.',
    id: 'havana', name: 'Havana', native: 'La Habana', country: 'Cuba', lat: 23.1136, lon: -82.3666,
    note: 'Malecón · Classic Cars · El Capitolio',
    birds: 'white', skyTint: [80, 170, 224], hazeColor: [236, 222, 200], haze: .12,
    camera: { S: 9.5, cx: .6, cy: -1.8, lift: -20, near: 13, far: -14 },
    layout: { phoneTop: 36, webLeft: 62, webTop: 3 },
    signature: { code: 1, temp: 27, feels: 30, hum: 74, clouds: 25, wind: 8, dir: 20, m: 15 * 60 + 10, rise: 7 * 60 + 5, set: 17 * 60 + 50, note: 'Waves over the Malecón', season: 'winter' },
    build, life, overlay,
    react(id) {
      if (id === 'malecon') wantBig = true;
      if (id === 'cars') wantHorn = true;
    },
  });
})();
