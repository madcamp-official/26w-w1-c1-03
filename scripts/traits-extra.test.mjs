import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  OPTIONS,
  DEFAULTS,
  CAPTIONS,
  PROMPT,
  RESPONSE_SCHEMA,
  renderSnowman,
} from "../src/lib/snowmoji.mjs";
import { FIELDS, COLOR_LABELS } from "../src/lib/snowmoji-labels.mjs";

test("AI에게 묻는 목록, 고르기 화면, 부품이 같은 선택지를 씀", () => {
  const keys = Object.keys(OPTIONS);
  assert.deepEqual(FIELDS.map((x) => x.key).sort(), [...keys].sort());
  assert.deepEqual(Object.keys(DEFAULTS).sort(), [...keys].sort());
  assert.deepEqual(
    Object.keys(RESPONSE_SCHEMA.properties).sort(),
    ["isSnowman", ...keys].sort(),
  );
  for (const { key, options } of FIELDS) {
    assert.deepEqual(
      Object.keys(options ?? COLOR_LABELS).sort(),
      OPTIONS[key].map(String).sort(),
      key,
    );
    assert(OPTIONS[key].includes(DEFAULTS[key]), key);
    assert(PROMPT.includes(`${key}: ${OPTIONS[key].join(", ")}`), key);
  }
  for (const m of OPTIONS.mood) assert(CAPTIONS[m], m);
});
test("여럿이면 가운데 한 명과 작은 눈사람을 함께 그림", () => {
  const groups = (count) =>
    renderSnowman({ count }).match(/<g transform="translate\(\d+ 386\)/g)
      ?.length ?? 0;
  assert.deepEqual([1, 2, 3, 24].map(groups), [0, 2, 3, 3]);
  assert.equal(renderSnowman({ count: "x" }), renderSnowman({}));
  const ids = [
    ...renderSnowman({ count: 3, scarf: "long" }).matchAll(/ id="([^"]+)"/g),
  ].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});
test("예전에 저장한 캐릭터는 그림이 바뀌지 않음", () => {
  const old = [
    {},
    {
      body: "tall",
      mood: "smug",
      eyes: "coal",
      mouth: "coal",
      hat: "top_hat",
      hatDecoration: "holly",
      scarf: "long",
      scarfColor: "black",
      scarfFringe: true,
      buttons: 2,
      accessory: "pipe",
      accessoryColor: "yellow",
    },
    {
      body: "wide",
      mood: "laugh",
      hat: "santa",
      hatColor: "red",
      scarf: "short",
      scarfPattern: "stripe",
      leftArm: "up",
      rightArm: "down",
      buttons: 3,
      buttonColor: "blue",
      accessory: "glasses",
    },
  ];
  const hash = (f) =>
    createHash("sha256").update(renderSnowman(f)).digest("hex").slice(0, 16);
  assert.deepEqual(old.map(hash), [
    "75b093bf827fbcdd",
    "a1465fc2aa6f20af",
    "e85cdb1c779f17dd",
  ]);
});
