import test from "node:test";
import assert from "node:assert/strict";
import { fill, grow } from "../src/lib/erase.mjs";

const W = 120,
  H = 90;
// 위는 하늘, 아래는 눈밭인 그림에 빨간 사람을 세웁니다.
function scene() {
  const data = new Uint8ClampedArray(W * H * 4),
    mask = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        person = x >= 50 && x < 66 && y >= 20 && y < 75;
      const n = (x * 7 + y * 13) % 9;
      data.set(
        person
          ? [220, 20, 20, 255]
          : y < 40
            ? [90 + n, 140 + n, 210, 255]
            : [235 + n, 238 + n, 245, 255],
        i * 4,
      );
      if (person) mask[i] = 1;
    }
  return { data, mask };
}

test("지운 자리는 주변 색으로 채우고 나머지는 그대로 둡니다", async () => {
  const { data, mask } = scene();
  const out = await fill(data, W, H, mask);
  for (let i = 0; i < W * H; i++) {
    const [r, g, b] = out.subarray(i * 4);
    if (!mask[i])
      assert.deepEqual([r, g, b], [...data.subarray(i * 4, i * 4 + 3)]);
    else
      assert.ok(g > 120 && b > 180, `${i % W},${(i / W) | 0}: ${r},${g},${b}`);
  }
  assert.ok(out[(25 * W + 58) * 4] < 140, "위쪽은 하늘");
  assert.ok(out[(68 * W + 58) * 4] > 200, "아래쪽은 눈밭");
});
test("같은 사진은 늘 같은 결과이고 원본은 바뀌지 않습니다", async () => {
  const { data, mask } = scene(),
    before = data.slice();
  assert.deepEqual(await fill(data, W, H, mask), await fill(data, W, H, mask));
  assert.deepEqual(data, before);
});
test("지울 곳이 없거나 사진 전체여도 멈추지 않습니다", async () => {
  const { data } = scene();
  assert.deepEqual(await fill(data, W, H, new Uint8Array(W * H)), data);
  const all = await fill(data, W, H, new Uint8Array(W * H).fill(1));
  assert.equal(all.length, data.length);
  const thin = await fill(
    new Uint8ClampedArray(5 * 4 * 4),
    5,
    4,
    new Uint8Array(20).fill(1, 3, 9),
  );
  assert.equal(thin.length, 80);
});
test("마스크는 줄 끝을 넘어가지 않고 넓어집니다", () => {
  const m = new Uint8Array(50);
  m[9] = 1;
  const g = grow(m, 10, 5, 1);
  assert.deepEqual([g[8], g[9], g[19], g[10], g[7]], [1, 1, 1, 0, 0]);
});
