import test from "node:test";
import assert from "node:assert/strict";
import { skies, skyKind } from "../src/lib/sky.mjs";
import { cardSky, pinSky, skyName } from "../src/ui/backdrop.mjs";

const codes = {
  0: "clear",
  1: "clear",
  2: "cloud",
  3: "cloud",
  45: "fog",
  48: "fog",
  51: "rain",
  61: "rain",
  67: "rain",
  71: "snow",
  77: "snow",
  80: "rain",
  82: "rain",
  85: "snow",
  86: "snow",
  95: "storm",
  99: "storm",
};
test("날씨 코드마다 낮과 밤 배경이 있음", () => {
  for (const [code, kind] of Object.entries(codes)) {
    assert.equal(skyKind(+code, 1), kind, code);
    assert.equal(skyKind(+code, 0), kind + "-night", code);
    for (const sky of [kind, kind + "-night"]) {
      assert(skyName(sky), sky);
      for (const art of [
        cardSky(sky, 1).behind + (cardSky(sky, 1).front ?? ""),
        pinSky(sky).art,
      ])
        assert(art && !/NaN|undefined/.test(art), sky);
    }
  }
  assert.equal(cardSky(null), null);
  assert.equal(pinSky(undefined), null);
});
test("가까운 곳은 묶어서 묻고, 실패하면 아는 날씨나 null을 씀", async () => {
  const now = 1e12;
  const asked = [];
  let code = 61;
  const ok = async (url) => {
    asked.push(url.searchParams.get("latitude"));
    const n = asked.at(-1).split(",").length;
    const all = Array.from({ length: n }, () => ({
      current: { weather_code: code, is_day: 1 },
    }));
    return { ok: true, json: async () => (n === 1 ? all[0] : all) };
  };
  const fail = async () => {
    throw Error("offline");
  };
  const seoul = { lat: 37.51, lng: 127.02 },
    near = { lat: 37.49, lng: 126.98 },
    busan = { lat: 35.18, lng: 129.08 };
  assert.deepEqual(await skies([seoul, near, busan], { request: ok, now }), [
    "rain",
    "rain",
    "rain",
  ]);
  assert.deepEqual(asked, ["37.5,35.2"]);
  await skies([near], { request: ok, now: now + 60000 });
  assert.equal(asked.length, 1);
  code = 0;
  assert.deepEqual(
    await skies([seoul], { request: ok, now: now + 16 * 60000 }),
    ["clear"],
  );
  const error = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(
      await skies([busan, { lat: 33.5, lng: 126.5 }], {
        request: fail,
        now: now + 20 * 60000,
      }),
      ["rain", null],
    );
    assert.deepEqual(
      await skies([busan], { request: fail, now: now + 4 * 3600000 }),
      [null],
    );
  } finally {
    console.error = error;
  }
});
