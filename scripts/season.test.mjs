import assert from "node:assert/strict";
import test from "node:test";
import { matchVisit, readSandcastle } from "../src/lib/gemini.mjs";

const answer = (value, seen = []) => ({
  key: "k",
  model: "m",
  request: async (_, { body }) => {
    seen.push(body);
    return Response.json({
      candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }],
    });
  },
});
test("모래성 사진에서 크기와 모래의 물기를 읽는다", async () => {
  const a = { isSandcastle: true, size: 44.6, status: "생존 중", sand: "damp" };
  assert.deepEqual(await readSandcastle("x", answer(a)), {
    size: 45,
    status: "생존 중",
    wet: 1,
  });
  assert.equal(
    (await readSandcastle("x", answer({ ...a, sand: "unknown" }))).wet,
    null,
  );
  assert.equal(
    await readSandcastle("x", answer({ ...a, isSandcastle: false })),
    null,
  );
});
test("방문 사진 비교는 계절에 맞는 대상을 묻는다", async () => {
  const seen = [],
    yes = { sameSnowman: true, differentShot: true };
  await matchVisit("a", "b", answer(yes, seen));
  await matchVisit("a", "b", { ...answer(yes, seen), subject: "모래성" });
  assert.ok(seen[0].includes("실제 눈사람이고"));
  assert.ok(seen[1].includes("실제 모래성이고"));
});
