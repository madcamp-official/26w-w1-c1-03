import { test } from "node:test";
import assert from "node:assert/strict";
import { predict } from "../src/lib/melt.mjs";
const p = { size: 5, sun: 1, density: 1, observed: 0, status: "생존 중" };
const h = {
  time: [3600, 7200],
  temperature_2m: [20, 20],
  wind_speed_10m: [0, 0],
  relative_humidity_2m: [50, 50],
  shortwave_radiation: [0, 0],
  precipitation: [0, 0],
};
test("기상 정보 누락과 소멸 상태", () => {
  assert.equal(predict(p, null), "기상 정보 대기 중");
  assert.equal(predict({ ...p, status: "사라짐" }, null), "사라짐");
});
test("크기와 기온에 따라 추정치 변화", () => {
  assert.equal(predict(p, h, 0), "2시간 남음");
  assert.equal(predict({ ...p, size: 2 }, h, 0), "1시간 남음");
  assert.equal(
    predict(p, { ...h, temperature_2m: [-5, -3] }, 0),
    "예보 기간 이후",
  );
});
