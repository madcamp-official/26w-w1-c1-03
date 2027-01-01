import { test } from "node:test";
import assert from "node:assert/strict";
import { predict, forecastWeather } from "../src/lib/melt.mjs";
const hour = 3600000;
const p = {
  size: 50,
  sun: 1,
  density: 1,
  taken: 0,
  created: hour,
  observed: 0,
};
const w = {
  temp: 6,
  humidity: 60,
  dew: 2,
  wind: 2,
  gust: 5,
  cloud: 60,
  direct: 220,
  diffuse: 50,
  soil: 6,
  rain: 0,
  snow: 0,
  sunny: 1200,
  cover: 0,
};
const weather = (changes = {}) => ({
  hours: Array.from({ length: 200 }, (_, i) => ({
    ...w,
    ...changes,
    end: (i + 1) * hour,
  })),
});
const run = (a = {}, b = {}, now = 0) =>
  predict({ ...p, ...a }, weather(b), now);
test("온도와 일사, 강수, 눈의 크기와 환경", () => {
  const t = run().gone;
  assert.ok(t > 0);
  for (const opts of [
    { temp: 12 },
    { rain: 4 },
    { direct: 420 },
    { wind: 5 },
    { soil: 20 },
    { dew: 6 },
  ])
    assert.ok(run({}, opts).gone < t);
  for (const opts of [
    { size: 80 },
    { diameter: 55 },
    { sun: 0.3 },
    { density: 1.4 },
    { site: { exposure: "roof" } },
    { site: { base: "ice" } },
  ])
    assert.ok(run(opts).gone > t);
  for (const site of [
    { ground: "asphalt" },
    { surface: "dirty" },
    { base: "slush" },
  ])
    assert.ok(run({ site }).gone < t);
});
test("새 눈과 시간 경계", () => {
  const a = weather();
  Object.assign(a.hours[0], { temp: -2, direct: 0 });
  const first = predict(p, a, 0);
  a.hours[0].snow = 4;
  const second = predict(p, a, hour / 2);
  assert.ok(second.gone > first.gone);
  assert.equal(second.next.snow, 2);
  assert.equal(second.capture.end, hour);
  assert.equal(second.uploaded.end, 2 * hour);
  assert.equal(run({}, {}, 100 * hour).state, "past");
  assert.equal(run({ observed: 100 * hour }, {}, 100 * hour).state, "expected");
});
test("기상 정보 누락과 예보 범위", () => {
  assert.equal(predict(p, null).state, "offline");
  assert.equal(predict({ status: "사라짐" }, null).state, "gone");
  assert.equal(run({ observed: -hour }).state, "old");
  assert.equal(
    run({}, { temp: -10, dew: -10, direct: 0, diffuse: 0, soil: -5 }).state,
    "beyond",
  );
});
test("15분 후 재조회 실패 시 이전 기상 표시", async (t) => {
  const q = async () => [{ stamp: 0, hours: weather().hours }];
  const mock = t.mock.method(globalThis, "fetch", async () => ({ ok: false }));
  await forecastWeather(q, 36, 127, 0, 899999);
  assert.equal(mock.mock.calls.length, 0);
  assert.ok((await forecastWeather(q, 36, 127, 0, 900000)).stale);
  assert.equal(mock.mock.calls.length, 1);
});
test("예보 끝부분의 빈 시간만 제외", async (t) => {
  const names =
    "temperature_2m,relative_humidity_2m,dew_point_2m,wind_speed_10m,wind_gusts_10m,direct_radiation,diffuse_radiation,cloud_cover,soil_temperature_0cm,snow_depth,rain,showers,snowfall,sunshine_duration".split(
      ",",
    );
  const reply = (missing) => async () => ({
    ok: true,
    json: async () => ({
      hourly: {
        time: [1, 2, 3, 4].map((i) => i * 3600),
        ...Object.fromEntries(
          names.map((k) => [
            k,
            [0, 1, 2, 3].map((i) => (missing.includes(i) ? null : 1)),
          ]),
        ),
      },
    }),
  });
  const q = async () => [];
  const mock = t.mock.method(globalThis, "fetch", reply([2, 3]));
  assert.equal((await forecastWeather(q, 35, 128, 0, hour)).hours.length, 2);
  mock.mock.mockImplementation(reply([1]));
  assert.equal(await forecastWeather(q, 35, 128, 0, hour), null);
  mock.mock.mockImplementation(reply([0, 1, 2, 3]));
  assert.equal(await forecastWeather(q, 35, 128, 0, hour), null);
});
