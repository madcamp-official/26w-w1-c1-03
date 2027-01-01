import test from "node:test";
import assert from "node:assert/strict";
import { matchVisit } from "../src/lib/gemini.mjs";
test("require the same snowman and a different shot", async () => {
  for (const [sameSnowman, differentShot, expected] of [
    [true, true, true],
    [false, true, false],
    [true, false, false],
    ["true", true, false],
    [true, null, false],
  ]) {
    const request = async (_, init) => {
      assert.deepEqual(
        JSON.parse(init.body)
          .contents[0].parts.slice(1)
          .map((x) => x.inline_data.data),
        ["original", "proof"],
      );
      return Response.json({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify({ sameSnowman, differentShot }) }],
            },
          },
        ],
      });
    };
    assert.equal(await matchVisit("original", "proof", { request }), expected);
  }
  await assert.rejects(
    matchVisit("a", "b", {
      request: async () => new Response(null, { status: 429 }),
    }),
  );
});
