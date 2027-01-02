import assert from "node:assert/strict";
import test from "node:test";
import { COOL_SPOTS } from "../src/ui/coolSpots.mjs";
import { WARM_SPOTS, visibleSpots } from "../src/ui/warmSpots.mjs";
import {
  WINTER_FESTIVALS,
  SUMMER_FESTIVALS,
  activeFestivals,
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
test("이번 분기 기준으로 아직 끝나지 않은 계절 축제만 지도에 보인다", () => {
  const korea = [33, 39, 125, 130];
  assert.equal(
    new Set([...WINTER_FESTIVALS, ...SUMMER_FESTIVALS].map((f) => f.id)).size,
    WINTER_FESTIVALS.length + SUMMER_FESTIVALS.length,
  );

  // 1분기 초(2027-01-02): 진행 중인 국내·해외 겨울 축제 + 1분기 예정 겨울 축제만 표시
  const jan2 = Date.parse("2027-01-02T12:00:00+09:00");
  const wJanAll = activeFestivals(WINTER_FESTIVALS, jan2);
  assert.ok(wJanAll.some((f) => f.id === "winter-cheongyang" && f.status === "ongoing"));
  assert.ok(wJanAll.some((f) => f.id === "winter-global-harbin" && f.status === "ongoing"));
  assert.ok(wJanAll.some((f) => f.id === "winter-global-sapporo" && f.status === "upcoming"));
  const wJanKr = visibleFestivals(korea, WINTER_FESTIVALS, jan2);
  assert.ok(wJanKr.some((f) => f.id === "winter-taebaek" && f.status === "upcoming"));
  assert.ok(!wJanKr.some((f) => f.id === "winter-global-quebec"));

  // 1분기 중반(2027-02-12): 1월·2월 초에 이미 끝난 국내·해외 축제는 자동 제외
  const feb12 = Date.parse("2027-02-12T12:00:00+09:00");
  const wFeb = activeFestivals(WINTER_FESTIVALS, feb12);
  assert.ok(!wFeb.some((f) => f.id === "winter-hwacheon"));
  assert.ok(!wFeb.some((f) => f.id === "winter-taebaek"));
  assert.ok(!wFeb.some((f) => f.id === "winter-seoul-lantern"));
  assert.ok(!wFeb.some((f) => f.id === "winter-global-sapporo"));
  assert.ok(wFeb.some((f) => f.id === "winter-cheongyang" && f.status === "ongoing"));
  assert.ok(wFeb.some((f) => f.id === "winter-global-harbin" && f.status === "ongoing"));
  assert.ok(wFeb.some((f) => f.id === "winter-global-venice" && f.status === "ongoing"));

  // 1분기 말(2027-03-15): 겨울 축제가 모두 종료되어 빈 목록 반환
  const mar15 = Date.parse("2027-03-15T12:00:00+09:00");
  assert.deepEqual(activeFestivals(WINTER_FESTIVALS, mar15), []);

  // 2분기(2027-05-17): 2분기 국내·해외 여름 축제만 표시, 3분기(7~8월) 여름 축제는 제외
  const may17 = Date.parse("2027-05-17T12:00:00+09:00");
  const sMay = activeFestivals(SUMMER_FESTIVALS, may17);
  assert.ok(sMay.some((f) => f.id === "summer-haeundae-sand" && f.status === "ongoing"));
  assert.ok(sMay.some((f) => f.id === "summer-global-fiesa" && f.status === "ongoing"));
  assert.ok(sMay.some((f) => f.id === "summer-pohang-fireworks" && f.status === "upcoming"));
  assert.ok(!sMay.some((f) => f.id === "summer-boryeong-mud"));

  // 3분기 중반(2027-08-10): 2분기 및 7월 종료 축제 제외, 남은 3분기 국내·해외 축제만 표시
  const aug10 = Date.parse("2027-08-10T12:00:00+09:00");
  const sAug = activeFestivals(SUMMER_FESTIVALS, aug10);
  assert.ok(!sAug.some((f) => f.id === "summer-haeundae-sand"));
  assert.ok(!sAug.some((f) => f.id === "summer-daegu-chimaek"));
  assert.ok(!sAug.some((f) => f.id === "summer-boryeong-mud"));
  assert.ok(!sAug.some((f) => f.id === "summer-global-sumida"));
  assert.ok(sAug.some((f) => f.id === "summer-busan-sea" && f.status === "ongoing"));
  assert.ok(sAug.some((f) => f.id === "summer-global-edinburgh" && f.status === "ongoing"));
  assert.ok(sAug.some((f) => f.id === "summer-global-sandiego" && f.status === "upcoming"));
});
