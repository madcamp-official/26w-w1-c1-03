import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { SNOW_CELLS, GRID } from "../src/lib/snowGrid.mjs";
import { readCell, snowCoverReader } from "../src/lib/snowcover.mjs";
import { groupSpots, phrase, pickSpots, shiver } from "../src/ui/snowCrew.mjs";
import { SWIMMERS } from "../src/ui/snowSea.mjs";
import { iconOf, LOCALS } from "../src/ui/snowLocals.mjs";
import { normalize } from "../src/lib/snowmoji.mjs";
import {
  boxOf,
  growth,
  regionAt,
  scaling,
  snowField,
  snowScene,
} from "../src/ui/snowcover.mjs";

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
  const regions = [{ properties: { name: "가동", lat, lng } }],
    nothing = SNOW_CELLS.map(() => 4);
  const cover = { regions, now: mm, days: [{ day: "내일", snow: nothing }] };
  assert.equal(snowScene(cover, null).empty, false);
  assert.equal(snowScene(cover, "내일").empty, true);
});
test("눈 예보는 한국 날짜로 더하고, 오늘은 남은 시간만 셈", () => {
  const time = Array.from(
    { length: 144 },
    (_, i) => Date.UTC(2027, 0, 2, i) / 1000,
  );
  const { snow, cold } = readCell(
    {
      current: { snow_depth: 0.07, temperature_2m: -3.24 },
      hourly: {
        time,
        snowfall: time.map(() => 0.1),
        temperature_2m: time.map((_, i) => -i / 10),
      },
    },
    night,
  );
  assert.deepEqual(snow, [70, 3, 24, 24, 24, 24]);
  assert.deepEqual(cold, [-32, -15, -39, -63, -87, -111]);
  const unknown = Array(6).fill(null);
  assert.deepEqual(readCell({}, night), { snow: unknown, cold: unknown });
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
        Array.from({ length: n }, () => ({
          current: { snow_depth: 0.05, temperature_2m: -7 },
        })),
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
  assert(full.cold.every((v) => v === -70));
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
    const { icons, looks, amount, came, coming } = LOCALS[group];
    assert(icons.length && icons.every(iconOf) && amount.length === 4, group);
    assert(came && coming, group);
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
  const say = (group, cm, later) => phrase({ group, cm }, later).join(" ");
  assert.deepEqual(
    [3, 0, -6, -12, -20, null].map((air) => shiver(air)),
    [0, 1, 2, 3, 4, 0],
  );
  assert.equal(say("제주", 12, false), "하영 왓수다");
  assert.deepEqual(
    [1, 4.6, 9.6, 19.6].map((cm) => say("전북", cm, true)),
    ["조깨 온대요", "솔찬히 온대요", "많이 온대요", "겁나게 온대요"],
  );
});
test("헤엄치는 해달, 물개, 눈사람은 모두 바다 위에 있음", () => {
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

test("누른 자리의 시·군과 동을 찾고, 바다에서는 찾지 않음", () => {
  const regions = read("snow-regions.json").features;
  const name = (lng, lat) => regionAt(regions, lng, lat)?.properties.name;
  assert.equal(name(126.978, 37.5665), "서울");
  assert.equal(name(128.9, 37.75), "강릉");
  assert.equal(name(130.5, 36.5), undefined);
  const dongs = read("snow-dongs/0.json").features;
  const dong = regionAt(dongs, 126.97, 37.574);
  assert.equal(dong.properties.name, "사직동");
  const [w, s, e, n] = boxOf(dong);
  assert(w < 126.97 && e > 126.97 && s < 37.574 && n > 37.574);
});

test("눈사람 크기는 확대하는 동안 이어서 커짐", () => {
  for (const narrow of [true, false]) {
    assert.equal(growth(5, narrow), 0);
    assert.equal(growth(7.3, narrow), 1);
    assert.equal(growth(12, narrow), 1);
    for (let z = 4.5; z < 8; z += 0.05) {
      const step = growth(z + 0.05, narrow) - growth(z, narrow);
      assert(step >= 0 && step < 0.06, `${z}`);
    }
    // 전국보다 더 줄이면 땅과 같은 비율로 작아집니다.
    assert(
      Math.abs(scaling(4, narrow) / scaling(4.5, narrow) - 2 ** -0.5) < 0.01,
    );
    for (let z = 1.5; z < 15; z += 0.05) {
      const step = scaling(z + 0.05, narrow) / scaling(z, narrow);
      assert(step >= 1 && step < 1.04, `${z}`);
    }
  }
});
