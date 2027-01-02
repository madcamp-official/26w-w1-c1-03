import assert from "node:assert/strict";
import { test } from "node:test";
import { findShadows } from "../src/lib/shadow.mjs";

const W = 200,
  H = 150;
// 눈밭 위에 네모들을 그립니다. [왼쪽, 위, 오른쪽, 아래, 색]
function scene(...boxes) {
  const rgba = new Uint8ClampedArray(W * H * 4).fill(235);
  for (const [l, t, r, b, color] of boxes)
    for (let y = t; y < b; y++)
      for (let x = l; x < r; x++) rgba.set([...color, 255], (y * W + x) * 4);
  return rgba;
}
function person(l, t, r, b) {
  const mask = new Uint8Array(W * H);
  for (let y = t; y < b; y++) mask.fill(1, y * W + l, y * W + r);
  return mask;
}
const SHADE = [120, 135, 160],
  COAT = [30, 30, 40];

test("발치에 이어진 그림자만 찾고, 떨어진 눈사람 그림자는 둔다", () => {
  const out = findShadows(
    scene(
      [90, 40, 110, 110, COAT],
      [110, 102, 150, 110, SHADE],
      [20, 102, 50, 110, SHADE],
    ),
    W,
    H,
    person(90, 40, 110, 110),
  );
  assert.equal(out[106 * W + 130], 1);
  assert.equal(out[106 * W + 35], 0);
  assert.equal(out[60 * W + 130], 0);
});

test("사람보다 훨씬 넓은 그늘은 그대로 둔다", () => {
  const out = findShadows(
    scene([0, 95, W, 140, SHADE], [90, 40, 110, 110, COAT]),
    W,
    H,
    person(90, 40, 110, 110),
  );
  assert.ok(!out.some(Boolean));
});

test("붉은 물건은 그림자로 보지 않는다", () => {
  const out = findShadows(
    scene([90, 40, 110, 110, COAT], [110, 102, 150, 110, [190, 60, 60]]),
    W,
    H,
    person(90, 40, 110, 110),
  );
  assert.ok(!out.some(Boolean));
});

test("발이 사진 밖에 있으면 그림자를 찾지 않는다", () => {
  const out = findShadows(
    scene([90, 60, 110, H, COAT], [110, 130, 150, 140, SHADE]),
    W,
    H,
    person(90, 60, 110, H),
  );
  assert.ok(!out.some(Boolean));
});
