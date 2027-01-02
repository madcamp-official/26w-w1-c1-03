const cache = new Map();
const MAX_ENTRIES = 16;

function saveDataOn() {
  return Boolean(
    typeof navigator !== "undefined" && navigator.connection?.saveData,
  );
}

/**
 * 버튼 호버·터치 시점에 JSON 응답을 미리 요청해 두어 클릭 즉시 화면이 열리도록 합니다.
 */
export function prefetchJson(path, ttlMs = 12000) {
  if (typeof window === "undefined" || saveDataOn()) return;
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && now < hit.exp) return;

  const promise = fetch("/api" + path)
    .then(async (r) => {
      if (!r.ok) throw new Error("prefetch failed");
      return r.json();
    })
    .catch(() => {
      cache.delete(path);
      return null;
    });

  if (cache.size >= MAX_ENTRIES) {
    cache.delete(cache.keys().next().value);
  }
  cache.set(path, { promise, exp: now + ttlMs });
}

/**
 * 유효한 프리페치 프로미스가 있으면 소비하고 반환합니다(없으면 null).
 */
export function consumePrefetchedJson(path) {
  const hit = cache.get(path);
  if (!hit) return null;
  cache.delete(path);
  if (Date.now() > hit.exp) return null;
  return hit.promise;
}

/**
 * 쓰기 작업 이후 관련 프리페치 캐시를 비워 오래된 데이터가 보이지 않게 합니다.
 */
export function invalidatePrefetch(prefix) {
  for (const key of Array.from(cache.keys())) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}
