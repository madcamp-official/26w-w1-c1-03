import assert from "node:assert/strict";
import test from "node:test";
import { COOL_SPOTS } from "../src/ui/coolSpots.mjs";
import { WARM_SPOTS, visibleSpots } from "../src/ui/warmSpots.mjs";
import {
  WINTER_FESTIVALS,
  SUMMER_FESTIVALS,
  visibleFestivals,
} from "../src/ui/festivals.mjs";

const haeundae = [35.15, 35.17, 129.15, 129.17];
test("여름 지도에는 해변 근처 가게만, 겨울 지도에는 겨울 가게만 보인다", () => {
  const summer = visibleSpots(haeundae, true, "", COOL_SPOTS);
  assert.ok(summer.some((s) => s.name === "설빙" && s.kind === "snack"));
  assert.ok(summer.some((s) => s.kind === "cafe"));
  assert.deepEqual(visibleSpots(haeundae, false, "", COOL_SPOTS), []);
  assert.ok(visibleSpots(haeundae, true).every((s) => WARM_SPOTS.includes(s)));
});
test("제휴하지 않은 실제 가게에는 혜택 문구가 없다", () => {
  assert.equal(new Set(COOL_SPOTS.map((s) => s.id)).size, COOL_SPOTS.length);
  for (const s of COOL_SPOTS) {
    assert.equal(s.perk, undefined);
    assert.ok(s.lat > 33 && s.lat < 39 && s.lng > 125 && s.lng < 130);
  }
});
test("겨울 지도에는 겨울 축제만, 여름 지도에는 여름 축제만 보인다", () => {
  const korea = [33, 39, 125, 130];
  assert.equal(
    new Set([...WINTER_FESTIVALS, ...SUMMER_FESTIVALS].map((f) => f.id)).size,
    WINTER_FESTIVALS.length + SUMMER_FESTIVALS.length,
  );
  const w = visibleFestivals(korea, WINTER_FESTIVALS);
  const s = visibleFestivals(korea, SUMMER_FESTIVALS);
  assert.ok(w.length >= 10 && w.every((f) => f.season === "winter"));
  assert.ok(s.length >= 10 && s.every((f) => f.season === "summer"));
  assert.ok(visibleFestivals(haeundae, WINTER_FESTIVALS).some((f) => f.name.includes("해운대 빛축제")));
  assert.ok(visibleFestivals(haeundae, SUMMER_FESTIVALS).some((f) => f.name.includes("해운대 모래축제")));
});
