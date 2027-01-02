import { SNOW_PLACES } from "./snowPlaces.mjs";

// 적설은 천천히 바뀌므로 전국을 3시간에 한 번만 묻습니다.
// Open-Meteo 무료 한도(하루 1만 곳)를 아끼려고 모든 방문자가 같은 답을 나눠 씁니다.
const fresh = 3 * 3600000,
  old = 12 * 3600000,
  retry = 5 * 60000;

export function snowCoverReader(places = SNOW_PLACES) {
  let saved = null,
    tried = -Infinity,
    working = null;
  async function read(request, now) {
    const depths = [];
    for (let i = 0; i < places.length; i += 100) {
      const part = places.slice(i, i + 100);
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.search = new URLSearchParams({
        latitude: part.map((p) => p[1]).join(),
        longitude: part.map((p) => p[2]).join(),
        current: "snow_depth",
      });
      const r = await request(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) throw Error("snow depth unavailable");
      const found = [await r.json()].flat();
      if (found.length !== part.length) throw Error("incomplete snow depth");
      for (const { current } of found) {
        const m = current?.snow_depth;
        // 미터로 오는 값을 cm로 바꿉니다. 값이 없는 곳은 0이 아니라 모름(null)입니다.
        depths.push(Number.isFinite(m) ? Math.round(m * 100) : null);
      }
    }
    if (depths.every((cm) => cm === null)) throw Error("no snow depth");
    saved = { at: now, depths };
  }
  // 자료가 없으면 null. 조회에 실패하면 12시간까지는 지난 값을 씁니다.
  return async function snowCover({ request = fetch, now = Date.now() } = {}) {
    if (!(saved && now - saved.at < fresh) && now - tried >= retry) {
      tried = now;
      working = read(request, now)
        .catch((e) => console.error("적설 조회 실패:", e.message))
        .finally(() => (working = null));
    }
    if (working) await working;
    return saved && now - saved.at < old ? saved : null;
  };
}
export const snowCover = snowCoverReader();
