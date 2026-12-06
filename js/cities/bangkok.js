'use strict';
/* Bangkok — the Chao Phraya at Wat Arun, seen from the Tha Tien bank at sundown.
   Wat Arun: a Khmer-style prang on three stepped terraces with stairs so steep they are nearly ladders, a
   tall corn-cob tower of stacked tiers, all of it skinned in white porcelain and coloured glass set as
   flowers, guardian figures round its terraces, Indra on his elephant in the niches, a trident on top; four
   satellite prangs at the corners of its walled base. The river is wide and brown-green, busy with
   long-tail boats (narrow hulls, garlands on the prow, a car engine on a pivot with a long propeller shaft)
   and the express water bus calling at the pier. On this bank: a temple hall with stacked orange-and-green
   roofs and gold chofa, a row of shophouses under a tangle of wires, signboards in Thai-like script,
   street-food carts under umbrellas, tuk-tuks, a spirit house hung with garlands, palms and a banyan,
   monks in saffron and a crowd. */
(function () {
  const LMK = [
    { id: 'watarun', name: 'Wat Arun', local: 'วัดอรุณราชวราราม', stat: 'Temple of Dawn · Thonburi bank', text: 'Named after Aruna, the Indian god of the dawn; its central prang is encrusted with pieces of coloured Chinese porcelain.' },
    { id: 'longtail', name: 'Long-tail boat', local: 'เรือหางยาว', stat: 'an engine on a pivot', text: 'A car or truck engine on a swivel drives a propeller at the end of a long shaft; the boatman steers by swinging the whole engine.' },
    { id: 'express', name: 'Chao Phraya Express', local: 'เรือด่วนเจ้าพระยา', stat: 'the river’s water bus', text: 'Boats run up and down the river from pier to pier; the colour of a boat’s flag tells which piers it stops at.' },
    { id: 'ubosot', name: 'Ordination hall', local: 'พระอุโบสถ', stat: 'ubosot', text: 'The hall where monks are ordained; its tiered roofs end in gilded chofa finials.' },
    { id: 'tuktuk', name: 'Tuk-tuk', local: 'ตุ๊กตุ๊ก', stat: 'three wheels', text: 'A motor-rickshaw with an open back and a bright canopy, named for the sound of its engine.' },
    { id: 'spirit', name: 'Spirit house', local: 'ศาลพระภูมิ', stat: 'san phra phum', text: 'A small house for the guardian spirit of the land; people leave garlands, drinks and food there every day.' },
    { id: 'food', name: 'Street food', local: 'อาหารริมทาง', stat: 'carts and stools', text: 'Carts under umbrellas cook noodle soup, grilled skewers and fried rice on the pavement, with plastic stools for the diners.' },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);

  const { F, K, ramp, rgb, level, hash, noise, fbm, clamp, lerp, tone, plot, plotL, wall, slab, box, quad, tri, revolve, cylinder, cone, sphere, capsule, line, terrain, emitter, withEmit, project, P } = PX;
  const { paint, lamp, light, palm, tree, bush, person, palette, path, screenDir, contact, dot } = KIT;
  const fr = v => ((v % 1) + 1) % 1; // % is negative below zero

  /* ---------- the plan ---------- */
  const ISL = (x, y) => (Math.abs(x) / 13.7) ** 5 + (Math.abs(y) / 13.7) ** 5 <= 1 - (noise(x * .7, y * .7) - .5) * .05;
  const WL = -.55;               // river level
  const YB = -1.7, YN = 3.8;     // the Thonburi quay (back) and the Tha Tien bank (near)
  const inRiver = y => y > YB && y < YN;
  const CX = -5.2, CY = -7.4;    // Wat Arun's central prang
  const PW = 5.3, PZ = .45;      // its walled base: half-width and height

  /* ---------- materials ---------- */
  const PORC = [238, 232, 220], GREY = [156, 148, 146], GOLD = [232, 184, 82], STONE = [206, 198, 184], STEP = [218, 210, 196];
  const FLOWER = [[226, 96, 124], [84, 132, 204], [92, 168, 110], [238, 150, 62], [208, 62, 58], [242, 208, 92], [80, 176, 176], [170, 118, 200]];
  const rP = ramp(PORC), rGr = ramp(GREY), rGo = ramp(GOLD), rFl = FLOWER.map(c => ramp(c.map((v, i) => lerp(v, PORC[i], .22)))), rDk = ramp([86, 66, 74]), rSt = ramp(STEP);

  /* ---------- emitters ---------- */
  // the prang is floodlit after dark: every porcelain point picks a gold by how lit its face is, flowers keep a tint
  let GL = [];
  function makeEmitters() {
    const tint = (c, k) => [lerp(255, c[0], k), lerp(196, c[1], k), lerp(120, c[2], k)];
    const set = c => [emitter(c[0], 'lamp'), emitter(c[1], 'lamp'), emitter(c[2], 'lamp')];
    GL = [set([[255, 222, 156], [246, 178, 98], [184, 112, 64]])];
    for (const c of FLOWER) GL.push(set([tint(c, .42), tint(c, .5).map(v => v * .86), tint(c, .55).map(v => v * .62)]));
    GL.push(set([[255, 238, 170], [255, 204, 104], [214, 142, 62]]));   // gold trim
    GL.push(set([[150, 86, 56], [118, 66, 48], [88, 50, 42]]));         // recesses
  }
  const G_WHITE = 0, G_GOLD = FLOWER.length + 1, G_DARK = FLOWER.length + 2;

  /* ---------- painters ---------- */
  // scratch material a pattern function fills in: ramp, level offset, glow set (-1 = none)
  const M = { rp: null, L: 0, g: -1, e: 0, k: K.SOLID };
  const setM = (rp, L, g) => { M.rp = rp; M.L = L; M.g = g; M.e = 0; return true; };
  const setE = (rp, L, e = 0) => { M.rp = rp; M.L = L; M.g = -1; M.e = e; return true; };
  function put(x, y, z, L, f) {
    PX.curEmit = M.g >= 0 && GL[M.g] ? GL[M.g][L > 3.05 ? 0 : L > 2.05 ? 1 : 2] : M.e;
    plotL(x, y, z, M.rp, L, f, M.k);
  }
  // one visible side of a (tapered) box: axis 'y' = the side facing +y, 'x' = facing +x.
  // hx/hy are the half-extents at the bottom (0) and top (1); fn(a, z, v, w) gets the position along the side
  // (relative to the centre), the height, the fraction up the side and the half-width there.
  function tface(axis, cx, cy, z0, z1, hx0, hy0, hx1, hy1, fn) {
    const s = PX.step() * .9;
    const p0 = axis === 'y' ? hy0 : hx0, p1 = axis === 'y' ? hy1 : hx1, w0 = axis === 'y' ? hx0 : hy0, w1 = axis === 'y' ? hx1 : hy1;
    const dz = z1 - z0, dp = p1 - p0, sl = Math.hypot(dz, dp) || 1e-3, nP = dz / sl, nU = -dp / sl;
    const L0 = axis === 'y' ? level(0, nP, nU) : level(nP, 0, nU), f = nU > .6 ? F.UP : axis === 'y' ? F.LEFT : F.RIGHT;
    const nv = Math.max(1, Math.ceil(sl / s));
    for (let q = 0; q <= nv; q++) {
      const v = q / nv, z = z0 + dz * v, p = p0 + dp * v, w = w0 + (w1 - w0) * v;
      for (let a = -w; a <= w + 1e-6; a += s) {
        if (!fn(a, z, v, w)) continue;
        if (axis === 'y') put(cx + a, cy + p, z, L0 + M.L, f); else put(cx + p, cy + a, z, L0 + M.L, f);
      }
    }
    PX.curEmit = 0;
  }
  // a redented square (the Khmer plan: each corner stepped twice), tapered from h0 to h1
  const REDENT = k => [[1, 1 - 2 * k], [1 - 2 * k, 1], [1 - k, 1 - k]];
  function rtier(cx, cy, z0, z1, h0, h1, k, fn) {
    for (const [fx, fy] of REDENT(k)) {
      tface('y', cx, cy, z0, z1, h0 * fx, h0 * fy, h1 * fx, h1 * fy, fn);
      tface('x', cx, cy, z0, z1, h0 * fx, h0 * fy, h1 * fx, h1 * fy, fn);
    }
  }
  const inRed = (x, y, h, k) => { const ax = Math.abs(x), ay = Math.abs(y); return (ax <= h && ay <= h * (1 - 2 * k)) || (ax <= h * (1 - 2 * k) && ay <= h) || (ax <= h * (1 - k) && ay <= h * (1 - k)); };
  // the floor on top of a tier
  function rfloor(cx, cy, z, h, k, fn) {
    const s = PX.step() * .9, L0 = level(0, 0, 1);
    for (let x = -h; x <= h + 1e-6; x += s) for (let y = -h; y <= h + 1e-6; y += s) {
      if (!inRed(x, y, h, k) || !fn(x, y)) continue;
      put(cx + x, cy + y, z, L0 + M.L, F.UP);
    }
    PX.curEmit = 0;
  }

  // any planar patch p0 + U + V painted point by point: fn(u, v, lu, lv) with u, v in world units along U and V
  function sheet(p0, U, V, fn, k = K.SOLID) {
    const n = PX.normalOf(p0, [p0[0] + U[0], p0[1] + U[1], p0[2] + U[2]], [p0[0] + V[0], p0[1] + V[1], p0[2] + V[2]]);
    const lu = Math.hypot(U[0], U[1], U[2]), lv = Math.hypot(V[0], V[1], V[2]), s = PX.step() * .9;
    const L0 = level(n[0], n[1], n[2]), f = n[2] > .6 ? F.UP : n[1] > Math.abs(n[0]) ? F.LEFT : n[0] > .3 ? F.RIGHT : F.ROUND;
    M.k = k;
    for (let u = 0; u <= lu + 1e-6; u += s) for (let v = 0; v <= lv + 1e-6; v += s) {
      if (!fn(u, v, lu, lv)) continue;
      const a = u / lu, b = v / lv;
      put(p0[0] + U[0] * a + V[0] * b, p0[1] + U[1] * a + V[1] * b, p0[2] + U[2] * a + V[2] * b, L0 + M.L, f);
    }
    M.k = K.SOLID; PX.curEmit = 0;
  }
  // a vertical facade painted point by point: axis 'y' = the wall y = at seen from +y, 'x' = x = at from +x
  function facade(axis, at, a0, a1, z0, z1, fn, off = .02) {
    const s = PX.step() * .9, L0 = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      if (!fn(a, z)) continue;
      if (axis === 'y') put(a, at + off, z, L0 + M.L, f); else put(at + off, a, z, L0 + M.L, f);
    }
    PX.curEmit = 0;
  }

  /* ---------- the porcelain skin ---------- */
  // white porcelain set with rows of flowers: four petals of one colour round a bright heart, each row its own
  // colour so the tiers read as bands; the white itself is broken into shards with fine grey joints
  const ROWC = [0, 2, 3, 1, 6, 4, 7, 2];
  function porcelain(a, z, seed, cell = 1, sparse = 0) {
    const sz = .5 * cell, su = .58 * cell;
    const row = Math.floor(z / sz), fa = a / su + (row & 1) * .5, col = Math.floor(fa);
    const du = (fa - col - .5) * su, dv = (z / sz - row - .5) * sz, d = Math.hypot(du, dv);
    const ci = ROWC[(row + seed) % ROWC.length], R = .19 * cell, pw = .06 * cell;
    if (d < R && !(sparse && (row & 1))) {
      if (d < .06 * cell) return setM(rFl[5], .7, 6);
      if (Math.abs(du) < pw || Math.abs(dv) < pw) return setM(rFl[ci], d < .12 * cell ? .4 : .1, ci + 1);
      if (d < .12 * cell) return setM(rFl[ci], -.4, ci + 1);
    }
    const shard = hash(Math.floor(a * 9) + seed, Math.floor(z * 9));
    return setM(rP, (shard < .07 ? -.5 : 0) - sparse * .2, G_WHITE);
  }
  // a frieze of small figures (giants and monkeys holding up the tier): pale bodies in dark niches
  const FIG = [[238, 232, 220], [170, 214, 176], [240, 186, 196], [176, 200, 236]];
  function frieze(a, z, z0, hgt, seed) {
    const per = .46, fa = a / per, k = Math.floor(fa), u = fa - k - .5, t = (z - z0) / hgt;
    const body = Math.abs(u) < .15 && t > .1 && t < .68, head = Math.abs(u) < .1 && t >= .68 && t < .88, arms = t > .5 && t < .62 && Math.abs(u) < .3;
    if (body || head || arms) return setM(head ? rGo : ramp(FIG[(k + seed) & 3]), u < 0 ? .4 : -.1, head ? G_GOLD : G_WHITE);
    return setM(rDk, t > .85 ? -.6 : -.2, G_DARK);
  }
  // a terrace wall: grey plinth, flowers, a row of niches with figures, a white cornice over a gold line
  function terraceSkin(z0, z1, seed, cell) {
    const hgt = z1 - z0;
    return (a, z, v, w) => {
      const t = (z - z0) / hgt;
      if (t < .09) return setM(rGr, (fr(a / .5) < .1 ? -.6 : 0), G_DARK);
      if (t > .93) return setM(rP, .35, G_WHITE);
      if (t > .86) return setM(rGo, .2, G_GOLD);
      if (Math.abs(a) > w - .09) return setM(rP, .3, G_WHITE);           // white arrises
      if (t > .58) {
        const fa = a / .52, u = fr(fa) - .5, tt = (t - .58) / .28;
        const ar = .3 * (tt > .7 ? Math.max(0, 1 - (tt - .7) / .3) ** .6 : 1);
        if (Math.abs(u) < ar) return Math.abs(u) < .12 && tt < .78 ? setM(ramp(FIG[(Math.floor(fa) + seed) & 3]), u < 0 ? .4 : 0, G_WHITE) : setM(rDk, -.3, G_DARK);
        if (Math.abs(u) < ar + .08) return setM(rGo, .2, G_GOLD);
        return setM(rP, .15, G_WHITE);
      }
      return porcelain(a, z, seed, cell, 1);
    };
  }

  /* ---------- Wat Arun ---------- */
  // a steep stair up one side (axis 'y': rising toward -y on the +y side; 'x': toward -x), with white balustrades
  function stair(axis, cx, cy, d0, d1, z0, z1, hw) {
    const n = Math.max(2, Math.round((z1 - z0) / .17)), run = d0 - d1, rs = ramp(STEP), rw = rP, rb = ramp([214, 76, 64]);
    const P3 = (a, d, z) => (axis === 'y' ? [cx + a, cy + d, z] : [cx + d, cy + a, z]);
    for (let k = 0; k < n; k++) {
      const da = d0 - run * k / n, db = d0 - run * (k + 1) / n, za = z0 + (z1 - z0) * k / n, zb = z0 + (z1 - z0) * (k + 1) / n;
      // riser then tread (floodlit after dark like the rest)
      PX.curEmit = GL.length ? GL[G_WHITE][2] : 0;
      if (axis === 'y') { wall('y', cy + da, cx - hw, cx + hw, za, zb, STEP, { L: level(0, 1, 0) - .35 }); slab(cx - hw, cy + db, cx + hw, cy + da, zb, STEP, { L: 3.6 }); }
      else { wall('x', cx + da, cy - hw, cy + hw, za, zb, STEP, { L: level(1, 0, 0) - .25 }); PX.curEmit = GL.length ? GL[G_WHITE][1] : 0; slab(cx + db, cy - hw, cx + da, cy + hw, zb, STEP, { L: 3.6 }); }
    }
    PX.curEmit = GL.length ? GL[G_WHITE][1] : 0;
    // the balustrades: a sloping white coping with a red-and-gold edge, solid down to the ground
    const slope = d => z0 + (z1 - z0) * (d0 - d) / run;
    for (const side of [-1, 1]) {
      const a0 = side * hw, a1 = side * (hw + .12), lo = Math.min(a0, a1), hi = Math.max(a0, a1);
      const p0 = P3(lo, d0 + .05, z0 + .32), U = axis === 'y' ? [hi - lo, 0, 0] : [0, hi - lo, 0], V = axis === 'y' ? [0, d1 - d0 - .05, z1 - z0] : [d1 - d0 - .05, 0, z1 - z0];
      quad(p0, U, V, PORC, { L: 3.1 });
      if (side > 0) { // the outer cheek we can see
        PX.curEmit = GL.length ? GL[G_WHITE][2] : 0;
        if (axis === 'y') wall('x', cx + hi, cy + d1, cy + d0 + .05, z0, y => slope(y - cy) + .32, PORC, { tex: (a, z) => (Math.abs(z - (slope(a - cy) + .2)) < .07 ? -.7 : fr(a * 2 + z * 2) < .08 ? -.4 : 0) });
        else wall('y', cy + hi, cx + d1, cx + d0 + .05, z0, x => slope(x - cx) + .32, PORC, { tex: (a, z) => (Math.abs(z - (slope(a - cx) + .2)) < .07 ? -.7 : fr(a * 2 + z * 2) < .08 ? -.4 : 0) });
      }
      const e0 = P3(side * (hw + .06), d0 + .05, z0 + .34), e1 = P3(side * (hw + .06), d1, z1 + .34);
      line(e0, e1, rb[3]);
    }
    PX.curEmit = 0;
  }
  // a small standing guardian statue: a stone Chinese warrior or a painted giant
  function guardian(x, y, z, c, hat) {
    capsule([x, y, z], [x, y, z + .34], .085, .075, c, 'solid');
    sphere(x, y, z + .44, .075, c === GREY ? GREY : [236, 210, 170], 'solid');
    if (hat) sphere(x, y, z + .52, .06, hat, 'solid');
  }
  // the prang itself; sc scales it (1 = the central prang)
  function prang(cx, cy, z0, sc, o = {}) {
    const S = v => v * sc, k = .1, seed = o.seed || 1;
    // the three terraces
    const T = [[0, 1.25, 2.9, 2.82], [1.25, 2.95, 2.34, 2.26], [2.95, 4.45, 1.82, 1.74]];
    T.forEach(([a, b, h0, h1], i) => {
      rtier(cx, cy, z0 + S(a), z0 + S(b), S(h0), S(h1), k, terraceSkin(z0 + S(a), z0 + S(b), seed + i, sc > .6 ? 1.1 : .8));
      // the terrace floor and a parapet of little white posts round its edge
      rfloor(cx, cy, z0 + S(b), S(h1), k, (x, y) => setM(ramp([200, 190, 178]), (fr(x * 2.2) < .1 || fr(y * 2.2) < .1) ? -.4 : (hash(x * 9 | 0, y * 9 | 0) - .5) * .3, G_WHITE));
      if (sc > .6) for (const ax of ['y', 'x']) for (let a = -S(h1) + .1; a <= S(h1) - .1; a += .22) {
        if (Math.abs(a) < S(.5)) continue;   // the stair comes up here
        const p = ax === 'y' ? [cx + a, cy + S(h1) - .05] : [cx + S(h1) - .05, cy + a];
        if (!inRed(p[0] - cx, p[1] - cy, S(h1), k)) continue;
        line([p[0], p[1], z0 + S(b)], [p[0], p[1], z0 + S(b) + .2], rP[hash(a * 9 | 0, i) > .5 ? 3 : 4]);
      }
    });
    // stairs on the two faces we see, nearly vertical
    if (o.stairs) for (const ax of ['y', 'x']) {
      stair(ax, cx, cy, S(2.82) + S(1.0), S(2.26), z0, z0 + S(2.95), S(.36));
      stair(ax, cx, cy, S(2.26) + S(.5), S(1.74), z0 + S(2.95), z0 + S(4.45), S(.3));
    }
    // guardians stand round the terraces
    if (o.guards) {
      for (const [i, hh, zz, col] of [[0, 2.5, 1.25, GREY], [1, 2.0, 2.95, [92, 168, 110]], [2, 1.56, 4.45, [226, 96, 124]]]) {
        for (const ax of ['y', 'x']) for (const a of [-1.6, -1.0, 1.0, 1.6].map(v => v * (hh / 2.5))) {
          const p = ax === 'y' ? [cx + S(a), cy + S(hh)] : [cx + S(hh), cy + S(a)];
          guardian(p[0], p[1], z0 + S(zz), i ? (hash(a * 10 | 0, i) > .5 ? col : [84, 132, 204]) : GREY, i === 0 ? [80, 72, 70] : GOLD);
        }
      }
    }
    // the body with a niche on each side: Indra on his three-headed elephant Erawan
    const zb0 = z0 + S(4.45), zb1 = z0 + S(7.85);
    rtier(cx, cy, zb0, zb1, S(1.4), S(1.32), k, (a, z, v, w) => {
      const t = (z - zb0) / (zb1 - zb0), aa = Math.abs(a), nw = S(.42);
      const arch = t > .66 ? nw * Math.max(0, 1 - (t - .66) / .3) ** .7 : nw;   // a pointed niche
      if (t < .06 || t > .93) return setM(t > .93 ? rGo : rGr, .2, t > .93 ? G_GOLD : G_DARK);
      if (aa < arch + S(.07) && t > .14 && t < .97 && aa >= arch) return setM(rGo, .4, G_GOLD);
      if (aa < arch && t > .14) return setM(ramp([120, 40, 44]), -.4, G_DARK);
      if (aa > w - .08) return setM(rP, .25, G_WHITE);
      return porcelain(a, z, seed + 7, sc > .6 ? 1 : .8);
    });
    for (const ax of ['y', 'x']) { // the elephant and its rider, out of the niche
      const d = S(1.42), p = ax === 'y' ? [cx, cy + d] : [cx + d, cy];
      sphere(p[0], p[1], zb0 + S(.62), S(.3), [236, 232, 226], 'solid');
      for (const s of [-1, 1]) sphere(p[0] + (ax === 'y' ? s * S(.24) : 0), p[1] + (ax === 'x' ? s * S(.24) : 0), zb0 + S(.7), S(.14), [236, 232, 226], 'solid');
      sphere(p[0], p[1], zb0 + S(1.05), S(.17), GOLD, 'solid');
      capsule([p[0], p[1], zb0 + S(1.15)], [p[0], p[1], zb0 + S(1.5)], S(.05), S(.02), GOLD, 'solid');
    }
    // a cornice, then the tower of stacked tiers swelling slightly and closing to a point
    const zc = zb1;
    rtier(cx, cy, zc, zc + S(.3), S(1.5), S(1.5), k, (a, z, v) => setM(v > .5 ? rP : rGo, .3, v > .5 ? G_WHITE : G_GOLD));
    rfloor(cx, cy, zc + S(.3), S(1.5), k, () => setM(rP, .1, G_WHITE));
    const NT = 8, zs0 = zc + S(.3), zs1 = z0 + S(16.6), og = t => 1.4 * (1 - .66 * t ** 2.1);
    for (let i = 0; i < NT; i++) {
      const ta = i / NT, tb = (i + 1) / NT, za = lerp(zs0, zs1, ta), zm = lerp(zs0, zs1, ta + .3 / NT), zb = lerp(zs0, zs1, tb);
      const ha = S(og(ta)), hb = S(og(tb)), hm = lerp(ha, hb, .3);
      // the band of figures, set well back in shadow
      rtier(cx, cy, za, zm, ha * .84, hm * .84, k, (a, z) => frieze(a, z, za, zm - za, seed + i * 3));
      // the flowered drum of the tier, then a white lip that overhangs it
      const zl = lerp(zm, zb, .74);
      rtier(cx, cy, zm, zl, hm, lerp(hm, hb, .74), k, (a, z, v, w) => {
        if (Math.abs(a) > w - .06) return setM(rP, .3, G_WHITE);
        return porcelain(a, z, seed + i * 5, sc > .6 ? .95 : .7);
      });
      rtier(cx, cy, zl, zb, hb * 1.12, hb * 1.08, k, (a, z, v) => (v < .3 ? setM(rGo, .1, G_GOLD) : setM(rP, .45, G_WHITE)));
      rfloor(cx, cy, zb, hb * 1.08, k, () => setM(rP, .2, G_WHITE));
      // leaf-shaped antefixes rise from the corners and the middles of each lip
      const hl = hb * 1.08, ah = S(.46) * (1 - ta * .45);
      for (const [px, py] of [[1, 1], [1, 0], [0, 1], [1, -1], [-1, 1]]) {
        const x = cx + px * hl * (px && py ? .84 : 1), y = cy + py * hl * (px && py ? .84 : 1);
        withEmit(GL[G_WHITE][1], () => capsule([x, y, zb], [x, y, zb + ah], S(.1), S(.025), PORC, 'solid'));
      }
    }
    // the spire: rings of diminishing size, then the trident
    const was = PX.curEmit; PX.curEmit = GL[G_GOLD][1];
    let zr = zs1;
    for (let i = 0; i < 6; i++) {
      const r = S(.44 - i * .055), hgt = S(.3);
      revolve(cx, cy, [[zr, r * .8], [zr + hgt * .7, r], [zr + hgt, r * .7]], i % 2 ? GOLD : PORC);
      zr += hgt;
    }
    cylinder(cx, cy, zr, zr + S(.9), S(.07), GOLD);
    sphere(cx, cy, zr + S(.25), S(.13), GOLD, 'solid');
    zr += S(.9);
    if (o.trident) {
      const g = rgb(250, 214, 120), gd = rgb(196, 140, 60);
      line([cx, cy, zr], [cx, cy, zr + S(1.5)], g);
      for (const [dx, dy, c] of [[1, 0, gd], [0, 1, g]]) for (const s of [-1, 1]) {
        const bx = cx + dx * s * S(.34), by = cy + dy * s * S(.34);
        line([cx, cy, zr + S(.45)], [bx, by, zr + S(.6)], c);
        line([bx, by, zr + S(.6)], [bx, by, zr + S(1.1)], c);
      }
      sphere(cx, cy, zr + S(.45), S(.06), GOLD, 'solid');
    }
    PX.curEmit = was;
    return zr;
  }
  // the walled base: a raised court paved in stone, a white wall with a gate toward the river
  function court() {
    const x0 = CX - PW, x1 = CX + PW, y0 = CY - PW, y1 = CY + PW;
    const s = PX.step() * .9, rp = ramp([214, 206, 192]), rq = ramp([186, 176, 164]);
    for (let x = x0; x <= x1; x += s) for (let y = y0; y <= y1; y += s) {
      if (!ISL(x, y)) continue;
      const gx = fr((x - CX) / .9), gy = fr((y - CY) / .9);
      plotL(x, y, PZ, gx < .06 || gy < .06 ? rq : rp, (gx < .06 || gy < .06) ? 2.4 : 3.2 + (hash(Math.floor((x - CX) / .9), Math.floor((y - CY) / .9)) - .5) * .5, F.GROUND, K.ROAD);
    }
    wall('y', y1, x0, x1, 0, PZ, [196, 188, 176], { tex: 'ashlar' });
    wall('x', x1, y0, y1, 0, PZ, [196, 188, 176], { tex: 'ashlar' });
    // a low white wall with red-capped posts along the two near sides, open at the middle
    const rw = [240, 236, 228];
    for (const [ax, at, a0, a1, mid] of [['y', y1 - .12, x0 + .1, x1 - .1, CX], ['x', x1 - .12, y0 + .3, y1 - .1, CY]]) {
      for (const [b0, b1] of [[a0, mid - .8], [mid + .8, a1]]) {
        if (ax === 'y') box(b0, at - .12, PZ, b1, at, PZ + .55, rw, { tex: (a, z) => (fr(a / .55) < .12 ? -.5 : 0) });
        else box(at - .12, b0, PZ, at, b1, PZ + .55, rw, { tex: (a, z) => (fr(a / .55) < .12 ? -.5 : 0) });
        for (let a = b0; a <= b1 + 1e-6; a += .55) {
          const p = ax === 'y' ? [a, at - .06] : [at - .06, a];
          box(p[0] - .08, p[1] - .08, PZ + .55, p[0] + .08, p[1] + .08, PZ + .75, [206, 70, 60]);
        }
      }
    }
  }
  function watArun() {
    court();
    // the four satellite prangs at the corners, the central prang over them
    const d = 4.1;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = CX + sx * d, y = CY + sy * d;
      if (!ISL(x - .9, y - .9)) continue;
      prang(x, y, PZ, .42, { seed: 20 + sx * 3 + sy });
      // a tiny figure on horseback in the niches stands for Phra Phai, god of the wind
    }
    prang(CX, CY, PZ, 1, { stairs: true, guards: true, trident: true, seed: 1 });
    // Chinese stone guardians stand along the court, with clipped bushes in glazed pots between them
    for (const [ax, at] of [['y', CY + PW - .75], ['x', CX + PW - .75]]) for (let a = -3.0; a <= 3.01; a += 1.0) {
      if (Math.abs(a) < .8) continue;
      const p = ax === 'y' ? [CX + a, at] : [at, CY + a];
      if (Math.abs(a) % 2 < .5) { revolve(p[0], p[1], [[PZ, .16], [PZ + .28, .2]], [60, 110, 150]); bush(p[0], p[1], .3, [64, 116, 70], (a * 9) | 0, null, PZ + .2); }
      else { box(p[0] - .15, p[1] - .15, PZ, p[0] + .15, p[1] + .15, PZ + .16, GREY); guardian(p[0], p[1], PZ + .16, GREY, [96, 90, 88]); }
    }
  }

  /* ---------- the ground and the river ---------- */
  const YR0 = 5.0, YR1 = 6.8;           // the riverside road on the Tha Tien bank
  const XS0 = -9.8, XS1 = -8.2;         // the soi between the shophouses and the temple
  const XF = -10.0;                     // the shophouse fronts face the soi
  const xEdge = y => 13.7 * Math.max(0, 1 - (Math.abs(y) / 13.7) ** 5) ** .2 - .25;
  function ground() {
    const PAVE = [192, 184, 170], ASPH = [112, 112, 122], CONC = [190, 178, 160], LAWN = [96, 134, 70], MARB = [222, 218, 210];
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: (x, y) => ISL(x, y) && !inRiver(y), h: () => 0,
      skirt: { color: [128, 98, 76], lip: [150, 140, 126], bottom: -2.8, fray: true },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        if (y < YB) { // Thonburi: a stone walk on the quay, temple paving, lawns under the trees
          PX.TK.k = K.ROAD;
          if (y > YB - .55) return tone(ramp([216, 210, 198]), (fr(x / .7) < .07 ? 2.3 : 3.1) + hash(ix, iy) * .35, ix, iy);
          if (x > 1.2 && fbm(x * .35 + 4, y * .35) > .47) { PX.TK.k = K.GRASS; return tone(ramp(LAWN), 2.1 + (fbm(x, y) - .5) * 1.2 + (hash(ix, iy) - .5) * .6, ix, iy); }
          const gx = fr(x / .8), gy = fr(y / .8);
          return tone(ramp(PAVE), gx < .06 || gy < .06 ? 1.9 : 2.7 + (hash(Math.floor(x / .8), Math.floor(y / .8)) - .5) * .6, ix, iy);
        }
        PX.TK.k = K.ROAD;
        if (y < YN + .2) return tone(ramp([220, 214, 202]), 3.1 + hash(ix, iy) * .3, ix, iy);           // quay coping
        if (y < YR0) {                                                                                 // the riverside walk
          const gx = fr(x / .5 + (Math.floor(y / .3) & 1) * .5), gy = fr(y / .3);
          return tone(ramp([196, 140, 116]), gx < .08 || gy < .1 ? 1.8 : 2.6 + (hash(Math.floor(x / .5), Math.floor(y / .3)) - .5) * .7, ix, iy);
        }
        if (y < YR1) {                                                                                 // the road
          if (y < YR0 + .14) return tone(ramp([214, 210, 202]), 3, ix, iy);
          if (y > YR1 - .14) return tone(ramp(fr(x / .6) < .5 ? [206, 52, 48] : [236, 232, 224]), 3, ix, iy); // a red-and-white kerb
          if (Math.abs(y - (YR0 + YR1) / 2) < .05 && fr(x / 1.1) < .55) return tone(ramp([236, 232, 222]), 3.1, ix, iy);
          return tone(ramp(ASPH), 2.25 + (noise(x * 1.3, y * 1.3) - .5) * .8 + (hash(ix, iy) - .5) * .3, ix, iy);
        }
        if (x > XS0 && x < XS1) return tone(ramp(CONC), 2.3 + (noise(x * 2, y * .6) - .5) * .9, ix, iy); // the soi
        if (x >= XS1 && x < -1.9) {                                                                    // the temple ground: marble slabs
          const gx = fr(x / .7), gy = fr(y / .7);
          return tone(ramp(MARB), gx < .05 || gy < .05 ? 2.2 : 3.05 + (hash(Math.floor(x / .7), Math.floor(y / .7)) - .5) * .35, ix, iy);
        }
        // the market pavement: concrete squares, stained
        const gx = fr(x / 1.2), gy = fr(y / 1.2);
        return tone(ramp(CONC), gx < .04 || gy < .04 ? 1.9 : 2.55 + (noise(x * .9, y * .9) - .5) * .8 + (hash(ix, iy) - .5) * .35, ix, iy);
      },
    });
    // the Chao Phraya: brown-green, with a cut-away face where it meets the island's edge
    const RIV = [[66, 84, 76], [84, 104, 88], [106, 122, 96], [130, 142, 108]];
    terrain({
      x0: -14, x1: 14, y0: YB, y1: YN, inside: (x, y) => ISL(x, y) && inRiver(y), h: () => WL, k: K.WATER,
      skirt: { bottom: -2.8, band: zz => (zz > WL - 1.1 ? [84, 104, 90] : zz > WL - 1.5 ? [70, 74, 70] : [128, 98, 76]) },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const sh = Math.min(y - YB, YN - y) / ((YN - YB) / 2);
        const v = .22 + sh * .42 + (noise(x * .45, y * 1.2) - .5) * .4;
        return rgb(...RIV[clamp(Math.floor(v * 4 + PX.bay(ix, iy) * .7), 0, 3)]);
      },
    });
    // the Thonburi quay wall with its tide line; mooring posts
    wall('y', YB, -13.7, 13.7, WL, 0, [200, 194, 182], { tex: 'ashlar' });
    wall('y', YB + .01, -13.7, 13.7, WL, WL + .18, [86, 96, 80], { tex: 'stone' });
    for (let x = -12.5; x < 13; x += 2.3) box(x, YB - .12, 0, x + .14, YB + .02, .32, [214, 208, 196]);
  }

  /* ---------- Thai roofs ---------- */
  const ORANGE = [214, 106, 46], GREENT = [52, 128, 86], RED = [176, 44, 40];
  // a slope of glazed tiles: orange in the field, a green border along the eave and the open end, rows of tiles
  const tileFn = (border, endBorder) => (u, v, lu, lv) => {
    const row = fr(v / .3), col = fr(u / .26 + (Math.floor(v / .3) & 1) * .5);
    const edge = v < border || (endBorder && u > lu - endBorder);
    return setE(ramp(edge ? GREENT : ORANGE), (row < .22 ? -.7 : row > .8 ? .3 : 0) + (col < .1 ? -.3 : 0) + (v > lv - .1 ? .5 : 0));
  };
  // a gold chofa at the apex (a slender bird-head hook leaning forward), gold teeth along the rakes, hang hong curls
  function gableTrim(xm, yf, ze, za, hw, glow) {
    const g = ramp(GOLD), dir = 1;
    withEmit(glow || 0, () => {
      for (const s of [-1, 1]) {
        // bai raka: a gilded serrated board along each rake
        for (let t = 0; t <= 1.0001; t += .07) {
          const x = xm + s * hw * (1 - t), z = ze + (za - ze) * t;
          line([x, yf + .05, z], [x + s * .05, yf + .05, z + .17], g[t * 14 & 1 ? 4 : 3]);
        }
        line([xm + s * hw, yf + .05, ze], [xm, yf + .05, za], g[2]);
        // hang hong: the naga's tail curls up at the foot of the rake
        line([xm + s * hw, yf + .05, ze], [xm + s * (hw + .18), yf + .1, ze + .38], g[4]);
      }
      // the chofa
      const pts = [[0, 0], [0, .25], [.03, .48], [.12, .62], [.24, .66], [.3, .6]];
      for (let k = 0; k < pts.length - 1; k++) line([xm, yf + .05 + pts[k][0], za + pts[k][1]], [xm, yf + .05 + pts[k + 1][0], za + pts[k + 1][1]], g[k > 2 ? 4 : 3]);
      sphere(xm, yf + .05, za + .12, .07, GOLD, 'solid');
    });
  }
  // a gable end facing +y: deep red board with a gilded lattice, framed in gold
  function gableFace(xm, yf, ze, za, hw, seed) {
    const rr = ramp(RED), rg = ramp(GOLD);
    facade('y', yf, xm - hw, xm + hw, ze, za, (a, z) => {
      const t = (z - ze) / (za - ze), half = hw * (1 - t);
      if (Math.abs(a - xm) > half) return false;
      if (Math.abs(a - xm) > half - .1 || t < .06) return setE(rg, .3);
      // a gilded figure in the middle, flourishes round it
      const dx = (a - xm) / hw, dz = t;
      if (Math.hypot(dx * 1.4, dz - .38) < .17) return setE(rg, .5);
      if (fr(dx * 4 + dz * 3) < .16 || fr(dx * 4 - dz * 3) < .16) return setE(rg, -.1);
      return setE(rr, (hash(a * 9 | 0, z * 9 | 0) - .5) * .3);
    }, .04);
  }
  // a stacked Thai roof over a hall whose ridge runs along y, the visible gable at yb
  function thaiRoof(xm, ya, yb, ze, za, hw, glow, o = {}) {
    // the slope we see (+x) and the far slope's edge along the ridge
    sheet([xm + hw, ya, ze], [0, yb - ya, 0], [-hw, 0, za - ze], tileFn(.32, o.end ? .3 : 0), K.ROOF);
    sheet([xm - hw, ya, ze], [0, yb - ya, 0], [hw, 0, za - ze], (u, v, lu, lv) => (v > lv - .45 ? tileFn(.32, 0)(u, v, lu, lv) : false), K.ROOF);
    box(xm - .07, ya, za - .05, xm + .07, yb, za + .1, [200, 150, 70]);
    gableFace(xm, yb, ze, za, hw, 1);
    gableTrim(xm, yb, ze, za, hw, glow);
    // a lower skirt on the +x side: a second, shallower slope under the eave
    if (o.skirt) sheet([xm + hw + o.skirt, ya, ze - .5], [0, yb - ya, 0], [-o.skirt - .02, 0, .52], tileFn(.18, 0), K.ROOF);
  }

  /* ---------- the ordination hall on the Tha Tien bank ---------- */
  function ubosot() {
    const x0 = -6.4, x1 = -3.4, y0 = 7.9, y1 = 11.3, xm = (x0 + x1) / 2, H = 2.55, base = .5;
    const glow = emitter([255, 206, 130], 'lamp'), win = emitter([255, 200, 120], 'window', { p: .8 });
    // the plinth, white marble, steps at the front
    box(x0 - .8, y0 - .5, 0, x1 + .9, y1 + 1.4, base, [226, 220, 210], { tex: 'ashlar' });
    for (let k = 0; k < 3; k++) box(xm - .8, y1 + 1.4, 0, xm + .8, y1 + 1.4 + .18 * (3 - k), base * (k + 1) / 3, [232, 228, 220]);
    // white walls, tall windows framed in gold with red shutters, a door at the front
    const rw = ramp([242, 238, 228]), rg = ramp(GOLD), rr = ramp([150, 40, 40]), flood = emitter([214, 168, 120], 'lamp');
    const winFn = (a, z, ac) => {
      const d = Math.abs(a - ac), zz = z - base;
      if (d < .3 && zz > .6 && zz < 1.95) {
        if (zz > 1.65) return d < .3 - (zz - 1.65) * .9 ? setE(rg, .3, glow) : setE(rw, .1);   // a pointed gilded crown
        if (d > .2 || zz < .7) return setE(rg, .25, glow);
        return setE(rr, Math.abs(a - ac) < .02 ? -.6 : 0, win);
      }
      return setE(rw, zz < .15 ? -.4 : (hash(a * 7 | 0, z * 7 | 0) - .5) * .2, zz > .15 && zz < 1.6 ? flood : 0);
    };
    facade('x', x1, y0, y1, base, base + H, (a, z) => winFn(a, z, y0 + .45 + Math.round((a - y0 - .45) / .85) * .85));
    facade('y', y1, x0, x1, base, base + H, (a, z) => {
      const d = Math.abs(a - xm), zz = z - base;
      if (d < .42 && zz < 2.05) return zz > 1.8 ? setE(rg, .4, glow) : d > .34 ? setE(rg, .2, glow) : setE(rr, Math.abs(a - xm) < .03 ? -.7 : (fr(zz * 3) < .1 ? .4 : 0), win);
      return winFn(a, z, xm + (a < xm ? -1.05 : 1.05));
    });
    // the colonnade under the lower roof, and the porch
    const pg = emitter([236, 196, 150], 'lamp');
    const pil = (x, y) => {
      withEmit(pg, () => box(x - .1, y - .1, base, x + .1, y + .1, base + 2.0, [244, 240, 232]));
      withEmit(glow, () => box(x - .14, y - .14, base + 1.86, x + .14, y + .14, base + 2.06, GOLD));
    };
    for (let y = y0 + .2; y <= y1 + .01; y += .78) pil(x1 + .62, y);
    for (const x of [xm - 1.3, xm - .45, xm + .45, xm + 1.3]) pil(x, y1 + 1.15);
    // three stacked gables at the front, stepping down and out; the long roof behind
    const ze = base + 2.15;
    thaiRoof(xm, y0 - .5, y1 + .15, ze + .25, ze + 3.5, 2.0, glow, { skirt: .7 });
    thaiRoof(xm, y1 - .3, y1 + .75, ze, ze + 2.75, 1.85, glow, { end: true });
    thaiRoof(xm, y1 + .4, y1 + 1.4, ze - .25, ze + 2.0, 1.7, glow, { end: true });
    // sema stones mark the hall's sacred boundary
    for (const [x, y] of [[x1 + 1.4, y0 - .1], [x1 + 1.4, (y0 + y1) / 2], [x1 + 1.4, y1 + 1.0], [x0 - .3, y1 + 1.9], [xm + 1.9, y1 + 1.9]]) {
      box(x - .16, y - .16, 0, x + .16, y + .16, .32, [226, 220, 210]);
      sphere(x, y, .45, .13, GOLD, 'solid');
      line([x, y, .5], [x, y, .66], rgb(240, 200, 110));
    }
  }

  /* ---------- shophouses along the soi ---------- */
  // 3x4 marks that look like Thai script: arches, loops and hooks (they are not letters)
  const GLY = ['010101101101', '110101101111', '101101101011', '111001011001', '010101011010', '011100101111', '101101111101', '110001011111', '010101111100', '111101100110'];
  function board(axis, at, a0, a1, z0, z1, panel, ink, seed, e) {
    const rp = ramp(panel), ri = ramp(ink), ga = .13, gz = .115, gw = ga * 3, gh = gz * 4;
    const n = Math.max(1, Math.floor((a1 - a0 - .16) / (gw + ga * .9))), off = (a1 - a0 - (n * (gw + ga * .9) - ga * .9)) / 2, zc = (z0 + z1) / 2 - gh / 2;
    facade(axis, at, a0, a1, z0, z1, (a, z) => {
      if (a - a0 < .05 || a1 - a < .05 || z - z0 < .05 || z1 - z < .05) return setE(ri, -.2, e);
      const q = (a - a0 - off) / (gw + ga * .9), k = Math.floor(q), qa = (q - k) * (gw + ga * .9);
      if (k >= 0 && k < n && qa < gw && z >= zc && z < zc + gh) {
        const G = GLY[(hash(seed, k) * GLY.length) | 0], c = Math.floor(qa / ga), r = 3 - Math.floor((z - zc) / gz);
        if (G[r * 3 + c] === '1') return setE(ri, .3, e);
      }
      // a vowel mark over some glyphs
      if (k >= 0 && k < n && hash(seed + 3, k) > .6 && Math.abs(qa - gw * .7) < ga * .5 && z > zc + gh + gz * .4 && z < zc + gh + gz * 1.4) return setE(ri, .3, e);
      return setE(rp, 0, e);
    }, .05);
  }
  const SIGNS = [[[248, 206, 64], [180, 30, 36]], [[236, 236, 228], [36, 70, 160]], [[196, 38, 44], [250, 240, 220]], [[40, 120, 84], [246, 236, 210]], [[36, 64, 140], [250, 214, 80]], [[250, 250, 244], [200, 40, 40]]];
  function shophouse(y0, y1, h, wallC, i) {
    const x0 = -12.6, x1 = XF, seed = 40 + i * 9, rw = ramp(wallC), rk = ramp([60, 54, 58]), rsh = ramp(i % 2 ? [70, 126, 104] : [120, 84, 60]);
    box(x0, y0, 0, x1, y1, h, wallC, { tex: 'plaster', noTop: true });
    const win = emitter([255, 200, 128], 'window', { p: .7 }), shop = emitter([255, 214, 150], 'always');
    // the shopfront: an open front full of goods, or a roller shutter half down
    const kind = i % 3;
    facade('x', x1, y0 + .1, y1 - .1, 0, 1.55, (a, z) => {
      if (kind === 1 && z > .8) return setE(ramp([170, 172, 176]), fr(z * 7) < .3 ? -.7 : .2);
      if (z < .12) return setE(ramp([120, 116, 112]), 0);
      const col = Math.floor((a - y0) / .18), row = Math.floor(z / .32), gi = hash(col + seed, row);
      if (fr(z / .32) < .14) return setE(ramp([110, 96, 86]), -.2, shop);
      return gi > .35 ? setE(ramp([[214, 64, 52], [240, 200, 80], [70, 120, 190], [90, 160, 100], [236, 236, 228], [200, 120, 160]][(gi * 6) | 0]), .2, shop) : setE(rk, -.3, shop);
    }, .03);
    const sc = SIGNS[(i * 2 + 1) % SIGNS.length];
    board('x', x1, y0 + .08, y1 - .08, 1.62, 2.18, sc[0], sc[1], seed, emitter(sc[0], 'neon'));
    KIT.awning('x', x1, y0 + .05, y1 - .05, 1.6, i % 2 ? [[236, 236, 228], [60, 110, 170]] : [[230, 90, 60], [240, 220, 180]], .62, .26);
    // upper floors: shuttered windows, a balcony, air-conditioners, a laundry pole
    const floors = Math.floor((h - 2.3) / 1.1);
    for (let f = 0; f < floors; f++) {
      const z = 2.45 + f * 1.1;
      for (const ac of [y0 + (y1 - y0) * .3, y0 + (y1 - y0) * .72]) {
        KIT.windowAt('x', x1, ac, z, .32, .62, { frame: [236, 230, 214], shutters: i % 2 ? [70, 126, 104] : [96, 120, 150], lit: [255, 200, 128], p: .6 });
      }
      if (f === 0 && i !== 1) KIT.balcony('x', x1, y0 + .1, y1 - .1, z - .12, [70, 70, 76], .36);
      if (hash(seed, f) > .4) box(x1, y0 + .06, z + .7, x1 + .22, y0 + .36, z + .92, [222, 222, 214]);
      if (hash(seed, f + 9) > .55) {
        line([x1, y1 - .3, z + .55], [x1 + .7, y1 - .3, z + .55], rgb(70, 66, 64));
        for (let q = 0; q < 3; q++) line([x1 + .15 + q * .2, y1 - .3, z + .53], [x1 + .15 + q * .2, y1 - .3, z + .53 - .16 - hash(q, f) * .1], ramp([[240, 240, 236], [214, 64, 60], [70, 110, 186], [242, 204, 84]][(q + f + i) % 4])[3]);
      }
    }
    // a vertical sign hung out over the soi, seen on its lit face
    const vs = SIGNS[(i * 3 + 2) % SIGNS.length], yv = y0 + .25;
    board('y', yv, x1 + .1, x1 + .62, 2.4, Math.min(h - .5, 4.4), vs[0], vs[1], seed + 5, emitter(vs[0], 'neon'));
    line([x1, yv, Math.min(h - .5, 4.4) + .15], [x1 + .62, yv, Math.min(h - .5, 4.4)], rgb(60, 58, 60));
    // the roof: a parapet with a little pediment, a water tank, an aerial
    slab(x0, y0, x1, y1, h, [170, 166, 160], { tex: (x, y) => (noise(x * 1.3, y * 1.3) - .5) * .7 });
    KIT.parapet(x0, y0, x1, y1, h, .3, wallC);
    if (i === 1) facade('x', x1, y0 + .2, y1 - .2, h + .3, h + .75, (a, z) => (Math.abs(a - (y0 + y1) / 2) * .5 + (z - h - .3) < .4 ? setE(rw, .2) : false));
    cylinder(x0 + .8, (y0 + y1) / 2, h, h + .7, .3, i % 2 ? [70, 120, 180] : [214, 210, 200]);
    line([x0 + 1.6, y0 + .3, h], [x0 + 1.6, y0 + .3, h + 1.2], rgb(90, 90, 96));
    line([x0 + 1.4, y0 + .3, h + 1.0], [x0 + 1.8, y0 + .3, h + 1.0], rgb(110, 110, 116));
  }
  const ROW = [[6.9, 8.15, 4.7, [236, 206, 120]], [8.15, 9.35, 5.4, [168, 210, 196]], [9.35, 10.55, 4.4, [236, 180, 168]]];
  function shophouses() {
    ROW.forEach((r, i) => shophouse(r[0], r[1], r[2], r[3], i));
    // the end wall seen from the street: windows and a painted advertisement
    const y1 = ROW[ROW.length - 1][1];
    KIT.windows('y', y1, -12.4, -10.2, { cols: 2, rows: 3, z0: 1.0, dz: 1.1, w: .34, h: .6, frame: [236, 230, 214], shutters: [96, 120, 150] });
  }

  /* ---------- poles and the tangle of wires ---------- */
  const WIRE = rgb(34, 32, 38), WIRE2 = rgb(58, 54, 60);
  function sag(a, b, s, c) {
    let prev = a;
    for (let k = 1; k <= 8; k++) {
      const t = k / 8, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - Math.sin(t * Math.PI) * s];
      line(prev, p, c); prev = p;
    }
  }
  const POLES = [[-11.8, YR1 + .15], [-6.9, YR1 + .15], [-1.5, YR1 + .15], [3.6, YR1 + .15], [8.6, YR1 + .15], [12.8, YR1 + .15], [XS1 + .15, 9.6], [XS1 + .15, 12.2]];
  function pole(x, y, h) {
    box(x - .09, y - .09, 0, x + .09, y + .09, h, [184, 180, 172]);
    for (const z of [h - .25, h - .7]) box(x - .5, y - .05, z, x + .5, y + .05, z + .07, [150, 146, 140]);
  }
  function wires() {
    POLES.forEach(([x, y], k) => pole(x, y, 4.3 + (k % 2) * .2));
    cylinder(3.6, YR1 + .45, 2.8, 3.5, .22, [150, 154, 150]);   // a transformer drum
    for (let k = 0; k < 5; k++) {
      const [ax, ay] = POLES[k], [bx, by] = POLES[k + 1];
      for (let w = 0; w < 6; w++) {
        const z = 3.4 + w * .14 + (w % 2) * .05, dy = (w - 2.5) * .06;
        sag([ax, ay + dy, z], [bx, by + dy, z], .25 + hash(k, w) * .35, w % 3 ? WIRE : WIRE2);
      }
      // a coil of spare cable hangs off the pole
      const cx = ax + .3, cz = 3.0;
      for (let q = 0; q < 10; q++) line([cx + Math.cos(q * .7) * .16, ay, cz + Math.sin(q * .7) * .2], [cx + Math.cos(q * .7 + .7) * .16, ay, cz + Math.sin(q * .7 + .7) * .2], WIRE);
    }
    // up the soi and into the shophouses
    sag([POLES[1][0], POLES[1][1], 3.9], [XS1 + .15, 9.6, 4.0], .3, WIRE);
    sag([XS1 + .15, 9.6, 3.9], [XS1 + .15, 12.2, 3.9], .25, WIRE);
    sag([XS1 + .15, 9.6, 4.1], [XS1 + .15, 12.2, 4.2], .35, WIRE2);
    for (const [y, z] of [[7.4, 3.6], [8.7, 3.3], [9.9, 3.4], [7.9, 4.0]]) sag([XS1 + .15, 9.6, 3.8], [XF, y, z], .2, WIRE);
    for (const [y, z] of [[11.4, 3.0], [12.6, 3.3]]) sag([XS1 + .15, 12.2, 3.8], [XF - .2, Math.min(y, 10.5), z], .15, WIRE2);
  }

  /* ---------- the market: carts, umbrellas, stools ---------- */
  // a lathe with two colours in alternate gores
  function umbrella(x, y, z, r, A, B) {
    const ra = ramp(A), rb = ramp(B), s = PX.step(), VW = [PX.R2 * PX.KZ, PX.R2 * PX.KZ, .5];
    for (let rr = 0; rr <= r; rr += s * .8) {
      const zz = z + (r - rr) * .38, da = s / Math.max(rr, .05);
      for (let a = 0; a < 6.283; a += da) {
        const nx = Math.cos(a) * .36, ny = Math.sin(a) * .36, nz = .93;
        if (nx * VW[0] + ny * VW[1] + nz * VW[2] < 0) continue;
        plotL(x + Math.cos(a) * rr, y + Math.sin(a) * rr, zz, (Math.floor(a / 6.283 * 8) & 1) ? ra : rb, level(nx, ny, nz) + (rr > r - .06 ? -.5 : 0), F.UP, K.SOLID);
      }
    }
    capsule([x, y, z - 1.2], [x, y, z + r * .38 + .08], .03, .03, [200, 200, 204], 'solid');
  }
  const STEAM = [];
  function cart(x, y, body, umb, lamp) {
    contact(x, y, 0, 3, 1);
    for (const dx of [-.32, .32]) sphere(x + dx, y + .3, .17, .16, [36, 34, 38], 'solid');
    box(x - .5, y - .28, .2, x + .5, y + .28, .82, body, { top: [196, 198, 200] });
    paint('y', y + .28, x - .45, x + .45, .3, .74, [236, 236, 230], (a, z) => (fr(a * 3) < .2 ? -.5 : .2), { off: .02 });
    withEmit(lamp, () => box(x - .44, y - .22, .82, x + .1, y + .22, 1.2, [200, 226, 230], { k: K.GLASS }));
    // the pot that steams
    cylinder(x + .3, y, .82, 1.02, .16, [180, 182, 186]);
    STEAM.push([x + .3, y, 1.05]);
    umbrella(x - .05, y - .05, 2.05, 1.0, umb[0], umb[1]);
    light(x, y, 1.6, 2.6, [255, 210, 150], .95);
  }
  function stool(x, y, c) { box(x - .12, y - .12, 0, x + .12, y + .12, .34, c); }
  function table(x, y) {
    for (const [dx, dy] of [[-.3, -.25], [.3, -.25], [-.3, .25], [.3, .25]]) line([x + dx, y + dy, 0], [x + dx, y + dy, .55], rgb(150, 150, 156));
    box(x - .38, y - .32, .55, x + .38, y + .32, .6, [236, 234, 226]);
  }
  // a stall under a sloping tarpaulin: four poles, a table of goods, the tarp in stripes
  let BULB = 0;
  function tarpStall(x, y, w, d, A, B, goods) {
    withEmit(BULB, () => sphere(x, y, 1.72, .08, [255, 236, 190], 'solid'));
    line([x, y, 1.8], [x, y, 1.95], rgb(40, 38, 42));
    light(x, y + .2, 1.6, 2.8, [255, 206, 140], 1.0);
    for (const [dx, dy] of [[-w, -d], [w, -d], [-w, d], [w, d]]) line([x + dx, y + dy, 0], [x + dx, y + dy, dy < 0 ? 1.95 : 1.6], rgb(150, 150, 156));
    const ra = ramp(A), rb = ramp(B);
    sheet([x - w - .1, y - d - .1, 2.0], [2 * w + .2, 0, 0], [0, 2 * d + .3, -.45], (u, v) => setE(fr(u / .3) < .5 ? ra : rb, v > 2 * d + .1 ? -.5 : 0), K.ROOF);
    box(x - w + .1, y - d + .15, .5, x + w - .1, y + d - .1, .62, [196, 176, 150], { tex: 'planks' });
    for (let a = x - w + .2; a < x + w - .1; a += .17) for (let b = y - d + .25; b < y + d - .1; b += .17) {
      const c = goods[(hash(a * 13 | 0, b * 13 | 0) * goods.length) | 0];
      sphere(a, b, .7, .08 + hash(a * 7 | 0, b * 7 | 0) * .03, c, 'solid');
    }
  }
  function motorbike(x, y, c) {
    sphere(x - .32, y, .14, .14, [30, 30, 34], 'solid'); sphere(x + .32, y, .14, .14, [30, 30, 34], 'solid');
    capsule([x - .25, y, .32], [x + .25, y, .36], .1, .08, c, 'solid');
    box(x - .3, y - .08, .38, x, y + .08, .48, [40, 36, 40]);
    line([x + .3, y, .3], [x + .26, y, .66], rgb(190, 192, 196)); line([x + .26, y - .14, .66], [x + .26, y + .14, .66], rgb(60, 60, 66));
  }
  const WINS = [];   // motorbike-taxi riders in their orange vests, waiting
  function market() {
    STEAM.length = 0;
    BULB = emitter([255, 226, 160], 'lamp');
    // strings of coloured bulbs across the market
    const BC = [[255, 220, 150], [255, 120, 170], [120, 200, 255], [150, 255, 160]].map(c => emitter(c, 'lamp'));
    for (const [a, b] of [[[-1.4, YR1 + .3, 2.6], [5.0, 10.6, 2.3]], [[5.0, 10.6, 2.3], [11.6, 9.6, 2.9]], [[-1.4, YR1 + .3, 2.5], [-1.2, 12.0, 2.2]]]) {
      let prev = a;
      for (let k = 1; k <= 24; k++) {
        const t = k / 24, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - Math.sin(t * Math.PI) * .35];
        line(prev, p, rgb(40, 38, 44)); prev = p;
        if (k % 2) withEmit(BC[k % 4], () => plot(p[0], p[1], p[2] - .05, ramp([240, 236, 220])[3]));
      }
    }
    const lampE = emitter([255, 226, 170], 'lamp');
    PX.curTag = tagOf('food');
    cart(1.6, 8.4, [196, 54, 48], [[214, 48, 44], [240, 236, 226]], lampE);
    cart(4.4, 7.9, [70, 110, 170], [[54, 110, 186], [236, 236, 228]], lampE);
    cart(2.6, 10.9, [60, 140, 90], [[60, 150, 90], [242, 220, 90]], lampE);
    cart(6.0, 10.4, [214, 150, 50], [[236, 128, 44], [246, 232, 200]], lampE);
    for (const [x, y] of [[3.0, 9.3], [5.3, 9.0]]) table(x, y);
    const SC = [[206, 46, 44], [50, 100, 190], [206, 46, 44], [240, 200, 60]];
    [[2.4, 9.3], [3.6, 9.4], [3.0, 9.9], [4.7, 9.0], [5.9, 9.1], [5.3, 9.6], [1.0, 9.6], [6.9, 8.6]].forEach(([x, y], k) => stool(x, y, SC[k % 4]));
    // the morning market along the front: fruit, flowers, garlands for the shrines, dried goods
    const FRUIT = [[250, 204, 60], [226, 60, 110], [214, 50, 40], [120, 170, 70], [246, 150, 40]];
    tarpStall(1.4, 12.0, .85, .55, [52, 104, 186], [236, 236, 228], FRUIT);
    tarpStall(3.8, 12.2, .8, .55, [236, 128, 44], [246, 230, 196], [[246, 150, 40], [250, 246, 236], [246, 190, 40], [226, 64, 90]]);
    tarpStall(6.2, 12.2, .8, .55, [204, 48, 44], [240, 232, 214], [[150, 96, 60], [210, 170, 110], [236, 214, 160], [120, 70, 50]]);
    tarpStall(8.6, 11.9, .75, .55, [60, 140, 96], [236, 236, 228], FRUIT);
    tarpStall(10.7, 11.0, .7, .5, [52, 104, 186], [250, 210, 60], [[246, 150, 40], [250, 246, 236], [226, 64, 90]]);
    // baskets of marigold and jasmine garlands on the ground in front
    for (let k = 0; k < 7; k++) {
      const x = 2.8 + k * .32, y = 13.0 - (k % 2) * .15;
      revolve(x, y, [[0, .14], [.18, .16]], [176, 140, 90]);
      sphere(x, y, .22, .12, k % 3 ? [246, 150, 40] : [250, 246, 236], 'leaf');
    }
    PX.curTag = 0;
    // parked motorbikes and the motorbike-taxi stand
    for (const [x, y, c] of [[9.0, 7.7, [200, 40, 40]], [9.7, 7.75, [40, 60, 120]], [10.4, 7.7, [230, 230, 226]], [11.1, 7.8, [40, 40, 46]]]) motorbike(x, y, c);
    WINS.length = 0;
    WINS.push([9.4, 8.4], [10.6, 8.5], [11.4, 8.3]);
    box(12.0, 8.0, 0, 12.5, 8.8, .45, [236, 128, 44]);      // their bench
    PX.curTag = 0;
  }

  /* ---------- the spirit house ---------- */
  function spiritHouse(x, y) {
    const glow = emitter([255, 200, 120], 'lamp');
    box(x - .45, y - .45, 0, x + .45, y + .45, .2, [214, 206, 196]);
    box(x - .14, y - .14, .2, x + .14, y + .14, 1.25, [236, 228, 214]);
    box(x - .55, y - .55, 1.25, x + .55, y + .55, 1.38, [196, 54, 48]);
    // a rail round the tray, offerings on it: red drinks, little figures, a jasmine garland
    for (let k = 0; k < 6; k++) { const a = -.45 + k * .18; line([x + a, y + .52, 1.38], [x + a, y + .52, 1.52], rgb(240, 200, 90)); line([x + .52, y + a, 1.38], [x + .52, y + a, 1.52], rgb(240, 200, 90)); }
    for (const [dx, dy, c] of [[.32, .36, [214, 40, 40]], [.4, .2, [214, 40, 40]], [-.3, .38, [240, 240, 236]], [.38, -.3, [236, 220, 150]]]) sphere(x + dx, y + dy, 1.48, .06, c, 'solid');
    // the house: gilded walls, a red door, a stacked roof with a chofa
    withEmit(glow, () => box(x - .3, y - .3, 1.38, x + .3, y + .3, 1.95, [232, 184, 82]));
    paint('y', y + .3, x - .1, x + .1, 1.42, 1.78, [170, 40, 40], null, { off: .02 });
    paint('x', x + .3, y - .1, y + .1, 1.42, 1.78, [170, 40, 40], null, { off: .02 });
    thaiRoof(x, y - .4, y + .4, 1.95, 2.55, .45, glow, {});
    // marigold and jasmine garlands draped from the eaves and the post
    for (let k = 0; k < 9; k++) { const t = k / 8; sphere(x - .4 + t * .8, y + .58, 1.3 - Math.sin(t * Math.PI) * .22, .055, k % 2 ? [246, 150, 40] : [248, 246, 236], 'solid'); }
    for (let k = 0; k < 9; k++) { const t = k / 8; sphere(x + .58, y - .4 + t * .8, 1.3 - Math.sin(t * Math.PI) * .22, .055, k % 2 ? [248, 246, 236] : [246, 150, 40], 'solid'); }
    for (let k = 0; k < 5; k++) sphere(x + .16, y + .16, 1.15 - k * .14, .06, k % 2 ? [246, 150, 40] : [226, 60, 80], 'solid');
    light(x, y, 1.9, 1.6, [255, 196, 120], .7);
  }

  /* ---------- the banyan ---------- */
  function leafBlob(x, y, z, r, c, k) {
    PX.capture = [];
    sphere(x, y, z, r, c, 'leaf');
    KIT.leaves.push({ pix: PX.capture, x, y, z, k });
    PX.capture = null;
  }
  function banyan(x, y) {
    const bark = [132, 116, 100], G = [[34, 82, 52], [58, 116, 62], [100, 150, 76]];
    for (const [dx, dy, r] of [[0, 0, .45], [.35, .2, .3], [-.3, .25, .32], [.1, -.3, .3]]) capsule([x + dx, y + dy, 0], [x + dx * .5, y + dy * .5, 2.6], r, r * .7, bark, 'rough');
    // limbs reaching out, aerial roots hanging from them to the ground
    const limbs = [[2.2, .6], [-1.6, 1.8], [1.2, -1.8], [-1.8, -.8], [.4, 2.3]];
    for (const [lx, ly] of limbs) {
      capsule([x, y, 2.3], [x + lx, y + ly, 3.1], .16, .08, bark, 'rough');
      for (let q = 0; q < 4; q++) {
        const t = .35 + q * .18, rx = x + lx * t, ry = y + ly * t, rz = 2.3 + .8 * t;
        line([rx, ry, rz], [rx + (hash(q, lx * 9 | 0) - .5) * .2, ry, q % 2 ? 0 : rz * .35], ramp(bark)[q % 2 ? 1 : 2]);
      }
    }
    // coloured sashes tied round the trunk, a small shrine at its foot
    for (const [z, c] of [[.7, [236, 64, 90]], [.92, [250, 200, 60]], [1.12, [80, 160, 210]]]) revolve(x, y, [[z, .58], [z + .14, .58]], c);
    box(x + .5, y + .5, 0, x + 1.0, y + 1.0, .5, [214, 206, 196]);
    box(x + .58, y + .58, .5, x + .92, y + .92, .85, [232, 184, 82]);
    sphere(x + .75, y + 1.02, .2, .1, [246, 150, 40], 'solid');
    // the crown: broad and heavy
    for (let k = 0; k < 190; k++) {
      const a = hash(k, 3) * 6.283, d = Math.sqrt(hash(k, 4)) * 3.0, zz = 3.4 + hash(k, 5) * 1.5 - d * .25;
      const tn = hash(k, 6) + (zz - 3.4) * .25 - (Math.cos(a) + Math.sin(a)) * .1;
      leafBlob(x + Math.cos(a) * d, y + Math.sin(a) * d * .9, zz, .34 + hash(k, 7) * .26, G[tn > .85 ? 2 : tn > .4 ? 1 : 0], k + 500);
    }
  }

  /* ---------- the piers ---------- */
  function pontoon(x0, x1, y0, y1, roofC, signC, roofLen) {
    box(x0, y0, WL - .05, x1, y1, WL + .28, [70, 84, 80], { top: [150, 120, 90] });
    slab(x0 + .05, y0 + .05, x1 - .05, y1 - .05, WL + .3, [168, 136, 100], { tex: 'planks' });
    // a shelter over one end, open deck with a rail along the rest so a boat alongside shows over it
    const xr = x0 + (roofLen || (x1 - x0));
    for (const x of [x0 + .1, (x0 + xr) / 2, xr - .1]) for (const y of [y0 + .1, y1 - .1]) line([x, y, WL + .3], [x, y, WL + 1.9], rgb(200, 204, 206));
    KIT.gable(x0 - .1, y0 - .1, xr + .1, y1 + .1, WL + 1.9, .5, 'x', roofC, { tex: 'corrugated', over: .1, wall: [236, 236, 228] });
    for (let x = xr; x <= x1 - .05; x += .3) line([x, y0 + .05, WL + .3], [x, y0 + .05, WL + .75], rgb(200, 204, 206));
    line([x0, y0 + .05, WL + .75], [x1, y0 + .05, WL + .75], rgb(226, 230, 232));
    // old tyres hung as fenders
    for (let x = x0 + .3; x < x1; x += .7) sphere(x, y0 - .02, WL + .15, .13, [40, 38, 42], 'solid');
    if (signC) board('y', y1 + .02, x0 + .1, xr - .1, WL + 1.98, WL + 2.42, signC[0], signC[1], 77, emitter(signC[0], 'neon'));
  }
  function gangway(x, ya, za, yb, zb) {
    sheet([x - .3, ya, za], [.6, 0, 0], [0, yb - ya, zb - za], (u, v) => setE(ramp([150, 150, 156]), fr(v / .15) < .25 ? -.5 : 0));
    line([x + .3, ya, za + .6], [x + .3, yb, zb + .6], rgb(210, 214, 216));
    line([x - .3, ya, za + .6], [x - .3, yb, zb + .6], rgb(210, 214, 216));
  }

  /* ---------- the Thonburi bank beside the temple ---------- */
  // a teak house on stilts with a steep gable toward the river
  function thaiHouse(x0, y0, x1, y1, base, roofC) {
    const teak = [128, 82, 54], xm = (x0 + x1) / 2;
    for (const x of [x0 + .1, xm, x1 - .1]) for (const y of [y0 + .1, y1 - .1]) box(x - .07, y - .07, 0, x + .07, y + .07, base, [96, 70, 52]);
    box(x0, y0, base, x1, y1, base + 1.6, teak, { tex: 'wood', noTop: true });
    KIT.windows('y', y1, x0 + .2, x1 - .2, { cols: 2, rows: 1, z0: base + .4, w: .42, h: .7, frame: [176, 120, 76], shutters: [150, 96, 60], sill: false });
    KIT.windows('x', x1, y0 + .2, y1 - .2, { cols: 2, rows: 1, z0: base + .4, w: .42, h: .7, frame: [176, 120, 76], shutters: [150, 96, 60], sill: false });
    // a veranda in front on the river side
    box(x0, y1, base - .1, x1, y1 + .7, base, [150, 104, 70], { tex: 'planks' });
    for (let x = x0 + .1; x <= x1; x += .25) line([x, y1 + .68, base], [x, y1 + .68, base + .45], ramp(teak)[2]);
    line([x0, y1 + .68, base + .45], [x1, y1 + .68, base + .45], ramp(teak)[3]);
    // the roof: steep, with the curved barge boards meeting in a horn at the apex
    KIT.gable(x0, y0, x1, y1, base + 1.6, 1.9, 'y', roofC, { wall: teak, endTex: 'wood', over: .35 });
    const g = ramp([150, 96, 60]);
    line([xm, y1 + .36, base + 3.5], [xm - .12, y1 + .36, base + 3.85], g[3]);
    line([xm, y1 + .36, base + 3.5], [xm + .12, y1 + .36, base + 3.85], g[3]);
  }
  // an open riverside pavilion with a Thai roof
  function sala(x0, y0, x1, y1) {
    const xm = (x0 + x1) / 2, glow = emitter([255, 206, 130], 'lamp');
    box(x0 - .1, y0 - .1, 0, x1 + .1, y1 + .1, .3, [226, 220, 210], { tex: 'ashlar' });
    for (const x of [x0 + .15, x1 - .15]) for (const y of [y0 + .15, (y0 + y1) / 2, y1 - .15]) box(x - .08, y - .08, .3, x + .08, y + .08, 1.9, [244, 240, 232]);
    thaiRoof(xm, y0 - .3, y1 + .3, 1.85, 3.3, (x1 - x0) / 2 + .35, glow, {});
  }
  function thonburi() {
    tagged('watarun', () => pontoon(6.2, 9.4, YB + .08, YB + .9, [90, 140, 110], null, 2.0));
    gangway(7.8, YB - .02, 0, YB + .3, WL + .3);
    sala(1.6, -3.9, 3.6, -2.5);
    thaiHouse(4.6, -6.9, 7.2, -4.7, 1.0, [150, 70, 50]);
    thaiHouse(10.6, -4.9, 12.6, -3.1, .9, [160, 92, 60]);
    banyan(9.8, -9.0);
    tree(2.6, -10.4, { leaves: 'tropic', scale: 1.1, seed: 9, h: 2.4 });
    for (const [x, y, s, lean] of [[9.8, -2.4, 6, [.5, .2]], [12.7, -2.4, 4, [-.3, .4]], [6.6, -11.4, 8, [.2, -.4]]]) palm(x, y, { h: 3.6 + (s % 3) * .3, lean, seed: s });
    for (const [x, y, s] of [[3.8, -5.2, 1], [7.8, -3.4, 2], [12.2, -6.8, 3], [4.0, -11.2, 4]]) bush(x, y, .6, [64, 112, 64], s, s % 2 ? [248, 244, 236] : [226, 70, 150]);
    // moored long-tails, nose to the quay
    for (const [x, y, d] of [[11.6, YB + .5, 1], [2.6, YB + .45, -1]]) longtailHull(x, y, d, 0, true);
  }

  /* ---------- the long-tail boat ---------- */
  const HULLS = [[[150, 96, 58], [214, 64, 52]], [[120, 78, 50], [52, 120, 180]], [[164, 110, 66], [60, 150, 90]]];
  const xClip = (x, y) => Math.abs(x) < xEdge(y);
  function longtailHull(x, y, dir, style, still) {
    const s = PX.step(), [wood, band] = HULLS[style % HULLS.length], rw = ramp(wood), rb = ramp(band), ri = ramp([90, 60, 40]);
    const Lh = 1.75, hw = u => .3 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - .1) / 1.65) ** 2.2)) * (u < -1.6 ? .85 : 1);
    const top = u => WL + .3 + (u > .7 ? .55 * ((u - .7) / 1.05) ** 2 : 0);
    for (let u = -Lh; u <= Lh; u += s) {
      const px = x + u * dir, w = hw(u), zt = top(u);
      if (!xClip(px, y)) continue;
      for (let z = WL; z <= zt; z += s) plotL(px, y + w, z, z > zt - .09 ? rb : rw, level(0, 1, 0) + (z < WL + .05 ? -.8 : 0), F.LEFT, K.SOLID);
      for (let v = -w; v <= w; v += s) plotL(px, y + v, Math.min(zt, WL + .14), ri, 2.6 + (fr(u / .5) < .12 ? .8 : 0), F.UP, K.SOLID);
    }
    // the garland on the raised prow: ribbons of colour and a white flower string
    const bx = x + Lh * dir, bz = top(Lh);
    if (xClip(bx, y)) {
      line([bx, y, bz], [bx, y, bz + .25], rb[3]);
      for (const [k, c] of [[0, [236, 64, 90]], [1, [250, 204, 60]], [2, [80, 170, 110]], [3, [248, 246, 236]]]) sphere(bx - dir * (.05 + k * .07), y + .05, bz + .12 - k * .06, .05, c, 'solid');
    }
    if (still) { // a tarpaulin over the middle
      const p0 = x - .9 * dir;
      if (xClip(p0, y)) sheet([Math.min(p0, p0 + 1.4 * dir), y - .3, WL + .5], [1.4, 0, 0], [0, .6, 0], (u, v) => setE(ramp([60, 110, 170]), fr(u / .3) < .15 ? -.5 : 0));
    }
  }
  // engine, shaft, boatman, passengers and the wake
  function longtail(x, y, dir, style, t, fast) {
    longtailHull(x, y, dir, style, false);
    const sx = x - 1.65 * dir;
    if (xClip(sx, y)) {
      box(sx - .2, y - .16, WL + .3, sx + .2, y + .16, WL + .62, [176, 180, 186], { k: K.ACTOR, top: [206, 60, 50] });
      // the long shaft runs back and down into the water; the tiller forward to the boatman
      const tx = sx - 1.7 * dir;
      line([sx, y, WL + .48], [tx, y, WL - .02], rgb(160, 164, 170), K.ACTOR);
      line([sx, y, WL + .58], [sx + .7 * dir, y + .1, WL + .9], rgb(120, 124, 130), K.ACTOR);
      person(sx + .75 * dir, y + .05, WL + .2, { skin: [176, 120, 84], hair: [30, 28, 30], coat: [214, 120, 60], legs: [40, 44, 60], hat: style === 1 ? [222, 200, 140] : null }, 0, dir, { still: true, noShadow: true });
      // spray from the propeller
      const n = fast ? 16 : 6;
      for (let k = 0; k < n; k++) {
        const ph = fr(t * 3 + k * .37), px = tx - dir * ph * (fast ? 1.6 : .7), pz = WL + Math.sin(ph * Math.PI) * (fast ? .9 : .35);
        if (!xClip(px, y)) continue;
        project(px, y + (hash(k, 3) - .5) * .3, pz);
        dot(Math.round(P.sx), Math.round(P.sy), P.d + .05, rgb(236, 240, 236));
      }
    }
    for (let k = 0; k < 2 + style % 2; k++) {
      const px = x + (-.6 + k * .55) * dir;
      if (xClip(px, y)) person(px, y + .02, WL + .12, palette(30 + k + style * 5), 0, dir, { sit: true, still: true, noShadow: true });
    }
    wake(x - 1.7 * dir, y, dir, t, fast ? 2.4 : 1, 3.6);
  }
  // foam: a V spreading behind the stern, and the churned trail of the propeller
  function wake(x, y, dir, t, big, len) {
    const L = len * big, c1 = rgb(236, 240, 234), c2 = rgb(190, 204, 194), tq = Math.floor(t * 8);
    const foam = (px, py, c) => {
      if (!xClip(px, py) || py < YB + .05 || py > YN - .05) return;
      project(px, py, WL + .02);
      dot(Math.round(P.sx), Math.round(P.sy), P.d + .01, c, K.SOLID);
    };
    for (let b = 0; b < L; b += .07) {
      const spread = .2 + b * (big > 1 ? .26 : .3), fade = 1 - b / L, kb = (b * 14) | 0;
      for (const sd of [-1, 1]) {
        if (hash(kb, tq + sd * 7) > fade * 1.15) continue;
        foam(x - dir * b, y + sd * spread, fade > .45 ? c1 : c2);
        if (b < L * .45) foam(x - dir * (b + .05), y + sd * (spread + .08), c2);
      }
      // the churned trail of the propeller down the middle
      if (b < L * .75 && hash(kb, tq + 3) < fade * (big > 1 ? 1 : .7)) foam(x - dir * b, y + (hash(kb, tq + 5) - .5) * .3, c1);
    }
  }
  /* ---------- the express boat ---------- */
  const LY = level(0, 1, 0), LX = level(1, 0, 0);
  function expressBoat(x, y, dir, t) {
    const s = PX.step(), Lh = 3.1, B = .62;
    const hw = u => B * Math.sqrt(Math.max(0, 1 - Math.max(0, (u * dir) / Lh) ** 2.4)) * (u * dir < -2.95 ? .9 : 1);
    const dz = u => WL + .42 + .1 * Math.max(0, (u * dir) / Lh) ** 2;
    const rH = ramp([236, 234, 224]), rB = ramp([40, 64, 110]), rR = ramp([200, 50, 44]), rDk = ramp([150, 140, 120]);
    for (let u = -Lh; u <= Lh; u += s) {
      const px = x + u;
      if (!xClip(px, y)) continue;
      const w = hw(u), d = dz(u), dw = (hw(u + .02) - hw(u - .02)) / .04, nl = Math.hypot(dw, 1);
      for (const sd of [-1, 1]) {
        const nx = -dw * sd / nl * 0 - dw / nl, ny = sd / nl;
        if (nx * .7 + ny * .7 < -.05) continue;
        for (let z = WL; z <= d; z += s) plotL(px, y + sd * w, z, z < WL + .14 ? rB : z > d - .07 ? rR : rH, level(nx, ny, 0) + (z > d - .07 ? .2 : 0), F.ROUND, K.SOLID);
      }
      for (let v = -w; v <= w; v += s) plotL(px, y + v, d, rDk, 3.0, F.UP, K.SOLID);
    }
    // the long cabin: open sides between posts, passengers inside, a pale roof
    const c0 = x - 2.6 * dir, c1 = x + 1.9 * dir, xa = Math.min(c0, c1), xb = Math.max(c0, c1), z0 = WL + .46, z1 = WL + 1.22;
    const ca = Math.max(xa, -xEdge(y)), cb = Math.min(xb, xEdge(y));
    if (cb - ca > .05) {
      facade('y', y + .52, ca, cb, z0, z1, (a, z) => {
        const f = fr((a - xa) / .48), zz = z - z0;
        if (f < .14 || zz > .64) return setE(rH, zz > .64 ? .2 : 0);
        if (zz < .22) return setE(ramp([52, 110, 170]), 0);
        return setE(ramp([46, 52, 62]), -.2);
      }, 0);
      if (cb >= xb - .01) facade('x', xb, y - .52, y + .52, z0, z1, (a, z) => setE(z - z0 > .64 || Math.abs(a - y) > .38 ? rH : ramp([46, 52, 62]), .1), 0);
      slab(ca - .05, y - .6, cb + .05, y + .6, z1 + .02, [206, 214, 220]);
      for (let a = ca + .25; a < cb - .1; a += .32) {
        project(a, y + .3, z0 + .5);
        const ix = Math.round(P.sx), iy = Math.round(P.sy);
        dot(ix, iy, P.d + .4, ramp(KIT.SKIN[(a * 7 & 3)])[3]);
        dot(ix, iy - 1, P.d + .4, ramp([40, 34, 34])[2]);
        dot(ix, iy + 1, P.d + .4, ramp(KIT.COATS[(a * 11 & 7)])[3]);
      }
    }
    // the wheelhouse at the stern, its flag
    const wx = x - 2.85 * dir;
    if (xClip(wx, y)) {
      box(wx - .3, y - .45, z1, wx + .3, y + .45, z1 + .5, [236, 234, 224], { k: K.ACTOR });
      paint('y', y + .45, wx - .22, wx + .22, z1 + .2, z1 + .42, [46, 52, 62], null, { off: .01 });
      const fx = wx - .1 * dir;
      line([fx, y, z1 + .5], [fx, y, z1 + 1.35], rgb(200, 200, 204), K.ACTOR);
      const fl = Math.sin(t * 6) * .06;
      sheet([fx, y, z1 + 1.0], [-.5 * dir, fl, 0], [0, 0, .32], () => setE(ramp([244, 132, 40]), 0));
    }
  }
  // what moves on the water mirrors in it too (the bake only mirrors what stands still)
  function mirrorBox(x0, x1, y0, y1, z0, z1, t) {
    let sx0 = 1e9, sx1 = -1e9, sy0 = 1e9, sy1 = -1e9;
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) {
      project(x, y, z);
      sx0 = Math.min(sx0, P.sx); sx1 = Math.max(sx1, P.sx); sy0 = Math.min(sy0, P.sy); sy1 = Math.max(sy1, P.sy);
    }
    const W = PX.W, H = PX.H, S = PX.cam.S, zb = PX.zb, bZ = RENDER.bZ, kind = PX.kind, pix = PX.pix, emit = PX.emit, ts = Math.floor(t * 10) / 10;
    for (let iy = Math.max(0, sy0 | 0); iy <= Math.min(H - 1, Math.ceil(sy1)); iy++) for (let ix = Math.max(0, sx0 | 0); ix <= Math.min(W - 1, Math.ceil(sx1)); ix++) {
      const i = iy * W + ix;
      if (zb[i] === bZ[i] || kind[i] === K.ACTOR) continue;
      const hz = PX.wz[i] - WL;
      if (hz <= .05) continue;
      const iy2 = iy + Math.round(2 * hz * PX.KZ * S), ix2 = ix + Math.round(Math.sin(ts * 2.2 + iy2 * .9) * .8);
      if (iy2 >= H || ix2 < 0 || ix2 >= W) continue;
      const j = iy2 * W + ix2;
      if (kind[j] !== K.WATER || zb[j] !== bZ[j] || (iy2 + Math.floor(ts * 3)) % 4 === 0) continue;
      const c = pix[i];
      pix[j] = rgb((c & 255) * .7, (c >> 8 & 255) * .74, (c >> 16 & 255) * .8); emit[j] = emit[i];
    }
  }

  /* ---------- tuk-tuks ---------- */
  const TUK = [{ body: [40, 110, 176], roof: [[250, 210, 60], [60, 150, 90]] }, { body: [206, 46, 50], roof: [[60, 120, 200], [250, 250, 240]] }, { body: [60, 150, 90], roof: [[236, 64, 120], [250, 210, 60]] }];
  function tuktuk(x, y, dir, liv, fr8, E) {
    if (Math.abs(x) > xEdge(y) - 1) return;
    const X = f => x + dir * f, lo = (a, b) => Math.min(X(a), X(b)), hi = (a, b) => Math.max(X(a), X(b));
    contact(x, y, 0, 5, 1);
    // wheels: one in front, two behind
    sphere(X(.78), y, .17, .17, [30, 30, 34], 'solid');
    for (const sd of [-1, 1]) sphere(X(-.5), y + sd * .4, .17, .17, [30, 30, 34], 'solid');
    // the body: a low tub behind, the driver's nose in front, chrome along the side
    box(lo(-.75, .2), y - .42, .2, hi(-.75, .2), y + .42, .66, liv.body, { k: K.ACTOR });
    box(lo(.2, .9), y - .24, .2, hi(.2, .9), y + .24, .78, liv.body, { k: K.ACTOR, top: [60, 60, 66] });
    line([X(-.75), y + .43, .5], [X(.2), y + .43, .5], rgb(230, 232, 236), K.ACTOR);
    // the bench and its passengers, the driver
    box(lo(-.72, -.2), y - .38, .66, hi(-.72, -.2), y + .38, .82, [150, 40, 40], { k: K.ACTOR });
    person(X(-.46), y + .15, .58, palette(61 + (x * 3 & 3)), 0, dir, { sit: true, still: true, noShadow: true });
    person(X(.32), y, .62, { skin: [176, 120, 84], hair: [30, 28, 30], coat: [60, 90, 150], legs: [40, 40, 50] }, 0, dir, { sit: true, still: true, noShadow: true });
    // posts and the bright canopy with a fringe
    for (const f of [-.74, .62]) for (const sd of [-1, 1]) line([X(f), y + sd * .38, .66], [X(f), y + sd * .38, 1.42], rgb(210, 212, 216), K.ACTOR);
    const r1 = ramp(liv.roof[0]), r2 = ramp(liv.roof[1]);
    sheet([lo(-.82, .7), y - .46, 1.44], [hi(-.82, .7) - lo(-.82, .7), 0, 0], [0, .92, 0], (u, v) => setE(fr(v / .23) < .5 ? r1 : r2, 0), K.ACTOR);
    facade('y', y + .46, lo(-.82, .7), hi(-.82, .7), 1.3, 1.44, (a, z) => (z > 1.36 || fr(a / .12) < .5 ? setE(r2, .2) : false), 0);
    // lamps: a headlight and the tail lights
    withEmit(E.head, () => sphere(X(.92), y, .55, .07, [250, 240, 200], 'solid'));
    withEmit(E.tail, () => sphere(X(-.78), y + .3, .42, .05, [220, 40, 40], 'solid'));
    // a putter of exhaust from the two-stroke behind
    for (let k = 0; k < 3; k++) {
      if ((fr8 + k) % 4 > 1) continue;
      project(X(-.95 - k * .22), y - .2, .3 + k * .1);
      dot(Math.round(P.sx), Math.round(P.sy), P.d + .2, rgb(176, 176, 180), K.SOLID);
    }
  }

  /* ---------- monks ---------- */
  function monk(x, y, z, frame, dir, rainy) {
    project(x, y, z);
    const bx = Math.round(P.sx), by = Math.round(P.sy), d = P.d + .05;
    const robe = ramp([226, 128, 40]), sk = ramp([180, 124, 88]);
    const st = frame & 1;
    dot(bx - 1 + st, by, d, sk[2]); dot(bx + st, by, d, sk[1]);
    for (let r = 1; r <= 5; r++) for (let c = -1; c <= 1; c++) {
      if (r === 5 && c === -dir) { dot(bx + c, by - r, d, sk[3]); continue; }  // the bare shoulder
      dot(bx + c, by - r, d, robe[c < 0 ? 4 : c > 0 ? 2 : 3] );
    }
    dot(bx + dir, by - 3, d + .01, rgb(36, 32, 34));          // the alms bowl
    dot(bx, by - 6, d, sk[3]); dot(bx + dir, by - 6, d, sk[2]); dot(bx - dir, by - 6, d, sk[3]);
    dot(bx, by - 7, d, sk[4]);
    if (rainy) {
      const u = ramp([214, 120, 40]);
      for (let c = -3; c <= 3; c++) dot(bx + c, by - 9 + (Math.abs(c) === 3 ? 1 : 0), d + .02, u[c < 0 ? 4 : c > 1 ? 2 : 3]);
      for (let c = -2; c <= 2; c++) dot(bx + c, by - 10, d + .02, u[c < 0 ? 4 : 3]);
      dot(bx + dir, by - 8, d + .02, rgb(60, 50, 40)); dot(bx + dir, by - 7, d + .02, rgb(60, 50, 40));
    }
    contact(x, y, z, 2, 1);
  }

  /* ---------- the build ---------- */
  let E = {};
  function build(look) {
    makeEmitters();
    E = { head: emitter([255, 244, 210], 'lamp'), tail: emitter([255, 50, 40], 'lamp'), boat: emitter([255, 230, 170], 'lamp') };
    ground();
    tagged('watarun', watArun);
    thonburi();
    // the Tha Tien bank
    tagged('ubosot', ubosot);
    shophouses();
    wires();
    market();
    tagged('spirit', () => spiritHouse(-.6, 7.7));
    pontoon(3.4, 7.4, YN - 1.05, YN - .1, [64, 120, 176], [[36, 70, 150], [246, 240, 220]], 1.5);
    gangway(4.2, YN + .1, 0, YN - .1, WL + .3);
    // the riverside rail, lamps and palms
    const xe = xEdge(YN + .3) - .2, rr = ramp([206, 210, 214]);
    for (let x = -xe; x <= xe; x += .5) { if (x > 3.8 && x < 4.6) continue; line([x, YN + .22, 0], [x, YN + .22, .8], rr[2]); }
    line([-xe, YN + .22, .8], [3.8, YN + .22, .8], rr[4]); line([4.6, YN + .22, .8], [xe, YN + .22, .8], rr[4]);
    line([-xe, YN + .22, .45], [3.8, YN + .22, .45], rr[3]); line([4.6, YN + .22, .45], [xe, YN + .22, .45], rr[3]);
    for (const x of [-11.0, -5.6, -.2, 9.0, 12.6]) lamp(x, YN + .55, 2.6, { iron: [60, 62, 70], lit: [255, 220, 160], r: 3.2 });
    for (const [x, y, s, lean] of [[-11.2, 11.4, 2, [.3, .4]]]) palm(x, y, { h: 3.8 + (s % 3) * .3, lean, seed: s });
    // in front of the hall: a pair of singha lions at the steps, a frangipani, lotus in glazed basins
    for (const sx of [-1, 1]) {
      const x = -4.9 + sx * 1.05, y = 13.05;
      box(x - .2, y - .2, 0, x + .2, y + .2, .35, [226, 220, 210]);
      capsule([x, y, .35], [x, y + .05, .75], .14, .1, [236, 228, 214], 'solid');
      sphere(x, y + .1, .85, .13, [236, 228, 214], 'solid');
      sphere(x, y + .2, .82, .06, [232, 184, 82], 'solid');
    }
    tree(-7.6, 12.4, { leaves: 'olive', scale: .7, seed: 13, h: 1.8, count: 70 });
    for (let k = 0; k < 7; k++) sphere(-7.6 + (hash(k, 1) - .5) * 1.6, 12.4 + (hash(k, 2) - .5) * 1.4, 2.6 + hash(k, 3) * .8, .1, [252, 248, 236], 'solid');
    for (const [x, y] of [[-2.2, 12.6], [-2.2, 8.0]]) { revolve(x, y, [[0, .3], [.4, .38], [.45, .34]], [60, 110, 150]); for (let k = 0; k < 4; k++) sphere(x + (hash(k, 5) - .5) * .4, y + (hash(k, 6) - .5) * .4, .5, .1, k % 2 ? [226, 120, 160] : [80, 140, 80], 'solid'); }
    cart(-9.0, 11.6, [196, 54, 48], [[214, 48, 44], [240, 236, 226]], BULB);
    for (const [x, y, c] of [[-8.4, 12.3, [206, 46, 44]], [-9.6, 12.4, [50, 100, 190]]]) stool(x, y, c);
    // lamps over the market and along the soi
    for (const [x, y] of [[XS1 + .3, 8.2], [XS1 + .3, 11.4], [7.6, 7.4], [11.6, 9.6]]) lamp(x, y, 2.9, { iron: [80, 84, 90], lit: [255, 210, 150], r: 3.6 });
  }

  /* ---------- what moves ---------- */
  let walkers = null, boost = 0, glints = 0;
  const L1 = -.45, L2 = 1.0, L3 = 2.1;   // river lanes: long-tail east, long-tail west, the express boat
  function express(t) { // a 46 s round: in from the east, a stop at Tha Tien, away to the west
    const c = t % 46, xp = 5.9;
    if (c < 12) return [lerp(16, xp, PX.ease(c / 12)), true];
    if (c < 20) return [xp, false];
    return [lerp(xp, -18, ((c - 20) / 26) ** 1.4), true];
  }
  function life(t, dt, look) {
    const V = WX.V, rainy = V.rain + V.drizzle > .25 || V.storm > .5;
    if (!walkers) {
      const prom = path([[-11.8, 4.5], [12.6, 4.5]]), soi = path([[-9.0, 7.0], [-9.0, 12.6]]);
      const mk = path([[0, 7.4], [7.0, 7.4], [8.0, 12.2], [1.0, 12.4]], true), thon = path([[1.0, -1.95], [12.4, -1.95]]);
      const court = path([[CX - 1.8, CY + 3.6, PZ], [CX + 3.4, CY + 3.6, PZ], [CX + 3.6, CY - 1.2, PZ]]);
      const temple = path([[-2.2, 7.4], [-2.2, 12.6]]);
      walkers = LIFE.crowd([prom, prom, prom, soi, mk, mk, thon, court, temple], 18, { pace: .42, lane: .6, seed: 12, pal: k => (k % 6 === 2 ? { hat: [230, 214, 170] } : {}) });
    }
    walkers.draw(t);
    for (const [x, y] of WINS) person(x, y, 0, { skin: [176, 120, 84], hair: [30, 28, 30], coat: [244, 128, 36], legs: [40, 44, 56] }, 0, -1, { still: true });
    // monks in saffron walk the riverside in single file
    for (let k = 0; k < 3; k++) {
      const x = 11.5 - fr((t * .32 + k * .9) / 26) * 26;
      if (Math.abs(x) < xEdge(4.3) - .5) monk(x, 4.25, 0, Math.floor(t * 3) + k, -1, rainy);
    }
    // steam from the pots
    for (let k = 0; k < STEAM.length; k++) {
      const [x, y, z] = STEAM[k];
      for (let q = 0; q < 4; q++) {
        const ph = fr(t * .7 + q * .25 + k * .13), wob = Math.sin(t * 2 + q * 2 + k) * .12;
        project(x + wob + ph * .2, y, z + ph * .9);
        if (hash(q + k * 5, Math.floor(t * 6)) > .8) continue;
        dot(Math.round(P.sx), Math.round(P.sy), P.d + .3, rgb(240, 240, 236), K.SOLID);
      }
    }
    // tuk-tuks along the riverside road
    PX.curTag = tagOf('tuktuk');
    tuktuk(((t * 2.3 + 3) % 32) - 16, 5.55, 1, TUK[0], Math.floor(t * 8), E);
    tuktuk(16 - ((t * 1.9 + 9) % 32), 6.25, -1, TUK[1], Math.floor(t * 8), E);
    tuktuk(((t * 2.3 + 19) % 32) - 16, 5.55, 1, TUK[2], Math.floor(t * 8), E);
    PX.curTag = 0;
    // the express boat
    const [ex, moving] = express(t);
    if (Math.abs(ex) < 17) {
      if (moving) wake(ex + 3.1, L3, -1, t, 1.3, 3.2);
      tagged('express', () => expressBoat(ex, L3, -1, t));
      mirrorBox(ex - 3.4, ex + 3.4, L3 - .7, L3 + .7, WL, WL + 2.6, t);
    }
    // two long-tails, one up the river and one down; a click makes them open the throttle and race off
    boost = Math.max(0, boost - dt);
    const fast = boost > 0;
    ltx.a += dt * (fast ? 7.5 : 2.1); ltx.b += dt * (fast ? 6.8 : 1.7);
    const xa = (ltx.a % 36) - 18, xb = 18 - (ltx.b % 36);
    PX.curTag = tagOf('longtail');
    if (Math.abs(xa) < 17) { longtail(xa, L1, 1, 0, t, fast); mirrorBox(xa - 2, xa + 2, L1 - .4, L1 + .4, WL, WL + 1.3, t); }
    if (Math.abs(xb) < 17) { longtail(xb, L2, -1, 1, t, fast); mirrorBox(xb - 2, xb + 2, L2 - .4, L2 + .4, WL, WL + 1.3, t); }
    PX.curTag = 0;
    // a downpour pocks the river with rings
    const pour = V.rain + V.storm * .5 + V.drizzle * .3;
    if (pour > .15) {
      const n = Math.round(pour * 60), ring = rgb(206, 216, 210);
      for (let k = 0; k < n; k++) {
        const per = .55 + hash(k, 1) * .4, cyc = Math.floor(t / per + hash(k, 2)), ph = fr(t / per + hash(k, 2));
        const x = (hash(k, cyc) - .5) * 26, y = YB + .2 + hash(cyc, k + 3) * (YN - YB - .4);
        if (!xClip(x, y)) continue;
        const r = .08 + ph * .42;
        for (let q = 0; q < 10; q++) {
          if (hash(q, k + cyc) < ph * .6) continue;
          const a = q / 10 * 6.283;
          project(x + Math.cos(a) * r, y + Math.sin(a) * r, WL + .02);
          dot(Math.round(P.sx), Math.round(P.sy), P.d + .01, ring, K.SOLID);
        }
      }
    }
    // glints over the porcelain after a click
    if (glints > 0) {
      glints = Math.max(0, glints - dt);
      const GC = [rgb(255, 120, 170), rgb(120, 220, 255), rgb(255, 214, 90), rgb(140, 240, 160)];
      for (let k = 0; k < 18; k++) {
        if (hash(k, Math.floor(t * 12)) > .55) continue;
        const sd = Math.floor(t * 3), z = PZ + 1 + hash(k, sd + 1) * 16, h = 2.7 * (1 - z / 22), a = (hash(k, sd + 2) - .5) * 2 * h;
        const side = hash(k, sd + 3) > .5, c = GC[k & 3];
        project(side ? CX + a : CX + h, side ? CY + h : CY + a, z);
        const ix = Math.round(P.sx), iy = Math.round(P.sy), d = P.d + 3;
        dot(ix, iy, d, rgb(255, 255, 250));
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) dot(ix + dx, iy + dy, d, c);
      }
    }
  }
  const ltx = { a: 9, b: 4 };

  function react(id) {
    if (id === 'watarun') {
      glints = 2.6;
      for (let k = 0; k < 7; k++) {
        const z = PZ + 2 + k * 2.3, h = 2.4 * (1 - z / 22);
        project(CX + h * (k % 2 ? 1 : .3), CY + h * (k % 2 ? .3 : 1), z);
        INTERACT.spark(Math.round(P.sx), Math.round(P.sy), 6, k % 3 ? [255, 228, 150] : [200, 230, 255]);
      }
    }
    if (id === 'longtail') {
      boost = 3.2;
      for (const [x, y] of [[(ltx.a % 36) - 18 - 2, L1], [18 - (ltx.b % 36) + 2, L2]]) {
        if (!xClip(x, y)) continue;
        project(x, y, WL);
        INTERACT.ripple(Math.round(P.sx), Math.round(P.sy));
      }
    }
  }

  CITIES.register({
    landmarks: LMK,
    alt: '曼谷',
    blurb: 'Wat Arun across the Chao Phraya: the central prang on its steep terraces, skinned in porcelain flowers, with four satellite prangs at its corners and a trident on top. Long-tail boats and the express boat work the river; on the Tha Tien bank stand a temple hall with stacked roofs, shophouses under a tangle of wires, food carts, tuk-tuks and a spirit house hung with garlands. After dark the prang is floodlit gold.',
    id: 'bangkok', name: 'Bangkok', native: 'กรุงเทพฯ', country: 'Thailand', lat: 13.7437, lon: 100.4888,
    note: 'Wat Arun · Chao Phraya · Long-tail boats',
    birds: 'dark', skyTint: [236, 160, 110], hazeColor: [236, 206, 170], haze: .12,
    camera: { S: 8.4, cx: 0, cy: 0, lift: 42, near: 15, far: -16 },
    layout: { phoneTop: 31, webLeft: 67, webTop: 2.5 },
    signature: { code: 1, temp: 31, feels: 35, hum: 68, clouds: 25, wind: 3, dir: 200, m: 17 * 60 + 45, rise: 6 * 60 + 30, set: 18 * 60 + 0, note: 'Sunset behind Wat Arun', season: 'summer' },
    build, life, react,
  });
})();
