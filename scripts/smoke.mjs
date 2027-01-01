import assert from "node:assert/strict";
import sharp from "sharp";
const base = "http://localhost:3000";
async function login() {
  const res = await fetch(base + "/api/demo", {
    method: "POST",
    redirect: "manual",
    headers: { origin: base },
  });
  assert.equal(res.status, 303);
  return res.headers.get("set-cookie").split(";")[0];
}
async function call(
  cookie,
  url,
  body,
  method = body ? "POST" : "GET",
  expected = 200,
) {
  const res = await fetch(base + "/api/posts" + url, {
    headers: { cookie, origin: base, "Content-Type": "application/json" },
    method,
    body: JSON.stringify(body),
  });
  const value = await res.json();
  assert.equal(res.status, expected, JSON.stringify(value));
  return value;
}
const a = await login(),
  b = await login();
const photo =
  "data:image/jpeg;base64," +
  (
    await sharp({
      create: { width: 32, height: 32, channels: 3, background: "white" },
    })
      .jpeg()
      .toBuffer()
  ).toString("base64");
const draft = {
  reference: 0,
  photo,
  name: "테스트",
  lat: 36.37214,
  lng: 127.362134,
  area: "대전 유성구",
  taken: Date.now(),
  size: 60,
  sun: 1,
  density: 1,
  status: "생존 중",
  visibility: "approximate",
};
await call("", "", draft, "POST", 401);
const { id } = await call(a, "", draft);
const path = "/" + id;
try {
  const preview = await fetch(base + "/api/profile-preview", {
    method: "POST",
    headers: { cookie: a, origin: base, "Content-Type": "application/json" },
    body: JSON.stringify(draft),
  }).then((r) => r.json());
  assert.equal(preview.index, 0);
  const images = await Promise.all(
    ["posts", "art", "pin"].map(async (variant) => {
      const res = await fetch(base + "/api/photo/" + variant + path);
      assert.equal(res.status, 200);
      const buf = Buffer.from(await res.arrayBuffer());
      if (variant !== "posts")
        assert.ok(
          buf.equals(Buffer.from(preview[variant].split(",")[1], "base64")),
        );
      return sharp(buf).metadata();
    }),
  );
  assert.deepEqual(
    images.map((p) => p.width),
    [32, 960, 128],
  );
  assert.equal(images[2].hasAlpha, true);
  const post = await call(b, path);
  assert.equal(post.lat, 36.37);
  assert.equal(post.lng, 127.36);
  assert.equal(post.mine, false);
  assert((await call(a, "?bounds=36,37,127,128")).some((p) => p.id === id));
  assert(!(await call(a, "?bounds=33,34,125,126")).some((p) => p.id === id));
  await call(b, path, draft, "PUT", 403);
  await call(b, path, {}, "DELETE", 403);
  await call(a, path, { ...draft, reference: 6 }, "PUT", 400);
  await call(a, path, { ...draft, reference: 1, name: "변경" }, "PUT");
  assert.notEqual((await call(a, path)).portrait, post.portrait);
  const replacement = await fetch(base + "/api/photo/pin" + path);
  assert.equal(replacement.status, 200);
  assert.notEqual(
    Buffer.from(await replacement.arrayBuffer()).toString("base64"),
    preview.pin.split(",")[1],
  );
  for (let i = 0; i < 2; i++) await call(b, path + "/like", { liked: true });
  await call(b, path + "/comment", { body: "좋아요" });
  await call(a, path + "/history", { status: "사라짐", photo });
  const updated = await call(a, path);
  assert.equal(updated.name, "변경");
  assert.equal(updated.hearts, 1);
  assert.equal(updated.comments[0].body, "좋아요");
  assert.equal(updated.status, "사라짐");
  assert.equal(updated.history[0].image, true);
  assert.equal(
    (await fetch(base + "/api/photo/history/" + updated.history[0].id)).status,
    200,
  );
  await call(b, path + "/like", { liked: false });
  assert.equal((await call(a, path)).hearts, 0);
} finally {
  await call(a, path, {}, "DELETE");
}
await call(a, path, undefined, "GET", 404);
console.log("API smoke test passed");
