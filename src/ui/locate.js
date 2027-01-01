const CACHE_KEY = "snowlog:last-location";
const CACHE_TTL = 10 * 60 * 1000;

let memoryCache = null;

function readCache() {
  const now = Date.now();
  if (memoryCache && now - memoryCache.ts < CACHE_TTL) return memoryCache.xy;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.xy) &&
      parsed.xy.length === 2 &&
      now - parsed.ts < CACHE_TTL
    ) {
      memoryCache = parsed;
      return parsed.xy;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCache(xy) {
  memoryCache = { xy, ts: Date.now() };
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(memoryCache));
  } catch {
    // ignore storage errors
  }
}

export function cachedLocation() {
  return readCache();
}

export function warmLocation() {
  if (readCache() || !navigator.geolocation || !navigator.permissions?.query)
    return;
  navigator.permissions
    .query({ name: "geolocation" })
    .then((status) => {
      if (status.state === "granted") {
        locate({ timeout: 4000 }).catch(() => {});
      }
    })
    .catch(() => {});
}

export function locate({ visit = false, force = visit, timeout = 3500 } = {}) {
  if (!force) {
    const cached = readCache();
    if (cached) return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const unavailable = () =>
      reject(
        new Error(
          visit
            ? "위치 권한과 GPS를 확인한 뒤 다시 시도해 주세요."
            : "현재 위치를 확인할 수 없어요. 지도에서 선택해 주세요.",
        ),
      );
    if (!navigator.geolocation) return unavailable();
    const request = () =>
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const xy = [coords.latitude, coords.longitude];
          if (!visit) writeCache(xy);
          resolve(xy);
        },
        unavailable,
        {
          timeout,
          enableHighAccuracy: visit,
          maximumAge: force ? 0 : 300000,
        },
      );
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => {
          if (status.state === "denied") unavailable();
          else request();
        })
        .catch(request);
    } else {
      request();
    }
  });
}
