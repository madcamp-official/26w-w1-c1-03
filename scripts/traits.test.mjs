import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { OPTIONS, normalize, renderSnowman } from "../src/lib/snowmoji.mjs";
import { readSnowman } from "../src/lib/gemini.mjs";
import { emoticonPin, emoticonUrl } from "../src/ui/emoticon.mjs";

const answer = (value, ok = true) => ({
  key: "test",
  model: "test",
  request: async () => ({
    ok,
    status: ok ? 200 : 429,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: value }] } }],
    }),
  }),
});
test("모든 부품이 그림으로 바뀜", async () => {
  for (const [k, values] of Object.entries(OPTIONS))
    for (const v of values) {
      const svg = renderSnowman({ hat: "beanie", scarf: "long", [k]: v });
      assert(!/NaN|undefined/.test(svg), k + "=" + v);
    }
  for (const hat of OPTIONS.hat)
    for (const url of [emoticonUrl({ hat }), emoticonPin({ hat }, "#a9d3dc")]) {
      const svg = Buffer.from(decodeURIComponent(url.split(/,(.*)/s)[1]));
      assert((await sharp(svg).metadata()).width > 0);
    }
});
test("목록에 없는 특징은 기본값으로 바꿈", () => {
  const f = normalize({ hat: '"><script>', buttons: 8, scarf: "long" });
  assert.deepEqual([f.hat, f.buttons, f.scarf], ["none", 3, "long"]);
  assert.deepEqual(normalize(null), normalize({}));
});
test("AI 답을 특징과 계산값으로 나누고, 실패는 구분함", async () => {
  const good = { isSnowman: true, hat: "santa", mood: "?", size: 9999, sun: 1 };
  const r = await readSnowman("", answer(JSON.stringify(good)));
  assert.deepEqual(
    [r.traits.hat, r.traits.mood, r.size, r.sun, r.status],
    ["santa", "calm", 500, 1, "생존 중"],
  );
  assert.equal(await readSnowman("", answer('{"isSnowman":false}')), null);
  await assert.rejects(readSnowman("", answer("모르겠어요")));
  await assert.rejects(readSnowman("", answer("{}", false)));
});
