import { mkdir, readFile, writeFile } from "node:fs/promises";
import { SNOW_CELLS } from "./snowGrid.mjs";

// 날씨 모델은 6시간마다 새로 나오므로 전국을 6시간에 한 번만 묻습니다.
// Open-Meteo 무료 한도는 1분 600곳, 하루 1만 곳입니다. 전국을 바둑판처럼 두 번에 나눠
// 1분 간격으로 묻고, 모든 방문자가 같은 답을 나눠 씁니다.
const hour = 3600000,
  fresh = 6 * hour,
  old = 24 * hour,
  retry = 10 * 60000,
  DAYS = 5;
const FILE = ".uploads/snow-cover.json";

export const koreanDay = (t) =>
  new Date(t + 9 * hour).toISOString().slice(0, 10);

// 지금 깊이와, 오늘(남은 시간)부터 닷새 동안 날마다 새로 올 눈. 모두 mm 정수이고 모르면 null입니다.
export function readCell(body, now) {
  const depth = body.current?.snow_depth,
    { time = [], snowfall = [] } = body.hourly ?? {};
  const days = Array.from({ length: DAYS }, (_, d) => {
    const day = koreanDay(now + d * 24 * hour);
    let cm = 0,
      hours = 0;
    time.forEach((s, i) => {
      // 시간별 강설은 그 시각까지 한 시간 동안 온 양입니다.
      const end = s * 1000;
      if (end <= now || koreanDay(end - 1) !== day) return;
      if (!Number.isFinite(snowfall[i])) return;
      cm += snowfall[i];
      hours++;
    });
    return hours ? Math.round(cm * 10) : null;
  });
  return [Number.isFinite(depth) ? Math.round(depth * 1000) : null, ...days];
}

export function snowCoverReader({
  cells = SNOW_CELLS,
  pause = 61000,
  file = null,
} = {}) {
  let saved = null,
    loading = null,
    tried = -Infinity,
    working = null;
  const usable = (now) => saved && now - saved.at < old;
  async function ask(indexes, values, request, now) {
    for (let i = 0; i < indexes.length; i += 100) {
      const part = indexes.slice(i, i + 100);
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.search = new URLSearchParams({
        latitude: part.map((n) => cells[n][2]).join(),
        longitude: part.map((n) => cells[n][3]).join(),
        models: "ecmwf_ifs",
        current: "snow_depth",
        hourly: "snowfall",
        forecast_days: DAYS + 1,
        timeformat: "unixtime",
      });
      const r = await request(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) throw Error("snow data unavailable " + r.status);
      const found = [await r.json()].flat();
      if (found.length !== part.length) throw Error("incomplete snow data");
      part.forEach((n, k) => (values[n] = readCell(found[k], now)));
    }
  }
  const pack = (values, now, partial) => ({
    at: now,
    partial,
    now: values.map((v) => v?.[0] ?? null),
    days: Array.from({ length: DAYS }, (_, d) => ({
      day: koreanDay(now + d * 24 * hour),
      snow: values.map((v) => v?.[d + 1] ?? null),
    })),
  });
  async function read(request, now, first) {
    const values = cells.map(() => null),
      half = (odd) =>
        cells.flatMap(([x, y], n) => ((x + y) % 2 === odd ? [n] : []));
    await ask(half(0), values, request, now);
    if (values.every((v) => v?.[0] == null)) throw Error("no snow data");
    // 처음에는 절반만으로 먼저 보여 주고, 지난 값이 있으면 다 받은 뒤에 바꿉니다.
    if (!usable(now)) saved = pack(values, now, true);
    first();
    await new Promise((done) => setTimeout(done, pause));
    await ask(half(1), values, request, now);
    saved = pack(values, now, false);
    if (file)
      await mkdir(".uploads", { recursive: true })
        .then(() => writeFile(file, JSON.stringify(saved)))
        .catch((e) => console.error("적설 저장 실패:", e.message));
  }
  // 자료가 없으면 null. 조회에 실패하면 하루까지는 지난 값을 씁니다.
  return async function snowCover({ request = fetch, now = Date.now() } = {}) {
    // 서버를 다시 켜도(배포할 때마다) 새로 묻지 않도록 파일에서 이어 씁니다.
    if (file)
      await (loading ??= readFile(file, "utf8")
        .then((text) => {
          const kept = JSON.parse(text);
          if (kept.now?.length === cells.length) saved = kept;
        })
        .catch(() => {})); // 처음이면 파일이 없습니다.
    const stale = !saved || saved.partial || now - saved.at >= fresh;
    if (stale && !working && now - tried >= retry) {
      tried = now;
      let first;
      const ready = new Promise((done) => (first = done));
      const all = read(request, now, first)
        .catch((e) => console.error("적설 조회 실패:", e.message))
        .finally(() => {
          working = null;
          first();
        });
      working = { ready, all };
    }
    if (working && !usable(now)) await working.ready;
    return usable(now) ? saved : null;
  };
}
export const snowCover = snowCoverReader({ file: FILE });
