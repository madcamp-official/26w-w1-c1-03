import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SNOW_PLACES } from "../src/lib/snowPlaces.mjs";
import { snowCoverReader } from "../src/lib/snowcover.mjs";
import { snowLevel, snowyRegions } from "../src/ui/snowcover.mjs";

const regions = JSON.parse(
  readFileSync(new URL("../public/snow-regions.json", import.meta.url)),
);
test("지도 경계와 적설 지점의 순서가 같음", () => {
  assert.equal(regions.features.length, SNOW_PLACES.length);
  regions.features.forEach((f, i) => {
    assert.equal(f.properties.id, i);
    assert.equal(f.properties.name, SNOW_PLACES[i][0]);
  });
});
test("1cm부터 칠하고, 모르는 곳은 칠하지 않음", () => {
  assert.equal(snowLevel(0), null);
  assert.equal(snowLevel(null), null);
  assert.equal(snowLevel(4).from, 1);
  assert.equal(snowLevel(5).from, 5);
  assert.equal(snowLevel(80).from, 20);
  const depths = SNOW_PLACES.map(() => null);
  depths[3] = 12;
  depths[4] = 0;
  const { features } = snowyRegions(regions, depths);
  assert.equal(features.length, 1);
  assert.equal(features[0].properties.text, SNOW_PLACES[3][0] + " 12cm");
});
test("나눠 묻고 3시간 기억하며, 실패하면 12시간까지 지난 값을 씀", async () => {
  const places = Array.from({ length: 120 }, (_, i) => ["곳" + i, 37, 127]);
  const read = snowCoverReader(places),
    now = 1e12,
    hour = 3600000;
  let calls = 0;
  const ok = async (url) => {
    calls++;
    const n = url.searchParams.get("latitude").split(",").length;
    return {
      ok: true,
      json: async () =>
        Array.from({ length: n }, (_, i) => ({
          current: { snow_depth: i ? 0.07 : null },
        })),
    };
  };
  const fail = async () => {
    calls++;
    throw Error("offline");
  };
  const [a, b] = await Promise.all([
    read({ request: ok, now }),
    read({ request: ok, now }),
  ]);
  assert.equal(calls, 2);
  assert.equal(a, b);
  assert.deepEqual(a.depths.slice(0, 2), [null, 7]);
  assert.equal(a.depths.length, 120);
  await read({ request: ok, now: now + 2 * hour });
  assert.equal(calls, 2);
  const error = console.error;
  console.error = () => {};
  try {
    assert.equal((await read({ request: fail, now: now + 4 * hour })).at, now);
    assert.equal(calls, 3);
    await read({ request: fail, now: now + 4 * hour + 60000 });
    assert.equal(calls, 3);
    assert.equal(await read({ request: fail, now: now + 13 * hour }), null);
  } finally {
    console.error = error;
  }
});
