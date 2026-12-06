'use strict';
/* Moscow — Red Square at the first snow: St Basil's Cathedral with its tent tower and eight onion
   domes, each in its own pattern; the red Kremlin wall with swallowtail merlons; the Spasskaya Tower
   with its clock and ruby star; the Senate dome and blue spruces; Lobnoye Mesto and the Minin and
   Pozharsky monument; a skating rink round a lit New Year tree, walkers in fur hats, crows, a snow plough. */
(function () {
  const LMK = [
    { id: "basils", name: "St Basil’s Cathedral", local: "Собор Василия Блаженного", stat: "1555–1561", text: "Built for Ivan the Terrible: nine chapels, each crowned with a dome of its own pattern." },
    { id: "spasskaya", name: "Spasskaya Tower", local: "Спасская башня", stat: "71 m · 1491", text: "The Kremlin’s main gate; its clock chimes over the square and its ruby star was raised in 1937." },
    { id: "kremlin", name: "Kremlin wall", local: "Кремлёвская стена", stat: "2.2 km · 20 towers", text: "Red brick with swallowtail merlons, built by Italian masters in the 1480s and ’90s." },
    { id: "monument", name: "Minin and Pozharsky", local: "Памятник Минину и Пожарскому", stat: "1818", text: "Moscow’s first sculptural monument, to the leaders of the 1612 volunteer army." },
    { id: "lobnoye", name: "Lobnoye Mesto", local: "Лобное место", stat: "16th century", text: "A round stone platform from which the tsars’ decrees were read to the crowd." },
    { id: "yolka", name: "New Year tree", local: "Ёлка", stat: "with the rink", text: "In Russia the tree belongs to New Year; skaters circle it all winter." },
  ];
  const tagOf = id => LMK.findIndex(l => l.id === id) + 1;
  const tagged = (id, fn) => PX.withTag(tagOf(id), fn);
  const { F, K, ramp, rgb, level, hash, noise, fbm, clamp, lerp, tone, plotL, wall, slab, box, revolve, cylinder, sphere, capsule, line, terrain, emitter, withEmit, project, P } = PX;
  const { light, person, path, screenDir, contact, dot } = KIT;
  const VIEW = [PX.R2 * PX.KZ, PX.R2 * PX.KZ, .5];

  /* ---------- materials ---------- */
  const BRICK = [182, 70, 54], KBRICK = [170, 66, 54], WHITE = [240, 236, 226], GOLD = [238, 188, 74], DARKC = [36, 30, 38];
  const RED = [206, 54, 46], GREEN = [52, 134, 82], YELLOW = [240, 200, 72], BLUE = [58, 108, 178], TURQ = [64, 160, 150], CREAM = [242, 230, 196];
  const TENT = [64, 126, 92], SETT = [128, 122, 124], GRANITE = [144, 132, 128], BRONZE = [74, 96, 82];
  const rW = ramp(WHITE), rB = ramp(BRICK), rD = ramp(DARKC), rG = ramp(GOLD);

  /* ---------- helpers ---------- */
  const ISL = (x, y) => (Math.abs(x) / 13.4) ** 4 + (Math.abs(y) / 13.2) ** 4 <= 1 - (noise(x * .7 + 1, y * .7 + 4) - .5) * .05;
  // a facade painted from a function: fn(a, z) -> [ramp, levelOffset] or null
  function facade(axis, at, a0, a1, z0, z1, fn, off = 0) {
    const s = PX.step(), base = axis === 'y' ? level(0, 1, 0) : level(1, 0, 0), f = axis === 'y' ? F.LEFT : F.RIGHT;
    for (let a = a0; a <= a1 + 1e-6; a += s) for (let z = z0; z <= z1 + 1e-6; z += s) {
      const r = fn(a, z);
      if (!r) continue;
      if (r[2]) PX.curEmit = r[2];
      if (axis === 'y') plotL(a, at + off, z, r[0], base + r[1], f, K.SOLID); else plotL(at + off, a, z, r[0], base + r[1], f, K.SOLID);
      PX.curEmit = 0;
    }
  }
  // an n-sided frustum (n = 8: octagonal towers, tents, drums); fn(u along the face 0..1, v up 0..1, face, width, z) -> [ramp, off] or null
  function frustum(x, y, r0, r1, z0, z1, n, fn, o = {}) {
    const s = PX.step() * .8, rot = o.rot != null ? o.rot : Math.PI / n;
    for (let i = 0; i < n; i++) {
      const a0 = rot + i * 2 * Math.PI / n, a1 = rot + (i + 1) * 2 * Math.PI / n, am = (a0 + a1) / 2;
      const B0 = [x + Math.cos(a0) * r0, y + Math.sin(a0) * r0, z0], B1 = [x + Math.cos(a1) * r0, y + Math.sin(a1) * r0, z0];
      const T0 = [x + Math.cos(a0) * r1, y + Math.sin(a0) * r1, z1], T1 = [x + Math.cos(a1) * r1, y + Math.sin(a1) * r1, z1];
      const U = [B1[0] - B0[0], B1[1] - B0[1], 0], V = [T0[0] - B0[0], T0[1] - B0[1], z1 - z0];
      let nx = U[1] * V[2] - U[2] * V[1], ny = U[2] * V[0] - U[0] * V[2], nz = U[0] * V[1] - U[1] * V[0];
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      if (nx * Math.cos(am) + ny * Math.sin(am) < 0) { nx = -nx; ny = -ny; nz = -nz; }
      if (nx * VIEW[0] + ny * VIEW[1] + nz * VIEW[2] < -.05) continue;
      const lv = level(nx, ny, nz), f = nz > .6 ? F.UP : Math.abs(ny) > Math.abs(nx) && ny > 0 ? F.LEFT : nx > 0 ? F.RIGHT : F.ROUND;
      const slant = Math.hypot(V[0], V[1], V[2]), w0 = Math.hypot(U[0], U[1]);
      const dv = s / Math.max(slant, .01);
      for (let v = 0; v <= 1 + 1e-6; v += dv) {
        const w = w0 * lerp(1, r1 / (r0 || 1e-3), v), du = s / Math.max(w, .01), z = z0 + (z1 - z0) * v;
        for (let u = 0; u <= 1 + 1e-6; u += du) {
          const r = fn(u, v, i, w, z);
          if (!r) continue;
          const bx = lerp(B0[0], B1[0], u), by = lerp(B0[1], B1[1], u), tx = lerp(T0[0], T1[0], u), ty = lerp(T0[1], T1[1], u);
          if (r[2]) PX.curEmit = r[2];
          plotL(lerp(bx, tx, v), lerp(by, ty, v), z, r[0], lv + r[1], f, K.SOLID);
          PX.curEmit = 0;
        }
      }
    }
    if (o.cap) { // a flat lid
      const rp = ramp(o.cap), r = r1 * Math.cos(Math.PI / n);
      for (let px = -r1; px <= r1; px += s) for (let py = -r1; py <= r1; py += s) {
        let inside = true;
        for (let i = 0; i < n && inside; i++) { const am = rot + (i + .5) * 2 * Math.PI / n; if (px * Math.cos(am) + py * Math.sin(am) > r) inside = false; }
        if (inside) plotL(x + px, y + py, z1, rp, 3.3, F.UP, K.SOLID);
      }
    }
  }
  // an onion dome: neck, swelling bulb, a long pointed tip; pat(angle, t) chooses a ramp per point
  function onion(x, y, z0, R, h, pat) {
    const s = PX.step() * .75;
    const prof = t => (t < .34 ? R * (.68 + .32 * Math.sin(t / .34 * Math.PI / 2)) : R * Math.pow(Math.cos((t - .34) / .66 * Math.PI / 2), 1.6));
    const N = Math.ceil(h / s * 1.6);
    for (let q = 0; q <= N; q++) {
      const t = q / N, z = z0 + t * h, r = prof(t);
      const e = .004, drdz = (prof(Math.min(1, t + e)) - prof(Math.max(0, t - e))) / ((Math.min(1, t + e) - Math.max(0, t - e)) * h);
      const nl = Math.hypot(1, drdz), nr = 1 / nl, nzz = -drdz / nl;
      const da = r > 1e-3 ? s / r : 7;
      for (let a = 0; a < 6.2832; a += da) {
        const ca = Math.cos(a), sa = Math.sin(a), nx = ca * nr, ny = sa * nr;
        if (nx * VIEW[0] + ny * VIEW[1] + nzz * VIEW[2] < -.06) continue;
        const pr = pat(a, t);
        plotL(x + ca * r, y + sa * r, z, pr[0], level(nx, ny, nzz) + pr[1], nzz > .6 ? F.UP : F.ROUND, K.SOLID);
      }
    }
    return z0 + h;
  }
  // dome patterns
  const TAU = Math.PI * 2;
  const spiral = (n, twist, A, B) => { const a = ramp(A), b = ramp(B); return (an, t) => { const f = ((an / TAU * n + t * twist) % n + n) % n, k = Math.floor(f), e = f - k; return k % 2 ? [b, e < .2 ? .4 : 0] : [a, e < .2 ? .4 : 0]; }; };
  const chevron = (n, rows, A, B) => { const a = ramp(A), b = ramp(B); return (an, t) => { const c = ((an / TAU * n) % 1 + 1) % 1, f = t * rows + Math.abs(c - .5) * 1.4; return Math.floor(f) % 2 ? [b, 0] : [a, (f % 1) < .2 ? .3 : 0]; }; };
  const scales = (n, rows, A, B) => { const a = ramp(A), b = ramp(B); return (an, t) => { const u = an / TAU * n, v = t * rows, p = ((u + v) % 1 + 1) % 1, q = ((u - v) % 1 + 1) % 1; return p < .2 || q < .2 ? [b, .3] : [a, (p + q) * .25 - .2]; }; };
  const ribs = (n, A, B) => { const a = ramp(A), b = ramp(B); return an => (Math.floor(((an / TAU * n) % n + n) % n) % 2 ? [b, 0] : [a, .1]); };
  const solid = A => { const a = ramp(A); return () => [a, 0]; };
  function cross(x, y, z, sc = 1) {
    const c = rG[3], d = rG[2];
    line([x, y, z], [x, y, z + .62 * sc], c);
    line([x - .17 * sc * .7, y + .17 * sc * .7, z + .45 * sc], [x + .17 * sc * .7, y - .17 * sc * .7, z + .45 * sc], c);
    line([x - .1 * sc * .7, y + .1 * sc * .7, z + .2 * sc], [x + .1 * sc * .7, y - .1 * sc * .7, z + .3 * sc], d);
    sphere(x, y, z, .06 * sc, GOLD, 'solid');
  }
  // brick with white stone trim: corner edges, cornice bands, pointed windows; after dark the floodlights pick out the stone
  let trimGlow = 0, winGlow = [0, 0];
  function trimmed(bands, win) {
    return (u, v, i, w, z) => {
      const a = u * w;
      if (a < .09 || w - a < .09) return [rW, .15, trimGlow];
      for (const b of bands) if (z > b && z < b + .14) return [rW, .25, trimGlow];
      if (win && w > .45 && Math.abs(a - w / 2) < win[2] && z > win[0] && z < win[1]) {
        const top = win[1] - win[2];
        if (z > top && Math.hypot(a - w / 2, (z - top) * 1.2) > win[2]) return [rB, PX.TEX.brick(a + i * 3, z)];
        return Math.abs(a - w / 2) > win[2] - .07 || (z > top && Math.hypot(a - w / 2, (z - top) * 1.2) > win[2] - .07) ? [rW, .2, trimGlow] : [rD, -.3, winGlow[i % 2]];
      }
      return [rB, PX.TEX.brick(a + i * 3, z) * .8];
    };
  }

  /* ---------- the square ---------- */
  const SBC = [-5.0, -.4];                 // St Basil's centre
  const RINK = { x: 6.6, y: 6.6, rx: 2.9, ry: 2.5 };
  const rinkQ = (x, y) => ((x - RINK.x) / RINK.rx) ** 2 + ((y - RINK.y) / RINK.ry) ** 2;
  function ground() {
    const rS = ramp(SETT), rS2 = ramp([132, 122, 118]), rLine = ramp([186, 180, 172]), rIce = ramp([206, 226, 240]), rGr = ramp([90, 104, 76]);
    terrain({
      x0: -14, x1: 14, y0: -14, y1: 14, inside: ISL, h: () => 0,
      skirt: { color: [118, 98, 86], lip: [150, 140, 132], bottom: -2.6, fray: true },
      paint(x, y, z, nx, ny, nz, ix, iy) {
        const q = rinkQ(x, y);
        if (q < 1) { // the rink: scratched ice
          PX.TK.k = K.SNOWLESS;
          const sc = Math.abs(((Math.hypot((x - RINK.x) / RINK.rx, (y - RINK.y) / RINK.ry) * 7) % 1) - .5) < .06 && hash(ix, iy) > .3;
          return tone(rIce, 2.9 + (sc ? .8 : 0) + (noise(x * .8, y * .8) - .5) * .6, ix, iy);
        }
        // behind the wall: the Kremlin's grass
        if (y < -10.4) { PX.TK.k = K.GRASS; return tone(rGr, 2.4 + (hash(ix, iy) - .5) * .8, ix, iy); }
        PX.TK.k = K.ROAD;
        // pale granite lines divide the square into great panels; between them dark setts in running courses
        const lx = ((x + 30) % 4.2) / 4.2, ly = ((y + 30) % 4.2) / 4.2;
        if ((lx < .045 || ly < .045) && y > -8.6) return tone(rLine, 2.9 + hash(ix, iy) * .5, ix, iy);
        const fy = y / .34, row = Math.floor(fy), fx = x / .52 + (row & 1) * .5, col = Math.floor(fx);
        if (fy - row < .2 || fx - col < .12) return tone(rS, 1.5, ix, iy);
        return tone(hash(col, row) > .6 ? rS2 : rS, 2.75 + (hash(col, row) - .5) * 1.0, ix, iy);
      },
    });
  }

  /* ---------- the Kremlin wall, its towers ---------- */
  const WY = -9.5, WT = 2.5;                // the wall's front face and its height
  function kremlinWall() {
    const back = WY - .9;
    wall('y', WY, -13.4, 13.4, 0, WT, KBRICK, { tex: 'brick' });
    slab(-13.4, back, 13.4, WY, WT, [150, 62, 52], { tex: (x) => ((x * 2.4 | 0) % 2 ? -.2 : .1) });
    // swallowtail merlons with a loophole each
    for (let a = -13.2; a < 13.2; a += .84) {
      if (a > 3.0 && a < 6.6) continue;   // the Spasskaya
      if (a > -2.2 && a < .2) continue;   // the Senate tower
      box(a, WY - .36, WT, a + .52, WY, WT + .5, KBRICK, { tex: 'brick' });
      box(a, WY - .36, WT + .5, a + .19, WY, WT + .8, KBRICK);
      box(a + .33, WY - .36, WT + .5, a + .52, WY, WT + .8, KBRICK);
      facade('y', WY, a + .22, a + .3, WT + .12, WT + .38, () => [rD, -.4], .01);
    }
  }
  function spasskaya(cx, cy) {
    const hw = 1.5, rIcon = ramp([70, 90, 130]), glow = emitter([206, 168, 128], 'lamp'), dial = emitter([236, 212, 160], 'lamp');
    const lit = fn => withEmit(glow, fn);
    box(cx - hw, cy - hw, 0, cx + hw, cy + hw, 6.4, BRICK, { tex: 'brick', noTop: true });
    for (const axis of ['y', 'x']) {
      const at = (axis === 'y' ? cy : cx) + hw, c = axis === 'y' ? cx : cy;
      facade(axis, at, c - hw, c + hw, 0, 6.4, (a, z) => {
        const u = a - c;
        if (Math.abs(u) > hw - .14) return ((z / .4) | 0) % 2 ? [rW, .2] : [rB, -.1];        // white quoins
        if (z > 2.4 && z < 2.56) return [rW, .2];
        if (z > 5.6) { const f = ((u + hw) / .5) % 1, zz = z - 5.6; return zz > .5 || Math.abs(f - .5) > .3 - zz * .3 ? [rW, .25] : null; }
        if (axis === 'y' && Math.abs(u) < .62 && z < 2.25) {   // the gate
          const zc = 1.62;
          if (z > zc && Math.hypot(u, z - zc) > .62) return null;
          const inner = Math.abs(u) < .5 && (z < zc || Math.hypot(u, z - zc) < .5);
          return inner ? [rD, -.7] : [rW, .2];
        }
        if (Math.abs(u) < .42 && z > 3.1 && z < 4.15) return Math.abs(u) > .32 || z < 3.2 || z > 4.05 ? [rW, .3] : [rIcon, (z > 3.9 ? .5 : 0)];
        return null;
      }, .02);
    }
    lit(() => box(cx - hw - .15, cy - hw - .15, 6.4, cx + hw + .15, cy + hw + .15, 6.66, WHITE));
    // the Gothic arcade tier, white pinnacles at its corners
    const h2 = 1.25;
    frustum(cx, cy, h2 * Math.SQRT2, h2 * Math.SQRT2, 6.66, 8.3, 4, (u, v, i, w, z) => {
      const a = u * w, f = (a / (w / 3)) % 1, zz = z - 6.66;
      if (a < .12 || w - a < .12 || zz > 1.45) return [rW, .2];
      if (Math.abs(f - .5) < .3 && zz > .25 && (zz < 1.0 || Math.hypot(f - .5, (zz - 1.0) * 1.6) < .3)) return Math.abs(f - .5) > .22 ? [rW, .25] : [rD, -.4];
      return [rB, PX.TEX.brick(a, z)];
    }, { rot: Math.PI / 4 });
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const px = cx + sx * 1.48, py = cy + sy * 1.48;
      lit(() => revolve(px, py, [[6.66, .17], [8.2, .15], [8.3, .2], [8.4, .12], [9.3, 0]], WHITE));
      sphere(px, py, 9.35, .06, GOLD, 'solid');
    }
    lit(() => box(cx - 1.38, cy - 1.38, 8.3, cx + 1.38, cy + 1.38, 8.5, WHITE));
    // the clock tier
    const hc = 1.12;
    box(cx - hc, cy - hc, 8.5, cx + hc, cy + hc, 10.85, BRICK, { tex: 'brick', noTop: true });
    for (const axis of ['y', 'x']) {
      const at = (axis === 'y' ? cy : cx) + hc, c = axis === 'y' ? cx : cy;
      facade(axis, at, c - hc, c + hc, 8.5, 10.85, (a, z) => {
        const u = a - c, d = Math.hypot(u, z - 9.66);
        if (Math.abs(u) > hc - .13) return [rW, .2];
        if (d < .74) {
          if (d > .62) return [rG, .3, glow];
          const ang = Math.atan2(z - 9.66, u);
          if (d > .44 && d < .56 && Math.abs(((ang / (Math.PI / 6)) % 1 + 1) % 1 - .5) > .38) return [rG, .5];
          if (Math.abs(u) < .045 && z > 9.66 && z < 10.1) return [rG, .4];   // the hands
          if (Math.abs(z - 9.66) < .045 && u > 0 && u < .3) return [rG, .4];
          return [rD, -.3, dial];
        }
        if (z > 10.6) return [rW, .15];
        return null;
      }, .02);
    }
    lit(() => box(cx - 1.24, cy - 1.24, 10.85, cx + 1.24, cy + 1.24, 11.0, WHITE));
    // the belfry, then an octagon, then the green tent
    frustum(cx, cy, .95 * Math.SQRT2, .95 * Math.SQRT2, 11.0, 12.4, 4, (u, v, i, w, z) => {
      const a = u * w, zz = z - 11.0;
      if (a < .14 || w - a < .14 || zz > 1.25) return [rW, .2];
      if (Math.abs(a - w / 2) < .42 && zz > .15 && (zz < .85 || Math.hypot(a - w / 2, (zz - .85) * 1.2) < .42)) return Math.abs(a - w / 2) > .33 ? [rW, .25] : [rD, -.5];
      return [rB, PX.TEX.brick(a, z)];
    }, { rot: Math.PI / 4 });
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1]]) revolve(cx + sx * 1.12, cy + sy * 1.12, [[11.0, .1], [11.9, .08], [12.5, 0]], WHITE);
    lit(() => box(cx - 1.02, cy - 1.02, 12.4, cx + 1.02, cy + 1.02, 12.52, WHITE));
    frustum(cx, cy, .86, .84, 12.52, 13.7, 8, (u, v, i, w, z) => (u < .16 || u > .84 || z > 13.55 ? [rW, .2] : (Math.abs(u - .5) < .22 && z < 13.35 && z > 12.7 ? [rD, -.4] : [rB, 0])));
    const rT = ramp(TENT);
    frustum(cx, cy, .92, .1, 13.7, 18.4, 8, (u, v, i, w, z) => {
      if (u < .08 || u > .92) return [rW, .3];   // white ribs on the arrises
      const row = ((z - 13.7) / .26) % 1;
      return [rT, (row < .2 ? -.4 : .1) + ((u * w / .14) % 1 < .3 ? -.3 : 0)];
    });
    sphere(cx, cy, 18.5, .12, GOLD, 'solid');
    line([cx, cy, 18.5], [cx, cy, 18.95], rG[3]);
  }
  // the ruby star, facing the square, lit day and night
  let starEmit = 0;
  function star(cx, cy, cz, R) {
    const s = PX.step() * .7, ux = PX.R2, uy = -PX.R2;
    const pts = [];
    for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * .42 : R; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const inside = (u, v) => { let c = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > v) !== (yj > v) && u < (xj - xi) * (v - yi) / (yj - yi) + xi) c = !c; } return c; };
    const rr = ramp([220, 30, 44]);
    starEmit = emitter([255, 70, 64], 'day');
    withEmit(starEmit, () => {
      for (let u = -R; u <= R; u += s) for (let v = -R; v <= R; v += s) {
        if (!inside(u, v)) continue;
        const edge = !inside(u + .09, v) || !inside(u - .09, v) || !inside(u, v + .09) || !inside(u, v - .09);
        plotL(cx + ux * u, cy + uy * u, cz + v, edge ? rG : rr, edge ? 3.6 : 3.1 + (u < 0 ? .4 : 0) - Math.abs(v) * .5, F.ROUND, K.SNOWLESS);
      }
    });
  }
  function senateTower(cx, cy) {
    const hw = .92;
    box(cx - hw, cy - hw, 0, cx + hw, cy + hw, 5.4, KBRICK, { tex: 'brick', noTop: true });
    facade('y', cy + hw, cx - hw, cx + hw, 4.6, 5.4, (a, z) => (Math.abs(((a - cx + hw) / .46) % 1 - .5) > .25 || z > 5.25 ? [rW, .2] : null), .02);
    box(cx - hw - .1, cy - hw - .1, 5.4, cx + hw + .1, cy + hw + .1, 5.55, WHITE);
    frustum(cx, cy, hw * Math.SQRT2 * .98, .08, 5.55, 9.0, 4, (u, v, i, w, z) => (u < .06 || u > .94 ? [rW, .2] : [ramp(TENT), ((z - 5.55) / .24) % 1 < .2 ? -.4 : .1]), { rot: Math.PI / 4 });
    sphere(cx, cy, 9.05, .1, GOLD, 'solid');
    line([cx, cy, 9.05], [cx, cy, 9.6], rG[3]);
  }
  function tsarTower(cx, cy) {
    // a little open pavilion on top of the wall
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) capsule([cx + sx * .42, cy + sy * .42, WT], [cx + sx * .42, cy + sy * .42, WT + 1.3], .08, .08, WHITE);
    box(cx - .55, cy - .55, WT + 1.3, cx + .55, cy + .55, WT + 1.48, WHITE);
    frustum(cx, cy, .78, .06, WT + 1.48, WT + 3.4, 4, (u) => (u < .1 || u > .9 ? [rW, .2] : [ramp(TENT), 0]), { rot: Math.PI / 4 });
    sphere(cx, cy, WT + 3.45, .08, GOLD, 'solid');
  }
  function senateDome(cx, cy) {
    const Y = [232, 204, 128];
    revolve(cx, cy, [[0, 1.0], [3.4, 1.0]], Y, { tex: (a, z) => (((a * 2.2) % 1) < .18 ? .4 : 0) + (z > 3.0 ? .3 : 0) });
    for (let k = 0; k < 10; k++) { const a = -.6 + k * .32; sphere(cx + Math.cos(a) * 1.0, cy + Math.sin(a) * 1.0, 2.2, .1, [70, 70, 90], 'solid'); }
    revolve(cx, cy, [[3.4, 1.08], [3.55, 1.08], [3.9, .98], [4.3, .72], [4.6, .3], [4.68, 0]], [74, 140, 112], { tex: (a) => ((a * 3) % 1 < .14 ? -.4 : 0) });
    revolve(cx, cy, [[4.6, .16], [5.0, .14], [5.1, .2], [5.3, 0]], [74, 140, 112]);
    line([cx, cy, 5.3], [cx, cy, 6.2], rgb(200, 200, 206));
  }

  /* ---------- St Basil's ---------- */
  function stBasils(cx, cy) {
    trimGlow = emitter([226, 184, 140], 'lamp');
    winGlow = [emitter([255, 196, 120], 'window', { p: .8 }), emitter([255, 186, 110], 'window', { p: .6 })];
    // the raised gallery all the domes stand on
    frustum(cx, cy, 4.7, 4.7, 0, 1.6, 8, (u, v, i, w, z) => {
      const a = u * w, f = (a / .9) % 1;
      if (z > 1.42 || z < .14) return [rW, .2];
      if (a < .14 || w - a < .14) return [rW, .1];
      if (Math.abs(f - .5) < .3 && z > .35 && (z < .95 || Math.hypot(f - .5, (z - .95) * 1.1) < .3)) return Math.abs(f - .5) > .2 ? [rW, .3] : [rD, -.5];
      return [rB, PX.TEX.brick(a + i * 2, z)];
    }, { cap: [196, 86, 66] });
    // a covered stair climbs to the gallery on the square side
    box(cx + 4.0, cy + 1.0, 0, cx + 5.2, cy + 2.4, 1.1, BRICK, { tex: 'brick' });
    for (let k = 0; k < 4; k++) box(cx + 4.3 + k * .24, cy + 1.2, 0, cx + 5.4, cy + 2.2, .9 - k * .25, WHITE);
    frustum(cx + 4.6, cy + 1.7, .9, .06, 2.4, 4.0, 4, (u, v, i) => [ramp(TENT), ((u * 6) % 1 < .2 ? -.4 : .1)], { rot: Math.PI / 4 });
    for (const [sx, sy] of [[.45, .55], [.45, -.55], [-.45, .55]]) capsule([cx + 4.6 + sx, cy + 1.7 + sy, 1.1], [cx + 4.6 + sx, cy + 1.7 + sy, 2.4], .09, .09, WHITE);
    // eight chapels: four big ones on the axes, four small ones between, each dome in its own pattern
    const chapels = [
      [3.2, 0, 1, spiral(8, 2.2, GREEN, YELLOW)],
      [0, 3.2, 1, spiral(8, -2.4, BLUE, WHITE)],
      [-3.2, 0, 1, spiral(8, 2.0, RED, GREEN)],
      [0, -3.2, 1, solid(GOLD)],
      [2.35, 2.35, 0, chevron(8, 6, YELLOW, GREEN)],
      [-2.35, 2.35, 0, scales(8, 7, GREEN, GOLD)],
      [2.35, -2.35, 0, scales(10, 8, TURQ, GOLD)],
      [-2.35, -2.35, 0, ribs(12, RED, YELLOW)],
    ];
    // far ones first does not matter (depth-tested); draw each chapel
    for (const [dx, dy, big, pat] of chapels) {
      const x = cx + dx, y = cy + dy, r = big ? 1.1 : .78, top = big ? 6.8 : 5.0;
      frustum(x, y, r, r, 1.6, top, 8, trimmed(big ? [3.4, 5.6] : [3.2], big ? [3.9, 5.3, .2] : [3.5, 4.5, .14]));
      // a ring of kokoshniks: white-edged pointed gables
      frustum(x, y, r, r * .9, top, top + .45, 8, (u, v, i, w, z) => {
        const g = Math.abs(u - .5) * 2, edge = (z - top) / .45;
        if (edge > 1 - g * .9) return null;
        return edge > .78 - g * .9 ? [rW, .3] : [rB, 0];
      });
      const dr = r * .68, dz0 = top + .3, dz1 = dz0 + (big ? .95 : .65);
      frustum(x, y, dr, dr, dz0, dz1, 8, trimmed([dz1 - .14], [dz0 + .2, dz1 - .2, big ? .12 : .09]));
      const R = big ? 1.2 : .9, h = big ? 2.6 : 2.05;
      const tip = onion(x, y, dz1 - .02, R, h, pat);
      cross(x, y, tip - .04, big ? 1 : .8);
    }
    // the central tower: octagon, tiers of kokoshniks, an arcaded drum, the tall tent, a small gold dome
    frustum(cx, cy, 1.55, 1.55, 1.6, 6.6, 8, trimmed([3.4, 6.3], [4.0, 5.9, .2]));
    for (const [z0, r0] of [[6.6, 1.55], [7.15, 1.36]]) frustum(cx, cy, r0, r0 * .92, z0, z0 + .55, 8, (u, v, i, w, z) => {
      const g = Math.abs(u - .5) * 2, e = (z - z0) / .55;
      if (e > 1 - g * .85) return null;
      return e > .74 - g * .85 ? [rW, .3] : [rB, .1];
    });
    frustum(cx, cy, 1.18, 1.18, 7.6, 9.1, 8, (u, v, i, w, z) => {
      const a = u * w;
      if (a < .1 || w - a < .1 || z > 8.95 || z < 7.72) return [rW, .2];
      return Math.abs(a - w / 2) < .14 && z > 7.95 && z < 8.75 ? [rD, -.4] : [rB, PX.TEX.brick(a + i, z)];
    });
    const rTent = ramp([214, 110, 70]);
    frustum(cx, cy, 1.24, .22, 9.1, 13.3, 8, (u, v, i, w, z) => {
      if (u < .07 || u > .93) return [rW, .35];
      // a net of white diamonds over the brick, with gold stars on the panels
      const p = ((u * 3 + (z - 9.1) / .55) % 1 + 1) % 1, q = ((u * 3 - (z - 9.1) / .55) % 1 + 1) % 1;
      if (p < .12 || q < .12) return [rW, .2];
      if (Math.abs(p - .5) < .1 && Math.abs(q - .5) < .1) return [rG, .4];
      return [rTent, (z > 12.5 ? .2 : 0)];
    });
    frustum(cx, cy, .3, .3, 13.3, 13.75, 8, (u, v, i, w, z) => (z > 13.62 ? [rW, .2] : [rG, ((u * 4) % 1 < .3 ? -.3 : .2)]));
    const tip = onion(cx, cy, 13.72, .46, 1.0, solid(GOLD));
    cross(cx, cy, tip - .03, .9);
  }

  /* ---------- the square's furniture ---------- */
  // a fir drawn without sway, so the snow can settle on the tops of its boughs
  function spruce(x, y, h, r, color, seed) {
    capsule([x, y, 0], [x, y, .7], .14, .11, [84, 62, 50]);
    const tiers = 7;
    for (let t = 0; t < tiers; t++) {
      const z0 = .55 + t * (h - .7) / tiers, rr = r * (1 - t / tiers) + .12;
      for (let n = 0; n < 22; n++) {
        const a = n / 22 * 6.283 + t * .7, d = rr * (.35 + hash(n, t + seed) * .65);
        sphere(x + Math.cos(a) * d, y + Math.sin(a) * d, z0 + (rr - d) * .45, .2 + hash(n + seed, t) * .1, hash(n, t * 3 + seed) > .72 ? [98, 132, 132] : color, 'leaf');
      }
    }
    sphere(x, y, h, .12, color, 'leaf');
  }
  const BAUBLES = [];
  function yolka(x, y) {
    BAUBLES.length = 0;
    spruce(x, y, 6.4, 2.1, [36, 82, 60], 5);
    const cols = [[255, 70, 60], [255, 210, 80], [90, 170, 255], [255, 140, 220], [140, 255, 150]];
    const ids = cols.map(c => emitter(c, 'day'));
    for (let k = 0; k < 70; k++) {
      const t = hash(k, 1) * .92, a = hash(k, 2) * 6.283, z = .8 + t * 5.4, r = (2.1 * (1 - (z - .55) / 5.85) + .15) * (.95 + hash(k, 4) * .1);
      if (Math.cos(a) * .7 + Math.sin(a) * .7 < -.3) continue;
      const c = k % 5;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      withEmit(ids[c], () => sphere(px, py, z, .09, cols[c], 'solid'));
      BAUBLES.push([px, py, z, c]);
    }
    // a garland that winds down the tree
    for (let k = 0; k < 260; k++) {
      const t = k / 260, z = 6.1 - t * 5.2, r = 2.1 * (1 - (z - .55) / 5.85) + .2, a = t * 6.283 * 3.2;
      if (Math.cos(a) + Math.sin(a) < -.2) continue;
      withEmit(ids[1], () => sphere(x + Math.cos(a) * r, y + Math.sin(a) * r, z, .05, [255, 226, 140], 'solid'));
    }
    star(x, y, 6.75, .42);
  }
  function rink() {
    const s = PX.step(), rp = ramp(WHITE), rr = ramp(RED);
    for (let a = 0; a < 6.2832; a += s / 2.9) {
      const nx = Math.cos(a), ny = Math.sin(a);
      if (nx * .7 + ny * .7 < -.15) continue;
      const x = RINK.x + nx * RINK.rx, y = RINK.y + ny * RINK.ry, lv = level(nx, ny, 0);
      for (let z = 0; z <= .42; z += s) plotL(x, y, z, z > .34 ? rr : rp, lv + (z > .34 ? .2 : ((a * 9) % 1 < .1 ? -.5 : 0)), F.ROUND, K.SOLID);
    }
    for (let a = 0; a < 6.2832; a += s / 2.9) {
      const x = RINK.x + Math.cos(a) * (RINK.rx - .05), y = RINK.y + Math.sin(a) * (RINK.ry - .05);
      plotL(x, y, .43, rr, 3.6, F.UP, K.SOLID);
    }
  }
  function lobnoye(x, y) {
    revolve(x, y, [[0, 1.25], [.62, 1.25], [.68, 1.3], [.78, 1.3], [.78, 1.08], [.55, 1.04], [.55, 0]], [222, 214, 200], { tex: 'ashlar' });
    box(x + .95, y - .3, 0, x + 1.45, y + .3, .62, [222, 214, 200]);
    for (let k = 0; k <= 6; k++) line([x + 1.45, y - .3 + k * .1, .62], [x + 1.45, y - .3 + k * .1, 1.0], rgb(44, 40, 44));
  }
  function monument(x, y) {
    const G2 = [128, 116, 112];
    box(x - .75, y - .5, 0, x + .75, y + .5, .3, G2, { tex: 'ashlar' });
    box(x - .6, y - .4, .3, x + .6, y + .4, 1.55, G2, { tex: 'ashlar' });
    facade('y', y + .4, x - .45, x + .45, .55, 1.25, (a, z) => (Math.abs(z - .9) < .3 && Math.abs(a - x) < .4 ? [ramp(BRONZE), ((a * 8 | 0) % 2) * .3] : null), .02);
    box(x - .68, y - .46, 1.55, x + .68, y + .46, 1.68, G2);
    // Minin stands, pointing to the Kremlin; Pozharsky sits beside him with his shield
    capsule([x + .15, y + .05, 1.7], [x + .15, y + .05, 2.6], .17, .14, BRONZE);
    sphere(x + .15, y + .05, 2.78, .13, BRONZE, 'solid');
    capsule([x + .2, y, 2.45], [x - .25, y - .35, 3.0], .06, .05, BRONZE);
    capsule([x - .32, y + .12, 1.7], [x - .32, y + .12, 2.2], .17, .15, BRONZE);
    sphere(x - .32, y + .12, 2.36, .12, BRONZE, 'solid');
    revolve(x - .5, y + .3, [[1.75, .22], [2.15, .2]], BRONZE);
  }
  // a fair stall: painted boards, a lit counter, a white-trimmed gable
  function stall(x, y, c) {
    const W = c ? [40, 92, 74] : [182, 46, 46], hw = .7, hd = .55;
    box(x - hw, y - hd, 0, x + hw, y + hd, 1.3, W, { tex: 'planks', noTop: true });
    withEmit(emitter([255, 214, 150], 'lamp'), () => facade('y', y + hd, x - .5, x + .5, .55, 1.1, (a, z) => {
      const u = (a - x + .5) / .2, row = Math.floor((z - .55) / .18);
      return hash(Math.floor(u), row) > .45 ? [ramp([[230, 190, 90], [200, 80, 70], [240, 230, 210], [120, 160, 90]][(hash(row, Math.floor(u)) * 4) | 0]), .2] : [ramp([150, 110, 80]), 0];
    }, .02));
    box(x - hw - .05, y + hd, .5, x + hw + .05, y + hd + .25, .58, [214, 196, 160]);
    KIT.gable(x - hw, y - hd, x + hw, y + hd, 1.3, .55, 'y', [236, 232, 224], { tex: 'planks', over: .14, wall: W });
    facade('y', y + hd + .14, x - .45, x + .45, 1.33, 1.62, (a, z) => (Math.abs(a - x) * .55 + (z - 1.33) < .3 ? [ramp(c ? [230, 70, 60] : [240, 200, 80]), .3] : null), .01);
    light(x, y + 1.0, .5, 1.6, [255, 210, 150], .7);
  }
  function streetLamp(x, y) {
    const iron = [38, 36, 42];
    capsule([x, y, 0], [x, y, .3], .14, .1, iron);
    capsule([x, y, .3], [x, y, 2.9], .06, .05, iron);
    const id = emitter([255, 222, 160], 'lamp');
    for (const [dx, dy, dz] of [[0, 0, 3.2], [.34, -.34, 2.9], [-.34, .34, 2.9]]) {
      if (dx) capsule([x, y, 2.75], [x + dx, y + dy, 2.85], .03, .03, iron);
      withEmit(id, () => sphere(x + dx, y + dy, dz, .15, [236, 230, 210], 'solid'));
      capsule([x + dx, y + dy, dz + .15], [x + dx, y + dy, dz + .22], .08, .03, iron);
    }
    light(x, y, 2.6, 3.4, [255, 210, 150], 1);
  }

  /* ---------- the build ---------- */
  function build() {
    ground();
    PX.curTag = tagOf('kremlin');
    kremlinWall();
    // behind the wall: the Senate's green dome and a few spruces
    senateDome(-1.0, -11.9);
    for (const [x, y, h, s] of [[-9.4, -11.8, 4.2, 1], [-6.6, -12.0, 3.6, 2], [-11.6, -10.9, 3.8, 3], [8.6, -11.6, 3.6, 4], [10.6, -11.0, 3.2, 5], [2.0, -11.8, 3.4, 6]]) spruce(x, y, h, 1.1, [44, 82, 66], s);
    senateTower(-1.0, -9.95);
    tsarTower(8.2, -9.95);
    PX.curTag = 0;
    tagged('spasskaya', () => { spasskaya(4.8, -9.6); star(4.8, -9.6, 19.5, .62); });
    // blue spruces along the wall
    for (const [x, s] of [[-12.2, 1], [-10.6, 2], [1.2, 3], [2.5, 4], [7.6, 5], [9.3, 6], [11.0, 7]]) spruce(x, -8.5, 3.4 + hash(s, 2) * .8, 1.0, [70, 108, 112], s * 7);
    tagged('basils', () => stBasils(SBC[0], SBC[1]));
    tagged('lobnoye', () => lobnoye(1.6, 1.8));
    tagged('monument', () => monument(-1.4, 5.9));
    tagged('yolka', () => { rink(); yolka(10.6, 2.8); });
    for (const [x, y, c] of [[-10.2, 8.4, 0], [-8.4, 8.4, 1], [-6.6, 8.4, 0], [-4.8, 10.0, 1], [-11.4, 5.6, 1]]) stall(x, y, c);
    for (const [x, y] of [[-11.4, -7.4], [3.0, -7.3], [11.6, -7.0], [4.4, .4], [-1.8, 9.6], [-9.6, 6.6], [10.4, 9.6], [-4.6, 5.6]]) streetLamp(x, y);
  }

  /* ---------- what moves ---------- */
  let walkers = null, crows = null, plough = null, skaters = null;
  function snowPlough(x, y, hx, hy, t) {
    const along = Math.abs(hx) >= Math.abs(hy), d = along ? Math.sign(hx) : Math.sign(hy);
    const B = (f0, f1, l0, l1, z0, z1, c, o) => (along ? box(Math.min(x + d * f0, x + d * f1), y + l0, z0, Math.max(x + d * f0, x + d * f1), y + l1, z1, c, o) : box(x + l0, Math.min(y + d * f0, y + d * f1), z0, x + l1, Math.max(y + d * f0, y + d * f1), z1, c, o));
    const at = (f, l) => (along ? [x + d * f, y + l] : [x + l, y + d * f]);
    contact(x, y, 0, 5, 2);
    B(-1.0, .2, -.42, .42, .3, .95, [226, 116, 40], { k: K.ACTOR });                     // the bed and its salt hopper
    B(.2, .95, -.42, .42, .3, 1.25, [240, 132, 44], { k: K.ACTOR, top: [250, 160, 70] });  // the cab
    B(.6, .93, -.36, .36, .78, 1.12, [70, 96, 120], { k: K.ACTOR });                       // windscreen
    B(1.05, 1.25, -.62, .62, .12, .52, [196, 196, 204], { k: K.ACTOR });                   // the blade
    for (const f of [-.7, .55]) for (const l of [-.44, .44]) { const p = at(f, l); sphere(p[0], p[1], .2, .2, [30, 30, 34], 'solid'); }
    const bp = at(.55, 0), on = Math.floor(t * 6) % 2;
    sphere(bp[0], bp[1], 1.36, .09, on ? [255, 190, 60] : [150, 100, 40], 'solid');
    if (on) { project(bp[0], bp[1], 1.36); dot(Math.round(P.sx), Math.round(P.sy) - 1, P.d + .2, rgb(255, 236, 150)); }
    // a little spray of snow off the blade
    const sp = at(1.3, .7);
    for (let k = 0; k < 4; k++) { project(sp[0], sp[1], .3 + k * .12); dot(Math.round(P.sx) + (k & 1), Math.round(P.sy) - ((t * 20 + k) % 3 | 0), P.d + .1, rgb(240, 244, 252)); }
  }
  function life(t) {
    if (!walkers) {
      const P1 = path([[-11.6, -6.6], [3.2, -6.6], [12.2, -6.0]]);
      const P2 = path([[-.2, 11.5], [.6, 4.2], [3.6, -.6], [4.4, -7.6]]);
      const P3 = path([[-9.6, 9.0], [-2.6, 8.6], [3.0, 10.6], [9.6, 10.8]]);
      const P4 = path([[4.0, 2.2], [12.0, 1.4]]);
      const P5 = path([[-.4, 4.2], [-.6, -5.4], [-3.6, -7.4]]);
      walkers = LIFE.crowd([P1, P2, P3, P4, P5, P1], 16, {
        pace: .45, lane: .8, seed: 21,
        pal: k => ({ hat: hash(k, 9) > .3 ? [[70, 52, 42], [40, 36, 40], [120, 96, 80], [200, 200, 206]][k % 4] : null, coat: [[44, 48, 66], [92, 40, 44], [60, 62, 70], [128, 92, 70], [36, 34, 40], [176, 60, 52], [70, 96, 120]][(hash(k, 3) * 7) | 0], legs: [40, 40, 48] }),
      });
      crows = Array.from({ length: 9 }, (_, k) => [-3.2 + hash(k, 1) * 4.2, 6.8 + hash(k, 2) * 3.0, hash(k, 3) * 6, k % 3 === 0]);
      plough = path([[.4, -7.4], [11.4, -7.4], [11.8, -1.8], [4.6, -1.2], [3.8, -4.6]], true);
      skaters = Array.from({ length: 7 }, (_, k) => ({ r: 1.55 + (k % 3) * .38, ph: hash(k, 4) * 6.28, v: (.32 + hash(k, 5) * .16) * (k === 5 ? -1 : 1), pal: KIT.palette(k + 40, { hat: [[200, 40, 50], [240, 240, 240], [60, 90, 170], [230, 190, 60]][k % 4] }) }));
    }
    walkers.draw(t);
    // skaters glide round the tree
    for (const s of skaters) {
      const a = s.ph + t * s.v, x = RINK.x + Math.cos(a) * s.r * 1.08, y = RINK.y + Math.sin(a) * s.r;
      const dx = -Math.sin(a) * Math.sign(s.v), dy = Math.cos(a) * Math.sign(s.v);
      person(x, y, .02, s.pal, Math.floor(t * 2.5 + s.ph * 3), screenDir(dx, dy), {});
    }
    // crows and pigeons hop about the monument
    for (const [x0, y0, ph, pigeon] of crows) {
      const hop = Math.floor(t * 2.6 + ph) % 6 === 0 ? 1 : 0, x = x0 + Math.sin(t * .17 + ph) * .5, y = y0 + Math.cos(t * .13 + ph) * .3;
      project(x, y, 0);
      const ix = Math.round(PX.P.sx), iy = Math.round(PX.P.sy) - hop, d = PX.P.d + .02;
      const c = pigeon ? ramp([150, 150, 164]) : ramp([40, 38, 46]);
      dot(ix, iy, d, c[2]); dot(ix + 1, iy, d, c[3]); dot(ix - 1, iy - 1 + (Math.floor(t * 4 + ph) % 3 === 0 ? 1 : 0), d, c[pigeon ? 4 : 1]);
    }
    // the plough does its round of the square
    const dist = t * .9, q = plough.at(dist), q2 = plough.at(dist + .4);
    snowPlough(q[0], q[1], q2[0] - q[0], q2[1] - q[1], t);
    // the tree twinkles
    for (let k = 0; k < BAUBLES.length; k++) {
      if (hash(k, Math.floor(t * 3)) > .16) continue;
      const [x, y, z] = BAUBLES[k];
      project(x, y, z);
      dot(Math.round(P.sx), Math.round(P.sy), P.d + .12, rgb(255, 250, 230));
    }
  }

  CITIES.register({
    landmarks: LMK,
    alt: "莫斯科",
    blurb: "Red Square: St Basil’s with every onion dome in its own pattern, the Kremlin wall and the Spasskaya Tower with its clock and ruby star, a skating rink round the New Year tree, and a snow plough when it snows.",
    id: 'moscow', name: 'Moscow', native: 'Москва', country: 'Russia', lat: 55.7525, lon: 37.6231,
    note: "St Basil's · Spasskaya Tower · Red Square", birds: 'dark',
    skyTint: [150, 160, 190], nightTint: [40, 46, 96], hazeColor: [214, 218, 228], haze: .05,
    camera: { S: 9.0, cx: 0, cy: 0, lift: 19, near: 13, far: -15 },
    layout: { phoneTop: 39, webLeft: 66, webTop: 4 },
    signature: { code: 73, temp: -6, feels: -11, hum: 88, clouds: 95, wind: 3, dir: 320, m: 15 * 60 + 40, rise: 8 * 60 + 40, set: 15 * 60 + 57, note: 'First snow on Red Square', season: 'winter', cover: .9 },
    build, life,
  });
})();
