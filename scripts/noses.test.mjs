import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { NOSES, NOSE_AT, noseOf, noseSvg } from "../src/lib/noses.mjs";

test("모르는 코는 조약돌로 봅니다", () => {
  assert.equal(noseOf(undefined), "pebble");
  assert.equal(noseOf("<b>"), "pebble");
  assert.equal(noseOf("cherry"), "cherry");
  assert.equal(noseSvg("hello"), noseSvg("hello", "pebble"));
  assert.equal(noseSvg("hello", "none"), "");
});
test("캐릭터와 코의 모든 조합에 지도 핀이 있습니다", () => {
  for (const face of Object.keys(NOSE_AT)) {
    assert.ok(
      !readFileSync(`public/sand/${face}.svg`, "utf8").includes("#ff9d8f"),
    );
    for (const [nose] of NOSES)
      assert.ok(existsSync(`public/sand/pins/${face}-${nose}.png`));
  }
});
