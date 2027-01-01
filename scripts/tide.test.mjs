import assert from "node:assert/strict";
import test from "node:test";
import {
  fromHourly,
  fromTurns,
  nearestStation,
  predictSand,
  readTide,
  turning,
} from "../src/lib/tide.mjs";

const min = 60000;
const zero = Date.parse("2026-08-01T00:00:00+09:00");
const at = (hm, d = 0) => {
  const [h, m] = hm.split(":").map(Number);
  return zero + (d * 1440 + h * 60 + m) * min;
};
// 시안과 같은 물때: 밀물 7:10, 썰물 13:10, 밀물 19:20
const day = (last = 4) => ({
  sea: true,
  source: "khoa",
  stamp: zero,
  series: fromTurns([
    { t: at("1:00"), h: 0 },
    { t: at("7:10"), h: 4 },
    { t: at("13:10"), h: 0 },
    { t: at("19:20"), h: last },
    { t: at("1:30", 1), h: 0 },
    { t: at("7:40", 1), h: 4.5 },
    { t: at("13:40", 1), h: 0 },
  ]),
});
const sand = (time, wet, more, last) =>
  predictSand(
    { taken: at(time), status: "생존 중", shore: { wet }, ...more },
    day(last),
    at(time),
  );
const close = (t, hm, d, gap = 12) =>
  assert.ok(Math.abs(t - at(hm, d)) <= gap * min, new Date(t).toISOString());

test("물이 빠진 자리에는 같은 높이로 물이 돌아온다", () => {
  const r = sand("10:10", 1);
  assert.equal(r.kind, "hit");
  close(r.a, "16:46");
  close(r.b, "17:48");
  const now = sand("10:10", 0);
  assert.ok(now.a < r.a && now.b <= r.b);
});
test("차오를 때 젖은 모래면 곧 닿는다", () => {
  const r = sand("16:20", 0);
  close(r.a, "16:20");
  close(r.b, "16:50");
  close(sand("16:20", 1).b, "17:50");
});
test("마른 모래는 고비만 알려 주고, 만조에도 말랐으면 다음 큰 물을 본다", () => {
  const r = sand("16:20", 2);
  assert.equal(r.kind, "maybe");
  close(r.a, "17:50");
  close(r.b, "19:20");
  const safe = sand("18:30", 2);
  close(safe.missed, "19:20");
  close(safe.b, "7:40", 1);
  assert.equal(safe.kind, "maybe");
});
test("다음 밀물이 낮으면 이번에는 무사하다", () => {
  const r = sand("8:00", 1, {}, 2.5);
  close(r.missed, "19:20");
  assert.ok(r.a > at("1:30", 1));
});
test("물이 지난 뒤에도 버티면 더 높은 자리로 본다", () => {
  const seen = at("20:00");
  const r = predictSand(
    {
      taken: at("10:10"),
      observed: seen,
      status: "생존 중",
      shore: { wet: 1 },
    },
    day(),
    seen,
  );
  assert.ok(r.a > seen);
  assert.equal(r.kind, "maybe");
  const gone = predictSand(
    { taken: at("10:10"), status: "생존 중", shore: { wet: 1 } },
    day(),
    seen,
  );
  assert.equal(gone.state, "past");
});
test("자료가 없을 때 지어내지 않는다", () => {
  const p = { taken: at("10:10"), status: "생존 중", shore: { wet: 1 } };
  assert.equal(predictSand(p, null).state, "offline");
  assert.equal(predictSand(p, { sea: false }).state, "nosea");
  assert.equal(predictSand({ ...p, status: "사라짐" }, day()).state, "gone");
  assert.equal(predictSand({ ...p, taken: at("0:10") }, day()).state, "old");
});
test("매시 자료에서 만조와 간조를 찾는다", () => {
  const hourly = Array.from({ length: 49 }, (_, i) => ({
    t: zero + i * 60 * min,
    h: 2 * Math.cos((Math.PI * 2 * (i - 3.3)) / 12.42),
  }));
  const found = turning(fromHourly(hourly)).filter((v) => v.high);
  close(found[0].t, "3:18", 0, 15);
  assert.equal(found.length, 4);
});
function server({ lat = 36.913, fail } = {}) {
  const asked = [];
  const request = async (url) => {
    asked.push(url.hostname);
    if (url.hostname.startsWith("marine")) {
      const time = Array.from({ length: 96 }, (_, i) => zero / 1000 + i * 3600);
      return Response.json({
        latitude: 36.9,
        longitude: 126.2,
        hourly: {
          time,
          sea_level_height_msl: time.map((_, i) => Math.cos(i / 2)),
          wave_height: time.map(() => 0.4),
        },
      });
    }
    if (fail) return new Response("SERVICE KEY ERROR");
    const d = url.searchParams.get("reqDate");
    const date = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
    return Response.json({
      body: {
        items: {
          item: ["01:10", "07:10", "13:10", "19:20"].map((t, i) => ({
            obsvtrNm: "태안",
            lat,
            lot: 126.239,
            predcDt: date + " " + t,
            predcTdlvVl: i % 2 ? 600 : 80,
          })),
        },
      },
    });
  };
  return { request, asked };
}
test("키가 있으면 해양조사원 예보를, 실패하거나 지점이 다르면 바다 모델을 쓴다", async () => {
  const read = (s, now, key = "k") =>
    readTide(36.92, 126.23, at("10:00", 1), { ...s, now, key });
  const good = await read(server(), at("10:00", 1));
  assert.equal(good.source, "khoa");
  assert.equal(good.place, "태안");
  assert.equal(good.waves.length, 96);
  // 저장해 둔 답이 섞이지 않도록 하루 넘게 지난 때로 묻습니다.
  const bad = await read(server({ fail: true }), at("12:00", 3));
  assert.equal(bad.source, "open-meteo");
  const other = await read(server({ lat: 33 }), at("12:00", 5));
  assert.equal(other.source, "open-meteo");
  const none = server();
  assert.equal((await read(none, at("12:00", 7), "")).source, "open-meteo");
  assert.deepEqual([...new Set(none.asked)], ["marine-api.open-meteo.com"]);
});
test("가까운 예보지점만 쓴다", () => {
  assert.equal(nearestStation(35.158, 129.16).code, "DT_0005");
  assert.equal(nearestStation(36.35, 127.38), null);
});
