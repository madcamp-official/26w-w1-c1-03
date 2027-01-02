import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { SNOW_CELLS, GRID } from "../src/lib/snowGrid.mjs";
import { readCell, snowCoverReader } from "../src/lib/snowcover.mjs";
import { groupSpots, pickSpots, speech } from "../src/ui/snowCrew.mjs";
import { SWIMMERS } from "../src/ui/snowSea.mjs";
import { HELP, iconOf, LOCALS } from "../src/ui/snowLocals.mjs";
import { normalize } from "../src/lib/snowmoji.mjs";
import { snowColor, snowField, snowyAreas } from "../src/ui/snowcover.mjs";

const read = (path) =>
  JSON.parse(readFileSync(new URL("../public/" + path, import.meta.url)));
const hour = 3600000;
// 2027-01-02 21:00 한국 시간
const night = Date.UTC(2027, 0, 2, 12);

test("모든 시·군에 동 경계 파일이 있고, 어느 동에서나 값을 읽을 수 있음", () => {
  const { features } = read("snow-regions.json");
  const field = snowField(SNOW_CELLS.map(() => 70));
  features.forEach((f, i) => {
    assert.equal(f.properties.id, i);
    assert(
      existsSync(new URL(`../public/snow-dongs/${i}.json`, import.meta.url)),
    );
    for (const d of read(`snow-dongs/${i}.json`).features) {
      const { name, lat, lng } = d.properties;
      assert(Math.abs(field(lat, lng) - 7) < 0.001, name);
    }
  });
});
test("격자 사이는 부드럽게 이어지고, 1cm 미만과 모르는 곳은 빠짐", () => {
  const [a, b] = [
    [20, 30],
    [21, 30],
  ].map(([x, y]) => SNOW_CELLS.findIndex((c) => c[0] === x && c[1] === y));
  const mm = SNOW_CELLS.map(() => 0);
  mm[a] = 100;
  mm[b] = 200;
  const field = snowField(mm),
    lat = GRID.south + 30 * GRID.dy,
    lng = GRID.west + 20 * GRID.dx;
  assert(Math.abs(field(lat, lng) - 10) < 0.01);
  assert(Math.abs(field(lat, lng + GRID.dx / 2) - 15) < 0.01);
  assert.equal(snowField(SNOW_CELLS.map(() => null))(lat, lng), null);
  const spot = (name, lat, lng) => ({ properties: { name, lat, lng } });
  const { fills, labels } = snowyAreas(
    [spot("가동", lat, lng), spot("나동", 33.4, 126.5)],
    field,
    true,
  );
  assert.equal(fills.features.length, 1);
  assert.equal(labels.features[0].properties.text, "가동 +10cm");
  assert.notDeepEqual(snowColor(1), snowColor(3));
  for (const cm of [0, 1, 7, 20, 90])
    assert(snowColor(cm).every(Number.isInteger));
});
test("눈 예보는 한국 날짜로 더하고, 오늘은 남은 시간만 셈", () => {
  const time = Array.from(
    { length: 144 },
    (_, i) => Date.UTC(2027, 0, 2, i) / 1000,
  );
  const [depth, ...days] = readCell(
    {
      current: { snow_depth: 0.07 },
      hourly: { time, snowfall: time.map(() => 0.1) },
    },
    night,
  );
  assert.equal(depth, 70);
  assert.deepEqual(days, [3, 24, 24, 24, 24]);
  assert.deepEqual(readCell({}, night), [null, null, null, null, null, null]);
});
test("반씩 나눠 묻고 6시간 기억하며, 실패하면 하루까지 지난 값을 씀", async () => {
  const cells = Array.from({ length: 220 }, (_, i) => [i, 0, 37, 127]);
  const snowCover = snowCoverReader({ cells, pause: 5 });
  let calls = 0;
  const ok = async (url) => {
    calls++;
    const n = url.searchParams.get("latitude").split(",").length;
    return {
      ok: true,
      json: async () =>
        Array.from({ length: n }, () => ({ current: { snow_depth: 0.05 } })),
    };
  };
  const fail = async () => {
    calls++;
    throw Error("offline");
  };
  const wait = () => new Promise((done) => setTimeout(done, 40));
  const [a, b] = await Promise.all([
    snowCover({ request: ok, now: night }),
    snowCover({ request: ok, now: night }),
  ]);
  assert.equal(a, b);
  assert.equal(a.partial, true);
  assert.deepEqual(a.now.slice(0, 3), [50, null, 50]);
  await wait();
  assert.equal(calls, 4);
  const full = await snowCover({ request: ok, now: night + 5 * hour });
  assert.equal(full.partial, false);
  assert(full.now.every((v) => v === 50));
  assert.equal(full.days[1].day, "2027-01-03");
  assert.equal(calls, 4);
  const error = console.error;
  console.error = () => {};
  try {
    const later = { request: fail, now: night + 7 * hour };
    assert.equal(await snowCover(later), full);
    await wait();
    assert.equal(calls, 5);
    await snowCover({ request: fail, now: later.now + 60000 });
    assert.equal(calls, 5);
    assert.equal(
      await snowCover({ request: fail, now: night + 25 * hour }),
      null,
    );
  } finally {
    console.error = error;
  }
});
test("눈사람은 겹치지 않게 깊은 곳부터 서고, 모든 지역에 차림·소품·말이 있음", () => {
  const { features } = read("snow-regions.json");
  const groups = new Set(features.map((f) => f.properties.group));
  for (const group of groups) {
    const { icons, looks, say } = LOCALS[group];
    assert(icons.length && icons.every(iconOf) && say.length === 3, group);
    // 철자가 틀린 차림은 normalize가 기본값으로 되돌리므로 그대로인지 봅니다.
    for (const look of looks) {
      const same = normalize(look);
      for (const [key, value] of Object.entries(look))
        assert.equal(same[key], value, group + " " + key);
    }
  }
  const spots = groupSpots(features, () => 12);
  assert.deepEqual(new Set(spots.map((s) => s.name)), groups);
  const spot = (name, cm, x) => ({ name, group: "강원", cm, x });
  const chosen = pickSpots(
    [
      spot("얕음", 2, 10),
      spot("깊음", 9, 30),
      spot("멂", 1, 200),
      spot("없음", 0.2, 400),
    ],
    (s) => ({ x: s.x, y: 50 }),
    { width: 60, height: 60, view: { width: 500, height: 100 } },
  );
  assert.deepEqual(
    chosen.map((c) => c.name),
    ["깊음", "멂"],
  );
  assert.notEqual(chosen[0].look, chosen[1].look);
  const say = (cm) => speech({ name: "제주", group: "제주", cm }, false);
  assert.equal(say(12), "눈 하영 왓수다!");
  assert(!HELP.includes(say(19.4)) && HELP.includes(say(19.5)));
});
test("헤엄치는 범고래와 눈사람은 모두 바다 위에 있음", () => {
  const inside = ([x, y], ring) => {
    let hit = false;
    ring.forEach(([ax, ay], i) => {
      const [bx, by] = ring.at(i - 1);
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
        hit = !hit;
    });
    return hit;
  };
  const land = read("snow-regions.json").features.flatMap(({ geometry: g }) =>
    g.type === "Polygon" ? [g.coordinates[0]] : g.coordinates.map((p) => p[0]),
  );
  assert(land.some((ring) => inside([127.5, 36.8], ring)));
  for (const [lat, lng] of SWIMMERS)
    assert(!land.some((ring) => inside([lng, lat], ring)), `${lat},${lng}`);
});
