// 바닷물 높이를 읽고, 모래성에 물이 닿을 시간을 계산합니다.
import dns from "node:dns";
import https from "node:https";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // 구버전 런타임에서는 무시합니다.
}

const min = 60000,
  hour = 60 * min,
  day = 24 * hour;
const STEP = 10 * min;

let lastMarineError = null;
export const getTideDiagnostics = () => ({ lastMarineError });

// Linux VM 등에서 IPv6(AAAA) 라우팅이 막혀 undici fetch가 실패할 때 IPv4로 직접 요청합니다.
function httpsRequestV4(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        family: 4,
        timeout: timeoutMs,
        headers: {
          Accept: "application/json",
          "User-Agent": "Snowlog/1.0",
        },
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          const status = res.statusCode || 500;
          resolve({
            ok: status >= 200 && status < 300,
            status,
            json: async () => JSON.parse(text),
            text: async () => text,
          });
        });
      },
    );
    req.on("timeout", () => {
      req.destroy(new Error("ipv4 timeout"));
    });
    req.on("error", reject);
  });
}

async function fetchResilient(url, request, timeoutMs = 8000) {
  if (request !== fetch) {
    return request(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  }
  try {
    const r = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { Accept: "application/json" },
    });
    if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) {
      return r;
    }
    // 429 / 5xx는 짧게 대기 후 IPv4로 1회 재시도
    await new Promise((ok) => setTimeout(ok, 350));
    return await httpsRequestV4(url, timeoutMs);
  } catch (e) {
    const causeCode = e?.cause?.code || e?.code || "";
    try {
      return await httpsRequestV4(url, timeoutMs);
    } catch (e2) {
      const code2 = e2?.code || "";
      throw new Error(
        `${e.message}${causeCode ? ` (${causeCode})` : ""} / v4: ${e2.message}${code2 ? ` (${code2})` : ""}`,
      );
    }
  }
}

// countdown 다건 조회 시 marine-api 동시 폭주로 429가 나지 않도록 최대 2개씩 순차 처리합니다.
let activeMarine = 0;
const marineWaiters = [];
async function withMarineSlot(fn) {
  if (activeMarine >= 2) {
    await new Promise((resolve) => marineWaiters.push(resolve));
  }
  activeMarine++;
  try {
    return await fn();
  } finally {
    activeMarine--;
    const next = marineWaiters.shift();
    if (next) next();
  }
}

// 국립해양조사원 조석 예보지점: 코드, 위도, 경도
const STATIONS = [
  ["DT_0001", 37.452, 126.592],
  ["DT_0002", 36.967, 126.823],
  ["DT_0003", 35.426, 126.42],
  ["DT_0004", 33.527, 126.543],
  ["DT_0005", 35.096, 129.035],
  ["DT_0006", 37.55, 129.116],
  ["DT_0007", 34.78, 126.375],
  ["DT_0008", 37.192, 126.647],
  ["DT_0009", 36.047, 129.384],
  ["DT_0010", 33.24, 126.562],
  ["DT_0011", 36.678, 129.453],
  ["DT_0012", 38.207, 128.594],
  ["DT_0013", 37.491, 130.914],
  ["DT_0014", 34.828, 128.435],
  ["DT_0016", 34.747, 127.766],
  ["DT_0017", 37.008, 126.353],
  ["DT_0018", 35.976, 126.563],
  ["DT_0020", 35.502, 129.387],
  ["DT_0021", 33.962, 126.3],
  ["DT_0022", 33.475, 126.927],
  ["DT_0023", 33.214, 126.251],
  ["DT_0025", 36.406, 126.486],
  ["DT_0026", 34.481, 127.343],
  ["DT_0027", 34.316, 126.76],
  ["DT_0028", 34.378, 126.309],
  ["DT_0029", 34.801, 128.699],
  ["DT_0031", 34.028, 127.309],
  ["DT_0035", 34.684, 125.436],
  ["DT_0050", 36.913, 126.239],
  ["DT_0061", 34.924, 128.07],
  ["DT_0067", 36.675, 126.13],
];
function km(a, b, c, d) {
  const x = (d - b) * 111.3 * Math.cos(((a + c) * Math.PI) / 360),
    y = (c - a) * 110.9;
  return Math.hypot(x, y);
}
export function nearestStation(lat, lng) {
  const [best] = STATIONS.map(([code, la, ln]) => ({
    code,
    lat: la,
    lng: ln,
    km: km(lat, lng, la, ln),
  })).sort((a, b) => a.km - b.km);
  return best.km <= 50 ? best : null;
}

// 매시 높이를 지나는 부드러운 곡선 (Catmull-Rom)
export function fromHourly(points) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const b = points[i],
      c = points[i + 1],
      a = points[i - 1] ?? b,
      d = points[i + 2] ?? c,
      n = Math.round((c.t - b.t) / STEP);
    for (let k = 0; k < n; k++) {
      const x = k / n;
      out.push({
        t: b.t + k * STEP,
        h:
          b.h +
          0.5 *
            x *
            (c.h -
              a.h +
              x *
                (2 * a.h -
                  5 * b.h +
                  4 * c.h -
                  d.h +
                  x * (3 * (b.h - c.h) + d.h - a.h))),
      });
    }
  }
  if (points.length) out.push(points.at(-1));
  return out;
}
// 만조와 간조 사이를 코사인 곡선으로 잇습니다.
export function fromTurns(turns) {
  const out = [];
  for (let i = 0; i < turns.length - 1; i++) {
    const a = turns[i],
      b = turns[i + 1];
    for (let t = a.t; t < b.t; t += STEP)
      out.push({
        t,
        h:
          a.h +
          ((b.h - a.h) * (1 - Math.cos((Math.PI * (t - a.t)) / (b.t - a.t)))) /
            2,
      });
  }
  if (turns.length) out.push(turns.at(-1));
  return out;
}
// 곡선에서 만조와 간조를 찾습니다. 5cm보다 작은 출렁임은 세지 않습니다.
export function turning(series, least = 0.05) {
  const out = [];
  let top = series[0],
    low = series[0],
    going = 0;
  for (const p of series) {
    if (p.h > top.h) top = p;
    if (p.h < low.h) low = p;
    if (going >= 0 && top.h - p.h > least) {
      if (going || top !== series[0]) out.push({ ...top, high: true });
      going = -1;
      low = p;
    } else if (going <= 0 && p.h - low.h > least) {
      if (going || low !== series[0]) out.push({ ...low, high: false });
      going = 1;
      top = p;
    }
  }
  return out;
}
function at(series, t) {
  const first = series[0],
    last = series.at(-1);
  if (t <= first.t) return first.h;
  if (t >= last.t) return last.h;
  let i = 0,
    j = series.length - 1;
  while (j - i > 1) {
    const m = (i + j) >> 1;
    if (series[m].t <= t) i = m;
    else j = m;
  }
  const a = series[i],
    b = series[j];
  return a.h + ((b.h - a.h) * (t - a.t)) / (b.t - a.t);
}
// from과 to 사이에서 물이 높이 h까지 차오르는 첫 시각
function reach(series, h, from, to) {
  let prev = { t: from, h: at(series, from) };
  if (prev.h >= h) return from;
  for (const p of series) {
    if (p.t <= from) continue;
    const q = p.t > to ? { t: to, h: at(series, to) } : p;
    if (q.h >= h)
      return prev.t + ((q.t - prev.t) * (h - prev.h)) / (q.h - prev.h);
    if (p.t >= to) break;
    prev = q;
  }
  return to;
}

const seoul = (t) => new Date(t + 9 * hour).toISOString().slice(0, 10);
const cache = new Map();
async function remember(key, life, work, now) {
  const old = cache.get(key);
  if (old && now - old.at < old.life) return old.value;
  if (cache.size > 800) cache.clear();
  const entry = { at: now, life, value: work() };
  cache.set(key, entry);
  try {
    return await entry.value;
  } catch (e) {
    // 실패하면 15초 뒤에 다시 묻습니다.
    entry.life = 15000;
    throw e;
  }
}
async function marine(lat, lng, from, now, request) {
  const grid = [lat.toFixed(2), lng.toFixed(2)];
  const start = seoul(Math.min(from, now));
  return remember(
    "sea:" + grid + start,
    hour,
    async () => {
      const run = async () => {
        const url = new URL("https://marine-api.open-meteo.com/v1/marine");
        url.search = new URLSearchParams({
          latitude: grid[0],
          longitude: grid[1],
          hourly: "sea_level_height_msl,wave_height",
          timeformat: "unixtime",
          timezone: "Asia/Seoul",
          start_date: start,
          end_date: seoul(now + 5 * day),
        });
        const r = await fetchResilient(url, request, 8000);
        if (!r.ok) throw Error("marine " + r.status);
        const { hourly: h, latitude, longitude } = await r.json();
        const points = h.time
          .map((s, i) => ({ t: s * 1000, h: h.sea_level_height_msl[i] }))
          .filter((p) => Number.isFinite(p.h));
        if (points.length < 24) return { sea: false };
        lastMarineError = null;
        return {
          sea: true,
          source: "open-meteo",
          series: fromHourly(points),
          waves: h.time
            .map((s, i) => ({ t: s * 1000, h: h.wave_height[i] }))
            .filter((p) => Number.isFinite(p.h)),
          km: Math.round(km(+grid[0], +grid[1], latitude, longitude)),
          stamp: now,
        };
      };
      return request === fetch ? withMarineSlot(run) : run();
    },
    now,
  );
}
async function station(spot, from, now, key, request) {
  const days = [];
  for (let t = from; seoul(t) <= seoul(now + 3 * day); t += day)
    days.push(seoul(t).replaceAll("-", ""));
  const lists = await Promise.all(
    days.map((date) =>
      remember(
        "khoa:" + spot.code + date,
        12 * hour,
        async () => {
          const url = new URL(
            "https://apis.data.go.kr/1192136/tideFcstHghLw/GetTideFcstHghLwApiService",
          );
          url.search = new URLSearchParams({
            serviceKey: key,
            type: "json",
            obsCode: spot.code,
            reqDate: date,
            numOfRows: 10,
          });
          const r = await fetchResilient(url, request, 8000);
          if (!r.ok) throw Error("khoa " + r.status);
          const data = await r.json(),
            body = (data.response ?? data).body;
          const items = [body?.items?.item ?? []].flat();
          if (!items.length) throw Error("khoa empty");
          return items.map((v) => ({
            name: v.obsvtrNm,
            lat: +v.lat,
            lng: +v.lot,
            t: Date.parse(
              String(v.predcDt).slice(0, 16).replace(" ", "T") + ":00+09:00",
            ),
            h: v.predcTdlvVl / 100,
          }));
        },
        now,
      ),
    ),
  );
  const turns = lists.flat().sort((a, b) => a.t - b.t);
  // 코드가 가리키는 곳이 예상과 다르면 엉뚱한 바다의 물때를 쓰지 않습니다.
  if (
    turns.some(
      (v) =>
        !Number.isFinite(v.t + v.h) ||
        km(v.lat, v.lng, spot.lat, spot.lng) > 20,
    )
  )
    throw Error("khoa station mismatch");
  return {
    sea: true,
    source: "khoa",
    place: turns[0].name,
    km: Math.round(spot.km),
    series: fromTurns(turns),
    stamp: now,
  };
}
// 국립해양조사원 키가 있으면 그 예보를, 없으면 Open-Meteo 바다 모델을 씁니다.
// 바다에서 먼 곳이면 sea가 false이고, 둘 다 읽지 못하면 null입니다.
export async function readTide(
  lat,
  lng,
  taken,
  { key = process.env.KHOA_API_KEY, request = fetch, now = Date.now() } = {},
) {
  if (now - taken > 30 * day) return { sea: true, old: true };
  const from = taken - 15 * hour;
  const sea = await marine(lat, lng, from, now, request).catch((e) => {
    lastMarineError = String(e?.message || e).slice(0, 160);
    console.error("바다 자료 조회 실패:", lastMarineError);
    return null;
  });
  const spot = key && sea?.sea !== false && nearestStation(lat, lng);
  if (!spot) return sea;
  try {
    return {
      waves: sea?.waves,
      ...(await station(spot, from, now, key, request)),
    };
  } catch (e) {
    console.error("물때 예보 조회 실패:", e.message);
    return sea;
  }
}

// 찍은 때의 물 움직임과 옆 모래의 젖은 정도로 모래성 자리의 높이를 어림하고,
// 물이 그 높이로 돌아오는 시간을 범위로 냅니다.
// 젖음은 방금~30분, 축축함은 30~90분 차이로 봅니다. 마름은 그보다 먼 자리입니다.
const WET = [
  [0, 30],
  [30, 90],
];
export function predictSand(p, tide, now = Date.now()) {
  if (p.status === "사라짐") return { state: "gone" };
  if (!tide) return { state: "offline" };
  if (!tide.sea) return { state: "nosea" };
  const taken = +p.taken,
    wet = [0, 1, 2].includes(p.shore?.wet) ? p.shore.wet : 2,
    { series } = tide;
  if (tide.old || !series?.length || taken < series[0].t)
    return { state: "old" };
  const turns = turning(series);
  const next = turns.find((v) => v.t > taken),
    before = turns.findLast((v) => v.t <= taken);
  const base = {
    wet,
    now,
    taken,
    source: tide.source,
    place: tide.place,
    km: tide.km,
    stamp: tide.stamp,
    until: series.at(-1).t,
  };
  const highs = turns.filter((v) => v.high);
  base.high = highs.find((v) => v.t > now)?.t ?? null;
  if (!next) return { ...base, state: "beyond", a: null, b: null, gone: null };
  const falling = !next.high;
  // 물이 모래성 곁에 있던(또는 올) 시각. 만조를 넘어가지는 않습니다.
  const level = (m) =>
    at(
      series,
      falling
        ? Math.max(taken - m * min, before?.t ?? series[0].t)
        : Math.min(taken + m * min, next.t),
    );
  let lo,
    hi = null,
    margin = 0;
  if (wet < 2) {
    [lo, hi] = WET[wet].map(level);
  } else {
    lo = level(falling ? 180 : 90);
    // 만조 무렵에도 말라 있었다면 그보다 높은 물만 닿습니다.
    if (
      falling
        ? taken - 180 * min <= (before?.t ?? 0)
        : taken + 90 * min >= next.t
    )
      margin = 0.05;
  }
  let start = taken;
  const seen = Math.min(+p.observed || 0, now);
  if (p.status === "생존 중" && seen > taken) {
    // 나중에 버티고 있는 걸 봤다면 그때까지의 물은 닿지 않은 것입니다.
    const most = Math.max(
      at(series, seen),
      ...series.filter((v) => v.t >= taken && v.t <= seen).map((v) => v.h),
    );
    if (most >= lo) {
      lo = most;
      margin = 0.05;
      if (hi != null && hi <= lo + margin) hi = null;
      start = seen;
    }
  }
  const near = 0.02;
  let missed = null,
    hit = null;
  for (const high of highs) {
    if (high.t <= start) continue;
    if (high.h < lo + margin - near) {
      missed ??= high.t;
      continue;
    }
    const low = turns.findLast((v) => !v.high && v.t < high.t);
    const from = Math.max(start, low?.t ?? start);
    const sure = hi != null && hi <= high.h + near;
    let a = reach(series, lo + margin, from, high.t),
      b = sure ? reach(series, hi, from, high.t) : high.t;
    b = Math.max(b, Math.min(a + 20 * min, high.t));
    a = Math.max(start, Math.min(a, b - 20 * min));
    hit = { a, b, kind: sure ? "hit" : "maybe", peak: high.t };
    break;
  }
  const around = series.filter((v) => Math.abs(v.t - taken) <= 13 * hour);
  base.range =
    Math.max(...around.map((v) => v.h)) - Math.min(...around.map((v) => v.h));
  base.falling = falling;
  base.missed = missed;
  const end = hit ? hit.peak + 2 * hour : Math.min(base.until, now + day);
  const left = Math.min(before?.t ?? taken, taken) - 30 * min;
  const shown = series.filter((v) => v.t >= left && v.t <= end);
  const skip = Math.ceil(shown.length / 160);
  base.curve = shown.filter((_, i) => i % skip === 0).map((v) => [v.t, v.h]);
  base.turns = turns
    .filter((v) => v.t >= left && v.t <= end)
    .map((v) => [v.t, v.high]);
  const wave = tide.waves?.findLast((v) => v.t <= (hit?.a ?? now));
  base.wave = wave?.h ?? null;
  if (!hit) return { ...base, state: "beyond", a: null, b: null, gone: null };
  return {
    ...base,
    a: Math.round(hit.a),
    b: Math.round(hit.b),
    gone: Math.round(hit.b),
    kind: hit.kind,
    state: now > hit.b ? "past" : now >= hit.a ? "now" : "expected",
  };
}
// 앞으로 비가 처음 제대로 오는 때. 모래성은 비에도 무너집니다.
export function rainAhead(weather, now = Date.now()) {
  const wet = weather?.hours?.find((w) => w.end > now && w.rain >= 0.5);
  return wet ? { t: wet.end - hour, mm: wet.rain } : null;
}
