# Pixel Weather Atlas — project notes

Eighteen cities, each a live-weather pixel poster in two sizes (web 16:9, phone 390×844), plus a gallery (`index.html`).
Style reference: Amir Mushich's *Lo-Fi Weather* poster (weather.amirmushich.com). We learned its technique
(software isometric rasterizer, hue-shifted ramps, ordered dither, depth-buffer edges, poster recoloured by the sky)
and wrote our own engine. **Do not copy code from the reference**; do not build its cities (Mostar, London,
Reykjavík, New York, Tokyo, Dubai, Singapore, Sydney).

Everything is plain classic scripts (no modules, no build) so pages work from `file://` too.

## Files
- `poster.html?city=<id>&format=web|phone[&embed=1][&sky=signature][&wx=clear|partly|cloudy|rain|heavy|drizzle|snow|fog|storm][&t=dawn|noon|dusk|night]`
- `js/core.js` — `PX`: rasterizer (buffers, camera, ramps, primitives, terrain, emitters, heightfield).
- `js/kit.js` — `KIT`: windows, doors, roofs, trees, palms, firs, lamps, people sprites, paths.
- `js/weather.js` — `WX`: Open-Meteo fetch, WMO codes, signature mood, eased state `WX.V`.
- `js/render.js` — `RENDER`: bake (shadows, AO, edges, lamp pools, water mirror map) and per-frame grade.
- `js/life.js` — `LIFE`: rain/snow/lightning over the scene, `LIFE.crowd()` for walkers.
- `js/sky.js` — `SKY`: poster colours/ink, pixel sky canvas (sun/moon/stars/clouds/birds).
- `js/cities.js` — registry; `js/cities/<id>.js` — one file per city.
- `js/interact.js` — `INTERACT`: picking, hover/selection outlines, ripples, birds, light switches, drag-to-scrub.
- `js/icons.js` — `ICONS`: pixel weather glyphs as SVG (dock chips, gallery board, colophon).
- `js/main.js` — the poster page ("studio"): in-place city/format switching with a dither dissolve, tooltip and
  landmark card, Explore (zoom/pan), dock (sky, weather chips, 24 h time track), keyboard, Save PNG, postMessage API.
- `js/gallery.js`, `index.html`, `css/gallery.css` — the atlas page; `css/studio.css` — studio chrome and poster overlays.
- `tools/shot.mjs` — headless poster screenshots; `tools/gallery-shot.mjs out.png [sectionId] [w] [h]` — the atlas page
  (needs the preview server on :8874).

Shared engine files are owned by the lead. City builders edit only their own `js/cities/<id>.js`. If you need a
helper the kit lacks, write it inside your city file. If you find an engine bug, work around it locally and report it.

## World and camera
- Canvas is 384×320 pixels. World units: x goes screen right-down, y goes screen left-down, z is up.
  Screen x grows with (x − y); screen y grows with (x + y) and falls with z. A point with larger x+y is nearer.
- Visible box faces: the top, the **+y face (screen-left, lit)** and the **+x face (screen-right, in shade)**.
  −x and −y faces are never seen: put facades, doors, signs on +y or +x faces.
- Light comes from screen-left; cast shadows fall screen-right. They are computed automatically from a heightfield
  of everything plotted during the bake — you never draw shadows by hand.
- `camera: { S, cx, cy, lift, near, far }`: S = pixels per unit (8–9.5 typical), (cx, cy) the world point at the
  canvas centre, lift moves the picture down in pixels. near/far are depth values used for depth haze/fog
  (depth = (x+y)·0.612 + z·0.5); set them to roughly the nearest and farthest depth of your island.
- A diorama is a floating island about ±13 units: `PX.terrain` with a `skirt` draws the soil cliff on the two edges
  that face the camera. Keep the tallest landmark toward the back (small x+y) so it does not hide the scene.
- The poster puts the scene canvas over the big city name. Tall things in the back overlap the title — that
  layering is intended. Leave empty (unplotted) pixels transparent; never fill the canvas background.

## Colour
- Never hand-pick per-pixel RGB for surfaces. Give a base colour `[r,g,b]`; the engine builds a 5-step ramp
  (0 deep violet shade … 3 base … 4 warm light) and dithers between steps with a 4×4 Bayer matrix.
- Level model: top ≈ 3.4, +y face ≈ 2.35, +x face ≈ 1.55 (all mid-step, so flat faces do not dither into a checkerboard). Textures add offsets (−1…+1) to the level.
- `PX.tone(ramp, L, ix, iy)` picks a dithered colour for ground painters; `PX.rgb(r,g,b)` packs exact colours
  (use for hairlines, tiny details, sprites).
- Pick base colours mid-bright (the ramp makes the shadows). Distinct material = distinct base colour.

## PX API (core.js)
- `wall(axis, at, a0, a1, z0, top, color, {tex, L, k})` — vertical wall on plane y=at (axis 'y', faces +y) or x=at
  (axis 'x', faces +x); spans a0..a1 along it; `top` is a number or a function of a.
- `slab(x0,y0,x1,y1,z,color,{tex,L,k})` — horizontal surface. `box(x0,y0,z0,x1,y1,z1,color,{tex,top,left,right,noTop,topTex,k})`.
- `quad(p0, U, V, color, {tex, L, dL, clip, k})`, `tri(p0,p1,p2,color,o)` — any planar patch; normal + face are computed.
- `revolve(x, y, [[z,r],...], color, {tex})` — lathe around a vertical axis (domes, onion domes, towers, vases,
  chimneys, lighthouses). `cylinder(x,y,z0,z1,r,color)`, `cone(x,y,z0,z1,r0,r1,color)`, `disc(x,y,z,r,color)`.
- `sphere(x,y,z,r,color,mode)` — screen-space ball; mode 'solid' (flat bands, for small parts/figures),
  'rough'/'leaf' (noisy, for foliage, rocks). `capsule(a,b,r0,r1,color,mode)` — chain of spheres (trunks, poles, hulls).
- `line(a, b, packedColor, kind)` — 1-pixel hairline in 3D (cables, rails, masts, ropes). Colour is packed:
  use `PX.ramp(c)[k]` or `PX.rgb(...)`.
- `terrain({x0,x1,y0,y1, inside(x,y), h(x,y), paint(x,y,z,nx,ny,nz,ix,iy)->packed colour or 0, k, skirt})`.
  In `paint` set `PX.TK.k = PX.K.GRASS | WATER | ROAD | SAND ...` to tag the sample. `skirt: {color, lip, bottom,
  fray, band(zz, z, x, y) -> [r,g,b]}`. Heights can vary (hills, cliffs, dunes, terraces).
- Textures (`tex`): 'plaster', 'brick', 'stone', 'ashlar', 'wood', 'planks', 'corrugated', 'tile', 'slate',
  'copper', or a function `(a, z) => levelOffset`.
- Kinds `PX.K`: SOLID, GROUND, GRASS, WATER (gets live reflections + ripples), GLASS (mirrors sky, can glow),
  LEAF, SAND, ROOF, SNOWLESS (no snow settles), ROAD (darkens + puddles in rain), ACTOR, SAIL.
  `PX.withKind(K.X, fn)` draws fn's output with that kind.
- Emitters (things that light up after dark): `const id = PX.emitter([r,g,b], mode)`; then
  `PX.withEmit(id, () => { ...draw... })`. Modes: 'window' (warm, random on/off at night), 'lamp' (on when dark),
  'always', 'neon' (signs: glow at night, show their colour by day), 'flicker' (neon that sputters), 'day' (always fully on,
  e.g. the Kremlin star). Create emitters in `build()` only (never per frame) and keep the ids for `life()`.
- Utilities: `hash(x,y)` (0..1, integers), `noise(x,y)`, `fbm(x,y)`, `clamp`, `lerp`, `ramp(c)`, `level(nx,ny,nz)`,
  `project(x,y,z)` → `PX.P {sx, sy, d}`, `step()` (sampling step for hand-written loops).

## KIT API (kit.js)
- Facades: `windowAt(axis, at, ac, z0, w, h, {arch:'round'|'pointed'|'ogee', frame, glass, shutters:[rgb],
  mullion, transom, sill, balcony, lit, mode, p})`, `windows(axis, at, a0, a1, {cols, rows, z0, dz, w, h, skip(r,c), ...})`,
  `door(axis, at, ac, w, h, color, {arch, frame, lit})`, `balcony(axis, at, a0, a1, z, color, depth)`,
  `awning(axis, at, a0, a1, z, [colors], depth, drop)`, `paint(axis, at, a0, a1, z0, z1, color, shape(a,z)->offset|null, {off})`
  for any 2D shape on a wall (signs, arches, mosaics, murals).
- Roofs: `gable(x0,y0,x1,y1,z0,rise,'x'|'y',color,{wall, tex, over})`, `hip(...)`, `pyramidRoof(...)`,
  `parapet(x0,y0,x1,y1,z,h,color)`, `house(x0,y0,x1,y1,h,{wall, roof:'gable'|'hip'|'flat', roofColor, axis, shutters, arch, winOpts})`.
- Plants (crowns sway in the wind every frame): `tree(x,y,{scale, leaves:'summer'|'autumn'|'maple'|'gold'|'spring'|'olive'|'bare'|'tropic', h, seed, count, bare})`,
  `cypress(x,y,h,r,color,seed)`, `fir(x,y,h,r,color,seed)`, `palm(x,y,{h, lean:[dx,dy], seed, fronds})`, `bush(x,y,r,color,seed,flowerColor)`, `rock(x,y,r,color,seed)`.
- Street: `lamp(x,y,h,{arm:[dx,dy], iron, lit, r})` (adds a light pool), `light(x,y,z,r,color,strength)`, `bench`.
- People: `person(x,y,z,palette,frame,dir,{rain, sit, still, noShadow})` — 7-px sprite; `palette(seed, overrides)`;
  `LIFE.crowd([paths], count, {pace, lane, seed, pal(k)})` → `.draw(t, z0)` handles umbrellas in rain.
  `path([[x,y,z?],...], closed)` → `.at(dist)` / `.pingpong(dist)` returning `[x,y,z,dx,dy]`.
  `KIT.dot(ix, iy, depth, packedColor)` for tiny screen-space sprites (birds, pigeons, sparks).

## A city file
Copy the shape of `js/cities/venice.js`:
```js
CITIES.register({
  id, name, native, country, lat, lon, note: 'Landmark · Thing · Thing',   // note is printed on the poster
  alt: '威尼斯', blurb: 'One paragraph for the atlas page: what the scene shows.',
  landmarks: LMK,                   // see Interaction layer
  title: 'SAN\nFRANCISCO',          // optional: where the big name may break onto two lines
  birds: 'white' | 'dark' | undefined, skyTint: [r,g,b], nightTint, hazeColor, haze: 0..1 (dust/heat haze strength),
  camera: { S, cx, cy, lift, near, far },
  layout: { phoneTop: 44, webLeft: 64, webTop: 3 },   // nudge the scene canvas inside each poster (units of the layout)
  signature: { code, temp, feels, hum, clouds, wind, dir, m, rise, set, note, season, cover },  // the city's typical mood; m/rise/set in minutes after local midnight
  build(look),            // static geometry, baked once (look.season = 'winter'|'spring'|'summer'|'autumn')
  life(t, dt, look),      // moving things, drawn every frame at 15 fps, before grading (use the same PX/KIT calls)
  overlay(t, out, look),  // optional: after grading, packed pixels in RENDER.out (rarely needed)
});
```
- Everything in `life()` is drawn every frame: keep it light (a few boats, cars, cable cars, sails, flags, birds,
  a crowd of 8–16). Use `Math.floor(t * fps)` for hand-animated stepping.
- Add your file's `<script>` tag? Already present in `index.html` and `poster.html` for every id in `ORDER`.

## Quality bar
- The landmark must be recognisable at a glance in silhouette and colour (pagoda tiers, onion-dome stripes, bridge
  towers, pyramids' slopes, Sugarloaf's dome). Proportions from real references, simplified, not invented.
- Dense, small, true detail like the reference: window rhythm, mouldings, roof tiles, chimneys, railings, signage,
  street furniture, boats, people, plants. A sparse island with three boxes fails.
- One or two things that move and belong to the place (gondola, cable car, tram, ferry, camel, cyclists, windmill sails,
  falling maple leaves, neon flicker).
- The signature weather should show off the place (e.g. SF fog, Moscow snow, Hong Kong night drizzle).
- Check every mood: `wx=clear&t=noon`, `t=dusk`, `t=night`, `wx=rain`, `wx=snow`, `wx=fog`, and `sky=signature`.

## Verification
`node tools/shot.mjs <out.png> "<query>" ["<query>" ...]` — one query: device-size screenshot; several: a contact sheet.
Add `scene=1` to a query to capture the raw 384×320 scene (scaled up, pixelated) for judging pixels.
Shots are serialised by a lock (one Chrome at a time), so calls may wait. Console errors print to stdout.
Write outputs under `.shots/<city>-*.png` and look at them with the Read tool. Look at the zoomed scene and at
both full formats before calling a city done. Typical bake is ~0.3–1 s; keep it under ~1.5 s.

## Engine notes learned while building the cities
- Snow settles on F.UP / F.GROUND pixels and on anything of kind K.ROOF (gable/hip roofs are tagged K.ROOF automatically),
  and on the tops of swaying crowns. Draw static trees if they must hold a lot of snow.
- Light pools only reach surfaces at or below their lamp, so a lantern under an eave no longer lights the roof.
- Lamps also switch on in the last hour before sunset when the sky is heavily overcast (snowy/grey dusks).
- Swaying crowns: `PX.capture = []; sphere(...); KIT.leaves.push({ pix: PX.capture, x, y, z, k }); PX.capture = null;`
  is the supported pattern (the capture holds 4 numbers per pixel; never build it by hand).
- Things drawn in `life()` are not in the baked water mirror; mirror moving boats yourself if it matters (see hongkong.js).
- Plants stand on raised ground: `tree(x, y, { z })`, `palm(x, y, { z })`, and a last argument `z0` for `cypress`, `fir`,
  `bush`, `rock` (all default 0).
- `PX.setBaking(false)` … `PX.setBaking(true)` inside `build()`: what is drawn in between casts no shadow (Paris's
  lattice braces).
- Floodlit landmarks: emitters flatten a surface to one colour and lamp pools are faint on tall walls, so tall
  landmarks are relit in `overlay()` from `RENDER.bPix` over their `RENDER.bTag` pixels, by `WX.V.lamps`
  (barcelona.js, havana.js, marrakech.js).
- Phones show only the middle two thirds of the scene canvas; keep the story inside that band.

## Interaction layer (v2)
- Every pixel carries a landmark tag (`PX.tag`, 0 = none). Cities declare `landmarks` (the `LMK` array at the top of
  each city file: id, name, local name, stat, one-line fact) and draw each landmark inside `tagged('id', fn)` — or set
  `PX.curTag = tagOf('id')` around longer stretches, resetting it to 0 after. Moving landmarks (gondola, cable cars,
  trams, ferry, camels) are tagged in `life()` the same way. Terrain features can be tagged from inside a terrain
  `paint` function by setting `PX.curTag` per sample (Santorini's caldera and stair); each sample starts from the tag
  the caller had, the soil skirt is never tagged, and the caller's tag is restored after `terrain()`.
- Optional `react(id)` on a city runs when a landmark is clicked (Venice's pigeons, Santorini's windmill gust). Effects it
  can call, at a screen pixel from `PX.project(x, y, z)` → `PX.P.sx/sy`: `INTERACT.scatter(ix, iy)` (birds take off),
  `INTERACT.ripple(ix, iy)` (rings on water), `INTERACT.spark(ix, iy, n, [r, g, b])` (twinkles). For longer effects set a
  flag or timer in `react` and draw it in `life()`.
- `INTERACT` handles the pointer on the scene canvas: hover → outline + `on.hover`; click → window/lamp toggles
  (`RENDER.emitOverride`), landmark select (`on.select`, marching-ants outline, sparks), water ripples, birds scatter;
  a sideways drag scrubs the hour (`WX.S.scrubM`), or pans in Explore mode.
- postMessage API of an embedded poster (`poster.html?embed=1`): it accepts `{pw:'mode'|'wx'|'time'|'hover'|'select'|'explore', ...}`
  (messages with `from:'poster'` are ignored) and reports `{pw:'hover'|'select'|'time', city, format, id|m, from:'poster'}`.
  The atlas relays these between a city's web and phone screens so they move together.
- URL params: `city, format, sky=signature, wx, t=dawn|noon|dusk|night, m=<minutes>` (an hour chosen in the atlas), `embed`.
- Asset URLs carry `?v=N`; bump N in `index.html`, `poster.html` and `gallery.js` (`srcOf`; currently v=6) when shipping changes, or
  browsers (and the iframes, which cache per query string) keep stale scripts.
