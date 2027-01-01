import assert from "node:assert/strict";
import test from "node:test";
import { COOL_SPOTS } from "../src/ui/coolSpots.mjs";
import { WARM_SPOTS, visibleSpots } from "../src/ui/warmSpots.mjs";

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
