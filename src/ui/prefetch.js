const cache = new Map();
const MAX_ENTRIES = 16;

const feedCache = new Map();
const feedInFlight = new Map();
const MAX_FEED_ENTRIES = 16;
const FEED_TTL_MS = 90000;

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

/**
 * 피드·인기순위 목록 SWR 캐시: 탭/필터를 오갈 때 스켈레톤 없이 즉시 카드를 표시합니다.
 */
export function getCachedFeed(path) {
  const hit = feedCache.get(path);
  if (!hit) return null;
  if (Date.now() > hit.exp) {
    feedCache.delete(path);
    return null;
  }
  return hit.data;
}

export function setCachedFeed(path, data) {
  if (!Array.isArray(data)) return;
  if (feedCache.has(path)) feedCache.delete(path);
  else if (feedCache.size >= MAX_FEED_ENTRIES) {
    feedCache.delete(feedCache.keys().next().value);
  }
  feedCache.set(path, { data, exp: Date.now() + FEED_TTL_MS });
}

export function clearFeedCache() {
  feedCache.clear();
  feedInFlight.clear();
}

export function patchFeedCache(postId, patch) {
  for (const [key, entry] of feedCache.entries()) {
    if (!Array.isArray(entry?.data)) continue;
    let changed = false;
    const next = entry.data.map((item) => {
      if (item && String(item.id) === String(postId)) {
        changed = true;
        return { ...item, ...patch };
      }
      return item;
    });
    if (changed) feedCache.set(key, { ...entry, data: next });
  }
}

export function getInFlightFeed(path) {
  return feedInFlight.get(path) || null;
}

function warmThumbImages(rows) {
  if (typeof window === "undefined" || saveDataOn() || !Array.isArray(rows))
    return;
  // 인기순위/피드 상위 4장의 일러스트 이미지를 브라우저 캐시에 미리 예열합니다.
  for (const p of rows.slice(0, 4)) {
    if (p?.image && !p?.traits && p?.id) {
      const img = new Image();
      img.src = "/api/photo/art/" + p.id + "?v=" + p.observed;
    }
  }
}

export function prefetchFeed(path) {
  if (typeof window === "undefined" || saveDataOn()) return;
  if (getCachedFeed(path) || feedInFlight.has(path)) return;

  const p = fetch("/api" + path)
    .then(async (r) => {
      if (!r.ok) throw new Error("feed prefetch failed");
      const data = await r.json();
      setCachedFeed(path, data);
      warmThumbImages(data);
      return data;
    })
    .catch(() => null)
    .finally(() => {
      feedInFlight.delete(path);
    });

  feedInFlight.set(path, p);
}
