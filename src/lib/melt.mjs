const cache = new Map();
export async function weather(lat, lng) {
  const key = [lat.toFixed(1), lng.toFixed(1)].join(",");
  const old = cache.get(key);
  if (old?.until > Date.now()) return old.data;
  const fields =
    "temperature_2m,relative_humidity_2m,wind_speed_10m,shortwave_radiation,precipitation";
  const data = fetch(
    "https://api.open-meteo.com/v1/forecast?latitude=" +
      lat +
      "&longitude=" +
      lng +
      "&forecast_days=7&past_days=7&timeformat=unixtime&hourly=" +
      fields,
    { signal: AbortSignal.timeout(4500) },
  )
    .then((r) => r.json())
    .then((r) => r.hourly || null)
    .catch(() => null);
  if (cache.size >= 500) cache.delete(cache.keys().next().value);
  cache.set(key, { until: Date.now() + 1800000, data });
  return data;
}
export function predict(p, h, now = Date.now()) {
  if (p.status === "사라짐") return "사라짐";
  if (!h) return "기상 정보 대기 중";
  let mass =
    p.size *
    p.density *
    (p.status === "녹는 중" ? 0.55 : 1) *
    (p.shape === "길쭉함" ? 0.8 : 1);
  for (let i = 0; i < h.time.length; i++) {
    const t = h.time[i] * 1000;
    if (t < p.observed) continue;
    const warmth = Math.max(0, h.temperature_2m[i]);
    mass -=
      warmth *
        (0.12 +
          h.wind_speed_10m[i] * 0.004 +
          h.relative_humidity_2m[i] * 0.0006) +
      p.sun * h.shortwave_radiation[i] * 0.0015 +
      warmth * h.precipitation[i] * 0.04;
    if (mass <= 0)
      return t <= now
        ? "이미 녹았을 가능성"
        : Math.ceil((t - now) / 3600000) + "시간 남음";
  }
  return "예보 기간 이후";
}
