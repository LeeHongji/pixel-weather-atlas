'use strict';
/* Paris — the Seine below the Eiffel Tower: the tower as real wrought-iron lattice (four curving legs, the arches
   between them, two platforms, the tapering shaft and its top) on the Champ de Mars; the five-arched Pont d'Iéna
   leading to it; a row of Haussmann buildings on the quay (cream limestone, balconies on the second and fifth
   floors, zinc mansards with dormers and chimney stacks of orange pots) ending in a rounded corner with a café
   under a red awning; the bouquinistes' green boxes on the far quay wall, plane trees, lamps, a Guimard métro
   entrance, a Morris column and a carousel. A glass-roofed bateau-mouche glides by. After dark the tower glows
   gold, and for the first five minutes of every hour it sparkles.

   What it is made of: puddled iron painted bronze-brown; the tower's outline follows a curve that narrows fast
   near the ground and slowly near the top (125 m square at the base, the first floor at 57 m, the second at 116 m,
   the top at 276 m, the antenna at 330 m). Haussmann blocks are six storeys of Lutetian limestone: shops on the
   ground floor, an entresol, the balconied second floor, then three more, a continuous balcony on the fifth, a
   cornice and a two-pitch zinc mansard. The quays are pale limestone walls above olive-green water. */
(function () {
  const LMK = [
    { id: 'eiffel', name: 'Eiffel Tower', local: 'La tour Eiffel', stat: '330 m · 1889', text: 'Built for the 1889 World’s Fair; after dark it sparkles for five minutes at the start of every hour.' },
    { id: 'haussmann', name: 'Haussmann buildings', local: 'Immeubles haussmanniens', stat: '1853–1870', text: 'Under Baron Haussmann Paris was rebuilt in cream stone: balconies on the second and fifth floors, zinc mansards above.' },
    { id: 'pont', name: 'Pont d’Iéna', local: 'Pont d’Iéna', stat: '1814 · five arches', text: 'Built on Napoleon’s orders and named after his victory at Jena in 1806; it leads straight to the tower.' },
    { id: 'bateau', name: 'Bateau-mouche', local: 'Bateau-mouche', stat: 'on the Seine', text: 'Glass-roofed river boats carry visitors along the Seine past the city’s monuments.' },
    { id: 'bouquinistes', name: 'Bouquinistes', local: 'Les bouquinistes', stat: 'green boxes on the quay', text: 'Second-hand booksellers have traded along the Seine for centuries, from green boxes fixed to the quay wall.' },
    { id: 'metro', name: 'Métro entrance', local: 'Entrée Guimard', stat: '1900 · Art Nouveau', text: 'Hector Guimard designed the cast-iron entrances for the first métro line, opened in 1900.' },
    { id: 'cafe', name: 'Café terrace', local: 'La terrasse', stat: 'chairs face the street', text: 'Bistro chairs sit side by side facing the pavement, so customers can watch the city go by.' },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);

  const { F, K, ramp, rgb, level, hash, noise, fbm, clamp, lerp, tone, plot, plotL, wall, slab, box, quad, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit, project, P, W, H } = PX;
  const { lamp, tree, bush, person, path, screenDir, contact, dot, light } = KIT;

  /* ---------- the plan ---------- */
  const WL = -.85, Y0 = -1.4, Y1 = 4.2;            // the Seine: water level, back quay line, front quay line
  const ISL = (x, y) => (Math.abs(x) / 13.6) ** 5 + (Math.abs(y) / 13.4) ** 5 <= 1 - (noise(x * .6 + 2, y * .6) - .5) * .05;
  const inRiver = y => y > Y0 && y < Y1;
  const BX0 = -8.9, BX1 = -6.7;                      // Pont d'Iéna: its x span
  const YF = -5.0;                                   // the Haussmann row's quay facade
  const BACK_ROAD = [-3.95, -2.35], FRONT_ROAD = [5.4, 6.9];

  /* ---------- materials ---------- */
  const IRON = [152, 108, 80], STONE = [226, 212, 184], QUAY = [204, 194, 172], ZINC = [112, 126, 146], POTS = [214, 112, 70];
  const IRON_G = [50, 88, 68], BLACK = [40, 40, 46], CREAM = [238, 230, 212], AWN = [184, 34, 40];
  const SEINE = [[46, 76, 80], [58, 92, 92], [74, 110, 104], [98, 130, 118]];

  let E = {};

  /* ======================================================================
     the Eiffel Tower: everything in metres, scaled by KM onto the island
     ====================================================================== */
  const KM = .056, TX = -7.8, TY = -7.8;
  const H1 = 57.6, H2 = 115.7, H3 = 276.1;
  // outer half-width: the curve narrows fast near the ground and slowly above the second floor
  const Wm = z => (z <= H2 ? 62.5 * Math.exp(-z / 98) : 62.5 * Math.exp(-H2 / 98) * Math.exp(-(z - H2) / 190));
  // how wide each leg is (its box section), shrinking to the slim uprights of the shaft
  const Lm = z => (z <= H1 ? 25 - z * 10 / H1 : z <= H2 ? 15 - (z - H1) * 6 / (H2 - H1) : 9 - (z - H2) * 6.4 / (H3 - H2));
  const T3 = (xm, ym, zm) => [TX + xm * KM, TY + ym * KM, zm * KM];
  // a chord of leg (sx, sy): ix / iy pick the inner (1) or outer (0) edge of the leg's section
  const legP = (sx, sy, ix, iy, z) => { const w = Wm(z), wi = w - Lm(z); return T3(sx * (ix ? wi : w), sy * (iy ? wi : w), z); };
  // panel levels that shorten as they rise
  function glevels(z0, z1, n, r) {
    const out = [z0];
    let h = (z1 - z0) * (1 - r) / (1 - r ** n), z = z0;
    for (let k = 0; k < n; k++) { z += h; out.push(k === n - 1 ? z1 : z); h *= r; }
    return out;
  }
  // a hairline member; braces (light = 1) leave no mark in the heightfield, so the shadow stays a lattice
  function bar(a, b, c, e, light) { PX.curEmit = e || 0; if (light) PX.setBaking(false); line(a, b, c); PX.setBaking(true); PX.curEmit = 0; }
  // a member two pixels thick (chords, arches)
  function thick(a, b, c, e) {
    bar(a, b, c, e);
    bar([a[0] + .05, a[1] - .05, a[2]], [b[0] + .05, b[1] - .05, b[2]], c, e);
  }

  function eiffel() {
    const rI = ramp(IRON), cLit = rI[3], cMid = rI[2], cDark = rI[1], cHi = rI[4];
    const E1 = E.gold, E2 = E.goldDim;
    const faceTone = (nx, ny) => (ny > 0 ? cLit : nx > 0 ? cMid : cDark);

    // masonry footings under the four legs
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const a = Wm(0) + 2.5, b = Wm(0) - Lm(0) - 2.5;
      const p = T3(sx * a, sy * a, 0), q = T3(sx * b, sy * b, 0);
      box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), 0, Math.max(p[0], q[0]), Math.max(p[1], q[1]), .2, [214, 202, 178], { tex: 'ashlar' });
    }

    // the four legs, continuing above the second floor as the four uprights of the shaft.
    // X-bracing goes on the faces that look toward the camera; the hidden ones keep their struts, so the tower
    // stays open where the legs overlap on screen.
    const lv = [...glevels(0, H1, 4, .86), ...glevels(H1, H2, 5, .9).slice(1)], lvS = glevels(H2, H3, 12, .94);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const Pp = (ix, iy, z) => legP(sx, sy, ix, iy, z), backLeg = sx < 0 && sy < 0;
      const faces = [[[0, 0], [1, 0], 0, sy], [[0, 0], [0, 1], sx, 0], [[0, 1], [1, 1], 0, -sy], [[1, 0], [1, 1], -sx, 0]];
      for (const [A, B, nx, ny] of faces) {
        const front = (nx > 0 || ny > 0) && !backLeg, c = faceTone(nx, ny), e = front ? E2 : E.goldDeep;
        for (let k = 0; k < lv.length - 1; k++) {
          const za = lv[k], zb = lv[k + 1];
          if (front) { bar(Pp(A[0], A[1], za), Pp(B[0], B[1], zb), c, e, 1); bar(Pp(B[0], B[1], za), Pp(A[0], A[1], zb), c, e, 1); }
          bar(Pp(A[0], A[1], za), Pp(B[0], B[1], za), c, e);
        }
        for (let k = 0; k < lvS.length - 1; k++) if (k % 2 === 0) bar(Pp(A[0], A[1], lvS[k]), Pp(B[0], B[1], lvS[k]), c, e);
      }
      // the four chords, in short pieces so they follow the curve
      const all = [...lv, ...lvS.slice(1)];
      for (const [ix, iy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const outer = !ix && !iy;
        const c = outer ? (sy > 0 ? cHi : sx > 0 ? cLit : cMid) : (iy === 0 && sy > 0) || (ix === 0 && sx > 0) ? cLit : cMid;
        for (let k = 0; k < all.length - 1; k++) {
          const za = all[k], zb = all[k + 1], zm = (za + zb) / 2;
          for (const [z0, z1] of [[za, zm], [zm, zb]]) (outer && za < H2 ? thick : bar)(Pp(ix, iy, z0), Pp(ix, iy, z1), c, backLeg ? E.goldDeep : E1);
        }
      }
    }

    // the shaft: big X-bracing on its faces between the uprights, above the second floor
    const sl = glevels(H2, H3, 10, .93);
    for (const [ax, sgn] of [['y', 1], ['x', 1], ['y', -1], ['x', -1]]) {
      const front = sgn > 0, c = ax === 'y' ? (front ? cLit : cDark) : (front ? cMid : cDark), e = front ? E2 : E.goldDeep;
      const Lp = z => (ax === 'y' ? legP(-1, sgn, 1, 0, z) : legP(sgn, -1, 0, 1, z));
      const Rp = z => (ax === 'y' ? legP(1, sgn, 1, 0, z) : legP(sgn, 1, 0, 1, z));
      const Lo = z => (ax === 'y' ? legP(-1, sgn, 0, 0, z) : legP(sgn, -1, 0, 0, z));
      const Ro = z => (ax === 'y' ? legP(1, sgn, 0, 0, z) : legP(sgn, 1, 0, 0, z));
      for (let k = 0; k < sl.length - 1; k++) {
        if (front || k % 2 === 0) { bar(Lp(sl[k]), Rp(sl[k + 1]), c, e, 1); bar(Rp(sl[k]), Lp(sl[k + 1]), c, e, 1); }
        bar(Lo(sl[k]), Ro(sl[k]), c, e);
      }
    }

    // the arches between the legs, under the first floor, on all four faces
    const D = 35;
    const archFace = (pt, c, e) => {
      const a = 30.5, b = 32.5, zs = 15.5, N = 30;
      let po = null, pi = null;
      for (let k = 0; k <= N; k++) {
        const th = Math.PI * k / N, co = Math.cos(th), si = Math.sin(th);
        const o = pt(a * co, zs + b * si), i = pt((a - 2.8) * co, zs + (b - 2.8) * si);
        if (po) { thick(po, o, c, e); thick(pi, i, c, e); bar(k % 2 ? po : pi, k % 2 ? i : o, c, e, 1); }
        po = o; pi = i;
      }
      // the spandrel: a light lattice from the arch up to the floor girder
      for (let u = -a + 3; u <= a - 3; u += 6) {
        const th = Math.acos(clamp(u / a, -1, 1)), z = zs + b * Math.sin(th);
        if (z < 48.5) bar(pt(u, z), pt(u, 50.5), c, e, 1);
      }
      bar(pt(-a - 3, 50.5), pt(a + 3, 50.5), c, e);
    };
    archFace((u, z) => T3(u, -D, z), cDark, E.goldDeep);
    archFace((u, z) => T3(-D, u, z), cDark, E.goldDeep);
    archFace((u, z) => T3(D, u, z), cLit, E1);
    archFace((u, z) => T3(u, D, z), cHi, E1);

    // the floors: a girder band all round (its far sides seen from inside), a deck, railings, pavilions
    floorRing(H1, 36.5, 6.6, Wm(H1) - Lm(H1), true);
    floorRing(H2, 20.8, 4.6, Wm(H2) - Lm(H2) + 1.5, false);
    // pavilions on the first floor's far sides
    for (const [x0, y0, x1, y1] of [[-30, -34, 30, -27], [-34, -26, -27, 26]]) {
      const p = T3(x0, y0, H1), q = T3(x1, y1, H1 + 6);
      withEmit(E.glass, () => box(p[0], p[1], p[2], q[0], q[1], q[2], [150, 160, 172], { k: K.GLASS, top: [120, 108, 98] }));
    }
    { const p = T3(-6, -6, H2), q = T3(6, 6, H2 + 7); box(p[0], p[1], p[2], q[0], q[1], q[2], [150, 120, 96], { top: [120, 100, 86] }); }

    // the top: the glazed gallery, the open deck, Eiffel's campanile with its lantern, the antenna
    const P3 = 8.8, g0 = T3(-P3 + 1.2, -P3 + 1.2, 266), g1 = T3(P3 - 1.2, P3 - 1.2, H3);
    withEmit(E.glass, () => box(g0[0], g0[1], g0[2], g1[0], g1[1], g1[2], [172, 182, 192], { k: K.GLASS, noTop: true }));
    for (let u = -P3 + 1.2; u <= P3 - 1.2 + 1e-6; u += 2.2) { bar(T3(u, P3 - 1.2, 266), T3(u, P3 - 1.2, H3), cMid); bar(T3(P3 - 1.2, u, 266), T3(P3 - 1.2, u, H3), cDark); }
    { const p = T3(-P3, -P3, H3), q = T3(P3, P3, H3); box(p[0], p[1], p[2] - .08, q[0], q[1], q[2], [150, 118, 92], { top: [168, 146, 120] }); }
    for (const [a, b] of [[[-P3, P3], [P3, P3]], [[P3, -P3], [P3, P3]], [[-P3, -P3], [P3, -P3]], [[-P3, -P3], [-P3, P3]]]) bar(T3(a[0], a[1], H3 + 1.3), T3(b[0], b[1], H3 + 1.3), cMid, E1);
    // the campanile: four ribs curving up to the lantern
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      let prev = null;
      for (let k = 0; k <= 8; k++) {
        const t = k / 8, r = (P3 - 2) * Math.cos(t * Math.PI / 2) + 2.2 * Math.sin(t * Math.PI / 2), z = H3 + 14 * Math.sin(t * Math.PI / 2);
        const p = T3(sx * r, sy * r, z);
        if (prev) bar(prev, p, sy > 0 || sx > 0 ? cLit : cMid, E1);
        prev = p;
      }
    }
    { const p = T3(-3, -3, H3), q = T3(3, 3, H3 + 6); box(p[0], p[1], p[2], q[0], q[1], q[2], [214, 196, 170]); }
    withEmit(E.beaconLamp, () => cylinder(TX, TY, (H3 + 14) * KM, (H3 + 20) * KM, 2.3 * KM, [236, 220, 170]));
    cone(TX, TY, (H3 + 20) * KM, (H3 + 23) * KM, 2.8 * KM, .6 * KM, [150, 118, 92]);
    // the antenna mast, red and white
    for (let z = H3 + 23, k = 0; z < 330; z += 3.2, k++) bar(T3(0, 0, z), T3(0, 0, Math.min(330, z + 3.2)), k % 2 ? rgb(236, 232, 226) : rgb(196, 58, 50));
    bar(T3(.9, 0, H3 + 24), T3(.9, 0, 312), rgb(200, 196, 190));
    withEmit(E.aviation, () => sphere(TX, TY, 330 * KM, .05, [255, 80, 60], 'solid'));
  }
  // a floor of the tower: a girder band (the first floor's has its arcade), a deck with a well in the middle, a railing
  function floorRing(zt, R, depth, well, arcade) {
    const rI = ramp(IRON), st = PX.step() / KM, rDeck = ramp([168, 150, 128]);
    const sides = [['y', R, rI[3], E.gold], ['x', R, rI[2], E.gold], ['y', -R, rI[1], E.goldDeep], ['x', -R, rI[1], E.goldDeep]];
    for (const [ax, at, c, e] of sides) {
      PX.curEmit = e;
      for (let u = -R; u <= R + 1e-6; u += st) for (let z = zt - depth; z <= zt + 1e-6; z += st * .7) {
        const h = z - (zt - depth);
        let on = h < depth * .26 || h > depth * .72;
        if (!on && arcade) { const f = ((u / 4.4) % 1 + 1) % 1, dz = (h - depth * .26) / (depth * .46); on = Math.hypot((f - .5) * 2, dz * 1.4) > 1.05 || f < .12; }
        else if (!on) on = ((u / 3.1) % 1 + 1) % 1 < .18;
        if (!on) continue;
        const p = ax === 'y' ? T3(u, at, z) : T3(at, u, z);
        plot(p[0], p[1], p[2], h > depth * .72 && at > 0 ? rI[4] : c, ax === 'y' ? F.LEFT : F.RIGHT);
      }
      PX.curEmit = 0;
    }
    // the deck: a square ring round the central well
    for (let x = -R; x <= R + 1e-6; x += st) for (let y = -R; y <= R + 1e-6; y += st) {
      if (Math.abs(x) < well && Math.abs(y) < well) continue;
      const p = T3(x, y, zt);
      plotL(p[0], p[1], p[2], rDeck, 3.2 + ((((x + y) / 2.6) % 1 + 1) % 1 < .15 ? -.5 : 0), F.UP, K.SOLID);
    }
    // the railing round its edge
    const rc = rI[1];
    for (let u = -R; u <= R + 1e-6; u += 2.4) for (const [a, b] of [[T3(u, R, zt), T3(u, R, zt + 1.6)], [T3(R, u, zt), T3(R, u, zt + 1.6)]]) bar(a, b, rc);
    for (const [a, b] of [[T3(-R, R, zt + 1.6), T3(R, R, zt + 1.6)], [T3(R, -R, zt + 1.6), T3(R, R, zt + 1.6)]]) bar(a, b, rI[2], E.gold);
  }

  /* ======================================================================
     facades along a path (straight runs and rounded corners)
     ====================================================================== */
  function mkPath(segs) {
    let total = 0;
    for (const g of segs) { g.len = g.arc ? Math.abs(g.a1 - g.a0) * g.r : Math.hypot(g.x1 - g.x0, g.y1 - g.y0); g.s0 = total; total += g.len; }
    const at = s => {
      let g = segs[segs.length - 1];
      for (const h of segs) if (s <= h.s0 + h.len) { g = h; break; }
      const u = clamp((s - g.s0) / (g.len || 1), 0, 1);
      if (g.arc) { const a = lerp(g.a0, g.a1, u), c = Math.cos(a), si = Math.sin(a); return [g.cx + c * g.r, g.cy + si * g.r, c, si]; }
      return [lerp(g.x0, g.x1, u), lerp(g.y0, g.y1, u), g.nx, g.ny];
    };
    return { segs, total, at };
  }
  // a block's visible faces: 'y' (front only), 'x' (side only) or 'yx' (front, rounded corner, side)
  function fpRect(x0, y0, x1, y1, r, sides) {
    if (sides === 'y') return mkPath([{ x0, y0: y1, x1, y1, nx: 0, ny: 1 }]);
    if (sides === 'x') return mkPath([{ x0: x1, y0: y1, x1, y1: y0, nx: 1, ny: 0 }]);
    return mkPath([
      { x0, y0: y1, x1: x1 - r, y1, nx: 0, ny: 1 },
      { arc: true, cx: x1 - r, cy: y1 - r, r, a0: Math.PI / 2, a1: 0 },
      { x0: x1, y0: y1 - r, x1, y1: y0, nx: 1, ny: 0 },
    ]);
  }
  // paint a surface that follows the path: fn(s, z) -> [ramp, level offset, kind, emitter, extra offset] or null
  function skin(fp, s0, s1, z0, z1, fn, off = 0) {
    const st = PX.step();
    for (let s = s0; s <= s1 + 1e-6; s += st) {
      const [x, y, nx, ny] = fp.at(s), L0 = level(nx, ny, 0), f = ny >= nx ? F.LEFT : F.RIGHT;
      for (let z = z0; z <= z1 + 1e-6; z += st) {
        const r = fn(s, z);
        if (!r) continue;
        PX.curEmit = r[3] || 0;
        const o = off + (r[4] || 0);
        plotL(x + nx * o, y + ny * o, z, r[0], L0 + r[1], f, r[2] || K.SOLID);
      }
    }
    PX.curEmit = 0;
  }
  // a moulding or balcony slab that sticks out from the facade
  function ledge(fp, s0, s1, z, depth, th, color, lTop = 0) {
    const rp = ramp(color), st = PX.step();
    for (let s = s0; s <= s1 + 1e-6; s += st) {
      const [x, y, nx, ny] = fp.at(s), L0 = level(nx, ny, 0), f = ny >= nx ? F.LEFT : F.RIGHT;
      for (let d = 0; d <= depth + 1e-6; d += st) plotL(x + nx * d, y + ny * d, z, rp, 3.4 + lTop, F.UP, K.SOLID);
      for (let zz = z - th; zz <= z + 1e-6; zz += st) plotL(x + nx * depth, y + ny * depth, zz, rp, L0 + (zz > z - th * .45 ? .35 : -.25), f, K.SOLID);
    }
  }
  // a wrought-iron railing: balusters, two rails and a row of scrolls
  function railing(fp, s0, s1, z, off, h) {
    const rB = ramp([66, 66, 76]), st = PX.step();
    for (let s = s0 + .04; s <= s1 - .02; s += .15) {
      const [x, y, nx, ny] = fp.at(s), px = x + nx * off, py = y + ny * off;
      line([px, py, z], [px, py, z + h], rB[ny >= nx ? 2 : 1]);
    }
    for (let s = s0; s <= s1 + 1e-6; s += st) {
      const [x, y, nx, ny] = fp.at(s), px = x + nx * off, py = y + ny * off;
      plot(px, py, z + h, rB[3]);
      plot(px, py, z + .05, rB[2]);
      if ((((s / .17) % 1) + 1) % 1 < .5) plot(px, py, z + h * .62 + Math.sin(s * 37) * .05, rB[2]);
    }
  }
  // a mansard roof swept along the path: brisis (steep), terrasson (shallow); prof = [[inset, z], ...]
  function sweep(fp, s0, s1, zc, color, prof, tex) {
    const rp = ramp(color), st = PX.step();
    for (let j = 0; j < prof.length - 1; j++) {
      const [i0, z0] = prof[j], [i1, z1] = prof[j + 1], di = i1 - i0, dz = z1 - z0, l = Math.hypot(di, dz), nt = Math.max(1, Math.ceil(l / st));
      const cn = dz / l, cu = di / l;
      for (let s = s0; s <= s1 + 1e-6; s += st) {
        const [x, y, nx, ny] = fp.at(s), L = level(nx * cn, ny * cn, cu);
        for (let q = 0; q <= nt; q++) {
          const t = q / nt, ins = i0 + di * t, z = z0 + dz * t;
          plotL(x - nx * ins, y - ny * ins, zc + z, rp, L + (tex ? tex(s, z) : 0), cu > .6 ? F.UP : F.ROUND, K.ROOF);
        }
      }
    }
  }
  const zincTex = (s, z) => ((((s / .19) % 1) + 1) % 1 < .16 ? -.6 : 0) + (hash((s * 30) | 0, (z * 9) | 0) - .5) * .25;

  /* ======================================================================
     a Haussmann building
     ====================================================================== */
  // floors (units at a 6.0 cornice): shop, entresol, the balconied second, third, fourth, the balconied fifth
  const FLOORS = [
    { z0: 0, z1: 1.3 },
    { z0: 1.3, z1: 2.05, wz: 1.44, wh: .42 },
    { z0: 2.05, z1: 3.1, wz: 2.15, wh: .8, hood: true, balcony: .3 },
    { z0: 3.1, z1: 4.05, wz: 3.2, wh: .72, guard: true },
    { z0: 4.05, z1: 4.95, wz: 4.14, wh: .66, guard: true },
    { z0: 4.95, z1: 5.8, wz: 5.04, wh: .58, balcony: .26 },
  ];
  const MANSARD = [[.2, 0], [.52, 1.2], [1.5, 1.45]];
  const profZ = ins => {
    if (ins <= MANSARD[0][0]) return 0;
    for (let j = 0; j < MANSARD.length - 1; j++) {
      const [i0, z0] = MANSARD[j], [i1, z1] = MANSARD[j + 1];
      if (ins <= i1) return lerp(z0, z1, (ins - i0) / (i1 - i0));
    }
    return MANSARD[MANSARD.length - 1][1];
  };
  // b: { x0, y0, x1, y1, r, sides, hc (cornice height), stone, shops: per-bay kind, shopC, door (bay), stacks }
  function haussmann(b) {
    const fp = fpRect(b.x0, b.y0, b.x1, b.y1, b.r || 0, b.sides);
    const n = b.bays || Math.max(2, Math.round(fp.total / 1.02)), bw = fp.total / n, f = b.hc / 6.0;
    const rS = ramp(b.stone || STONE), rF = ramp(CREAM), rG = ramp([92, 106, 128]), rShop = ramp(b.shopC || [52, 70, 64]), rDk = ramp([40, 38, 46]);
    const rSign = ramp([236, 214, 150]), rDoor = ramp(b.doorC || [60, 78, 66]);
    const wins = new Map();
    const winE = (k, i) => { const key = k * 10 + i; if (!wins.has(key)) wins.set(key, emitter([255, 204 + (hash(k, i) * 20 | 0), 128 + (hash(i, k) * 30 | 0)], 'window', { p: .55 })); return wins.get(key); };
    const shopE = emitter(b.shopLit || [255, 214, 150], 'window', { p: .92 });
    b.fp = fp; b.bw = bw; b.n = n;
    const kinds = k => (b.shops ? b.shops[k % b.shops.length] : 'shop');
    // the facade
    skin(fp, 0, fp.total, 0, b.hc - .2 * f, (s, z) => {
      const k = Math.min(n - 1, Math.floor(s / bw)), u = s - (k + .5) * bw, zf = z / f;
      // ground floor: shopfronts, the carriage door, rusticated piers
      if (zf < 1.3) {
        const kd = k === b.door ? 'door' : kinds(k);
        if (kd === 'door') {
          if (Math.abs(u) < .32 && (zf < .95 || Math.hypot(u, zf - .95) < .32)) return [rDoor, (Math.abs(u) < .02 ? -.8 : 0) + ((zf * 5 | 0) % 2 ? .2 : -.1)];
          if (Math.abs(u) < .4 && zf < 1.32 && (zf < .95 || Math.hypot(u, zf - .95) < .4)) return [rS, .5];
        } else if (kd === 'shop' || kd === 'cafe') {
          if (Math.abs(u) < bw * .46) {
            if (zf > 1.0 && zf < 1.22) { const letter = Math.abs(u) < bw * .3 && (((u * 14 + 9) | 0) % 2) && zf > 1.06 && zf < 1.16; return letter ? [rSign, .3] : [rShop, .1]; }
            if (zf > .94) return [rShop, -.3];
            if (Math.abs(u) > bw * .4 || zf < .1) return [rShop, zf < .1 ? -.2 : .2];
            if (Math.abs(u - bw * .16) < .02 && zf < .9) return [rShop, 0];
            return [rG, (zf > .7 ? .4 : 0) + (u < 0 ? .2 : 0), K.GLASS, shopE];
          }
        }
        return [rS, (((zf / .2) % 1) < .16 ? -.7 : .1) + (hash((s * 7) | 0, (z * 5) | 0) - .5) * .2];
      }
      // floors above: windows with frames, a mullion, a transom, a pale surround; hoods on the second floor
      for (let i = 1; i < FLOORS.length; i++) {
        const fl = FLOORS[i];
        if (zf < fl.z0 || zf >= fl.z1) continue;
        const w = (i === 2 ? .46 : i === 1 ? .4 : .42), wz = fl.wz, wh = fl.wh, top = wz + wh;
        if (Math.abs(u) < w / 2 && zf >= wz && zf <= top) {
          const edge = Math.abs(u) > w / 2 - .05 || zf > top - .05 || zf < wz + .03;
          const mull = Math.abs(u) < .022 || Math.abs(zf - (wz + wh * .7)) < .02;
          if (edge || mull) return [rF, mull ? 0 : .2];
          return [rG, (zf > wz + wh * .7 ? .5 : 0) + (u < 0 ? .25 : 0), K.GLASS, winE(k, i)];
        }
        if (Math.abs(u) < w / 2 + .07 && zf >= wz - .04 && zf <= top + .07) return [rS, .45];
        if (fl.hood && Math.abs(u) < w / 2 + .12 && zf > top + .1 && zf < top + .19) return [rS, zf > top + .16 ? .8 : -.4];
        if (i === 1) return [rS, (((zf / .2) % 1) < .16 ? -.7 : .1)];
        // ashlar joints
        const row = Math.floor(zf / .31), fa = s / .62 + (row & 1) * .5;
        return [rS, (zf / .31 - row < .1 || fa - Math.floor(fa) < .05 ? -.35 : .05) + (noise(s * 1.3, z * 1.3) - .5) * .3];
      }
      return [rS, 0];
    });
    // string courses, the two continuous balconies, small guards on the third and fourth floors, the cornice
    ledge(fp, 0, fp.total, 1.3 * f, .07, .08, b.stone || STONE, .2);
    for (const fl of FLOORS) {
      if (fl.balcony) { ledge(fp, 0, fp.total, fl.z0 * f, fl.balcony, .09, b.stone || STONE, .1); railing(fp, 0, fp.total, fl.z0 * f, fl.balcony - .03, .34); }
      else if (fl.z0 > 2) ledge(fp, 0, fp.total, fl.z0 * f, .05, .06, b.stone || STONE, .3);
      if (fl.guard) for (let k = 0; k < n; k++) { const sc = (k + .5) * bw; railing(fp, sc - .25, sc + .25, (fl.wz) * f, .06, .26); }
    }
    ledge(fp, 0, fp.total, b.hc, .2, .2 * f, b.stone || STONE, .3);
    // modillions under the cornice
    skin(fp, 0, fp.total, b.hc - .2 * f, b.hc - .12 * f, s => ((((s / .2) % 1) + 1) % 1 < .45 ? [rS, .4] : null), .12);
    // the mansard: zinc brisis with dormers, terrasson, flat top
    sweep(fp, 0, fp.total, b.hc, ZINC, MANSARD, zincTex);
    const zTop = b.hc + MANSARD[MANSARD.length - 1][1];
    const xi1 = b.sides === 'y' ? b.x1 : b.x1 - 1.5, yi1 = b.y1 - 1.5;
    slab(b.x0, b.y0, xi1, yi1, zTop, ZINC, { k: K.ROOF, tex: (x, y) => ((((x / .19) % 1) + 1) % 1 < .14 ? -.7 : 0) + (noise(x * 1.7, y * 1.7) - .5) * .5 - .35 });
    // skylights and a roof hatch
    for (let k = 0; k < (b.skylights || 2); k++) {
      const sx = lerp(b.x0 + .5, xi1 - .9, hash(k, b.x0 * 7 | 0)), sy = lerp(b.y0 + .6, yi1 - .9, hash(k + 3, b.y0 * 5 | 0));
      box(sx, sy, zTop, sx + .45, sy + .3, zTop + .1, [120, 130, 148], { top: [150, 170, 190], topK: K.GLASS });
    }
    for (let k = 0; k < n; k++) dormer(fp, (k + .5) * bw, b.hc, b.stone || STONE, winE(k, 9));
    // the party wall where this building stands above its right-hand neighbour
    if (b.wallTo != null) {
      wall('x', b.x1, b.y0, b.y1, b.wallTo, a => b.hc + profZ(b.y1 - a) - .02, [218, 204, 182], { tex: (a, z) => (noise(a * 1.4, z * .9) - .5) * .7 + (((a / 1.1) % 1 + 1) % 1 < .08 ? -.4 : 0) });
    }
    // chimney stacks with rows of terracotta pots
    for (const [cx, cy, len, ax] of b.stacks || []) stack(cx, cy, zTop, len, ax);
    return b;
  }
  function dormer(fp, sc, zc, stone, e) {
    const [x, y, nx, ny] = fp.at(sc), tx = ny, ty = -nx, rS = ramp(stone), rZ = ramp(ZINC), rG = ramp(KIT.GLASS), rF = ramp(CREAM), st = PX.step();
    const at = (u, d, z) => [x + tx * u - nx * d, y + ty * u - ny * d, z];
    const L0 = level(nx, ny, 0), f = ny >= nx ? F.LEFT : F.RIGHT, hw = .25, z0 = zc + .1, z1 = zc + .82, d0 = .24;
    const brisis = z => .2 + .32 * (z - zc) / 1.2;
    for (let u = -hw; u <= hw + 1e-6; u += st) {
      for (let z = z0; z <= z1 + hw + 1e-6; z += st) {
        const zz = z - z1;
        if (zz > 0 && Math.hypot(u, zz) > hw) continue;
        const win = Math.abs(u) < .14 && z > z0 + .1 && z < z1 - .02;
        const p = at(u, d0, z);
        if (win) {
          const fr = Math.abs(u) < .02 || Math.abs(u) > .12 || z > z1 - .05;
          PX.curEmit = fr ? 0 : e;
          plotL(p[0], p[1], p[2], fr ? rF : rG, L0 + (fr ? .2 : .3), f, fr ? K.SOLID : K.GLASS);
          PX.curEmit = 0;
        } else plotL(p[0], p[1], p[2], rS, L0 + (zz > 0 ? .5 - (Math.hypot(u, zz) > hw - .05 ? .6 : 0) : .25), f, K.SOLID);
      }
      // a little zinc barrel roof running back to the brisis
      const zr = z1 + Math.sqrt(Math.max(0, (hw + .03) ** 2 - u * u));
      for (let d = d0 - .02; d <= brisis(zr) + .02; d += st) { const p = at(u, d, zr); plotL(p[0], p[1], p[2], rZ, 3.1 + (u < 0 ? .3 : 0), F.UP, K.ROOF); }
    }
    // cheeks
    for (const side of [-1, 1]) for (let z = z0; z <= z1 + 1e-6; z += st) for (let d = d0; d <= brisis(z) + 1e-6; d += st) {
      const p = at(side * hw, d, z);
      plotL(p[0], p[1], p[2], rZ, level(tx * side, ty * side, 0), F.ROUND, K.SOLID);
    }
  }
  function stack(cx, cy, z, len, ax) {
    const C = [222, 204, 180], hx = ax === 'y' ? .17 : len / 2, hy = ax === 'y' ? len / 2 : .17, h = .75;
    box(cx - hx, cy - hy, z, cx + hx, cy + hy, z + h, C, { tex: 'plaster' });
    box(cx - hx - .04, cy - hy - .04, z + h, cx + hx + .04, cy + hy + .04, z + h + .06, [200, 186, 168]);
    const nPots = Math.max(2, Math.round(len / .2));
    for (let k = 0; k < nPots; k++) {
      const t = (k + .5) / nPots, px = ax === 'y' ? cx : cx - hx + t * 2 * hx, py = ax === 'y' ? cy - hy + t * 2 * hy : cy;
      revolve(px, py, [[z + h + .06, .065], [z + h + .26, .05], [z + h + .29, .065]], POTS);
    }
  }

  /* ======================================================================
     the quays, the river, the bridge
     ====================================================================== */
  function ground(season) {
    const rPave = ramp([170, 166, 164]), rSett = ramp([128, 126, 134]), rGrav = ramp([216, 198, 160]), rKerb = ramp([200, 194, 186]);
    const lawnC = season === 'winter' ? [112, 128, 84] : season === 'autumn' ? [128, 140, 76] : season === 'spring' ? [108, 156, 76] : [96, 146, 70];
    const rLawn = ramp(lawnC), rLawn2 = ramp(lawnC.map(v => v * .86)), rEspl = ramp([210, 198, 172]);
    const fr = v => ((v % 1) + 1) % 1;
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: (x, y) => ISL(x, y) && !inRiver(y), h: () => 0,
      skirt: { color: [132, 108, 86], lip: [176, 166, 150], bottom: -2.8, fray: true },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const setts = () => { PX.TK.k = K.ROAD; const fy = y / .3, r = Math.floor(fy), fx = x / .3 + (r & 1) * .5; return tone(rSett, (fy - r < .14 || fr(fx) < .12 ? 1.5 : 2.6) + (hash(Math.floor(fx), r) - .5) * .7, ix, iy); };
        const pave = () => { PX.TK.k = K.ROAD; return tone(rPave, 2.7 + (noise(x * .8, y * .8) - .5) * .5 + (hash(ix, iy) - .5) * .3, ix, iy, .4); };
        if (y < Y0) {
          if (y > -2.35) { // the riverside walk: pale gravel with tree pits
            if (Math.abs(fr((x + 1.2) / 4.4) - .5) * 4.4 < .3 && y < -1.85) return tone(ramp([120, 104, 90]), 2.2 + hash(ix, iy), ix, iy);
            return tone(rGrav, 2.8 + (hash(ix, iy) - .5) * .7, ix, iy, .5);
          }
          if (y > BACK_ROAD[0]) {
            if (Math.abs(y - (BACK_ROAD[0] + BACK_ROAD[1]) / 2) < .04 && fr(x / 1.2) < .55) return tone(ramp([236, 234, 226]), 3, ix, iy);
            return setts();
          }
          if (y > BACK_ROAD[0] - .14) return tone(rKerb, 3.1, ix, iy, .4);
          if (x > 2.4) return pave();
          // the Champ de Mars: a pale esplanade under the tower, lawns edged with gravel walks
          const ex = Math.abs(x - TX), ey = Math.abs(y - TY);
          if (Math.max(ex, ey) < 4.6) {
            const g = fr((x - TX) / 1.15) < .06 || fr((y - TY) / 1.15) < .06;
            return tone(rEspl, (g ? 2.0 : 2.9) + (hash(Math.floor(x / 1.15), Math.floor(y / 1.15)) - .5) * .5, ix, iy, .5);
          }
          if (x > -2.7 && x < 1.9 && y > -11.4 && y < -4.6) {
            if (x < -2.2 || x > 1.4 || y < -10.9 || y > -5.1) return tone(rGrav, 2.7 + hash(ix, iy) * .5, ix, iy);
            PX.TK.k = K.GRASS;
            return tone(fbm(x * .7, y * .7) > .5 ? rLawn : rLawn2, 2.4 + (fbm(x * 1.5, y * 1.5) - .5) * 1.2 + (hash(ix, iy) - .5) * .5, ix, iy);
          }
          return tone(rGrav, 2.75 + (hash(ix, iy) - .5) * .6 + (noise(x, y) - .5) * .4, ix, iy, .5);
        }
        // the front bank
        if (y < Y1 + .35) return tone(rKerb, 3, ix, iy, .4);
        if (y < FRONT_ROAD[0]) {
          if (Math.abs(fr((x + 3.3) / 4.4) - .5) * 4.4 < .3 && y > Y1 + .55 && y < Y1 + 1.0) return tone(ramp([120, 104, 90]), 2.2 + hash(ix, iy), ix, iy);
          return pave();
        }
        if (y < FRONT_ROAD[1]) {
          if (x > BX0 - .2 && x < BX1 + .2 && fr(y / .5) < .5 && y > FRONT_ROAD[0] + .2 && y < FRONT_ROAD[1] - .2) return tone(ramp([236, 234, 226]), 3, ix, iy, .3); // zebra
          if (Math.abs(y - (FRONT_ROAD[0] + FRONT_ROAD[1]) / 2) < .04 && fr(x / 1.2) < .55) return tone(ramp([236, 234, 226]), 3, ix, iy);
          return setts();
        }
        if (y < FRONT_ROAD[1] + .4) return tone(rKerb, 3.05, ix, iy, .4);
        // the square: stabilised sand, a paved ring round the carousel, tree pits
        const dc = Math.hypot(x - CAR.x, y - CAR.y);
        if (dc < 2.3 && dc > 1.9) return tone(rKerb, 2.9 + (hash(ix, iy) - .5) * .4, ix, iy, .4);
        if (dc <= 1.9) return pave();
        return tone(rGrav, 2.8 + (hash(ix, iy) - .5) * .6 + (noise(x * .7, y * .7) - .5) * .5, ix, iy, .5);
      },
    });
    // the Seine, cut away where it meets the island's edge
    terrain({
      x0: -14, x1: 14, y0: Y0, y1: Y1, inside: (x, y) => ISL(x, y) && inRiver(y), h: () => WL, k: K.WATER,
      skirt: { bottom: -2.8, band: zz => (zz > WL - .95 ? [58, 92, 94] : zz > WL - 1.3 ? [72, 80, 76] : [132, 108, 86]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const v = .35 + Math.min(y - Y0, Y1 - y) / (Y1 - Y0) * .6 + (noise(x * .45, y * 1.3) - .5) * .4;
        return rgb(...SEINE[clamp(Math.floor(v * 3.4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
    // the back quay wall: limestone with a dark tide band, mooring rings, a parapet on top
    wall('y', Y0, -13.6, 13.6, WL, WL + .28, [104, 110, 96], { tex: 'stone' });
    wall('y', Y0, -13.6, 13.6, WL + .28, 0, QUAY, { tex: 'stone' });
    for (let x = -12.4; x < 13; x += 2.2) if (x < BX0 - .3 || x > BX1 + .3) { const p = [x, Y0 + .03, WL + .45]; for (let a = 0; a < 6.28; a += .5) plot(p[0] + Math.cos(a) * .1, p[1], p[2] + Math.sin(a) * .1, rgb(60, 56, 52), F.LEFT); }
    for (const [a0, a1] of [[-13.2, BX0], [BX1, 13.2]]) {
      box(a0, -1.75, 0, a1, Y0, .52, QUAY, { tex: 'ashlar', top: [222, 214, 198] });
    }
    // the front quay's parapet, carrying the bouquinistes' boxes
    for (const [a0, a1] of [[-12.8, BX0], [BX1, 12.4]]) box(a0, Y1, 0, a1, Y1 + .35, .5, QUAY, { tex: 'ashlar', top: [222, 214, 198] });
  }

  // Pont d'Iéna: five segmental arches on piers with cutwaters, a balustrade, lamps, eagles on the piers
  function pont() {
    const S = [222, 212, 192], rS = ramp(S), st = PX.step(), PW = .42, span = (Y1 - Y0 - 4 * PW) / 5;
    const arches = [];
    for (let k = 0; k < 5; k++) { const a = Y0 + k * (span + PW); arches.push([a, a + span]); }
    const archZ = y => {
      for (const [a, b] of arches) if (y >= a && y <= b) { const u = (y - (a + b) / 2) / (span / 2); return WL + .1 + .44 * Math.sqrt(Math.max(0, 1 - u * u)); }
      return null;
    };
    for (let y = Y0; y <= Y1 + 1e-6; y += st) {
      const az = archZ(y);
      // the face on the +x side
      for (let z = WL; z <= 0; z += st) {
        if (az !== null && z < az) continue;
        const ring = az !== null && z - az < .13;
        const band = z > -.16;
        plotL(BX1, y, z, rS, level(1, 0, 0) + (ring ? 1.4 : band ? 1.1 : .75 + PX.TEX.ashlar(y, z) * .6), F.RIGHT, K.SOLID);
      }
      // the soffit of each arch, in shade
      if (az !== null) for (let x = BX0; x <= BX1; x += st) plotL(x, y, az, rS, 1.2 + (((x / .3) | 0) % 2 ? .3 : 0) - (x < BX1 - .5 ? .5 : 0), F.ROUND, K.SOLID);
      // the deck: road in setts, pavements, balustrades with a coping
      for (let x = BX0; x <= BX1 + 1e-6; x += st) {
        const pav = x < BX0 + .42 || x > BX1 - .42;
        if (pav) plotL(x, y, 0, ramp([182, 176, 170]), 3.2 + (hash(x * 9 | 0, y * 9 | 0) - .5) * .4, F.UP, K.ROAD);
        else { const r = Math.floor(y / .3), fx = x / .3 + (r & 1) * .5; plotL(x, y, 0, ramp([128, 126, 134]), (y / .3 - r < .14 || fx % 1 < .12 ? 1.6 : 2.7) + (hash(fx | 0, r) - .5) * .6, F.UP, K.ROAD); }
      }
      for (const px of [BX0, BX1 - .14]) {
        const baluster = (((y / .16) % 1) + 1) % 1 < .55;
        for (let x = px; x <= px + .14; x += st) for (let z = 0; z <= .5; z += st) {
          const cop = z > .42, base = z < .08;
          if (!cop && !base && !baluster) continue;
          plotL(x, y, z, rS, (x > px + .1 ? level(1, 0, 0) : cop ? 3.5 : 2.6) + (cop ? .3 : 0), x > px + .1 ? F.RIGHT : F.UP, K.SOLID);
        }
      }
    }
    // piers with rounded cutwaters on the downstream side, and an eagle on each
    for (let k = 1; k < 5; k++) {
      const yc = arches[k][0] - PW / 2;
      for (let a = -Math.PI / 2; a <= Math.PI / 2; a += .2) {
        for (let z = WL; z <= WL + .55; z += st) plotL(BX1 + Math.cos(a) * .22, yc + Math.sin(a) * PW / 2, z, rS, level(Math.cos(a), Math.sin(a), 0) + PX.TEX.ashlar(a, z) * .5, F.ROUND, K.SOLID);
      }
      revolve(BX1, yc, [[WL + .55, .2], [WL + .66, .12], [WL + .7, 0]], S);
      sphere(BX1 + .06, yc, -.32, .1, [150, 128, 92], 'solid');
      sphere(BX1 + .1, yc, -.24, .06, [176, 150, 100], 'solid');
    }
    // lamps along the parapets
    for (const y of [Y0 + .9, (Y0 + Y1) / 2, Y1 - .9]) lamp(BX1 - .1, y, 1.7, { iron: [44, 52, 50] });
    // the equestrian statues at the front end
    for (const x of [BX0 - .45, BX1 + .45]) {
      box(x - .38, Y1 + .05, 0, x + .38, Y1 + .85, .9, [200, 190, 170], { tex: 'ashlar' });
      box(x - .43, Y1, .9, x + .43, Y1 + .9, 1.0, [214, 204, 186]);
      const Bz = [96, 104, 92];
      capsule([x, Y1 + .2, 1.42], [x, Y1 + .75, 1.42], .14, .12, Bz);
      capsule([x, Y1 + .75, 1.42], [x, Y1 + .45, 1.72], .07, .06, Bz);
      sphere(x, Y1 + 1.0, 1.74, .08, Bz, 'solid');
      for (const [dy, dx] of [[.25, -.07], [.28, .07], [.68, -.07], [.7, .07]]) line([x + dx, Y1 + dy, 1.0], [x + dx, Y1 + dy, 1.36], rgb(70, 76, 68));
      capsule([x, Y1 + .45, 1.5], [x, Y1 + .48, 1.84], .07, .06, Bz);
      sphere(x, Y1 + .5, 1.9, .06, Bz, 'solid');
    }
  }

  /* ======================================================================
     the street furniture
     ====================================================================== */
  // a bouquiniste's box on the parapet: closed (a lid), or open with its lid raised and prints pinned inside
  function bouquinBox(x, open, seed) {
    const G = [46, 92, 70], z = .5, y0 = Y1 - .02, y1 = Y1 + .35, w = .55;
    if (!open) {
      box(x - w, y0, z, x + w, y1, z + .3, G, { top: [56, 104, 80] });
      quad([x - w, y0, z + .3], [2 * w, 0, 0], [0, y1 - y0, .06], G, { tex: (a, v) => (((a / .5) % 1) < .06 ? -.5 : 0) });
      return;
    }
    box(x - w, y0 + .05, z, x + w, y1, z + .2, G);
    // books on the shelf: spines in many colours
    const cols = [[200, 60, 50], [230, 200, 120], [60, 90, 150], [236, 230, 214], [120, 70, 60], [90, 130, 90]];
    for (let a = x - w + .04; a < x + w - .04; a += .06) {
      const c = cols[(hash((a * 50) | 0, seed) * cols.length) | 0];
      box(a, y0 + .1, z + .2, a + .05, y1 - .05, z + .2 + .06 + hash((a * 50) | 0, seed + 1) * .07, c);
    }
    // the raised lid, a green board hung with prints
    wall('y', y0 + .02, x - w, x + w, z + .2, z + .95, G, { tex: (a, zz) => (((a - x + w) / (2 * w) * 4 % 1 < .08) ? -.4 : 0) });
    for (let k = 0; k < 4; k++) {
      const a = x - w + .1 + k * .26, c = cols[(hash(k, seed + 3) * cols.length) | 0];
      KIT.paint('y', y0 + .02, a, a + .18, z + .42 + (k % 2) * .1, z + .72 + (k % 2) * .1, hash(k, seed) > .5 ? [236, 226, 196] : c, () => 0, { off: .03 });
    }
  }
  // the Guimard entrance: a stair going down, a cast-iron balustrade, two stems with red lamps and the sign
  function metro(mx, my) {
    const G = [62, 104, 78], rG = ramp(G), st = PX.step(), hx = .5, y0 = my - 1.3, y1 = my + .9;
    // the stairwell: its far walls and the steps going down
    wall('y', y0, mx - hx, mx + hx, -1.2, 0, [150, 142, 132], { tex: 'ashlar' });
    wall('x', mx - hx, y0, y1, -1.2, 0, [120, 114, 108], { tex: 'ashlar' });
    for (let k = 0; k < 9; k++) {
      const ya = y1 - k * (y1 - y0) / 9, z = -(k + 1) * .13;
      slab(mx - hx, ya - (y1 - y0) / 9, mx + hx, ya, z, [164, 156, 146]);
      wall('y', ya, mx - hx, mx + hx, z, z + .13, [120, 112, 104]);
    }
    // the balustrade: posts, rails and Guimard's shield motifs
    const rail = (a, b) => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .22);
      for (let k = 0; k <= n; k++) {
        const t = k / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t);
        line([x, y, 0], [x, y, .56], rG[k % 3 === 0 ? 3 : 2]);
        if (k < n) {
          const x2 = lerp(a[0], b[0], (k + .5) / n), y2 = lerp(a[1], b[1], (k + .5) / n);
          for (let q = 0; q < 8; q++) { const an = q / 8 * 6.283; plot(x2 + Math.cos(an) * .06 * (b[0] !== a[0] ? 1 : 0), y2 + Math.cos(an) * .06 * (b[1] !== a[1] ? 1 : 0), .3 + Math.sin(an) * .08, rG[3]); }
        }
      }
      line([a[0], a[1], .56], [b[0], b[1], .56], rG[3]);
      line([a[0], a[1], .1], [b[0], b[1], .1], rG[2]);
    };
    rail([mx - hx - .05, y0 - .05], [mx + hx + .05, y0 - .05]);
    rail([mx - hx - .05, y0 - .05], [mx - hx - .05, y1]);
    rail([mx + hx + .05, y0 - .05], [mx + hx + .05, y1]);
    // the two stems: they rise, lean in, and end in an orange-red lamp
    for (const sd of [-1, 1]) {
      let prev = [mx + sd * (hx + .05), y1, 0];
      for (let k = 1; k <= 14; k++) {
        const t = k / 14, p = [mx + sd * (hx + .05 - .2 * t * t), y1 + .04 * Math.sin(t * 3), 2.25 * t + .12 * Math.sin(t * Math.PI)];
        capsule(prev, p, .045 - t * .015, .04 - t * .015, G);
        prev = p;
      }
      withEmit(E.metroLamp, () => { sphere(prev[0], prev[1], prev[2] + .12, .11, [236, 106, 56], 'solid'); sphere(prev[0], prev[1], prev[2] + .02, .07, [214, 80, 44], 'solid'); });
      light(prev[0], prev[1], prev[2], 2.2, [255, 150, 90], .7);
    }
    // the sign between them: pale letters on dark enamel, in a cast-iron frame
    KIT.paint('y', y1 + .02, mx - .3, mx + .3, 1.72, 1.92, [44, 70, 60], (a, z) => ((((a - mx) / .05) | 0) % 2 && z > 1.77 && z < 1.87 ? null : 0), { off: .02 });
    withEmit(E.metroSign, () => KIT.paint('y', y1 + .02, mx - .28, mx + .28, 1.76, 1.88, [236, 210, 140], (a, z) => ((((a - mx) / .05) | 0) % 2 ? .3 : null), { off: .03 }));
    line([mx - .32, y1 + .03, 1.94], [mx + .32, y1 + .03, 1.94], rG[3]);
  }
  // a Morris column: a drum of posters under a little dome
  function morris(x, y) {
    const G = [58, 96, 74], st = PX.step();
    revolve(x, y, [[0, .42], [.16, .42], [.16, .36]], G);
    const cols = [[226, 70, 56], [236, 214, 120], [70, 110, 170], [240, 236, 226], [200, 120, 160], [90, 150, 110], [40, 40, 50]];
    const r = .36;
    for (let z = .16; z <= 2.0; z += st) for (let a = 0; a < 6.283; a += st / r) {
      const nx = Math.cos(a), ny = Math.sin(a);
      if (nx * .61 + ny * .61 < -.1) continue;
      const col = Math.floor(a / .55), row = Math.floor((z - .16) / .52);
      const edge = ((a / .55) % 1) < .07 || (((z - .16) / .52) % 1) < .06;
      const c = cols[(hash(col, row * 7 + 1) * cols.length) | 0];
      plotL(x + nx * r, y + ny * r, z, ramp(edge ? [236, 230, 214] : c), level(nx, ny, 0) + (edge ? .2 : ((z * 10) | 0) % 3 === 0 ? .3 : 0), F.ROUND, K.SOLID);
    }
    revolve(x, y, [[2.0, .4], [2.2, .42], [2.2, .38], [2.36, .36], [2.5, .28], [2.62, .14], [2.66, 0]], G, { tex: (a, z) => (((a * 4) % 1 + 1) % 1 < .15 ? -.5 : 0) });
    sphere(x, y, 2.72, .06, [214, 180, 90], 'solid');
  }
  // a newspaper kiosk: dark green, magazines on its faces, a little domed roof
  function kiosk(x, y) {
    const G = [50, 86, 66], st = PX.step(), cols = [[226, 70, 56], [236, 214, 120], [70, 110, 170], [240, 236, 226], [200, 120, 160]];
    box(x - .45, y - .35, 0, x + .45, y + .35, 1.3, G, { noTop: true });
    for (const [ax, at, a0, a1] of [['y', y + .35, x - .38, x + .38], ['x', x + .45, y - .28, y + .28]]) {
      KIT.paint(ax, at, a0, a1, .35, 1.15, [236, 230, 214], (a, z) => {
        const c = Math.floor((a - a0) / .19), r = Math.floor((z - .35) / .27), fa = ((a - a0) / .19) % 1, fz = ((z - .35) / .27) % 1;
        return fa < .12 || fz < .1 ? null : (hash(c, r * 3 + (ax === 'y' ? 1 : 2)) - .5) * 1.4;
      }, { off: .02 });
      for (let k = 0; k < 4; k++) { const a = a0 + .05 + k * .19; KIT.paint(ax, at, a, a + .14, .38 + (k % 2) * .27, .58 + (k % 2) * .27, cols[(hash(k, x * 9 | 0) * 5) | 0], () => 0, { off: .03 }); }
    }
    box(x - .55, y - .45, 1.3, x + .55, y + .45, 1.42, G);
    revolve(x, y, [[1.42, .5], [1.6, .4], [1.78, .18], [1.84, 0]], G, { tex: (a, z) => (((a * 4) % 1 + 1) % 1 < .15 ? -.5 : 0) });
    sphere(x, y, 1.9, .05, [214, 180, 90], 'solid');
    void st;
  }
  // a Wallace fountain: four caryatids carrying a little dome
  function wallace(x, y) {
    const G = [52, 90, 70];
    revolve(x, y, [[0, .3], [.12, .3], [.12, .22], [.5, .16], [.56, .22], [.6, .22]], G);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .78; capsule([x + Math.cos(a) * .13, y + Math.sin(a) * .13, .6], [x + Math.cos(a) * .13, y + Math.sin(a) * .13, .98], .06, .045, G); sphere(x + Math.cos(a) * .13, y + Math.sin(a) * .13, 1.03, .05, G, 'solid'); }
    revolve(x, y, [[1.06, .26], [1.12, .24], [1.25, .14], [1.32, .02]], G, { tex: (a, z) => (((a * 5) % 1 + 1) % 1 < .2 ? -.4 : 0) });
    sphere(x, y, 1.36, .04, G, 'solid');
  }
  // the carousel: a striped canopy over a turning platform (horses are drawn in life())
  const CAR = { x: 4.4, y: 10.1, r: 1.5 };
  function carousel() {
    const { x, y, r } = CAR, RED = [196, 52, 56], CR = [240, 232, 210];
    revolve(x, y, [[0, r + .08], [.24, r + .08], [.24, r]], [150, 104, 70]);
    slab(x - r, y - r, x + r, y + r, .24, [150, 110, 76], { tex: (a, b) => (Math.hypot(a - x, b - y) > r ? -9 : ((((Math.atan2(b - y, a - x) / .4) % 1) + 1) % 1 < .1 ? -.5 : 0)) });
    withEmit(E.bulbs, () => revolve(x, y, [[.24, .3], [1.95, .26]], [214, 180, 110], { tex: (a, z) => ((z * 6 | 0) % 2 ? .3 : -.2) }));
    // the canopy: a striped cone with a scalloped valance and a gold finial
    revolve(x, y, [[1.95, r + .12], [2.15, r + .12]], RED, { tex: (a, z, ang) => (((ang * 8 / Math.PI) | 0) % 2 ? .3 : -.3) });
    revolve(x, y, [[2.15, r + .15], [2.85, .25]], CR, { tex: (a, z, ang) => ((((ang * 8 / Math.PI) | 0) % 2) ? .2 : -1.3) });
    for (let a = 0; a < 6.283; a += .26) {
      const px = x + Math.cos(a) * (r + .12), py = y + Math.sin(a) * (r + .12);
      if (Math.cos(a) + Math.sin(a) < -.3) continue;
      sphere(px, py, 1.92, .07, (((a / .26) | 0) % 2) ? RED : CR, 'solid');
      withEmit(E.bulbs, () => plot(px, py, 2.02, rgb(250, 230, 170)));
    }
    revolve(x, y, [[2.85, .25], [3.05, .18], [3.1, 0]], RED);
    sphere(x, y, 3.18, .09, [236, 196, 96], 'solid');
    light(x, y, 1.6, 3.2, [255, 200, 130], .8);
  }
  function plane(x, y, season, seed, sc = 1) {
    const leaves = { summer: 'summer', autumn: 'gold', spring: 'spring', winter: null }[season];
    tree(x, y, { scale: sc, leaves: leaves || 'summer', bare: !leaves, seed, h: 2.7, bark: [170, 160, 132], count: 120 });
    if (!leaves) { // winter: a fine crown of bare twigs
      const rb = ramp([120, 104, 92]);
      for (let k = 0; k < 9; k++) {
        const a = hash(k, seed) * 6.283, l = (.7 + hash(k, seed + 1) * .7) * sc, z0 = (2.2 + hash(k, seed + 2) * .7) * sc;
        line([x, y, z0], [x + Math.cos(a) * l, y + Math.sin(a) * l, z0 + (.9 + hash(k, seed + 3) * .7) * sc], rb[2]);
      }
    }
  }
  // café furniture: a round marble table and two rattan chairs facing the street
  function bistro(x, y) {
    const R = [196, 150, 92];
    cylinder(x, y, 0, .4, .025, [44, 44, 48]);
    revolve(x, y, [[.4, .16], [.43, .16], [.43, 0]], [232, 226, 214]);
    for (const dx of [-.28, .28]) {
      box(x + dx - .1, y + .12, .26, x + dx + .1, y + .32, .3, R, { tex: (a, z) => (((a * 25) | 0) % 2 ? .3 : -.3) });
      box(x + dx - .1, y + .1, .3, x + dx + .1, y + .14, .56, R, { tex: (a, z) => (((a * 25 + z * 25) | 0) % 2 ? .3 : -.3) });
      for (const ex of [-.08, .08]) line([x + dx + ex, y + .3, 0], [x + dx + ex, y + .3, .26], rgb(120, 86, 52));
    }
  }

  /* ======================================================================
     the build
     ====================================================================== */
  let tower = [], mirror = [];   // the tower's pixels (for the sparkle) and the river pixels that reflect it
  let B3 = null;
  function build(look) {
    const season = look.season || 'winter';
    tower = null;
    E = {
      gold: emitter([255, 186, 84], 'lamp'), goldDim: emitter([240, 156, 62], 'lamp'), goldDeep: emitter([204, 118, 46], 'lamp'),
      glass: emitter([255, 226, 170], 'lamp'), beaconLamp: emitter([255, 250, 220], 'lamp'), aviation: emitter([255, 70, 50], 'lamp'),
      metroLamp: emitter([255, 130, 70], 'lamp'), metroSign: emitter([255, 220, 150], 'lamp'), bulbs: emitter([255, 226, 160], 'lamp'),
      cafe: emitter([255, 196, 120], 'lamp'), pharma: emitter([70, 255, 120], 'neon'), tabac: emitter([255, 70, 60], 'neon'),
      boat: emitter([255, 220, 160], 'lamp'), head: emitter([255, 246, 210], 'lamp'), tail: emitter([255, 40, 40], 'lamp'),
    };
    ground(season);

    tagged('eiffel', eiffel);
    light(TX, TY, .3, 5.2, [255, 190, 110], .75);
    tagged('pont', pont);

    // the Haussmann row on the quay
    PX.curTag = tagOf('haussmann');
    haussmann({ x0: 3.0, y0: -9.4, x1: 6.0, y1: YF, sides: 'y', hc: 6.0, shops: ['shop', 'shop'], door: 1, shopC: [36, 62, 92], wallTo: 5.2, stone: [224, 214, 192], stacks: [[3.15, -7.2, 2.6, 'y'], [5.85, -7.4, 2.4, 'y'], [4.4, -8.9, 1.2, 'x']] });
    haussmann({ x0: 6.0, y0: -9.4, x1: 8.9, y1: YF, sides: 'y', hc: 5.2, shops: ['shop', 'shop', 'shop'], door: 0, shopC: [120, 36, 40], stone: [230, 216, 190], stacks: [[8.75, -7.4, 2.4, 'y'], [7.4, -8.9, 1.4, 'x']], skylights: 3 });
    B3 = haussmann({ x0: 8.9, y0: -9.4, x1: 12.2, y1: YF, r: 1.1, sides: 'yx', hc: 6.3, shops: ['shop', 'cafe', 'cafe', 'cafe', 'cafe', 'shop'], door: 0, shopC: [40, 40, 46], stone: [222, 208, 180], stacks: [[10.2, -8.9, 2.0, 'x'], [9.05, -7.4, 2.2, 'y']] });
    // the front-left block across the river
    const B4 = haussmann({ x0: -12.0, y0: 7.4, x1: -9.4, y1: 11.0, r: 1.0, sides: 'yx', hc: 6.0, shops: ['shop', 'shop', 'shop', 'shop', 'shop', 'shop'], door: 5, shopC: [70, 96, 60], stone: [232, 218, 190], stacks: [[-11.0, 8.6, 1.6, 'y'], [-11.5, 7.6, .8, 'x']], skylights: 1 });
    PX.curTag = 0;
    // signs: a pharmacy cross and the tabac's red "carrot"
    { const x = 3.9, y = YF + .05;
      box(x - .02, y, 1.62, x + .02, y + .5, 1.66, BLACK);
      withEmit(E.pharma, () => KIT.paint('x', x, y + .12, y + .5, 1.3, 1.68, [60, 170, 90], (a, z) => (Math.abs(a - (y + .31)) < .06 || Math.abs(z - 1.49) < .06 ? .3 : null), { off: .01 })); }
    { const fp = B3.fp, [x, y, nx, ny] = fp.at(fp.segs[1].s0 + fp.segs[1].len / 2);
      const px = x + nx * .5, py = y + ny * .5;
      line([x, y, 1.9], [px, py, 1.9], rgb(40, 40, 44));
      withEmit(E.tabac, () => { for (let k = 0; k < 5; k++) sphere(px, py, 1.62 + k * .06 - (k > 2 ? (k - 2) * .0 : 0), .1 - Math.abs(k - 2) * .025, [200, 40, 40], 'solid'); }); }

    // the café on the rounded corner: a red awning that wraps round it, tables and chairs on the pavement
    tagged('cafe', () => cafe(B3, season));

    // trees and lamps on both quays
    for (const x of [-1.2, 3.2, 7.6, 12.0]) plane(x, -2.05, season, (x * 7) | 0, .95);
    for (const x of [-11.3, 1.1, 5.5, 9.9]) plane(x, Y1 + .78, season, (x * 13) | 0, 1.0);
    for (const x of [1.0, 5.4, 9.8]) lamp(x, -2.05, 2.5, { iron: [40, 52, 48] });
    for (const x of [-1.1, 3.3, 7.7]) lamp(x, Y1 + .75, 2.5, { iron: [40, 52, 48] });
    for (const [x, y] of [[-4.4, 8.4], [7.6, 7.8], [-7.6, 11.4]]) lamp(x, y, 2.5, { iron: [40, 52, 48] });

    // the bouquinistes along the front parapet
    tagged('bouquinistes', () => {
      let k = 0;
      for (let x = -4.4; x < 12; x += 1.25, k++) bouquinBox(x, k % 3 !== 1, k);
    });

    // the square
    tagged('metro', () => metro(-3.0, 10.3));
    morris(8.6, 9.0);
    wallace(-6.2, 8.4);
    carousel();
    for (const [x, y, ax] of [[.4, 8.0, 'x'], [-5.8, 11.0, 'y']]) KIT.bench(x, y, ax, [70, 96, 74]);
    plane(-.6, 11.8, season, 41, 1.05);
    plane(-5.0, 12.3, season, 45, .95);
    plane(6.9, 12.5, season, 47, .9);
    kiosk(1.6, 8.3);
    // flower beds round the carousel and by the métro, box hedges along the square
    const fl = season === 'winter' ? [150, 60, 110] : season === 'autumn' ? [214, 120, 50] : [220, 64, 80];
    for (const [x, y, sd] of [[2.2, 11.4, 1], [6.6, 11.6, 2], [6.9, 8.4, 3], [-1.4, 9.0, 4], [-4.6, 12.0, 5]]) bush(x, y, .5, [70, 104, 62], sd, fl);
    for (let x = -8.6; x <= -6.8; x += .32) bush(x, 9.9, .26, [62, 96, 60], (x * 10) | 0);
    plane(10.0, 10.6, season, 43, .95);
    // the Champ de Mars: clipped trees along the lawn, a hedge
    for (const [x, y] of [[-1.6, -11.8], [.9, -11.6], [2.1, -9.3]]) tree(x, y, { scale: .8, leaves: season === 'winter' ? 'olive' : 'summer', seed: (x * 31) | 0, h: 2.2, count: 90 });
    for (let x = -2.2; x <= 1.4; x += .35) bush(x, -4.95, .32, [70, 100, 64], (x * 10) | 0);
  }

  function cafe(b, season) {
    const fp = b.fp, s0 = b.bw * 1, s1 = b.bw * 5, st = PX.step();
    // the awning: red canvas sloping out from the facade, a valance with the name
    const rA = ramp(AWN), rL = ramp([244, 232, 200]);
    for (let s = s0; s <= s1 + 1e-6; s += st) {
      const [x, y, nx, ny] = fp.at(s), L0 = level(nx, ny, 0);
      for (let t = 0; t <= 1.0001; t += st / .9) {
        const d = .9 * t, z = 1.36 - .3 * t;
        plotL(x + nx * d, y + ny * d, z, rA, level(nx * .32, ny * .32, .95) + ((((s / .3) % 1) + 1) % 1 < .08 ? -.4 : 0), F.UP, K.SOLID);
      }
      for (let z = .9; z <= 1.06; z += st) {
        const letter = Math.abs(z - .98) < .04 && (((s / .07) | 0) % 2) && (s % 1.6) < 1.1;
        plotL(x + nx * .9, y + ny * .9, z, letter ? rL : rA, L0 + (letter ? .4 : z < .94 ? -.4 : 0), ny >= nx ? F.LEFT : F.RIGHT, K.SOLID);
      }
    }
    // the windows of the café glow warm after dark
    withEmit(E.cafe, () => skin(fp, s0 + .05, s1 - .05, .15, .9, (s, z) => (((((s / b.bw) % 1) + 1) % 1 > .1 && (((s / b.bw) % 1) + 1) % 1 < .9) ? [ramp([120, 100, 80]), .3 + ((z * 6) | 0) % 2 * .2, K.GLASS, E.cafe] : null), .03));
    for (const [x, y] of [[9.6, YF + .55], [10.35, YF + .55], [12.65, -6.4], [12.65, -7.3]]) {
      if (x > 12) { // the side terrace: chairs face +x
        const R = [196, 150, 92];
        cylinder(x, y, 0, .4, .025, [44, 44, 48]);
        revolve(x, y, [[.4, .16], [.43, .16], [.43, 0]], [232, 226, 214]);
        for (const dy of [-.28, .28]) { box(x + .12, y + dy - .1, .26, x + .32, y + dy + .1, .3, R); box(x + .1, y + dy - .1, .3, x + .14, y + dy + .1, .56, R, { tex: (a, z) => (((a * 25 + z * 25) | 0) % 2 ? .3 : -.3) }); }
      } else bistro(x, y);
    }
    // a waiter's slate and two people at the tables
    person(9.32, YF + .87, 0, { skin: [226, 186, 150], hair: [60, 44, 36], coat: [44, 44, 52], legs: [40, 40, 48] }, 0, 1, { sit: true, still: true });
    person(10.63, YF + .87, 0, { skin: [214, 164, 128], hair: [180, 140, 90], coat: [176, 62, 54], legs: [44, 48, 64] }, 0, -1, { sit: true, still: true });
    person(12.97, -6.68, 0, { skin: [236, 196, 160], hair: [44, 36, 34], coat: [236, 226, 206], legs: [44, 48, 64] }, 0, 1, { sit: true, still: true });
    light(10.2, YF + .6, 1.2, 2.4, [255, 196, 120], .9);
    light(12.6, -6.8, 1.2, 2.2, [255, 196, 120], .8);
  }

  /* ======================================================================
     what moves
     ====================================================================== */
  let walkers = null, cars = null, pigeons = null, sparkleUntil = -1, lastT = 0;
  // the bateau-mouche: a long white hull with a blue band, a glass-roofed saloon, an open deck at the stern
  function bateau(x, y, dir) {
    const L = 5.6, hw = .5, z0 = WL - .05, st = PX.step();
    const rW = ramp([240, 238, 232]), rB = ramp([40, 64, 112]), rGl = ramp([150, 176, 196]), rD = ramp([170, 150, 120]);
    const halfW = s => { const b = L / 2 - 1.1; return s > b ? hw * Math.sqrt(Math.max(0, 1 - ((s - b) / 1.1) ** 2)) : s < -L / 2 + .3 ? hw * (.7 + (s + L / 2) ) : hw; };
    for (let s = -L / 2; s <= L / 2; s += st) {
      const w = halfW(s), X = x + s * dir;
      if (Math.abs(X) > 13.2 || !ISL(X, y)) continue;
      // the visible side of the hull, and the deck
      for (let z = z0; z <= WL + .42; z += st) plotL(X, y + w, z, z < WL + .16 ? rB : rW, level(0, 1, 0) + (z > WL + .36 ? .4 : 0), F.LEFT, K.ACTOR);
      for (let q = -w; q <= w; q += st) plotL(X, y + q, WL + .42, rD, 3.1, F.UP, K.ACTOR);
      // the saloon: glass sides under a shallow glass roof, from the bow cabin to the open stern
      if (s > -L / 2 + 1.3 && s < L / 2 - .9) {
        const ww = hw - .06;
        for (let z = WL + .42; z <= WL + .86; z += st) {
          const post = (((s / .42) % 1) + 1) % 1 < .12;
          PX.curEmit = post ? 0 : E.boat;
          plotL(X, y + ww, z, post ? rW : rGl, level(0, 1, 0) + (z > WL + .7 ? .3 : 0), F.LEFT, post ? K.ACTOR : K.GLASS);
        }
        for (let q = -ww; q <= ww; q += st) {
          const zr = WL + .86 + .1 * Math.cos(q / ww * 1.3);
          const rib = (((s / .42) % 1) + 1) % 1 < .1;
          PX.curEmit = rib ? 0 : E.boat;
          plotL(X, y + q, zr, rib ? rW : rGl, 3.0 + q * .4, F.UP, rib ? K.ACTOR : K.GLASS);
        }
        PX.curEmit = 0;
      }
    }
    // benches and passengers on the open stern deck, the tricolour
    const sx = x - dir * (L / 2 - .65);
    for (let k = 0; k < 3; k++) {
      const px = sx + dir * (k * .3 - .3), py = y - .2 + (k % 2) * .4;
      if (!ISL(px, py)) continue;
      person(px, py, WL + .42, KIT.palette(k + 40), 0, -dir, { sit: true, still: true, noShadow: true });
    }
    const fx = x - dir * (L / 2 - .1);
    if (ISL(fx, y)) {
      line([fx, y, WL + .42], [fx, y, WL + 1.25], rgb(220, 220, 220), K.ACTOR);
      const fc = [rgb(40, 70, 160), rgb(240, 240, 240), rgb(210, 40, 50)];
      for (let k = 0; k < 3; k++) for (let z = 0; z < 3; z++) { project(fx - dir * (k + 1) * .1, y, WL + 1.22 - z * .07); dot(Math.round(P.sx) + 0, Math.round(P.sy), P.d + .02, fc[dir > 0 ? 2 - k : k]); }
    }
    withEmit(E.boat, () => { if (ISL(x + dir * (L / 2 - .3), y)) sphere(x + dir * (L / 2 - .3), y, WL + .55, .06, [255, 240, 200], 'solid'); });
  }
  function car(x, y, dir, col, k) {
    const rC = ramp(col), z = .14, L = .62, w = .26;
    contact(x, y, 0, 4, 1);
    box(x - L, y - w, z, x + L, y + w, z + .3, col, { k: K.ACTOR });
    box(x - L * .55 - dir * .08, y - w + .04, z + .3, x + L * .45 - dir * .08, y + w - .04, z + .56, col, { k: K.ACTOR });
    withEmit(0, () => {
      KIT.paint('y', y + w - .04, x - L * .5 - dir * .08, x + L * .4 - dir * .08, z + .33, z + .53, [70, 84, 104], (a) => (Math.abs(a - x) < .03 ? null : .3), { off: .01, k: K.GLASS });
    });
    for (const dx of [-L * .62, L * .62]) sphere(x + dx, y + w, .13, .12, [30, 30, 34], 'solid');
    withEmit(E.head, () => sphere(x + dir * L, y + w * .6, z + .18, .05, [255, 240, 200], 'solid'));
    withEmit(E.tail, () => sphere(x - dir * L, y + w * .6, z + .18, .05, [220, 40, 40], 'solid'));
    void rC; void k;
  }
  function life(t, dt, look) {
    if (!walkers) {
      const back = path([[2.6, -4.55], [12.6, -4.55]]), riverWalk = path([[-12.8, -2.0], [12.8, -2.0]]);
      const bridge = path([[-7.7, -2.6], [-7.7, Y1 + .7], [-4, Y1 + .78]]), front = path([[-12, Y1 + .78], [12.4, Y1 + .78]]);
      const sq = path([[-8.8, 7.8], [-2.4, 7.7], [2.2, 12.0]]), sq2 = path([[6.4, 7.9], [10.6, 8.6], [8.4, 11.4]]);
      const champ = path([[-11.6, -4.35], [-4, -4.35], [-1.5, -6.5], [-4.2, -9.6]]);
      walkers = LIFE.crowd([back, riverWalk, riverWalk, bridge, front, front, sq, sq2, champ], 15, { pace: .45, lane: .5, seed: 21 });
      cars = [
        { y: -3.55, dir: 1, v: 1.6, off: 0, c: [196, 44, 48] }, { y: -2.75, dir: -1, v: 1.4, off: 11, c: [232, 232, 226] },
        { y: 5.8, dir: -1, v: 1.5, off: 5, c: [60, 84, 130] }, { y: 6.5, dir: 1, v: 1.7, off: 17, c: [222, 186, 90] },
      ];
      pigeons = Array.from({ length: 8 }, (_, k) => [-1.2 + hash(k, 1) * 3.4, 8.0 + hash(k, 2) * 2.0, hash(k, 3) * 6]);
    }
    lastT = t;
    walkers.draw(t);
    // cars and a scooter on the two quays
    for (const c of cars) {
      const span = 30, x = ((c.off + t * c.v) % span) - 15, X = c.dir > 0 ? x : -x;
      if (Math.abs(X) < 13.2 && ISL(X + .7, c.y) && ISL(X - .7, c.y)) car(X, c.y, c.dir, c.c);
    }
    { const span = 30, x = ((8 + t * 2.1) % span) - 15;
      if (Math.abs(x) < 13 && ISL(x, 6.1)) {
        const rv = ramp([170, 210, 190]);
        capsule([x - .25, 6.1, .22], [x + .25, 6.1, .26], .1, .09, [170, 210, 190]);
        for (const dx of [-.28, .28]) sphere(x + dx, 6.15, .1, .09, [30, 30, 34], 'solid');
        person(x - .05, 6.1, .3, { skin: [214, 164, 128], hair: [40, 34, 30], coat: [60, 60, 70], legs: [40, 40, 48], hat: [230, 230, 236] }, 0, 1, { sit: true, still: true, noShadow: true });
        contact(x, 6.1, 0, 3, 1); void rv;
      } }
    // the bateau-mouche
    { const span = 38, x = 19 - ((t * .55 + 6) % span), by = .75;
      PX.curTag = tagOf('bateau'); bateau(x, by, -1); PX.curTag = 0; }
    // the carousel's horses rise and fall as it turns
    { const { x, y, r } = CAR, rot = t * .55, cols = [[240, 236, 226], [214, 190, 150], [120, 96, 80], [236, 226, 200]];
      for (let k = 0; k < 10; k++) {
        const a = rot + k * Math.PI / 5, rr = r - .3, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr, bob = Math.sin(t * 2.2 + k * 1.7) * .14;
        line([px, py, .24], [px, py, 1.95], rgb(226, 196, 120), K.ACTOR);
        const tx = -Math.sin(a), ty = Math.cos(a), c = cols[k % 4], hz = .95 + bob;
        capsule([px - tx * .16, py - ty * .16, hz], [px + tx * .16, py + ty * .16, hz], .1, .09, c);
        capsule([px + tx * .16, py + ty * .16, hz + .03], [px + tx * .28, py + ty * .28, hz + .26], .05, .045, c);
        sphere(px, py, hz + .1, .06, k % 2 ? [190, 50, 50] : [60, 90, 160], 'solid');
        for (const s of [-.12, .12]) line([px + tx * s, py + ty * s, hz - .05], [px + tx * s * 1.3, py + ty * s * 1.3, hz - .36], ramp(c)[1], K.ACTOR);
      } }
    // pigeons peck about the square
    const pc = ramp([150, 150, 160]);
    for (const [x, y, ph] of pigeons) {
      const hop = Math.floor(t * 3 + ph) % 7 === 0 ? 1 : 0;
      project(x + Math.sin(t * .2 + ph) * .3, y, 0);
      const ix = Math.round(P.sx), iy = Math.round(P.sy) - hop, d = P.d + .02;
      dot(ix, iy, d, pc[3]); dot(ix + 1, iy, d, pc[2]); dot(ix - 1, iy - 1 + (Math.floor(t * 4 + ph) % 3 === 0 ? 1 : 0), d, pc[4]);
    }
  }

  // after grading: the sparkle (first five minutes of every hour after dark, or on a click) and the beacon
  function overlay(t, out) {
    const V = WX.V, tagE = tagOf('eiffel');
    if (!tower) { // the tower's pixels, and the river pixels that mirror it, gathered once after each bake
      tower = [];
      for (let i = 0; i < W * H; i++) if (RENDER.bTag[i] === tagE) tower.push(i);
      tower = Int32Array.from(tower);
      // a ray off the water climbs back at 30 degrees; where it meets the plane through the tower is what the river shows
      const pairs = [];
      for (let i = 0; i < W * H; i++) {
        if (RENDER.bZ[i] === PX.EMPTY) continue;
        const ix = i % W, iy = (i / W) | 0, q = PX.unproject(ix + .5, iy + .5, WL);
        if (!inRiver(q.y) || !ISL(q.x, q.y) || Math.abs(RENDER.bZ[i] - PX.depthOf(q.x, q.y, WL)) > .35) continue;
        const h = ((q.x + q.y) - (TX + TY)) / Math.SQRT2;
        if (h <= 0) continue;
        project(q.x - h / Math.SQRT2, q.y - h / Math.SQRT2, WL + h * .5774);
        const jx = Math.round(P.sx), jy = Math.round(P.sy);
        if (jx < 1 || jy < 0 || jx >= W - 1 || jy >= H) continue;
        const j = jy * W + jx;
        let hit = 0;
        for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) { const jj = j + dy * W + dx; if (jj >= 0 && jj < W * H && RENDER.bTag[jj] === tagE) hit = 1; }
        if (hit) pairs.push(i, j);
      }
      mirror = Int32Array.from(pairs);
    }
    // the tower in the Seine: broken into ripples, strongest when it glows at night
    if (mirror.length) {
      const ts = Math.floor(t * 10), amt = .22 + .5 * V.lamps, calm = 1 - clamp(V.wind / 14, 0, .6) - V.rain * .3;
      for (let p = 0; p < mirror.length; p += 2) {
        const i = mirror[p], iy = (i / W) | 0, wob = Math.round(Math.sin(ts * .22 + iy * 1.3) * (1.6 - calm));
        if (PX.kind[i] !== K.WATER) continue;
        let j = -1;
        for (const dx of [0, 1, -1, 2, -2]) { const jj = mirror[p + 1] + wob + dx; if (PX.tag[jj] === tagE) { j = jj; break; } }
        if (j < 0) continue;
        const sc = out[j], o = out[i], band = (iy + ts) % 3 === 0 ? .45 : 1, k = amt * band * calm;
        if (k <= 0) continue;
        out[i] = rgb(lerp(o & 255, (sc & 255) * .9, k), lerp(o >> 8 & 255, (sc >> 8 & 255) * .88, k), lerp(o >> 16 & 255, (sc >> 16 & 255) * .9, k));
      }
    }
    const m = WX.clockMinutes(), hourly = V.night > .5 && (((m % 60) + 60) % 60) < 5;
    if (hourly || t < sparkleUntil) {
      const fr = Math.floor(t * 15), dens = .055;
      for (let n = 0; n < tower.length; n++) {
        const i = tower[n];
        if (PX.tag[i] !== tagE) continue;
        const h = hash(i, fr);
        if (h > dens) continue;
        out[i] = rgb(255, 255, 248);
        if (h < dens * .25) {
          const ix = i % W;
          for (const j of [i - 1, i + 1, i - W, i + W]) {
            if (j < 0 || j >= W * H || (j % W) - ix > 1 || ix - (j % W) > 1) continue;
            const o = out[j];
            if ((o >>> 24) === 255) out[j] = rgb(lerp(o & 255, 255, .6), lerp(o >> 8 & 255, 252, .6), lerp(o >> 16 & 255, 236, .6));
            else out[j] = (0xa0 << 24 | 236 << 16 | 250 << 8 | 255) >>> 0;
          }
        }
      }
    }
    // the beacon on the top sweeps two beams round after dark
    if (V.lamps > .3) {
      project(TX, TY, (H3 + 17) * KM);
      const bx = P.sx, by = P.sy, a0 = t * .5;
      for (const a of [a0, a0 + Math.PI]) {
        const dx = (Math.cos(a) - Math.sin(a)) * .7071, dy = (Math.cos(a) + Math.sin(a)) * .3536;
        const len = 150, ln = Math.hypot(dx, dy) || 1;
        for (let q = 4; q < len; q++) {
          const f = q / len, ux = dx / ln, uy = dy / ln;
          const wdt = 1 + f * 5 * Math.min(1, Math.abs(dx) / ln + .2);
          for (let w = -wdt; w <= wdt; w += 1) {
            const ix = Math.round(bx + ux * q - uy * w), iy = Math.round(by + uy * q + ux * w);
            if (ix < 0 || iy < 0 || ix >= W || iy >= H) continue;
            const i = iy * W + ix, al = V.lamps * (1 - f) * .42 * (1 - Math.abs(w) / (wdt + 1));
            const o = out[i];
            if ((o >>> 24) === 255) continue;
            const oa = (o >>> 24) / 255, na = Math.min(1, oa + al);
            if (na <= oa) continue;
            out[i] = ((Math.round(na * 255) << 24) | (226 << 16) | (246 << 8) | 255) >>> 0;
          }
        }
      }
    }
  }

  CITIES.register({
    landmarks: LMK,
    alt: '巴黎',
    blurb: 'The Seine under the Eiffel Tower, drawn as real iron lattice: its curving legs, the arches between them, two platforms and the tapering shaft. The Pont d’Iéna leads to it; Haussmann buildings with zinc mansards and a corner café line the quay, the bouquinistes’ green boxes sit on the far wall, and a bateau-mouche glides by. After dark the tower glows gold and sparkles on the hour.',
    id: 'paris', name: 'Paris', native: 'Paris', country: 'France', lat: 48.8584, lon: 2.2945,
    note: 'Tour Eiffel · Seine · Haussmann',
    birds: 'dark', skyTint: [130, 160, 200], nightTint: [40, 50, 110], hazeColor: [214, 210, 206], haze: .05,
    camera: { S: 8.6, cx: 0, cy: 0, lift: 34, near: 13, far: -20 },
    layout: { phoneTop: 35, webLeft: 66, webTop: -.5 },
    signature: { code: 0, temp: 9, feels: 7, hum: 72, clouds: 5, wind: 2.5, dir: 230, m: 21 * 60 + 1, rise: 8 * 60 + 35, set: 16 * 60 + 55, note: 'Sparkle on the hour', season: 'winter' },
    build, life, overlay,
    react(id) {
      if (id === 'eiffel') sparkleUntil = lastT + 5;
      if (id === 'pont') { project(BX1 + .5, 1.0, WL); INTERACT.ripple(Math.round(P.sx), Math.round(P.sy)); }
    },
  });
})();
