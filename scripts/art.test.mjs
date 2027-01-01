import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { illustrate, marker, renderProfile } from "../src/lib/illustrate.mjs";
import { groups } from "../src/ui/groups.mjs";
test("멀리서는 숫자 묶음, 가까이서는 분리, 같은 위치는 목록", () => {
  const rows = [
    { x: 1, y: 1 },
    { x: 1, y: 1 },
    { x: 70, y: 1 },
  ];
  assert.deepEqual(
    groups(rows, (p) => p, false).map((g) => g.rows.length),
    [3],
  );
  assert.deepEqual(
    groups(rows, (p) => p, true).map((g) => g.rows.length),
    [2, 1],
  );
});
test("배경 배치와 목도리 색을 그림에 반영", async () => {
  for (const [i, color] of ["#ee4444", "#4574e8"].entries()) {
    const scene = Buffer.from(
      `<svg width="420" height="320"><rect width="420" height="320" fill="#85ccfa"/><rect x="${i ? 292 : 0}" y="74" width="128" height="190" fill="#936449"/><circle cx="210" cy="207" r="77" fill="white"/><circle cx="210" cy="110" r="50" fill="white"/><rect x="154" y="147" width="110" height="15" fill="${color}"/></svg>`,
    );
    const result = await illustrate(scene);
    const sample = async (left, top) =>
      sharp(result)
        .extract({ left, top, width: 12, height: 12 })
        .resize(1, 1)
        .raw()
        .toBuffer();
    const [red, , blue] = await sample(474, 346);
    assert.equal(red > blue, i === 0);
    const left = await sample(110, 300),
      right = await sample(860, 300);
    assert.equal(left[2] < right[2], i === 0);
    assert((await sharp(await marker(result)).metadata()).hasAlpha);
  }
});

test("기준 그림 여섯 가지, 자동 선택과 잘못된 참조 값", async () => {
  const scene = await sharp({
    create: { width: 160, height: 120, channels: 3, background: "#fafafa" },
  })
    .png()
    .toBuffer();
  const results = new Set();
  for (let i = 0; i < 6; i++) {
    const { index, art } = await renderProfile(scene, i);
    assert.equal(index, i);
    results.add(art.toString("base64"));
  }
  assert.equal(results.size, 6);
  assert.ok(results.has((await illustrate(scene)).toString("base64")));
  await assert.rejects(renderProfile(scene, -1), RangeError);
});

test("눈과 입 위치를 원본에서 읽고 없는 눈과 입을 그리지 않음", async () => {
  const { character } = await import("../src/lib/character.mjs");
  const raw = { width: 160, height: 200, channels: 3 };
  const shape = Buffer.from(
    '<svg width="160" height="200"><circle cx="80" cy="56" r="43" fill="white"/><circle cx="80" cy="134" r="54" fill="white"/></svg>',
  );
  const mask = await sharp(shape).extractChannel("alpha").raw().toBuffer();
  const pos = (x, y) => (y * 160 + x) * 3;
  for (const y of [47, 60]) {
    const src = Buffer.alloc(160 * 200 * 3, 240);
    for (const [left, top] of [
      [56, y],
      [90, 55],
      [74, 75],
    ]) {
      for (let j = 0; j < 5; j++)
        src.fill(20, pos(left, top + j), pos(left + 10, top + j));
    }
    const result = Buffer.from(src);
    assert.ok(await character(mask, src, result, raw, 45));
    assert.ok(result[pos(61, y + 2)] < 70);
    assert.ok(result[pos(61, y === 47 ? 62 : 49)] > 180);
    assert.ok(result[pos(95, 57)] < 70);
    assert.ok(result[pos(79, 77)] < 70);
    assert.ok(result[pos(80, 65)] > 180);
  }
});
