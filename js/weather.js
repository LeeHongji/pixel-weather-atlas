'use strict';
/* weather.js — live conditions from Open-Meteo, a signature mood per city, and the few numbers
   (night, golden, cloud, rain, snow, fog...) that everything else is graded from. */
var WX = (function () {
  const { clamp, lerp, ease } = PX;
  const smooth = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));

  // WMO code -> [label, kind, amount]
  const CODES = {
    0: ['Clear sky', 'clear', 0], 1: ['Mainly clear', 'cloud', .2], 2: ['Partly cloudy', 'cloud', .5], 3: ['Overcast', 'cloud', 1],
    45: ['Fog', 'fog', .8], 48: ['Rime fog', 'fog', 1],
    51: ['Light drizzle', 'drizzle', .35], 53: ['Drizzle', 'drizzle', .65], 55: ['Dense drizzle', 'drizzle', 1],
    56: ['Freezing drizzle', 'drizzle', .5], 57: ['Freezing drizzle', 'drizzle', .9],
    61: ['Light rain', 'rain', .35], 63: ['Rain', 'rain', .65], 65: ['Heavy rain', 'rain', 1],
    66: ['Freezing rain', 'rain', .5], 67: ['Freezing rain', 'rain', .9],
    71: ['Light snow', 'snow', .35], 73: ['Snow', 'snow', .65], 75: ['Heavy snow', 'snow', 1], 77: ['Snow grains', 'snow', .3],
    80: ['Rain showers', 'rain', .45], 81: ['Rain showers', 'rain', .7], 82: ['Violent showers', 'rain', 1],
    85: ['Snow showers', 'snow', .5], 86: ['Heavy snow showers', 'snow', .9],
    95: ['Thunderstorm', 'storm', .8], 96: ['Thunderstorm, hail', 'storm', .9], 99: ['Thunderstorm, hail', 'storm', 1],
  };
  // overrides from the lab (?wx=...)
  const LAB_WX = { clear: 0, cloudy: 3, partly: 2, rain: 63, drizzle: 53, snow: 73, fog: 45, storm: 95, heavy: 65 };
  const LAB_T = { dawn: 'rise', noon: 'noon', dusk: 'set', night: 'night' };

  const T = { night: 0, golden: 0, cloud: 0, rain: 0, drizzle: 0, snow: 0, fog: 0, storm: 0, wet: 0, cover: 0, haze: 0, wind: 2, windX: .6, windY: 0, temp: 15, lamps: 0 };
  const V = { ...T };
  const S = { city: null, mode: 'live', data: null, fetchedAt: 0, labWx: null, labT: null, scrubM: null, status: '', offline: false, code: 1 };

  const minutesOf = iso => { const m = /T(\d\d):(\d\d)/.exec(iso || ''); return m ? +m[1] * 60 + +m[2] : null; };
  function localNow() {
    const off = S.data ? S.data.utc_offset_seconds : (S.city ? S.city.utc || 0 : 0);
    const d = new Date(Date.now() + off * 1000);
    return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), day: d.getUTCDate(), wd: d.getUTCDay(), h: d.getUTCHours(), mi: d.getUTCMinutes(), m: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60, date: d };
  }
  function sunTimes() {
    const sig = S.city.signature;
    if (useSig() || !S.data) return { rise: sig.rise, set: sig.set };
    return { rise: minutesOf(S.data.daily.sunrise[0]) ?? 420, set: minutesOf(S.data.daily.sunset[0]) ?? 1080 };
  }
  const useSig = () => S.mode === 'signature' || (S.offline && !S.data);
  function clockMinutes() {
    if (S.scrubM != null) return S.scrubM; // a visitor is dragging the hour
    const { rise, set } = sunTimes();
    if (S.labT) return S.labT === 'rise' ? rise + 15 : S.labT === 'set' ? set - 15 : S.labT === 'noon' ? (rise + set) / 2 : (set + 150) % 1440;
    if (useSig()) return S.city.signature.m;
    return localNow().m;
  }
  function current() {
    if (useSig()) {
      const g = S.city.signature;
      return { weather_code: g.code, temperature_2m: g.temp, apparent_temperature: g.feels ?? g.temp - 2, relative_humidity_2m: g.hum, cloud_cover: g.clouds, wind_speed_10m: g.wind, wind_direction_10m: g.dir ?? 250, precipitation: 0 };
    }
    return S.data ? S.data.current : null;
  }
  function setTargets() {
    const cur = current() || { weather_code: 1, temperature_2m: 15, wind_speed_10m: 2, wind_direction_10m: 240, cloud_cover: 20 };
    const code = S.labWx != null ? LAB_WX[S.labWx] : cur.weather_code;
    S.code = code;
    const [, kind, amount] = CODES[code] || CODES[1];
    T.temp = cur.temperature_2m;
    T.wind = cur.wind_speed_10m;
    const heading = ((cur.wind_direction_10m ?? 250) + 180) * Math.PI / 180; // the API gives where wind comes from
    // screen direction of the wind: east is screen right-down, north is screen right-up
    T.windX = clamp(Math.sin(heading) * .8 + Math.cos(heading) * .4, -1, 1);
    T.windY = 0;
    T.cloud = kind === 'clear' ? 0 : kind === 'cloud' ? amount : kind === 'fog' ? .8 : clamp(.75 + amount * .25, 0, 1);
    if (S.labWx == null && cur.cloud_cover != null && (kind === 'clear' || kind === 'cloud')) T.cloud = Math.max(amount * .8, cur.cloud_cover / 100 * .9);
    T.rain = kind === 'rain' || kind === 'storm' ? amount : 0;
    T.drizzle = kind === 'drizzle' ? amount : 0;
    T.snow = kind === 'snow' ? amount : 0;
    T.fog = kind === 'fog' ? amount : kind === 'drizzle' ? .15 : kind === 'snow' ? amount * .2 : 0;
    T.storm = kind === 'storm' ? 1 : 0;
    T.wet = kind === 'rain' || kind === 'storm' || kind === 'drizzle' ? clamp(.5 + (T.rain + T.drizzle) * .5, 0, 1) : 0;
    T.cover = kind === 'snow' ? clamp(.5 + amount * .5, 0, 1) : (S.city.signature.cover && useSig() ? S.city.signature.cover : 0);
    if (S.labWx == null && !useSig() && S.data && S.data.current.snow_depth > 0) T.cover = Math.max(T.cover, clamp(S.data.current.snow_depth * 10, 0, 1));
    T.haze = (S.city.haze || 0) * (1 - T.rain) * (1 - T.cloud * .5);
    const m = clockMinutes(), { rise, set } = sunTimes();
    const day = smooth(rise - 30, rise + 30, m) * (1 - smooth(set - 30, set + 30, m));
    T.night = 1 - day;
    T.golden = Math.max(Math.exp(-(((m - rise - 20) / 50) ** 2)), Math.exp(-(((m - set + 20) / 50) ** 2))) * (1 - T.cloud * .7) * (1 - T.fog * .6);
    // lamps: after dark, in storms and fog, and early on a heavy grey afternoon close to sunset
    const gloom = T.cloud * smooth(set - 100, set - 25, m) * (m < set + 60 ? 1 : 0);
    T.lamps = smooth(.35, .7, Math.max(T.night, T.storm * .6 + T.fog * .45 + T.cloud * (T.rain + T.snow) * .35, gloom * .95));
    return { m, rise, set, day };
  }
  // the targets ease in over a second or two, so a change of mood reads as weather moving in
  function ease1(dt, snap) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 1.8);
    for (const key in T) V[key] = key === 'windX' || key === 'windY' ? T[key] : lerp(V[key], T[key], k);
  }

  /* ---------- fetching ---------- */
  const CACHE_MS = 10 * 60 * 1000;
  async function load(city) {
    const key = 'pw:wx:' + city.id;
    try {
      const hit = JSON.parse(localStorage.getItem(key) || 'null');
      if (hit && Date.now() - hit.at < CACHE_MS) { S.data = hit.data; S.fetchedAt = hit.at; S.offline = false; return true; }
    } catch (e) { /* storage can be unavailable in private windows */ }
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + city.lat + '&longitude=' + city.lon +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,precipitation,snow_depth,is_day' +
      '&daily=sunrise,sunset&timezone=auto&forecast_days=1&wind_speed_unit=ms';
    try {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(url, { signal: ctl.signal });
      clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      if (!data.current) throw new Error('no current block');
      S.data = data; S.fetchedAt = Date.now(); S.offline = false;
      try { localStorage.setItem(key, JSON.stringify({ at: S.fetchedAt, data })); } catch (e) { /* fine */ }
      return true;
    } catch (e) {
      S.offline = true;
      return false;
    }
  }

  /* ---------- the readout ---------- */
  const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const pad = n => String(n).padStart(2, '0');
  const hm = m => pad(Math.floor(((m % 1440) + 1440) % 1440 / 60)) + ':' + pad(Math.floor(((m % 1440) + 1440) % 1440 % 60));
  function readout() {
    const cur = current() || {};
    const code = S.code, [label] = CODES[code] || ['—'];
    const { rise, set } = sunTimes();
    const m = clockMinutes();
    const dir = cur.wind_direction_10m ?? 0;
    const now = localNow();
    return {
      clock: hm(m), cond: label, temp: cur.temperature_2m != null ? Math.round(cur.temperature_2m) : '—',
      tempF: cur.temperature_2m != null ? Math.round(cur.temperature_2m * 9 / 5 + 32) : '—',
      feels: cur.apparent_temperature != null ? Math.round(cur.apparent_temperature) : null,
      wind: cur.wind_speed_10m != null ? COMPASS[Math.round(dir / 45) % 8] + ' ' + Math.round(cur.wind_speed_10m) + ' m/s' : '—',
      windDeg: dir, clouds: cur.cloud_cover != null ? Math.round(cur.cloud_cover) + '%' : '—',
      humid: cur.relative_humidity_2m != null ? Math.round(cur.relative_humidity_2m) + '%' : '—',
      sun: hm(rise) + '–' + hm(set),
      date: now.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
      source: useSig() ? (S.offline && S.mode !== 'signature' ? 'Offline · signature mood' : 'Signature · ' + S.city.signature.note) : 'Live · Open-Meteo',
    };
  }
  function season() {
    const mo = localNow().mo, north = S.city.lat >= 0;
    const n = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][mo];
    if (useSig() && S.city.signature.season) return S.city.signature.season;
    return north ? n : { winter: 'summer', summer: 'winter', spring: 'autumn', autumn: 'spring' }[n];
  }

  return { T, V, S, CODES, setTargets, ease1, load, readout, season, localNow, clockMinutes, sunTimes, useSig, smooth };
})();
