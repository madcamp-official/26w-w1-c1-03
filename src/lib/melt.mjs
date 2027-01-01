const hour = 3600000;
const fields =
  "temperature_2m,relative_humidity_2m,dew_point_2m,wind_speed_10m,wind_gusts_10m,direct_radiation,diffuse_radiation,cloud_cover,soil_temperature_0cm,snow_depth,rain,showers,snowfall,sunshine_duration";
const inflight = new Map();
export async function forecastWeather(q, lat, lng, start, now = Date.now()) {
  const grid = [+lat.toFixed(2), +lng.toFixed(2)];
  const past = Math.max(1, Math.min(92, Math.ceil((now - start) / 86400000)));
  const key = grid.join() + ":" + past;
  if (inflight.has(key)) return inflight.get(key);
  const work = readWeather(q, grid, past, now, start).finally(() =>
    inflight.delete(key),
  );
  inflight.set(key, work);
  return work;
}
async function readWeather(q, grid, past, now, start) {
  const [row] = await q(
    `select (extract(epoch from fetched_at)*1000)::bigint stamp,
 json_agg(conditions order by forecast_at) hours from weather_cache
 where grid_lat=$1 and grid_lng=$2 and conditions is not null and fetched_at>now()-interval '3 hours'
 group by fetched_at order by fetched_at desc limit 1`,
    ...grid,
  );
  const cached = row && { hours: row.hours, stamp: +row.stamp };
  if (
    cached &&
    now - cached.stamp < 900000 &&
    cached.hours[0].end <= Math.max(start, now - 92 * 24 * hour) + hour
  )
    return cached;
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: grid[0],
    longitude: grid[1],
    past_days: past,
    forecast_days: 16,
    hourly: fields,
    timeformat: "unixtime",
  });
  let hours;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw Error("weather unavailable");
    const { hourly: h } = await res.json();
    hours = h.time.map((s, i) => ({
      end: s * 1000,
      temp: h.temperature_2m[i],
      humidity: h.relative_humidity_2m[i],
      dew: h.dew_point_2m[i],
      wind: h.wind_speed_10m[i] / 3.6,
      gust: h.wind_gusts_10m[i] / 3.6,
      direct: h.direct_radiation[i],
      diffuse: h.diffuse_radiation[i],
      cloud: h.cloud_cover[i],
      soil: h.soil_temperature_0cm[i],
      cover: h.snow_depth[i],
      rain: h.rain[i] + h.showers[i],
      snow: h.snowfall[i],
      sunny: h.sunshine_duration[i],
    }));
    const incomplete = (r) =>
      Object.entries(r).some(([k, v]) => k !== "soil" && !Number.isFinite(v));
    // 예보 마지막 날의 끝부분은 아직 값이 없을 수 있어 그 시간만 제외합니다.
    while (hours.length && incomplete(hours.at(-1))) hours.pop();
    if (!hours.length || hours.some(incomplete))
      throw Error("incomplete forecast");
  } catch {
    return cached ? { ...cached, stale: true } : null;
  }
  await q(
    `insert into weather_cache(grid_lat,grid_lng,forecast_at,temperature_c,solar_radiation,wind_speed_ms,humidity_pct,precipitation_mm,rain_mm,snowfall_cm,conditions,fetched_at)
 select $1,$2,to_timestamp((v->>'end')::float8/1000),(v->>'temp')::real,
 (v->>'direct')::real+(v->>'diffuse')::real,(v->>'wind')::real,(v->>'humidity')::real,
 (v->>'rain')::real+(v->>'snow')::real/0.7,(v->>'rain')::real,(v->>'snow')::real,v,to_timestamp($4::float8/1000)
 from jsonb_array_elements($3::jsonb) v
 on conflict(grid_lat,grid_lng,forecast_at) do update set
 temperature_c=excluded.temperature_c,solar_radiation=excluded.solar_radiation,
 wind_speed_ms=excluded.wind_speed_ms,humidity_pct=excluded.humidity_pct,precipitation_mm=excluded.precipitation_mm,
 rain_mm=excluded.rain_mm,snowfall_cm=excluded.snowfall_cm,conditions=excluded.conditions,fetched_at=excluded.fetched_at
 where weather_cache.fetched_at<=excluded.fetched_at`,
    ...grid,
    JSON.stringify(hours),
    now,
  );
  return { hours, stamp: now };
}

export function siteOptions(b) {
  const allowed = (key, values) =>
    values.includes(b?.[key]) ? b[key] : values[0];
  return {
    ground: allowed("ground", ["snow", "grass", "pavement", "asphalt"]),
    exposure: allowed("exposure", ["open", "wall", "roof"]),
    surface: allowed("surface", ["normal", "fresh", "dirty"]),
    base: allowed("base", ["normal", "ice", "slush"]),
  };
}
export function initial(p) {
  const site = siteOptions(p.site);
  const diameter =
    Number(p.diameter) || p.size * (p.shape === "길쭉함" ? 0.39 : 0.58);
  // Effective melt depth (mm water equivalent) scales with volume / surface.
  const scale = 3 / (2 / diameter + 1 / p.size);
  const depth =
    scale *
    10 *
    0.36 *
    p.density *
    0.5 *
    (p.status === "녹는 중" ? 0.55 : 1) *
    (p.shape === "길쭉함" ? 0.9 : 1) *
    { normal: 1, ice: 1.23, slush: 0.68 }[site.base];
  return { depth, diameter, site };
}
export function step(p, w, state, dt) {
  const { site } = state;
  const warm = Math.max(0, w.temp);
  const shelter = site.exposure === "roof";
  const wind =
    (w.wind * 0.85 + w.gust * 0.15) * (site.exposure === "open" ? 0.68 : 0.26);
  const rain = shelter ? 0 : w.rain;
  const fresh = shelter
    ? 0
    : w.snow * Math.max(0, Math.min(1, (3 - w.temp) / 3));
  const shade = Number(p.sun);
  const radiation =
    (shelter ? 0.08 : 1) *
    (shade * w.direct + (0.45 + 0.55 * shade) * w.diffuse);
  // The forecast already includes cloud attenuation. Cloud cover here
  // affects longwave cooling only. Incoming shortwave converts W/m² to mm/h.
  const albedo =
    fresh > 0 ? 0.87 : { fresh: 0.81, normal: 0.67, dirty: 0.44 }[site.surface];
  const solar = radiation * (1 - albedo) * 0.01078 * 0.55;
  const convection = warm * (0.115 + 0.037 * wind);
  const water = rain * (0.0126 * warm + 0.025);
  const condensation = Math.max(0, w.dew) * (0.027 + 0.007 * wind);
  const evaporation = (1 - w.humidity / 100) * wind * 0.008;
  const cooling = (1 - w.cloud / 100) * 0.15 * (shelter ? 0.2 : 1);
  const contact = {
    snow: 0.006,
    grass: 0.022,
    pavement: 0.049,
    asphalt: 0.073,
  }[site.ground];
  const ground =
    contact * Math.max(0, w.soil ?? w.temp) * (w.cover > 0.02 ? 0.3 : 1);
  const gain = fresh * 0.36;
  const heat = solar + convection + water + condensation + ground - cooling;
  // Cold storage delays the next thaw, without adding mass overnight.
  const cold = Math.min(
    state.depth * 0.08,
    state.cold + Math.max(0, -w.temp) * 0.035 * dt,
  );
  const spent = Math.min(cold, Math.max(0, heat) * dt);
  state.cold = cold - spent;
  const loss = Math.max(0, heat) * dt - spent + evaporation * dt - gain * dt;
  return { loss, solar, convection, water, ground, gain };
}
export function predict(p, weather, now = Date.now()) {
  if (p.status === "사라짐") return { state: "gone" };
  if (!weather?.hours?.length) return { state: "offline" };
  const { hours, stamp, stale } = weather;
  const origin = Number(p.observed ?? p.taken),
    state = { ...initial(p), cold: 0 };
  const at = (t) => hours.find((w) => w.end > +t && w.end - hour <= +t);
  const result = {
    size: +p.size,
    shade: p.sun < 0.5 ? "그늘" : p.sun < 0.9 ? "반그늘" : "양지",
    stamp,
    stale: !!stale,
    capture: at(p.taken),
    uploaded: at(p.created),
    current: at(now),
    until: hours.at(-1).end,
    diameter: state.diameter,
  };
  if (!result.current) return { state: "offline" };
  if (origin < hours[0].end - hour) return { ...result, state: "old" };
  const next = { rain: 0, snow: 0, sunny: 0, low: Infinity, high: -Infinity };
  let left = state.depth,
    gone = null,
    remaining = 1;
  for (const w of hours) {
    const from = w.end - hour;
    const future =
      Math.max(0, Math.min(w.end, now + 24 * hour) - Math.max(from, now)) /
      hour;
    if (future) {
      next.rain += w.rain * future;
      next.snow += w.snow * future;
      next.sunny += (w.sunny / 3600) * future;
      next.low = Math.min(next.low, w.temp);
      next.high = Math.max(next.high, w.temp);
    }
    if (w.end <= origin || gone != null) continue;
    const start = Math.max(origin, from),
      dt = (w.end - start) / hour;
    const { loss } = step(p, w, state, dt);
    if (start <= now && now < w.end)
      remaining = Math.max(
        0,
        Math.min(
          1,
          (left - (loss * (now - start)) / (w.end - start)) / state.depth,
        ),
      );
    if (loss >= left)
      gone = Math.round(start + (w.end - start) * (left / loss));
    left = Math.min(state.depth * 1.2, left - loss);
  }
  if (gone != null && gone <= now) remaining = 0;
  return {
    ...result,
    next,
    remaining,
    gone,
    state: gone == null ? "beyond" : gone <= now ? "past" : "expected",
  };
}
