// 눈사람이 있는 곳의 지금 날씨를 배경 이름으로 바꿉니다. 숫자는 WMO 날씨 코드입니다.
export function skyKind(code, day) {
  const kind =
    code >= 95
      ? "storm"
      : (code >= 71 && code <= 77) || code === 85 || code === 86
        ? "snow"
        : code >= 51
          ? "rain"
          : code === 45 || code === 48
            ? "fog"
            : code >= 2
              ? "cloud"
              : "clear";
  return day ? kind : kind + "-night";
}

const fresh = 15 * 60000,
  old = 3 * 3600000;
const cache = new Map();

// 가까운 곳(약 10km)은 한 번만 묻고, 여러 곳은 한 요청으로 묶습니다.
// 날씨를 모르면 null이고, 화면은 기본 배경을 씁니다.
export async function skies(
  points,
  { request = fetch, now = Date.now() } = {},
) {
  const key = (p) => (+p.lat).toFixed(1) + "," + (+p.lng).toFixed(1);
  const keys = points.map(key);
  const ask = [...new Set(keys)].filter(
    (k) => !(now - cache.get(k)?.tried < fresh),
  );
  for (let i = 0; i < ask.length; i += 100) {
    const part = ask.slice(i, i + 100);
    // 실패해도 1분은 다시 묻지 않습니다.
    for (const k of part)
      cache.set(k, { ...cache.get(k), tried: now - fresh + 60000 });
    try {
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.search = new URLSearchParams({
        latitude: part.map((k) => k.split(",")[0]).join(),
        longitude: part.map((k) => k.split(",")[1]).join(),
        current: "weather_code,is_day",
      });
      const r = await request(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw Error("weather unavailable");
      const places = [await r.json()].flat();
      part.forEach((k, n) => {
        const c = places[n]?.current;
        if (Number.isFinite(c?.weather_code))
          cache.set(k, {
            sky: skyKind(c.weather_code, c.is_day),
            stamp: now,
            tried: now,
          });
      });
    } catch (e) {
      console.error("배경 날씨 조회 실패:", e.message);
    }
  }
  const found = keys.map((k) => {
    const c = cache.get(k);
    return c?.sky && now - c.stamp < old ? c.sky : null;
  });
  if (cache.size > 2000) cache.clear();
  return found;
}
