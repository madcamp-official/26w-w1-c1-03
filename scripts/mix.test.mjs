import test from "node:test";
import assert from "node:assert/strict";
import { mix } from "../src/lib/mix.mjs";
const rows = [
  { id: 1, km: 0.1, eligible: true, local_rank: 1, pop_rank: 2 },
  { id: 2, km: 10, eligible: true, local_rank: 2, pop_rank: 4 },
  { id: 3, km: 11, eligible: false, local_rank: 4, pop_rank: 1 },
  { id: 4, km: 55, eligible: true, local_rank: 3, pop_rank: 3 },
];
test("지역 필터와 무관한 전국 인기순을 10km 주변 글 사이에 배치", () => {
  const result = mix(rows, true);
  assert.deepEqual(
    result.map((p) => p.id),
    [1, 3, 2, 4],
  );
  assert.deepEqual(
    result.map((p) => p.reason),
    ["주변", "인기", "주변", "인기"],
  );
  assert.deepEqual(mix(rows, true, 2, 2), result.slice(2));
});
test("전체가 주변인 경우 중복 없이, 위치 미지정 시 최신순과 혼합", () => {
  const same = rows.map((p) => ({
    ...p,
    eligible: true,
    km: 1,
    pop_rank: p.local_rank,
  }));
  assert.deepEqual(
    mix(same, true).map((p) => p.id),
    [1, 2, 4, 3],
  );
  assert.equal(mix(rows, false)[0].reason, "최신");
  assert.deepEqual(
    mix(
      rows.map((p) => ({ ...p, eligible: false })),
      true,
    ).map((p) => p.id),
    [3, 1, 4, 2],
  );
});

test("추천 재진입 시 순서를 바꾸고 더보기에서는 중복 없이 유지", () => {
  const posts = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    local_rank: i + 1,
    pop_rank: 60 - i,
    km: 1,
  }));
  const feed = (seed, offset = 0) => mix(posts, true, offset, 24, seed);
  assert.notEqual(feed(1)[0].id, feed(2)[0].id);
  const combined = [...feed(1), ...feed(1, 24)];
  assert.deepEqual(combined, mix(posts, true, 0, 48, 1));
  assert.equal(new Set(combined.map((p) => p.id)).size, 48);
  assert.ok(combined.every((p, i) => p.reason === (i % 2 ? "인기" : "주변")));
});
