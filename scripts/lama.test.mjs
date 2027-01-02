import test from "node:test";
import assert from "node:assert/strict";
import { areas, repaint, waves } from "../src/lib/lama.mjs";

const mark = (w, h, ...boxes) => {
  const m = new Uint8Array(w * h);
  for (const [x0, y0, x1, y1] of boxes)
    for (let y = y0; y < y1; y++) m.fill(1, y * w + x0, y * w + x1);
  return m;
};

test("푸리에 행렬로 바꿨다 되돌리면 원래 값입니다", () => {
  const n = 16,
    { cw, sw, cwi, swi } = waves(n),
    half = n / 2 + 1;
  const x = Array.from({ length: n }, (_, i) => Math.sin(i * i) + i / 9);
  const re = Array(half).fill(0),
    im = Array(half).fill(0);
  for (let f = 0; f < half; f++)
    for (let i = 0; i < n; i++) {
      re[f] += x[i] * cw.data[i * half + f];
      im[f] -= x[i] * sw.data[i * half + f];
    }
  for (let i = 0; i < n; i++) {
    let back = 0;
    for (let f = 0; f < half; f++)
      back += re[f] * cwi.data[f * n + i] - im[f] * swi.data[f * n + i];
    assert.ok(Math.abs(back - x[i]) < 1e-5);
  }
});
test("가까운 사람은 한 번에, 먼 사람은 따로 그립니다", () => {
  const near = mark(1000, 600, [300, 200, 360, 400], [400, 200, 460, 400]);
  assert.equal(areas(near, 1000, 600).length, 1);
  const far = mark(1000, 600, [20, 200, 80, 350], [800, 200, 860, 350]);
  const two = areas(far, 1000, 600);
  assert.equal(two.length, 2);
  for (const a of two)
    assert.ok(
      a.x >= 0 && a.y >= 0 && a.x + a.wide <= 1000 && a.y + a.tall <= 600,
    );
  assert.deepEqual(areas(new Uint8Array(100), 10, 10), []);
});
test("지운 곳만 모델 그림으로 바꾸고, 지울 곳의 색은 모델에 넘기지 않습니다", async () => {
  const w = 300,
    h = 90,
    hole = mark(w, h, [100, 0, 160, 90]);
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++)
    rgba.set(hole[i] ? [255, 0, 0, 255] : [0, 100, 200, 255], i * 4);
  const out = await repaint(rgba, w, h, hole, async ({ image, mask, size }) => {
    assert.equal(size % 16, 0);
    assert.ok(mask.some((v) => v === 1) && mask.some((v) => v === 0));
    assert.ok(image.subarray(0, size * size).every((r) => r === 0));
    return new Float32Array(3 * size * size).fill(0.2);
  });
  for (let i = 0; i < w * h; i++)
    assert.deepEqual(
      [...out.subarray(i * 4, i * 4 + 3)],
      hole[i] ? [51, 51, 51] : [0, 100, 200],
    );
});
