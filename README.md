# Pixel Weather Atlas

**Live: https://leehongji.github.io/pixel-weather-atlas/** · studio: [poster.html](https://leehongji.github.io/pixel-weather-atlas/poster.html?city=kyoto&format=web)

![The atlas: Kyoto in snow at 18:30, web and phone screens moving together](media/preview.jpg)

Eighteen cities drawn as isometric pixel dioramas, each a poster that takes its colours from that city's sky and
rains, snows, fogs over and lights its windows with the city's live weather (Open-Meteo) and local time.
Every poster comes in two sizes: a 16:9 web page and a 390 × 844 phone screen.

- `index.html` — the atlas: a live board of all eighteen cities, then one spread per city with its landmarks, a small
  studio (weather and hour) and the web and phone posters side by side, moving together.
- `poster.html?city=<id>&format=web|phone|auto` — the studio: one poster with a city switcher, Live / Signature sky,
  weather chips, a 24-hour time track, Explore (zoom and pan the diorama) and Save (PNG). Full screen on a phone.
  Extra: `&sky=signature`, `&wx=rain|snow|fog|storm|drizzle|clear|partly|cloudy`, `&t=dawn|noon|dusk|night`, `&m=<minutes>`, `&embed=1`.

In every scene: hover a building to name it, click it for its card, click water to ripple it, click a window to
switch its light, click the ground to scare up the birds, drag sideways to move the sun. Keyboard in the studio:
← → city, F format, L / S sky, 1–8 weather (0 = as it is), [ ] hour, N now, E explore, ⇧S save, ? help.

Cities: Venice, Santorini, Kyoto, Cairo (Giza), Amsterdam, Rio de Janeiro, San Francisco, Hong Kong, Moscow, Paris,
Beijing, Havana, Istanbul, Chongqing, Lisbon, Marrakech, Bangkok, Barcelona.

Run it: open `index.html` directly, or serve the folder (`python3 -m http.server 8874`).
Screenshots for development: `node tools/shot.mjs out.png "city=venice&format=phone&sky=signature"` (needs Playwright and Chrome; see the tool's header).
No build step, no dependencies; the only network calls are Open-Meteo and Google Fonts. Offline, each poster
falls back to its signature weather.

Style after *Lo-Fi Weather* by Amir Mushich; the engine and every scene here are written from scratch.
How the engine works and how to add a city: `CLAUDE.md`.
