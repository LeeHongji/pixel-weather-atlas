'use strict';
/* Istanbul — the old city where the Golden Horn opens into the Bosphorus, at a winter dusk.
   Hagia Sophia stands at the back on its true section: the low dome on its ring of forty windows, the
   two great semi-domes along the axis, each carried down by two exedrae and (in the east) the apse, the
   tympanum walls between massive buttresses, ochre-pink plaster and lead-grey domes; four Ottoman
   minarets, none like the next (Mehmed II's red-brick one, Bayezid II's slender white one, Sinan's two
   twins with two balconies). In front: a square with a fountain and a red simit cart, a tea garden, a
   row of painted wooden houses with cumba bays and red tile roofs, the quay with its ferry landing.
   Across the water the Galata Bridge with its line of anglers and its lower deck of lit restaurants,
   Karaköy and the stone Galata Tower with its conical cap on the hill. On the water a white vapur with a
   cream-and-black funnel comes in and backs out again, fishing boats, gulls everywhere.
   World: x runs east (toward the Bosphorus), y runs south; the camera looks north-west. */
(function () {
  const LMK = [
    { id: 'hagiasophia', name: 'Hagia Sophia', local: 'Ayasofya', stat: '537 · dome 55.6 m high', text: 'Built for Justinian in under six years; its dome seems to float on a ring of forty windows.' },
    { id: 'galata', name: 'Galata Tower', local: 'Galata Kulesi', stat: 'Genoese · 1348', text: 'Built by the Genoese of Galata; a legend says Hezârfen Ahmed Çelebi flew from it across the Bosphorus.' },
    { id: 'bridge', name: 'Galata Bridge', local: 'Galata Köprüsü', stat: 'opened 1994', text: 'Anglers line its upper rail all year round, and a lower deck of fish restaurants runs beneath them.' },
    { id: 'ferry', name: 'Vapur', local: 'Şehir Hatları ferry', stat: 'Europe ⇄ Asia', text: 'Ferries have carried Istanbul across the water between two continents since the 1850s; tea comes round on board.' },
    { id: 'houses', name: 'Wooden houses', local: 'Ahşap evler', stat: 'with cumba bays', text: 'The cumba, a closed bay window jutting over the lane, let a family watch the street unseen.' },
    { id: 'simit', name: 'Simit cart', local: 'Simitçi', stat: 'sesame bread rings', text: 'Dough rings dipped in grape molasses and crusted with sesame, sold from red glass-sided carts.' },
    { id: 'cay', name: 'Tea garden', local: 'Çay bahçesi', stat: 'tulip glasses', text: 'Tea is drunk all day from small tulip-shaped glasses, brought round on swinging trays.' },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);

  const { F, K, ramp, rgb, level, hash, noise, clamp, lerp, tone, plot, plotL, wall, slab, box, quad, tri, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit, withKind, project, P } = PX;
  const { windowAt, windows, door, balcony, awning, gable, hip, paint, lamp, light, tree, cypress, bush, person, palette, path, screenDir, contact, dot } = KIT;
  const TAU = Math.PI * 2, VIEW = [PX.R2 * PX.KZ, PX.R2 * PX.KZ, .5];
  const fr = v => ((v % 1) + 1) % 1;      // fractional part that also works for negative v
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- materials ---------- */
  const PLAST = [218, 150, 118], PLAST2 = [230, 174, 136], TRIM = [238, 218, 190], LEAD = [134, 144, 160];
  const MSTONE = [236, 228, 212], MBRICK = [176, 84, 62], GOLD = [238, 192, 78], GLASSD = [44, 40, 58];
  const SETT = [168, 160, 152], MARBLE = [214, 206, 192], ASPH = [92, 92, 100], QUAYC = [200, 190, 170];
  const SEA = [[28, 66, 94], [38, 86, 112], [54, 110, 130], [84, 142, 154]];
  const GALSTONE = [178, 166, 148], TILE = [184, 82, 58];
  const rP = ramp(PLAST), rP2 = ramp(PLAST2), rT = ramp(TRIM), rGl = ramp(GLASSD), rLead = ramp(LEAD), rGold = ramp(GOLD);

  /* ---------- helpers ---------- */
  // a surface of revolution painted point by point: fn(a, z, r) -> [ramp, levelOffset, emit?, bump?] or null;
  // o.a0..o.a1 limits the arc (world angle), so half-domes are the same call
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
          const rr = r + (v[3] || 0);
          PX.curEmit = v[2] || was;
          plotL(x + ca * rr, y + sa * rr, z, v[0], level(nx, ny, nzz) + v[1], nzz > .6 ? F.UP : F.ROUND, kk);
        }
      }
    }
    PX.curEmit = was;
  }
  // a wall painted from a function: fn(a, z) -> [ramp, levelOffset, emit?] or null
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
  // an n-sided prism or frustum; fn(u across the face 0..1, z, face index, face width) -> [ramp, off] or null
  function prism(x, y, n, r0, r1, z0, z1, fn, o = {}) {
    const s = PX.step() * .85, rot = o.rot ?? Math.PI / n, apo = Math.cos(Math.PI / n), was = PX.curEmit;
    for (let i = 0; i < n; i++) {
      const a0 = rot + i * TAU / n, a1 = a0 + TAU / n, am = (a0 + a1) / 2;
      if (o.only && !o.only(am)) continue;
      const slope = (r0 - r1) * apo / (z1 - z0), nl = Math.hypot(1, slope), nx = Math.cos(am) / nl, ny = Math.sin(am) / nl, nz = slope / nl;
      if (nx * VIEW[0] + ny * VIEW[1] + nz * VIEW[2] < -.05) continue;
      const Lv = level(nx, ny, nz), f = nz > .6 ? F.UP : ny > Math.abs(nx) ? F.LEFT : nx > .3 ? F.RIGHT : F.ROUND;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const nv = Math.max(1, Math.ceil(Math.hypot(z1 - z0, r0 - r1) / s));
      for (let q = 0; q <= nv; q++) {
        const v = q / nv, z = z0 + (z1 - z0) * v, r = lerp(r0, r1, v), w = 2 * r * Math.sin(Math.PI / n), nu = Math.max(1, Math.ceil(w / s));
        for (let p = 0; p <= nu; p++) {
          const u = p / nu, c = fn(u, z, i, w);
          if (!c) continue;
          PX.curEmit = c[2] || was;
          plotL(x + lerp(c0, c1, u) * r, y + lerp(s0, s1, u) * r, z, c[0], Lv + c[1], f, o.k ?? K.SOLID);
        }
      }
    }
    PX.curEmit = was;
  }
  // a static cluster of leaves that sways with the wind
  function cluster(fn, x, y, z, k) { PX.capture = []; fn(); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null; }

  /* ---------- the land and the water ---------- */
  const RX = 13.5, RY = 13.0, WL = -.55, XQ = 3.4, XG = 9.0, YG = -3.6;
  // (the far left and right corners are trimmed so the whole island fits the phone poster's width)
  const ISL = (x, y) => Math.abs(x - y) < 22.2 + (noise(x * .7, y * .9) - .5) * .3 && (Math.abs(x) / RX) ** 5 + (Math.abs(y) / RY) ** 5 <= 1 - (noise(x * .7 + 2, y * .7) - .5) * .05;
  const galata = (x, y) => x >= XG && y <= YG;
  const isLand = (x, y) => x < XQ || galata(x, y);
  const gH = (x, y) => (galata(x, y) ? .8 * sm(-4.3, -7.4, y) * sm(9.5, 10.8, x) : 0);
  const FOUNT = [-.4, 5.4];
  const BY0 = -6.9, BY1 = -5.3, DECK = .42;   // the Galata Bridge: its y span and the height of its road

  function groundPaint(x, y, z, nx, ny, nz, ix, iy) {
    const Lv = level(nx, ny, nz);
    if (galata(x, y)) { // Karaköy: rounded cobbles climbing to the tower
      PX.TK.k = K.ROAD;
      if (y > YG - .3 || x < XG + .3) return tone(ramp(QUAYC), Lv - .2 + hash(ix, iy) * .5, ix, iy, .4);
      const cx = x / .34 + (Math.floor(y / .3) & 1) * .5, cy = y / .3;
      return tone(ramp([150, 140, 134]), Lv - .5 + (fr(cx) < .18 || fr(cy) < .2 ? -.7 : (hash(Math.floor(cx), Math.floor(cy)) - .5) * .8), ix, iy);
    }
    if (x > XQ - .32) return tone(ramp(QUAYC), Lv - .25 + hash(ix, iy) * .5, ix, iy, .4);     // the quay's white kerb
    if (x > 1.55) { // the quay road and the tram's double track
      PX.TK.k = K.ROAD;
      for (const rx of [2.05, 2.3, 2.62, 2.87]) if (Math.abs(x - rx) < .035) return rgb(150, 150, 156);
      return tone(ramp(ASPH), Lv - .3 + (hash(ix * 3, iy) - .5) * .5, ix, iy);
    }
    if (y < 1.2) { // the paved precinct round the building
      PX.TK.k = K.ROAD;
      const a = x / 1.1, b = y / 1.1;
      return tone(ramp(MARBLE), Lv - .4 + (fr(a) < .05 || fr(b) < .05 ? -.6 : (hash(Math.floor(a), Math.floor(b)) - .5) * .4), ix, iy, .4);
    }
    if (x < -3.3 && y < 8.1) { // the garden of the tombs: lawns cut by gravel paths
      if (Math.abs(y - 4.6) < .32 || Math.abs(x + 7.4) < .3) return tone(ramp([206, 190, 164]), Lv - .3 + hash(ix, iy) * .6, ix, iy, .4);
      PX.TK.k = K.GRASS;
      return tone(ramp([96, 128, 72]), Lv - 1.1 + noise(x * .9, y * .9) * 1.1 + (hash(ix, iy) - .5) * .5, ix, iy);
    }
    PX.TK.k = K.ROAD;
    if (y > 10.5 && x < -2.4) { // the lane in front of the houses: Arnavut kaldırımı, rounded cobbles
      const row = Math.floor(y / .26), cx = x / .3 + hash(row, 4) * .9;
      return tone(ramp([140, 134, 132]), Lv - .5 + (fr(cx) < .2 || fr(y / .26) < .22 ? -.8 : (hash(Math.floor(cx), row) - .5) * .9), ix, iy);
    }
    // the square: big pale slabs, a ring of dark stone round the fountain, rays out from it
    const dx = x - FOUNT[0], dy = y - FOUNT[1], d = Math.hypot(dx, dy);
    if (Math.abs(d - 2.15) < .12 || Math.abs(d - 3.6) < .1) return tone(ramp([120, 112, 112]), Lv - .3, ix, iy, .4);
    if (d < 3.6) { const ang = Math.atan2(dy, dx) / TAU * 24; if (fr(ang) < .08 && d > 2.2) return tone(ramp([196, 186, 170]), Lv - .2, ix, iy, .4); }
    const a = x / .9, b = y / .6 + (Math.floor(x / .9) & 1) * .5;
    return tone(ramp(SETT), Lv - .35 + (fr(a) < .07 || fr(b) < .1 ? -.7 : (hash(Math.floor(a), Math.floor(b)) - .5) * .7), ix, iy);
  }
  function ground() {
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: (x, y) => ISL(x, y) && isLand(x, y), h: gH,
      skirt: {
        bottom: -2.7, fray: true,
        band(zz, z, x, y) {
          if (ISL(x + .5, y) && ISL(x, y + .5)) return zz > WL + .12 ? QUAYC : zz > WL - .3 ? [74, 92, 76] : [60, 64, 70];  // a quay wall
          if (z - zz < .22) return [118, 104, 86];
          const k = Math.floor(zz * 2.4 + noise(x * .4 + y * .4, zz) * .8);
          return [[150, 116, 88], [132, 100, 78], [160, 126, 96], [120, 92, 74]][((k % 4) + 4) % 4];
        },
      },
      paint: groundPaint,
    });
    terrain({
      x0: XQ - .2, x1: 14, y0: -14, y1: 14, inside: (x, y) => ISL(x, y) && !isLand(x, y), h: () => WL, k: K.WATER,
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const shore = Math.min(x - XQ, y > YG ? 9 : XG - x, x > XG ? y - YG : 9);
        const v = .3 + clamp(shore / 3, 0, 1) * .3 + (noise(x * .4, y * 1.1) - .5) * .4;
        return rgb(...SEA[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
    // the water's cut face where it meets the island's edge
    const s = PX.step(), rB = z => ramp(z > WL - .75 ? [44, 90, 110] : z > WL - 1.1 ? [64, 72, 70] : [140, 108, 82]);
    for (let x = XQ; x <= 14; x += s) for (let y = YG - 1; y <= 14; y += s) {
      if (!ISL(x, y) || isLand(x, y)) continue;
      const right = !ISL(x + s * 2, y);
      if (!right && ISL(x, y + s * 2)) continue;
      for (let zz = WL - s; zz >= -2.7; zz -= s) {
        const depth = (WL - zz) / 2.2;
        plotL(x, y, zz, rB(zz), (right ? 1.3 : 2.3) - depth * .8 + (noise(x + y, zz * 3) - .5) * .6 + (zz > WL - .25 ? .5 : 0), right ? F.RIGHT : F.LEFT, K.SOLID);
        if (zz < -1.6 && hash(x * 97 | 0, zz * 91 | 0) < .2 + (-1.6 - zz) * .5) break;
      }
    }
  }

  /* ---------- Hagia Sophia (drawn in metres about the dome's centre: X east, Y south) ---------- */
  const U = 6.2, HX = -4.6, HY = -5.3;
  const wx = X => HX + X / U, wy = Y => HY + Y / U, mz = Z => Z / U;
  const lX = a => (a - HX) * U, lY = a => (a - HY) * U;
  let hsGlow = 0, hsWin = 0;
  const leadTex = (a, z) => (fr(a / .32) < .14 ? -.45 : 0) + (noise(a * 2, z * 2) - .5) * .3;
  // a round-headed window in facade coordinates (metres): 1 glass, 0 outside
  const arch = (X, Z, xc, z0, w, z1) => { const h = w / 2, d = X - xc; if (Math.abs(d) > h || Z < z0 || Z > z1) return 0; return Z > z1 - h && Math.hypot(d, Z - (z1 - h)) > h ? 0 : 1; };
  function hsBox(X0, Y0, Z0, X1, Y1, Z1, c, o) { box(wx(X0), wy(Y0), mz(Z0), wx(X1), wy(Y1), mz(Z1), c, o); }
  function leadRoof(X0, Y0, X1, Y1, Z, rise) { hip(wx(X0), wy(Y0), wx(X1), wy(Y1), mz(Z), mz(rise), LEAD, { over: .08, tex: leadTex }); }

  // the outer walls of the aisles: pilaster strips, ground-floor and gallery windows
  function aisleFace(axis, at, A0, A1, Ztop, bay) {
    const a0 = axis === 'y' ? wx(A0) : wy(A0), a1 = axis === 'y' ? wx(A1) : wy(A1);
    facade(axis, at, a0, a1, 0, mz(Ztop), (a, z) => {
      const A = axis === 'y' ? lX(a) : lY(a), Z = z * U, u = fr((A - A0) / bay), Ab = (u - .5) * bay;
      if (Z > Ztop - 1.2) return [rT, .25];                                  // cornice
      if (u < .08 || u > .92) return [rP2, .35];                             // pilasters
      if (Z < 1.4) return [rT, -.2];                                         // plinth
      if (Math.abs(Z - 10.6) < .5) return [rT, .2];                          // string course
      if (arch(Ab, Z, -1.3, 3.2, 1.5, 7.6) || arch(Ab, Z, 1.3, 3.2, 1.5, 7.6)) return [rGl, -.3, hsWin];
      if (arch(Ab, Z, -1.6, 12.4, 1.6, 18.6) || arch(Ab, Z, 0, 12.4, 1.6, 18.6) || arch(Ab, Z, 1.6, 12.4, 1.6, 18.6)) return [rGl, -.2, hsWin];
      return [rP, PX.TEX.plaster(a * 3, z * 3) * .6];
    });
  }
  // a great buttress: flat-topped near the core, its top sloping down outward; s = +1 south, -1 north
  function buttress(X0, X1, s) {
    const Yin = 16.5 * s, Ymid = 25 * s, Yout = 37 * s, Zt = 34, Zo = 23;
    const x0 = wx(X0), x1 = wx(X1), yi = wy(Yin), ym = wy(Ymid), yo = wy(Yout);
    const ya = Math.min(yi, yo), yb = Math.max(yi, yo);
    const topAt = y => { const Y = Math.abs(lY(y)); return Y < 25 ? mz(Zt) : mz(lerp(Zt, Zo, (Y - 25) / 12)); };
    facade('x', x1, ya, yb, 0, mz(Zt), (a, z) => {
      if (z > topAt(a)) return null;
      const Z = z * U;
      if (Math.abs(Z - 12) < .5 || topAt(a) - z < .1) return [rT, .2];
      return [rP2, PX.TEX.plaster(a * 3, z * 3) * .6 - .1];
    });
    if (s > 0) facade('y', yo, x0, x1, 0, mz(Zo), (a, z) => {
      const X = lX(a) - (X0 + X1) / 2, Z = z * U;
      if (Math.abs(Z - 12) < .5 || Z > Zo - .7) return [rT, .2];
      if (arch(X, Z, 0, 14.5, 1.6, 19.5)) return [rGl, -.3, hsWin];
      return [rP2, PX.TEX.plaster(a * 3, z * 3) * .6];
    });
    slab(x0, Math.min(yi, ym), x1, Math.max(yi, ym), mz(Zt), PLAST2, { tex: () => 0 });
    quad([x0, ym, mz(Zt)], [x1 - x0, 0, 0], [0, yo - ym, mz(Zo - Zt)], PLAST2, { tex: (u, v) => (fr(v / .3) < .12 ? -.4 : 0) });
  }
  // the dome-base block: on its south face the great arch, its tympanum pierced by two rows of windows
  function core() {
    hsBox(-16.5, -16.5, 21, 16.5, 16.5, 40, PLAST, { noTop: true });
    facade('y', wy(16.5), wx(-16.5), wx(16.5), mz(21), mz(40), (a, z) => {
      const X = lX(a), Z = z * U, R = Z > 24.5 ? Math.hypot(X, Z - 24.5) : Math.abs(X);
      if (Z > 38.8) return [rT, .25];
      if (R > 17.4) return [rP2, PX.TEX.plaster(a * 3, z * 3) * .5];
      if (R > 15.5) return [rT, .3 - (R - 15.5) * .12];
      if (Z < 23) return [rP, -.5];
      for (let k = -3; k <= 3; k++) if (arch(X, Z, k * 4, 25.4, 2.3, 31)) return [rGl, -.3, hsWin];
      for (let k = -2; k <= 2; k++) if (arch(X, Z, k * 4, 32.6, 2.1, 37.2)) return [rGl, -.25, hsWin];
      return [rP, -.35 + PX.TEX.plaster(a * 3, z * 3) * .5];
    }, .03);
  }
  // the main dome: cornice, the ring of forty windows between buttresses, the shallow lead cap and its finial
  function mainDome() {
    const cx = wx(0), cy = wy(0), n = 40;
    lathe(cx, cy, [[mz(39.3), m(17.2)], [mz(40.5), m(17.2)], [mz(40.5), m(16.4)]], () => [rT, .2]);
    lathe(cx, cy, [[mz(40.5), m(15.9)], [mz(45.4), m(15.9)]], (a, z) => {
      const f = fr(a / TAU * n), Z = z * U;
      if (f > .18 && f < .82 && Z > 40.9 && (Z < 44 || Math.hypot((f - .5) * 1.6, (Z - 44) / 1.2) < .55)) return [rGl, -.1 + (f < .5 ? .3 : 0), hsGlow];
      return [f < .18 ? rT : rP2, (f < .18 ? .2 : .1), 0, m(.25)];
    });
    // a spherical cap: shallow, its foot leaning in over the windows rather than standing up like a drum
    const prof = [], R0 = 16.0, Hd = 10.2, Rs = (R0 * R0 + Hd * Hd) / (2 * Hd), zc = 45.4 + Hd - Rs, ph0 = Math.asin(R0 / Rs);
    for (let i = 0; i <= 14; i++) { const ph = ph0 * (1 - i / 14); prof.push([mz(zc + Rs * Math.cos(ph)), m(Rs * Math.sin(ph))]); }
    lathe(cx, cy, prof, (a, z) => [rLead, (fr(a / TAU * n) < .1 ? -.45 : 0) + (fr(z * U / 1.3) < .12 ? -.3 : 0) + (noise(a * 9, z * 4) - .5) * .25], { k: K.ROOF });
    alem(cx, cy, mz(55.6), .9);
  }
  // a gilded finial: a pole, two balls and a crescent
  function alem(x, y, z, sc) {
    line([x, y, z], [x, y, z + .55 * sc], rGold[2]);
    sphere(x, y, z + .14 * sc, .07 * sc, GOLD, 'solid');
    sphere(x, y, z + .3 * sc, .055 * sc, GOLD, 'solid');
    for (let k = 0; k <= 6; k++) { const t = -.9 + k * .3; plot(x + Math.sin(t) * .1 * sc * PX.R2, y - Math.sin(t) * .1 * sc * PX.R2, z + .52 * sc + Math.cos(t) * .1 * sc, rGold[3]); }
  }
  // a half-dome: base ring (with windows) and lead cap, facing direction th
  function halfDome(X, Y, th, R, Zb, Zw, Zc, nWin) {
    const cx = wx(X), cy = wy(Y), a0 = th - Math.PI / 2, a1 = th + Math.PI / 2;
    lathe(cx, cy, [[mz(Zb), m(R)], [mz(Zw), m(R)]], (a, z) => {
      const u = (a - a0) / Math.PI * nWin, f = fr(u), Z = z * U;
      if (u > .2 && u < nWin - .2 && f > .3 && f < .7 && Z > Zb + .6 && Z < Zw - .5) return [rGl, -.2, hsWin];
      return [rP2, f < .3 ? .15 : -.1];
    }, { a0, a1 });
    lathe(cx, cy, [[mz(Zw), m(R + .5)], [mz(Zw + .5), m(R + .5)]], () => [rT, .2], { a0, a1 });
    const prof = [];
    for (let i = 0; i <= 9; i++) { const t = i / 9; prof.push([mz(Zw + .5 + (Zc - Zw - .5) * Math.sin(t * Math.PI / 2)), m(R * Math.cos(t * Math.PI / 2))]); }
    lathe(cx, cy, prof, (a, z) => [rLead, (fr((a - a0) / Math.PI * nWin * 2) < .12 ? -.45 : 0) + (noise(a * 9, z * 4) - .5) * .25], { a0, a1, k: K.ROOF });
  }
  const m = v => v / U;
  function hagiaSophia() {
    hsGlow = emitter([255, 206, 130], 'lamp');
    hsWin = emitter([255, 196, 120], 'lamp');
    // narthexes at the west end
    hsBox(-41, -30, 0, -37, 30, 12, PLAST);
    leadRoof(-41, -30, -37, 30, 12, 2);
    hsBox(-37, -31.5, 0, -31, 31.5, 19, PLAST);
    leadRoof(-37, -31.5, -31, 31.5, 19, 2.2);
    aisleFace('y', wy(31.5), -37, -31, 19, 3);
    // the aisles with their galleries, north and south
    hsBox(-31, 16, 0, 24, 31.5, 21, PLAST, { noTop: true });
    aisleFace('y', wy(31.5), -31, 24, 21, 6.875);
    leadRoof(-31, 16, 24, 31.5, 21, 2.4);
    hsBox(-31, -31.5, 0, 24, -16, 21, PLAST, { noTop: true });
    leadRoof(-31, -31.5, 24, -16, 21, 2.4);
    // the arms under the semi-domes
    hsBox(-31, -16, 0, 31, 16, 23, PLAST, { noTop: true });
    slab(wx(-31), wy(-16), wx(31), wy(16), mz(23), LEAD, { tex: (a, b) => leadTex(a, b) - .2 });
    // Ottoman buttresses on the east corners, their tops sloping off toward the apse
    for (const s of [1, -1]) {
      const y0 = s > 0 ? 16 : -31.5, y1 = s > 0 ? 31.5 : -16;
      facade('x', wx(32), wy(y0), wy(y1), 0, mz(12), (a, z) => [rP2, PX.TEX.plaster(a * 3, z * 3) * .5]);
      if (s > 0) facade('y', wy(31.5), wx(24), wx(32), 0, mz(21), (a, z) => (z * U > 21 - (lX(a) - 24) / 8 * 9 ? null : [rP2, PX.TEX.plaster(a * 3, z * 3) * .5]));
      quad([wx(24), wy(y0), mz(21)], [0, wy(y1) - wy(y0), 0], [wx(32) - wx(24), 0, mz(-9)], PLAST2, { tex: (u, v) => (fr(v / .3) < .12 ? -.4 : 0) });
    }
    // the apse: a half-octagon with two tiers of windows under its own half-dome
    prism(wx(30), wy(0), 8, m(7.6), m(7.6), 0, mz(17), (u, z, i, w) => {
      const Z = z * U, A = (u - .5) * w * U;
      if (Z > 16 || Z < 1.2 || u < .06 || u > .94) return [rT, .15];
      if (arch(A, Z, 0, 3.5, 1.7, 8.6) || arch(A, Z, 0, 10.5, 1.9, 15.3)) return [rGl, -.25, hsWin];
      return [rP, PX.TEX.plaster(u * 9, z * 3) * .5];
    }, { rot: -Math.PI / 8, only: am => Math.cos(am) > .3 });
    halfDome(30, 0, 0, 7.4, 17, 19.2, 25.5, 3);
    // the four exedrae, then the two great semi-domes
    for (const [X, Y, th] of [[22.2, 11.6, Math.PI / 3], [22.2, -11.6, -Math.PI / 3], [-22.2, 11.6, Math.PI * 2 / 3], [-22.2, -11.6, -Math.PI * 2 / 3]]) halfDome(X, Y, th, 8.2, 20.5, 23, 29.2, 3);
    halfDome(15.5, 0, 0, 16.2, 26, 30, 40.8, 5);
    halfDome(-15.5, 0, Math.PI, 16.2, 26, 30, 40.8, 5);
    core();
    for (const s of [1, -1]) { buttress(11.5, 19.5, s); buttress(-19.5, -11.5, s); }
    mainDome();
    // the minarets: Sinan's twin pair at the west, Bayezid II's slender one at the north-east, Mehmed II's brick one
    minaret(wx(-39.5), wy(35.5), { r: .42, plinth: .5, zb: 1.2, balc: [6.2, 7.8], cap: 8.6, top: 10.5, mat: MSTONE });
    minaret(wx(-39.5), wy(-35.5), { r: .42, plinth: .5, zb: 1.2, balc: [6.2, 7.8], cap: 8.6, top: 10.5, mat: MSTONE });
    minaret(wx(31), wy(-34), { r: .3, plinth: .4, zb: .9, balc: [7.2], cap: 7.9, top: 9.5, mat: MSTONE, flutes: true });
    minaret(wx(35.5), wy(30), { r: .38, plinth: .47, zb: 1.4, balc: [6.7], cap: 7.3, top: 8.8, mat: MBRICK, brick: true });
    // floodlights: the walls glow gold after dark
    for (const [X, Y, Z, r] of [[0, 44, 14, 6.5], [-24, 40, 12, 5], [24, 40, 12, 5], [40, 0, 12, 5.5], [0, 0, 70, 7]]) light(wx(X), wy(Y), mz(Z), r, [255, 196, 120], .8);
  }
  // an Ottoman minaret: square plinth, a tapering transition, the polygonal shaft, corbelled balconies with
  // pierced parapets, the upper drum, and a tall conical lead cap with a gilded finial
  function minaret(x, y, o) {
    const r = o.r, rm = ramp(o.mat), rS = ramp(MSTONE), b = o.plinth;
    box(x - b, y - b, 0, x + b, y + b, o.zb, o.brick ? MSTONE : o.mat, { tex: 'ashlar' });
    prism(x, y, 8, b * 1.3, r * 1.08, o.zb, o.zb + .55, (u) => [rS, u < .08 || u > .92 ? .3 : 0]);
    let z = o.zb + .55;
    const glow = emitter([255, 214, 150], 'lamp');
    const shaft = (z0, z1, rr) => lathe(x, y, [[z0, rr], [z1, rr * .97]], (a, zz) => {
      const f = fr(a / TAU * 16);
      if (o.brick) return fr((zz - z0) / 1.1) < .07 ? [rS, .2] : [rm, PX.TEX.brick(a * rr * 3, zz * 1.4) * .6];
      return [rm, o.flutes ? (f < .25 ? -.45 : f > .75 ? .2 : 0) : (f < .1 ? -.25 : 0)];
    });
    for (const zb of o.balc) {
      shaft(z, zb - .3, r);
      // muqarnas corbels: a flaring ring in bands of light and shade
      lathe(x, y, [[zb - .3, r * .97], [zb - .12, r * 1.35], [zb, r * 1.75]], (a, zz) => [rS, fr((zz - zb) / .09) < .45 ? -.5 : .15]);
      lathe(x, y, [[zb, r * 1.75], [zb + .02, r * 1.8]], () => [rS, .3]);
      // the pierced parapet; its lamps light up after dark
      lathe(x, y, [[zb, r * 1.72], [zb + .24, r * 1.72]], (a, zz) => (fr(a / TAU * 20) < .4 && zz > zb + .06 && zz < zb + .19 ? [rGl, 0, glow] : [rS, .2]));
      z = zb + .02;
    }
    // the drum above the last balcony, its cap and finial
    lathe(x, y, [[z, r * .88], [o.cap, r * .85]], (a) => [rm, fr(a / TAU * 16) < .12 ? -.3 : 0]);
    lathe(x, y, [[o.cap, r * .98], [o.cap + .08, r * .98]], () => [rS, .2]);
    lathe(x, y, [[o.cap + .08, r * .95], [o.top, 0]], (a, zz) => [rLead, (fr(a / TAU * 10) < .15 ? -.4 : 0) + (zz > o.top - .4 ? .2 : 0)], { k: K.ROOF });
    alem(x, y, o.top - .05, .75);
  }

  /* ---------- around the building ---------- */
  // an octagonal tomb with a lead dome
  function turbe(x, y, r, h) {
    prism(x, y, 8, r, r, 0, h, (u, z) => {
      if (z > h - .14 || u < .07 || u > .93) return [rT, .2];
      if (Math.abs(u - .5) < .17 && z > h * .35 && z < h * .78) return [rGl, -.3, hsWin];
      return [ramp(MSTONE), PX.TEX.ashlar(u * 3, z) * .6];
    });
    prism(x, y, 8, r * 1.08, r * 1.08, h, h + .1, () => [rT, .3]);
    lathe(x, y, [[h + .1, r * .92], [h + .35, r * .86], [h + .6, r * .62], [h + .76, r * .3], [h + .82, 0]], (a) => [rLead, fr(a / TAU * 16) < .12 ? -.4 : 0], { k: K.ROOF });
    alem(x, y, h + .8, .5);
  }
  // the ablution fountain: an octagon of grilles under a broad overhanging roof
  function sadirvan(x, y) {
    prism(x, y, 8, .62, .62, 0, .62, (u, z) => (z < .14 || z > .54 || fr(u * 3) < .18 ? [ramp(MARBLE), .2] : [rGl, -.2]));
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; capsule([x + Math.cos(a) * .95, y + Math.sin(a) * .95, 0], [x + Math.cos(a) * .95, y + Math.sin(a) * .95, 1.05], .05, .05, MARBLE); }
    lathe(x, y, [[1.05, 1.25], [1.18, 1.2], [1.45, .7], [1.55, .3], [1.62, 0]], (a) => [rLead, fr(a / TAU * 24) < .12 ? -.4 : 0], { k: K.ROOF });
    alem(x, y, 1.6, .45);
  }

  /* ---------- the wooden houses ---------- */
  // a three-storey Ottoman house: stone ground floor, timber upper floors in clapboard, a cumba bay on the
  // front carried on brackets, sash windows with white frames, a red tile hip roof with wide eaves
  function woodHouse(x0, x1, y0, y1, h, col, o = {}) {
    const rW = ramp(col), rF = ramp([244, 240, 230]), rStone = ramp([196, 184, 166]), zg = 1.0;
    const clap = (a, z) => (fr(z / .16) < .2 ? -.55 : .05) + (hash(a * 4 | 0, z * 6 | 0) > .96 ? -.3 : 0);
    const win = (a, z, ac, z0, w, hh) => Math.abs(a - ac) < w / 2 && z > z0 && z < z0 + hh;
    const frame = (a, z, ac, z0, w, hh) => win(a, z, ac, z0, w + .12, hh + .1) && !win(a, z, ac, z0 + .05, w - .02, hh - .08);
    const em = emitter([255, 198, 124], 'window', { p: .7 }), em2 = emitter([255, 210, 140], 'window', { p: .6 });
    // ground floor in stone, with a door and a shop window
    box(x0, y0, 0, x1, y1, zg, [196, 184, 166], { tex: 'ashlar', noTop: true });
    const xm = (x0 + x1) / 2, bw = Math.min(1.5, (x1 - x0) * .6), bx0 = xm - bw / 2 + (o.shift || 0), bx1 = xm + bw / 2 + (o.shift || 0), dep = .55;
    facade('y', y1, x0 + .1, x1 - .1, .08, zg - .1, (a, z) => {
      if (Math.abs(a - (x0 + .45)) < .2 && z < .82) return [ramp([96, 62, 46]), (Math.abs(a - (x0 + .45)) < .02 ? -.6 : 0) + (fr(z * 4) < .15 ? -.3 : 0)];
      if (win(a, z, x1 - .6, .25, .55, .55)) return [rGl, 0, em2, K.GLASS];
      return null;
    }, .02);
    // upper floors in painted clapboard
    box(x0, y0, zg, x1, y1, h, col, { tex: clap, noTop: true });
    const rows = h - zg > 2.2 ? [zg + .3, zg + 1.45] : h - zg > 1.6 ? [zg + .22, zg + 1.0] : [zg + .25];
    facade('y', y1, x0 + .05, x1 - .05, zg, h - .05, (a, z) => {
      if (a > bx0 - .05 && a < bx1 + .05) return null;
      for (const z0 of rows) for (const ac of [x0 + .32, x1 - .32]) {
        if (Math.abs(ac - xm) < bw / 2 + .3) continue;
        if (win(a, z, ac, z0, .26, .62)) return [rGl, (z > z0 + .42 ? .4 : 0), em, K.GLASS];
        if (frame(a, z, ac, z0, .26, .62)) return [rF, .3];
      }
      return null;
    }, .02);
    facade('x', x1, y0 + .05, y1 - .05, zg, h - .05, (a, z) => {
      for (const z0 of rows) for (let k = 0; k < 2; k++) {
        const ac = lerp(y0, y1, (k + .5) / 2);
        if (win(a, z, ac, z0, .24, .5)) return [rGl, 0, em2, K.GLASS];
        if (frame(a, z, ac, z0, .24, .5)) return [rF, .1];
      }
      return null;
    }, .02);
    // the cumba: a closed bay jutting over the lane, three windows on its front and one on its side
    const zb0 = zg + .12;
    box(bx0, y1, zb0, bx1, y1 + dep, h - .12, col, { tex: clap });
    facade('y', y1 + dep, bx0 + .04, bx1 - .04, zb0, h - .16, (a, z) => {
      for (const z0 of rows) for (let k = 0; k < 3; k++) {
        const ac = lerp(bx0, bx1, (k + .5) / 3);
        if (win(a, z, ac, z0 + .02, .28, .6)) return [rGl, (z > z0 + .42 ? .4 : 0), em, K.GLASS];
        if (frame(a, z, ac, z0 + .02, .28, .6)) return [rF, .3];
      }
      if (z < zb0 + .1) return [rF, -.1];
      return null;
    }, .02);
    facade('x', bx1, y1 + .06, y1 + dep - .06, zb0, h - .16, (a, z) => {
      for (const z0 of rows) if (win(a, z, y1 + dep / 2, z0 + .02, .2, .48)) return [rGl, 0, em, K.GLASS];
      return null;
    }, .02);
    // brackets under the bay
    for (const bx of [bx0 + .08, bx1 - .08]) line([bx, y1 + .02, zg - .28], [bx, y1 + dep - .04, zb0], rgb(70, 52, 40));
    // a hip roof with wide eaves; a chimney
    hip(x0, y0, x1, y1 + (o.roofOver || .3), h, .6, TILE, { over: .3 });
    box(x0 + .3, y0 + .3, h + .25, x0 + .55, y0 + .55, h + 1.0, [176, 104, 82], { tex: 'brick' });
    // eaves shadow line and a little name plate
    facade('y', y1, x0, x1, h - .1, h, () => [ramp(col), -1.1], .02);
  }

  // an umbrella pine: a tall bare trunk forking under a flat dark crown
  function stonePine(x, y, h, r, seed) {
    const bark = [118, 88, 68], G = [[44, 76, 56], [66, 102, 66], [104, 132, 80]];
    capsule([x, y, 0], [x + .15, y - .08, h * .8], .15, .1, bark, 'rough');
    capsule([x + .12, y - .06, h * .66], [x - .55, y + .25, h + .05], .08, .05, bark, 'rough');
    capsule([x + .12, y - .06, h * .7], [x + .7, y - .35, h], .08, .05, bark, 'rough');
    for (let n = 0; n < 110; n++) {
      const a = hash(n, seed) * TAU, d = Math.sqrt(hash(n, seed + 1)) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .9;
      const pz = h + .3 + (1 - (d / r) ** 2) * .3 + hash(n, seed + 2) * .2, tn = hash(n, seed + 3) + (pz - h - .3) * .8;
      cluster(() => sphere(px, py, pz, .24 + hash(n, seed + 4) * .12, G[tn > .95 ? 2 : tn > .45 ? 1 : 0], 'leaf'), px, py, pz, n + seed * 300);
    }
  }

  /* ---------- the square, the tea garden, the quay ---------- */
  function fountain(x, y) {
    lathe(x, y, [[0, 1.95], [.32, 1.95], [.36, 2.02], [.42, 2.02], [.42, 1.88]], (a, z) => [ramp(MARBLE), z > .34 ? .35 : PX.TEX.ashlar(a * 1.95, z) * .5]);
    PX.withKind(K.WATER, () => { for (let r = .1; r < 1.88; r += PX.step() * .7) for (let a = 0; a < TAU; a += PX.step() / r) plot(x + Math.cos(a) * r, y + Math.sin(a) * r, .3, rgb(...SEA[2 + (hash(a * 40 | 0, r * 30 | 0) > .7 ? 1 : 0)]), F.UP, K.WATER); });
    lathe(x, y, [[.3, .34], [.7, .26], [.74, .45], [.8, .42], [.8, 0]], () => [ramp(MARBLE), .1]);
  }
  function simitCart(x, y) {
    const RED = [196, 44, 40], rR = ramp(RED);
    // the cart: red box on two spoked wheels, a glass case of simit on top, a little roof
    box(x - .55, y - .3, .38, x + .55, y + .3, .82, RED, { tex: (a, z) => (fr(a / .25) < .12 ? -.4 : 0) });
    for (const wxp of [-.25, .25]) {
      const cx = x + wxp, cy = y + .33;
      for (let a = 0; a < TAU; a += .1) plot(cx + Math.cos(a) * .2, cy, .2 + Math.sin(a) * .2, rgb(44, 36, 36), F.LEFT, K.SOLID);
      line([cx - .2, cy, .2], [cx + .2, cy, .2], rgb(80, 60, 50));
      line([cx, cy, 0], [cx, cy, .4], rgb(80, 60, 50));
    }
    capsule([x + .55, y - .2, .7], [x + .95, y - .2, .55], .03, .03, [60, 40, 36]);
    capsule([x + .55, y + .2, .7], [x + .95, y + .2, .55], .03, .03, [60, 40, 36]);
    // glass case with stacks of rings inside
    facade('y', y + .26, x - .5, x + .5, .82, 1.32, (a, z) => {
      if (Math.abs(a - x) > .47 || z > 1.28) return [rR, .2];
      const ra = fr((a - x) / .2), rz = fr((z - .84) / .14);
      if (Math.hypot(ra - .5, (rz - .5) * 1.2) > .28 && Math.hypot(ra - .5, (rz - .5) * 1.2) < .5) return [ramp([196, 128, 64]), (rz > .5 ? .4 : -.2)];
      return [ramp([226, 214, 190]), .3];
    }, .0);
    facade('x', x + .5, y - .26, y + .26, .82, 1.32, (a, z) => {
      if (z > 1.28 || Math.abs(a - y) > .23) return [rR, 0];
      const ra = fr((a - y) / .2), rz = fr((z - .84) / .14);
      return Math.hypot(ra - .5, (rz - .5) * 1.2) < .5 && Math.hypot(ra - .5, (rz - .5) * 1.2) > .28 ? [ramp([196, 128, 64]), .2] : [ramp([226, 214, 190]), 0];
    }, .0);
    slab(x - .5, y - .26, x + .5, y + .26, 1.32, RED);
    capsule([x, y, 1.32], [x, y, 1.9], .025, .025, [70, 60, 60]);
    // a striped parasol
    lathe(x, y, [[1.8, .78], [2.0, .5], [2.12, 0]], (a) => [ramp(fr(a / TAU * 8) < .5 ? [232, 226, 210] : [200, 52, 48]), 0]);
    // a basket of simit on the side
    for (let k = 0; k < 4; k++) sphere(x - .3 + k * .2, y + .32, .92 + (k & 1) * .04, .07, [200, 136, 70], 'solid');
  }
  // a tea table: a little round top, two stools, tulip glasses of red tea on saucers
  function teaTable(x, y, seed) {
    capsule([x, y, 0], [x, y, .44], .03, .03, [70, 60, 56]);
    lathe(x, y, [[.44, .3], [.48, .3], [.48, 0]], (a, z) => [ramp([236, 232, 222]), z > .47 ? .2 : -.2]);
    for (let k = 0; k < 2 + (seed % 2); k++) {
      const a = hash(k, seed) * TAU, gx = x + Math.cos(a) * .14, gy = y + Math.sin(a) * .14;
      project(gx, gy, .48);
      const ix = Math.round(P.sx), iy = Math.round(P.sy);
      dot(ix, iy, P.d + .05, rgb(236, 236, 236), K.SOLID);
      dot(ix, iy - 1, P.d + .06, rgb(176, 46, 30), K.SOLID);
      dot(ix, iy - 2, P.d + .07, rgb(214, 96, 50), K.SOLID);
    }
    for (const [dx, dy, c] of [[.42, .1, [60, 94, 140]], [-.12, .42, [176, 52, 44]]]) {
      capsule([x + dx, y + dy, 0], [x + dx, y + dy, .26], .025, .025, [80, 70, 60]);
      lathe(x + dx, y + dy, [[.26, .13], [.3, .13], [.3, 0]], () => [ramp(c), 0]);
    }
  }
  // an Ottoman street lamp: a dark post with a lantern on top
  function ottoLamp(x, y, h = 2.4, z0 = 0) {
    const iron = [36, 40, 44];
    capsule([x, y, z0], [x, y, z0 + .25], .1, .07, iron);
    capsule([x, y, z0 + .25], [x, y, z0 + h], .045, .035, iron);
    const id = emitter([255, 214, 150], 'lamp');
    withEmit(id, () => withKind(K.GLASS, () => prism(x, y, 6, .13, .16, z0 + h, z0 + h + .3, () => [ramp([240, 226, 190]), .3])));
    lathe(x, y, [[z0 + h + .3, .2], [z0 + h + .45, .05], [z0 + h + .55, 0]], () => [ramp(iron), 0]);
    light(x, y, z0 + h, 2.6, [255, 204, 130], 1);
  }
  function pier() { // the ferry landing: a pontoon and its kiosk with a pitched roof and a little clock turret
    const x0 = XQ, x1 = XQ + 1.0, y0 = 5.75, y1 = 8.85;
    box(x0, y0, WL - .05, x1, y1, WL + .32, [92, 96, 104], { top: [150, 140, 128] });
    box(x0 + .05, y0 + .5, WL + .32, x1 - .1, y1 - .5, WL + 1.25, [226, 220, 204], { tex: 'planks', noTop: true });
    facade('y', y1 - .5, x0 + .1, x1 - .15, WL + .4, WL + 1.15, (a, z) => (fr((a - x0) / .25) < .5 && z > WL + .55 ? [rGl, .1, 0, K.GLASS] : null), .02);
    facade('x', x1 - .1, y0 + .6, y1 - .6, WL + .4, WL + 1.15, (a, z) => (fr((a - y0) / .3) < .55 && z > WL + .55 ? [rGl, .1, 0, K.GLASS] : null), .02);
    gable(x0 - .05, y0 + .4, x1, y1 - .4, WL + 1.25, .5, 'y', [82, 120, 112], { tex: 'slate', over: .15, wall: [226, 220, 204] });
    for (let k = 0; k < 6; k++) line([x1, y0 + .1 + k * .58, WL + .32], [x1, y0 + .1 + k * .58, WL + .7], rgb(40, 44, 50));
    line([x1, y0 + .1, WL + .7], [x1, y1 - .1, WL + .7], rgb(40, 44, 50));
    for (const yy of [y0 + .2, y1 - .2]) capsule([x1 - .1, yy, WL + .32], [x1 - .1, yy, WL + .5], .06, .06, [40, 40, 44]);
  }

  /* ---------- the Galata Bridge ---------- */
  function bridge() {
    const x0 = XQ - .02, x1 = XG + .02, rStl = ramp([92, 112, 130]), ym = (BY0 + BY1) / 2;
    // piers standing in the water
    for (const px of [4.7, 6.2, 7.7]) box(px - .22, BY0 + .1, WL - .1, px + .22, BY1 - .1, .1, [150, 146, 140]);
    // the lower level just over the water: a row of fish restaurants, lit after dark, awnings out over the water
    const rest = emitter([255, 196, 120], 'lamp');
    box(x0 + .1, BY0 + .3, WL + .06, x1 - .1, BY1, .1, [214, 206, 190], { noTop: true });
    facade('y', BY1, x0 + .12, x1 - .12, WL + .08, .08, (a, z) => {
      const u = fr((a - x0) / .62);
      if (u < .1 || z < WL + .14) return [ramp([214, 206, 190]), .2];
      return [ramp([66, 54, 60]), (u > .55 ? .4 : 0) + (z > -.12 ? .3 : 0), rest, K.GLASS];
    }, .02);
    for (let k = 0; k < 9; k++) { const a0 = x0 + .2 + k * .62; awning('y', BY1, a0 + .04, a0 + .58, .06, k % 2 ? [[196, 52, 48], [240, 232, 218]] : [[40, 104, 146], [240, 232, 218]], .34, .16); }
    light(6.2, BY1 + .6, 0, 4.2, [255, 196, 120], .8);
    // the upper deck: a steel girder fascia, the road with the tram's tracks, a pavement each side with a railing
    box(x0, BY0 - .05, .12, x1, BY1 + .16, DECK, [96, 110, 128], { noTop: true, tex: (a, z) => (z < .2 ? -.4 : fr(a / .62) < .08 ? -.3 : 0) });
    slab(x0, BY0 - .05, x1, BY1 + .16, DECK, [112, 112, 120], {
      tex: (x, y) => {
        if (y > BY1 - .28 || y < BY0 + .25) return .75 + (fr(x / .5) < .08 ? -.4 : 0);   // pavements
        for (const ry of [ym - .5, ym - .34, ym + .26, ym + .42]) if (Math.abs(y - ry) < .03) return 1.2;
        return (hash(x * 30 | 0, y * 30 | 0) - .5) * .3;
      },
    });
    for (let a = x0 + .1; a <= x1; a += .2) line([a, BY1 + .14, DECK], [a, BY1 + .14, DECK + .34], rStl[1]);
    line([x0, BY1 + .14, DECK + .36], [x1, BY1 + .14, DECK + .36], rStl[3]);
    line([x0, BY0 - .03, DECK + .36], [x1, BY0 - .03, DECK + .36], rStl[2]);
    // lamp posts down the middle with their double lanterns
    for (let k = 0; k < 4; k++) {
      const px = x0 + .7 + k * 1.45;
      capsule([px, ym, DECK], [px, ym, DECK + 1.7], .03, .03, [80, 84, 92]);
      const id = emitter([255, 222, 170], 'lamp');
      for (const sy of [-.35, .35]) {
        line([px, ym, DECK + 1.68], [px, ym + sy, DECK + 1.62], rgb(80, 84, 92));
        withEmit(id, () => sphere(px, ym + sy, DECK + 1.58, .07, [236, 230, 210], 'solid'));
      }
      light(px, ym + .4, DECK + 1.5, 1.6, [255, 214, 160], .8);
    }
  }

  /* ---------- Galata ---------- */
  const GT = [11.35, -8.35];
  function galataTower() {
    const [x, y] = GT, z0 = gH(x, y) - .05, R = 1.33, rS = ramp(GALSTONE), rS2 = ramp([196, 186, 168]);
    const glow = emitter([255, 200, 120], 'lamp');
    // the stone shaft, tapering a little, with small windows climbing it
    lathe(x, y, [[z0, R * 1.04], [z0 + 7.1, R * .96]], (a, z) => {
      const f = fr(a / TAU * 9 + Math.floor((z - z0) / 1.05) * .33), rz = fr((z - z0) / 1.05);
      if (f > .44 && f < .56 && rz > .35 && rz < .7 && z > z0 + .6) return [rGl, -.2];
      if (Math.abs(a - .7) < .17 && z < z0 + .75) return [ramp([70, 56, 52]), -.3];
      const row = Math.floor((z - z0) / .17), col = Math.floor(a * R / .3 + (row & 1) * .5);
      return [rS, (fr((z - z0) / .17) < .16 ? -.5 : (hash(col, row) - .5) * .8) + (z - z0 < .45 ? -.3 : 0)];
    });
    // the corbel table and the balcony, with its railing
    let z = z0 + 7.1;
    lathe(x, y, [[z, R * .96], [z + .25, R * 1.12], [z + .3, R * 1.16]], (a, zz) => [rS2, fr(a / TAU * 40) < .45 && zz < z + .2 ? -.8 : .2]);
    z += .3;
    for (let k = 0; k < 64; k++) { const a = k / 64 * TAU; line([x + Math.cos(a) * R * 1.14, y + Math.sin(a) * R * 1.14, z], [x + Math.cos(a) * R * 1.14, y + Math.sin(a) * R * 1.14, z + .22], rgb(52, 48, 50)); }
    lathe(x, y, [[z + .22, R * 1.14], [z + .24, R * 1.14]], () => [ramp([52, 48, 50]), 0]);
    // the top storeys: arched windows all round, lit from inside at night
    lathe(x, y, [[z, R * .9], [z + 1.25, R * .9]], (a, zz) => {
      const f = fr(a / TAU * 16);
      if (f > .24 && f < .76 && zz > z + .18 && (zz < z + .85 || Math.hypot((f - .5) * 2.2, (zz - z - .85) / .25) < .55)) return [rGl, .2, glow];
      return [rS2, PX.TEX.ashlar(a * 2, zz) * .4];
    });
    z += 1.25;
    lathe(x, y, [[z, R * .94], [z + .12, R * .98], [z + .16, R * .98]], () => [rS2, .3]);
    z += .16;
    // the conical cap in lead, with an eave and a finial
    lathe(x, y, [[z, R * 1.06], [z + .1, R * .98], [z + 2.4, .05], [z + 2.5, 0]], (a, zz) => [rLead, (fr(a / TAU * 20) < .14 ? -.45 : 0) + (noise(a * 6, zz * 3) - .5) * .3 - .1], { k: K.ROOF });
    line([x, y, z + 2.4], [x, y, z + 2.95], rgb(70, 70, 80));
    sphere(x, y, z + 2.62, .05, [150, 150, 160], 'solid');
    // its terrace and the low wall round its foot
    light(x, y + 1.4, z0 + 2, 3.2, [255, 196, 120], .9);
  }
  function stoneApartment(x0, x1, y0, y1, h, col, z0) { // 19th-century Karaköy: stone fronts, rows of tall windows, cornices
    const em = emitter([255, 200, 130], 'window', { p: .55 });
    box(x0, y0, z0, x1, y1, z0 + h, col, { tex: 'plaster' });
    const rows = Math.floor((h - .3) / .72);
    for (const [axis, at, a0, a1] of [['y', y1, x0, x1], ['x', x1, y0, y1]]) {
      const cols = Math.max(2, Math.round((a1 - a0) / .55));
      facade(axis, at, a0, a1, z0, z0 + h, (a, z) => {
        const zz = z - z0, rz = Math.floor((zz - .25) / .72), fz = fr((zz - .25) / .72), u = fr((a - a0) / (a1 - a0) * cols);
        if (zz > h - .16) return [ramp(col), .5];
        if (Math.abs(zz - .7) < .05) return [ramp(col), .4];
        if (rz >= 0 && rz < rows && u > .3 && u < .7 && fz > .2 && fz < .82) return [rGl, fz > .65 ? .4 : 0, em, K.GLASS];
        if (rz >= 0 && rz < rows && u > .26 && u < .74 && fz > .14 && fz < .88) return [ramp([238, 230, 214]), .2];
        return null;
      }, .02);
    }
    slab(x0, y0, x1, y1, z0 + h, [150, 140, 130]);
    box(x0 + .2, y0 + .2, z0 + h, x0 + .45, y0 + .45, z0 + h + .5, [170, 100, 80], { tex: 'brick' });
  }
  function karakoy() {
    // houses along the quay and up the hill toward the tower
    woodHouse(9.75, 11.35, -5.9, -4.1, 2.9, [176, 70, 56], { shift: .1 });
    stoneApartment(11.55, 13.1, -6.2, -4.3, 3.4, [226, 206, 176], 0);
    stoneApartment(9.45, 10.55, -9.6, -7.6, 3.0, [214, 176, 160], gH(10, -8.6));
    woodHouse(9.45, 10.85, -12.3, -10.6, 2.6, [214, 178, 104], { shift: 0 });
  }

  /* ---------- boats ---------- */
  function rowboat(x, y, dir, c, axis = 'x', z0 = WL, who) {
    const L = 1.5, s = PX.step(), rH = ramp(c), rIn = ramp([150, 110, 74]), rStr = ramp([40, 90, 150]);
    const at = (u, v, z) => (axis === 'x' ? [x + u, y + v, z] : [x + v, y + u, z]);
    for (let a = -1; a <= 1; a += s / (L / 2)) {
      const u = a * L / 2 * dir, w = .34 * Math.sqrt(Math.max(0, 1 - a * a)) + .02, top = z0 + .26 + .1 * a * a;
      for (let z = z0 - .02; z <= top; z += s) { const p = at(u, w, z); plotL(p[0], p[1], p[2], top - z < .06 ? rStr : rH, (axis === 'x' ? 2.4 : 1.4) + (z - z0), axis === 'x' ? F.LEFT : F.RIGHT, K.SOLID); }
      for (let q = -w + s; q < w; q += s) { const p = at(u, q, z0 + .1); plotL(p[0], p[1], p[2], rIn, 2.6 + (fr(a * 3) < .2 ? -.5 : 0), F.UP, K.SOLID); }
    }
    if (who) { const p = at(-.3 * dir, 0, z0 + .1); person(p[0], p[1], p[2], who, 0, axis === 'x' ? dir : -dir, { sit: true, noShadow: true }); }
  }
  // the balık-ekmek boats at Eminönü: gaudy painted hulls with gilt trim rocking at the quay, a canopy with a
  // scalloped valance, and fish on the grill sending up smoke
  function fishBoat(x, y, t, k) {
    const L = 2.3, s = PX.step(), roll = Math.sin(t * 1.6 + k * 2) * .05, z0 = WL + roll;
    const rH = ramp(k ? [44, 110, 92] : [176, 40, 44]), rGd = ramp(GOLD), rIn = ramp([150, 110, 74]);
    for (let a = -1; a <= 1; a += s / (L / 2)) {
      const py = y + a * L / 2, w = .45 * Math.pow(Math.max(0, 1 - Math.abs(a) ** 2.5), .5) + .02, top = z0 + .42 + .16 * a * a;
      for (let z = z0 - .03; z <= top; z += s) plotL(x + w, py, z, top - z < .07 || Math.abs(z - z0 - .2) < .03 ? rGd : rH, 1.5 + (z - z0) * .8 + (fr(a * 6) < .1 ? .4 : 0), F.RIGHT, K.SOLID);
      for (let q = -w + s; q < w; q += s) plotL(x + q, py, top - .05, rIn, 3.1, F.UP, K.SOLID);
    }
    // the canopy on four posts, its valance scalloped and fringed in gold
    const cz = z0 + 1.3;
    for (const [dx, dy] of [[-.3, -.75], [.3, -.75], [-.3, .75], [.3, .75]]) line([x + dx, y + dy, z0 + .45], [x + dx, y + dy, cz], rgb(200, 160, 70));
    box(x - .42, y - .9, cz, x + .42, y + .9, cz + .06, [236, 226, 200]);
    facade('x', x + .42, y - .9, y + .9, cz - .2, cz + .06, (a, z) => (z < cz - .2 + .12 * Math.abs(Math.sin((a - y) * 9)) ? null : [k ? rGd : ramp([200, 40, 44]), (z > cz ? .2 : 0)]), .01, K.SOLID);
    // the grill and the cook
    box(x - .25, y - .5, z0 + .42, x + .2, y - .05, z0 + .7, [60, 58, 62]);
    for (let j = 0; j < 4; j++) { project(x + .1, y - .45 + j * .11, z0 + .72); dot(Math.round(P.sx), Math.round(P.sy), P.d + .05, hash(j, Math.floor(t * 4)) > .5 ? rgb(255, 150, 60) : rgb(200, 200, 196)); }
    person(x - .05, y + .3, z0 + .42, palette(80 + k, { coat: [240, 238, 232], hat: [240, 238, 232] }), 0, 1, { still: true, noShadow: true });
    return [x + .1, y - .28, z0 + .8];
  }

  /* ---------- the build ---------- */
  let ferryEm = 0, ferryWin = 0, tramWin = 0;
  function build(look) {
    ground();
    tagged('hagiasophia', hagiaSophia);
    // the garden of the tombs, its cypresses and the fountain
    turbe(-6.3, 2.6, .62, 1.2);
    turbe(-4.5, 3.7, .5, 1.0);
    sadirvan(-9.2, 2.4);
    for (const [x, y, h, s] of [[-11.8, 3.5, 3.0, 1], [-10.4, 5.6, 3.4, 2], [-8.2, 6.8, 2.8, 3], [-5.4, 6.4, 3.1, 4], [-3.9, 1.8, 2.6, 5], [-11.9, 6.8, 2.6, 6], [-7.3, 3.9, 2.4, 7]]) cypress(x, y, h, .42, [44, 74, 56], s * 13);
    // a low wall with railings round the precinct
    box(-12.6, 1.3, 0, 1.5, 1.42, .32, MARBLE);
    for (let a = -12.5; a < 1.5; a += .16) line([a, 1.42, .32], [a, 1.42, .58], rgb(50, 52, 58));
    line([-12.6, 1.42, .6], [1.5, 1.42, .6], rgb(60, 62, 70));
    tagged('houses', () => {
      woodHouse(-11.2, -9.1, 8.6, 10.4, 3.5, [222, 172, 84], { shift: .2 });
      woodHouse(-8.9, -6.8, 8.5, 10.4, 3.8, [170, 66, 54]);
      woodHouse(-6.6, -4.6, 8.7, 10.4, 3.3, [134, 170, 190], { shift: -.15 });
      woodHouse(-4.4, -2.6, 8.7, 10.4, 3.6, [236, 214, 160]);
    });
    tagged('simit', () => simitCart(1.2, 8.4));
    tagged('cay', () => {
      for (const [x, y, k] of [[-1.9, 11.0, 1], [-.6, 11.7, 2], [.8, 11.1, 3], [-.4, 10.1, 4], [1.9, 10.2, 5]]) teaTable(x, y, k);
      // the tea house's samovar counter
      box(-2.2, 8.7, 0, -1.2, 9.2, .7, [140, 92, 62], { tex: "planks" });
      lathe(-1.7, 8.95, [[.7, .14], [.95, .16], [1.05, .1], [1.12, 0]], () => [ramp([210, 180, 110]), .3]);
    });
    stonePine(-1.3, 12.2, 3.2, 1.5, 4);
    stonePine(-10.9, 4.6, 3.6, 1.4, 9);
    fountain(FOUNT[0], FOUNT[1]);
    pier();
    for (const [x, y] of [[3.05, -1.0], [3.05, 2.6], [3.05, 7.4], [3.05, 11.6], [-3.0, 7.6], [2.0, 4.4], [-2.6, 3.0]]) ottoLamp(x, y);
    for (const [x, y] of [[9.4, -3.9], [13.0, -4.0]]) ottoLamp(x, y);
    for (const [x, y] of [[-1.2, 7.6], [1.6, 2.6]]) KIT.bench(x, y, 'x', [70, 90, 80]);
    tagged('bridge', bridge);
    tagged('galata', galataTower);
    karakoy();
    // moored boats
    rowboat(5.3, -1.8, 1, [236, 232, 220]);
    rowboat(7.4, -2.4, -1, [66, 120, 170]);
    rowboat(9.4, 11.3, 1, [214, 92, 64]);
    rowboat(6.0, 11.0, -1, [236, 232, 220]);
    rowboat(12.0, -2.6, 1, [236, 232, 220], 'y');
    ferryEm = emitter([255, 210, 140], 'lamp');
    ferryWin = emitter([255, 214, 150], 'lamp');
  }

  /* ---------- what moves ---------- */
  // the vapur: white hull, two decks of windows, wheelhouse forward, cream funnel with a black top
  const FY = 7.3;
  function ferry(x, dir) {
    const L = 5.0, s = PX.step(), y = FY;
    const rH = ramp([238, 238, 232]), rB = ramp([120, 40, 40]), rN = ramp([40, 46, 70]), rDeck = ramp([176, 160, 140]);
    const ok = px => ISL(px, y);
    const hw = u => .64 * Math.pow(Math.max(0, 1 - Math.max(0, u) ** 2.2), .5) * (u < -.85 ? Math.sqrt(Math.max(0, 1 - ((-u - .85) / .15) ** 2)) * .4 + .6 : 1) + .02;
    const sheer = u => WL + .52 + .14 * Math.max(0, u) ** 2;
    // hull: the lit side and the deck
    for (let u = -1; u <= 1; u += s / (L / 2)) {
      const px = x + u * L / 2 * dir;
      if (!ok(px)) continue;
      const w = hw(u), top = sheer(u);
      for (let z = WL - .04; z <= top; z += s) plotL(px, y + w, z, z < WL + .07 ? rB : top - z < .07 ? rN : rH, 2.5 + (z - WL) * .5, F.LEFT, K.SOLID);
      for (let q = -w + s; q < w; q += s) plotL(px, y + q, top, rDeck, 3.2, F.UP, K.SOLID);
    }
    // a deck-house box in hull coordinates (u0..u1 along, half width, z0..z1 above the water)
    const dh = (u0, u1, w, z0, z1, c, winRow) => {
      const a = x + u0 * L / 2 * dir, b = x + u1 * L / 2 * dir;
      let ca = Math.min(a, b), cb = Math.max(a, b);
      while (!ok(cb) && cb > ca) cb -= .05;
      while (!ok(ca) && ca < cb) ca += .05;
      if (cb - ca < .05) return;
      box(ca, y - w, WL + z0, cb, y + w, WL + z1, c, { k: K.SOLID });
      if (winRow) facade('y', y + w, ca + .06, cb - .06, WL + winRow[0], WL + winRow[1], (aa) => (fr((aa - x) / .2) < .55 ? [ramp([50, 60, 80]), .2, ferryWin, K.GLASS] : null), .02);
    };
    dh(-.8, .74, .56, .52, 1.05, [240, 240, 234], [.68, .9]);
    dh(-.72, .46, .5, 1.05, 1.46, [240, 240, 234], [1.18, 1.36]);
    dh(.3, .62, .38, 1.46, 1.78, [236, 236, 230], [1.56, 1.7]);
    // railings round the upper deck
    const ra = x - .7 * L / 2 * dir, rb = x + .3 * L / 2 * dir;
    if (ok(ra) && ok(rb)) { line([ra, y + .5, WL + 1.66], [rb, y + .5, WL + 1.66], rgb(70, 74, 90)); for (let k = 0; k <= 8; k++) { const px = lerp(ra, rb, k / 8); line([px, y + .5, WL + 1.46], [px, y + .5, WL + 1.66], rgb(90, 94, 108)); } }
    // lifeboats
    for (const u of [-.5, -.1]) { const px = x + u * L / 2 * dir; if (ok(px)) capsule([px - .2, y + .44, WL + 1.54], [px + .2, y + .44, WL + 1.54], .08, .08, [230, 110, 50]); }
    // the funnel, the mast and the flag at the stern
    const fx = x - .12 * L / 2 * dir;
    if (ok(fx)) {
      lathe(fx, y, [[WL + 1.46, .26], [WL + 2.55, .24]], (a, z) => [ramp(z > WL + 2.2 ? [36, 34, 40] : z > WL + 2.1 ? [196, 40, 40] : [236, 208, 136]), 0], { k: K.SOLID });
      lathe(fx, y, [[WL + 2.55, .2], [WL + 2.56, 0]], () => [ramp([30, 28, 34]), -.5]);
    }
    const mx = x + .78 * L / 2 * dir;
    if (ok(mx)) { line([mx, y, WL + 1.0], [mx, y, WL + 2.35], rgb(60, 60, 70)); withEmit(ferryEm, () => sphere(mx, y, WL + 2.36, .05, [255, 240, 200], 'solid')); }
    const sx = x - .95 * L / 2 * dir;
    if (ok(sx)) {
      line([sx, y, WL + .55], [sx, y, WL + 1.25], rgb(60, 60, 70));
      for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) plot(sx - dir * (.04 + k * .06), y, WL + 1.05 + j * .06 + Math.sin(nowT * 6 + k) * .02, rgb(210, 30, 40), F.LEFT, K.ACTOR);
    }
  }
  // what moves on the water mirrors in it too (the bake mirrors only what stands still)
  function mirrorBox(x0, x1, y0, y1, z0, z1, t) {
    let sx0 = 1e9, sx1 = -1e9, sy0 = 1e9, sy1 = -1e9;
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { project(x, y, z); sx0 = Math.min(sx0, P.sx); sx1 = Math.max(sx1, P.sx); sy0 = Math.min(sy0, P.sy); sy1 = Math.max(sy1, P.sy); }
    const W = PX.W, H = PX.H, S = PX.cam.S, zb = PX.zb, bZ = RENDER.bZ, kind = PX.kind, pix = PX.pix, ts = Math.floor(t * 10) / 10;
    for (let iy = Math.max(0, sy0 | 0); iy <= Math.min(H - 1, Math.ceil(sy1)); iy++) for (let ix = Math.max(0, sx0 | 0); ix <= Math.min(W - 1, Math.ceil(sx1)); ix++) {
      const i = iy * W + ix;
      if (zb[i] === bZ[i] || kind[i] === K.ACTOR) continue;
      const h = PX.wz[i] - WL;
      if (h <= 0) continue;
      const iy2 = iy + Math.round(2 * h * PX.KZ * S), ix2 = ix + Math.round(Math.sin(ts * 2.2 + iy2 * .9) * .8);
      if (iy2 >= H || ix2 < 0 || ix2 >= W) continue;
      const j = iy2 * W + ix2;
      if (kind[j] !== K.WATER || zb[j] !== bZ[j] || (iy2 + Math.floor(ts * 3)) % 4 === 0) continue;
      const c = pix[i];
      pix[j] = rgb((c & 255) * .72, (c >> 8 & 255) * .78, (c >> 16 & 255) * .88);
    }
  }

  // gulls: a few circle over the water, more perch on the bridge rail, the pier and the domes
  const gulls = Array.from({ length: 9 }, (_, k) => ({ cx: 4.5 + hash(k, 1) * 7.5, cy: -4 + hash(k, 2) * 14, r: 1.2 + hash(k, 3) * 2.4, z: 2.2 + hash(k, 4) * 5, v: (.25 + hash(k, 5) * .3) * (k & 1 ? 1 : -1), ph: hash(k, 6) * TAU }));
  const perch = [];
  let perchGone = { dome: -99, water: -99 }, hornT = -99, nowT = 0;
  const GULL = [[[-2, -2], [-1, -1], [1, -1], [2, -2]], [[-2, -1], [-1, -1], [1, -1], [2, -1]], [[-2, 0], [-1, -1], [1, -1], [2, 0]]];
  function gull(ix, iy, d, flap, dark) {
    const w = dark ? rgb(150, 154, 170) : rgb(252, 252, 248), g = dark ? rgb(110, 114, 130) : rgb(196, 200, 212);
    dot(ix, iy, d, w); dot(ix + 1, iy, d, g);
    for (const [dx, dy] of GULL[flap]) dot(ix + dx, iy + dy, d, Math.abs(dx) === 2 ? g : w);
  }
  function perched(x, y, z, t, k) {
    project(x, y, z);
    const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + .05, bob = Math.floor(t * 1.5 + k) % 5 === 0 ? 1 : 0;
    dot(ix, iy - 1 - bob, d, rgb(250, 250, 246)); dot(ix + 1, iy - 1, d, rgb(176, 182, 196)); dot(ix - 1, iy - 2 - bob, d, rgb(250, 250, 246)); dot(ix - 2, iy - 2 - bob, d, rgb(236, 170, 60));
  }

  let walkers = null, anglers = null, teaBoy = null;
  const boatPath = path([[12.1, -1.6], [12.1, 6.5], [11.2, 10.6]]);
  function life(t) {
    nowT = t;
    const V = WX.V;
    if (!walkers) {
      const lane = path([[-10.4, 11.5], [-2.2, 11.5], [-1.8, 9.0]]);
      const square = path([[-2.6, 8.2], [-2.4, 2.2], [2.6, 2.0], [2.8, 8.6]], true);
      const quay = path([[1.9, -11], [1.9, 12.4]]);
      const deck = path([[XQ - .4, -5.7, DECK], [XG + .6, -5.7, DECK]]);
      const kara = path([[9.4, -3.9, 0], [12.9, -4.0, 0]]);
      const prec = path([[-12, 1.0], [1.2, .9]]);
      walkers = LIFE.crowd([lane, square, square, quay, deck, deck, kara, prec], 15, { pace: .42, lane: .45, seed: 34 });
      anglers = Array.from({ length: 9 }, (_, k) => ({ x: XQ + .45 + k * .6 + hash(k, 9) * .15, pal: palette(70 + k, { hat: hash(k, 3) > .4 ? [[60, 60, 70], [120, 40, 40], [40, 60, 90]][k % 3] : null, coat: [[60, 70, 90], [90, 60, 50], [50, 60, 50], [130, 110, 90], [40, 40, 48]][k % 5] }), ph: hash(k, 4) * 9 }));
      teaBoy = path([[-2.4, 9.6], [-1.3, 10.6], [.2, 10.6], [1.4, 10.0], [.2, 11.4], [-1.4, 11.5]], true);
      perch.length = 0;
      for (let k = 0; k < 6; k++) perch.push(['water', XQ + .6 + k * .95, BY1 + .1, DECK + .4]);
      for (let k = 0; k < 3; k++) perch.push(['water', XQ + .2 + k * .35, 5.9 + k * 1.1, WL + .34]);
      for (let k = 0; k < 4; k++) { const a = -.4 + k * .5; perch.push(['dome', wx(0) + Math.cos(a) * m(15.9), wy(0) + Math.sin(a) * m(15.9), mz(45.6)]); }
      for (let k = 0; k < 3; k++) { const a = -.8 + k * .55; perch.push(['dome', wx(15.5) + Math.cos(a) * m(16.4), wy(0) + Math.sin(a) * m(16.4), mz(30.6)]); }
      perch.push(['water', 3.25, 1.2, .1]);
    }
    walkers.draw(t);
    const rainy = V.rain + V.drizzle > .25 || V.storm > .5;
    // the anglers along the rail, their rods out over the water, lines down to it
    PX.curTag = tagOf('bridge');
    for (const a of anglers) {
      const yy = BY1 - .02;
      person(a.x, yy, DECK, rainy ? { ...a.pal, umbrella: [60, 70, 90] } : a.pal, 0, -1, { still: true, rain: rainy });
      const tw = Math.sin(t * 1.3 + a.ph) * .06 + (Math.floor(t * .4 + a.ph) % 7 === 0 ? .15 : 0);
      const hand = [a.x + .05, yy + .1, DECK + .55], tip = [a.x - .2, yy + 1.5, DECK + 1.15 + tw];
      line(hand, tip, rgb(60, 50, 44), K.ACTOR);
      const lt = [a.x - .25, yy + 1.62, WL + .02];
      for (let k = 1; k < 12; k += 2) { const u = k / 12; plot(lerp(tip[0], lt[0], u), lerp(tip[1], lt[1], u), lerp(tip[2], lt[2], u), rgb(150, 164, 176), F.ROUND, K.ACTOR); }
      if ((a.x * 7 | 0) % 3 === 0) box(a.x + .12, yy - .1, DECK, a.x + .28, yy + .06, DECK + .18, [80, 120, 170], { k: K.ACTOR });
    }
    PX.curTag = 0;
    // the tea boy with his swinging tray
    PX.curTag = tagOf('cay');
    const q = teaBoy.at(t * .35), sw = Math.sin(t * 5) * .5;
    person(q[0], q[1], 0, palette(5, { coat: [240, 238, 232], legs: [40, 40, 44], hat: null }), Math.floor(t * 6), screenDir(q[3], q[4]));
    project(q[0], q[1], .7);
    const tx = Math.round(P.sx + screenDir(q[3], q[4]) * 2), ty = Math.round(P.sy) - 4;
    dot(tx, ty, P.d + .2, rgb(200, 190, 170)); dot(tx - 1, ty + 1, P.d + .2, rgb(200, 190, 170)); dot(tx + 1, ty + 1, P.d + .2, rgb(200, 190, 170));
    dot(tx - 1, ty + 2, P.d + .2, rgb(176, 46, 30)); dot(tx + 1, ty + 2, P.d + .2, rgb(176, 46, 30)); dot(tx + Math.round(sw), ty - 1, P.d + .2, rgb(150, 140, 130));
    PX.curTag = 0;
    // the simit seller and a customer
    PX.curTag = tagOf('simit');
    person(1.25, 9.05, 0, palette(41, { coat: [236, 234, 226], hat: [236, 234, 226], legs: [60, 60, 70] }), 0, 1, { still: true });
    PX.curTag = 0;
    person(.55, 9.2, 0, palette(42), Math.floor(t * .5) % 2 ? 0 : 2, 1, { still: true, rain: rainy });
    // tea drinkers at the tables
    for (const [x, y, k] of [[-2.15, 11.25, 1], [-.35, 11.95, 2], [.6, 11.4, 3], [-.15, 10.35, 4]]) person(x, y, 0, palette(50 + k), 0, k & 1 ? 1 : -1, { sit: true, rain: rainy });
    // the ferry comes in to the landing, waits, backs out and leaves
    const cyc = 64, ct = (t + 22) % cyc, far = 17, near = XQ + 1.0 + 2.5 + .05;
    let fx;
    if (ct < 22) fx = lerp(far, near, 1 - (1 - ct / 22) ** 2);
    else if (ct < 34) fx = near;
    else if (ct < 56) fx = lerp(near, far, ((ct - 34) / 22) ** 2);
    else fx = far;
    if (fx < 16.2) {
      tagged('ferry', () => ferry(fx, -1));
      mirrorBox(fx - 2.7, fx + 2.7, FY - .7, FY + .7, WL, WL + 2.7, t);
      // a wake behind the stern while she moves
      const moving = ct < 20 || (ct > 36 && ct < 56);
      if (moving) for (let k = 0; k < 10; k++) { const wxp = fx + 2.6 + k * .28; if (!ISL(wxp, FY)) continue; project(wxp, FY + (k & 1 ? .4 : -.3) * (k / 10 + .3), WL); dot(Math.round(P.sx), Math.round(P.sy), P.d + .02, rgb(220, 232, 236), K.WATER); }
    }
    // the fish-sandwich boats rock at the quay, smoke rising off their grills
    const smokeFrom = [fishBoat(XQ + .62, 1.0, t, 0), fishBoat(XQ + .62, 3.45, t, 1)];
    mirrorBox(XQ + .1, XQ + 1.2, -.3, 4.7, WL, WL + 1.4, t);
    for (const [sx, sy, sz] of smokeFrom) for (let k = 0; k < 7; k++) {
      const age = (t * .5 + k / 7) % 1, drift = age * 1.4;
      sphere(sx + drift * .5 * (V.windX >= 0 ? 1 : -1), sy - drift * .3, sz + age * 2.2, .06 + age * .16, age < .3 ? [214, 210, 204] : [196, 194, 196], 'rough');
    }
    // a fisherman putters along the far shore
    const bq = boatPath.pingpong(t * .32), bdir = bq[4] >= 0 ? 1 : -1;
    rowboat(bq[0], bq[1], bdir, [66, 120, 170], 'y', WL + Math.sin(t * 2) * .02, palette(61, { coat: [200, 120, 40] }));
    mirrorBox(bq[0] - .5, bq[0] + .5, bq[1] - .9, bq[1] + .9, WL, WL + 1, t);
    // the horn: a puff of steam from the funnel
    const ht = t - hornT;
    if (ht >= 0 && ht < 2.6 && fx < 16.2) {
      const fxx = fx + .12 * 2.5;
      for (let k = 0; k < 8; k++) { const age = ht - k * .14; if (age < 0 || age > 2.2) continue; const f = 1 - age / 2.2; sphere(fxx + age * .6 + (k & 1) * .15, FY - age * .25, WL + 2.6 + age * 1.0, (.2 + age * .32) * (.5 + f * .5), f > .45 ? [248, 248, 250] : [226, 228, 234], 'rough'); }
    }
    // gulls wheel over the water; perched ones sit until someone startles them
    for (const g of gulls) {
      const a = g.ph + t * g.v, x = g.cx + Math.cos(a) * g.r, y = g.cy + Math.sin(a) * g.r * .6, z = g.z + Math.sin(t * .7 + g.ph) * .4;
      project(x, y, z);
      gull(Math.round(P.sx), Math.round(P.sy), P.d + 3, Math.floor(t * 5 + g.ph * 3) % 4 === 3 ? 1 : Math.floor(t * 5 + g.ph * 3) % 4, V.night > .6);
    }
    for (let k = 0; k < perch.length; k++) {
      const [grp, x, y, z] = perch[k];
      if (t - perchGone[grp] < 14) continue;
      perched(x, y, z, t, k);
    }
  }

  CITIES.register({
    landmarks: LMK,
    alt: '伊斯坦布尔',
    blurb: 'Where the Golden Horn opens into the Bosphorus: Hagia Sophia with its dome on a ring of forty windows, its semi-domes cascading down and four minarets each of a different age. Below it a square with a simit cart and a tea garden, painted wooden houses with bay windows, and the Galata Bridge lined with anglers under the Galata Tower. A white ferry comes in to the landing while the gulls wheel over the water.',
    id: 'istanbul', name: 'Istanbul', native: 'İstanbul', country: 'Türkiye', lat: 41.0082, lon: 28.9784,
    note: 'Hagia Sophia · Galata Bridge · Vapur',
    birds: 'white', skyTint: [126, 160, 200], nightTint: [44, 50, 110], hazeColor: [220, 210, 196], haze: .06,
    camera: { S: 8.0, cx: 0, cy: 0, lift: 20, near: 13, far: -15 },
    layout: { phoneTop: 33, webLeft: 64, webTop: 3 },
    signature: { code: 1, temp: 11, feels: 9, hum: 72, clouds: 20, wind: 4, dir: 30, m: 17 * 60 + 25, rise: 8 * 60 + 14, set: 17 * 60 + 35, note: 'Dusk over the Golden Horn', season: 'winter' },
    build, life,
    react(id) {
      if (id === 'ferry') {
        hornT = nowT; perchGone.water = nowT;
        for (const [x, y, z] of [[7, FY, 2.4], [5, -5.2, .9], [4, 6.5, 0], [9, 3, 2]]) { project(x, y, z); INTERACT.scatter(Math.round(P.sx), Math.round(P.sy)); }
      }
      if (id === 'hagiasophia') {
        perchGone.dome = nowT;
        for (const [X, Y, Z] of [[0, 0, 50], [15, 0, 36], [-15, 0, 36], [0, 10, 46]]) { project(wx(X), wy(Y), mz(Z)); INTERACT.scatter(Math.round(P.sx), Math.round(P.sy)); }
      }
    },
  });
})();
