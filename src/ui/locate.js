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

export function watchLocationPermission(onGranted) {
  if (typeof navigator === "undefined" || !navigator.permissions?.query)
    return () => {};
  let active = true;
  let permStatus = null;
  const onChange = () => {
    if (active && permStatus?.state === "granted") {
      onGranted();
    }
  };
  navigator.permissions
    .query({ name: "geolocation" })
    .then((status) => {
      if (!active) return;
      permStatus = status;
      status.addEventListener("change", onChange);
    })
    .catch(() => {});
  return () => {
    active = false;
    permStatus?.removeEventListener("change", onChange);
  };
}

export function locate({ visit = false, force = visit, timeout = 5000 } = {}) {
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
    const request = (effectiveTimeout = timeout) =>
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const xy = [coords.latitude, coords.longitude];
          if (!visit) writeCache(xy);
          resolve(xy);
        },
        unavailable,
        {
          timeout: effectiveTimeout,
          enableHighAccuracy: visit,
          maximumAge: force ? 0 : 300000,
        },
      );
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => {
          if (status.state === "denied") unavailable();
          // 권한 팝업이 떠 있는 동안(prompt) 사용자가 '허용'을 누르기 전에 타임아웃되지 않도록 넉넉히 기다립니다.
          else if (status.state === "prompt") request(Math.max(timeout, 20000));
          else request(timeout);
        })
        .catch(() => request(Math.max(timeout, 10000)));
    } else {
      request(Math.max(timeout, 10000));
    }
  });
}
