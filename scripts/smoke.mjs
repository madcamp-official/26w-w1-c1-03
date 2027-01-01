import assert from "node:assert/strict";
import sharp from "sharp";
const base = process.env.BASE_URL || "http://localhost:3000";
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
  traits: {
    hat: "antlers",
    held: "fish_bread",
    kind: "bear",
    mood: "<script>",
    buttons: 9,
    count: 24,
  },
};
await call("", "", draft, "POST", 401);
const { id } = await call(a, "", draft);
const path = "/" + id;
try {
  const images = await Promise.all(
    ["posts", "art", "pin"].map(async (variant) => {
      const res = await fetch(base + "/api/photo/" + variant + path);
      assert.equal(res.status, 200);
      return sharp(Buffer.from(await res.arrayBuffer())).metadata();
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
  assert.deepEqual(
    ["hat", "held", "kind", "mood", "buttons", "count"].map(
      (k) => post.traits[k],
    ),
    ["antlers", "fish_bread", "bear", "calm", 3, 3],
  );
  const sky = await fetch(base + "/api/sky?ids=" + id).then((r) => r.json());
  assert(id in sky);
  assert.equal((await fetch(base + "/api/sky?ids=x")).status, 400);
  assert((await call(a, "?bounds=36,37,127,128")).some((p) => p.id === id));
  assert(!(await call(a, "?bounds=33,34,125,126")).some((p) => p.id === id));
  await call(b, path, draft, "PUT", 403);
  await call(b, path, {}, "DELETE", 403);
  await call(a, path, { ...draft, name: "변경" }, "PUT");
  await call(
    a,
    path,
    { ...draft, photo: "", name: "변경", traits: { hat: "santa" } },
    "PUT",
  );
  for (let i = 0; i < 2; i++) await call(b, path + "/like", { liked: true });
  const visit = path + "/visit",
    gps = { method: "gps", lat: draft.lat, lng: draft.lng };
  await call(b, visit, { visited: true }, "POST", 400);
  await call(b, visit, { ...gps, lat: null }, "POST", 400);
  await call(b, visit, { ...gps, lat: 37 }, "POST", 403);
  await call(b, visit, gps, "DELETE", 405);
  await call(b, visit, gps);
  await call(b, visit, gps);
  assert.equal((await call(b, path)).visits, 1);
  assert.equal((await call(b, path)).popularity, 4);
  await call(b, visit, { visited: false });
  await call(b, path + "/comment", { body: "좋아요" });
  await call(a, path + "/history", { status: "사라짐", photo });
  const updated = await call(a, path);
  assert.equal(updated.name, "변경");
  assert.equal(updated.traits.hat, "santa");
  assert.ok(+updated.gone_at > 0);
  await call(a, path + "/history", { status: "사라짐" });
  assert.equal((await call(a, path)).gone_at, updated.gone_at);
  assert.equal(updated.visits, 0);
  assert.equal(updated.popularity, 1);
  await call(b, visit, gps, "POST", 409);
  await call(b, visit, { method: "photo", photo, consent: true }, "POST", 409);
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
// 모래성은 여름 목록에만 나오고, 눈사람은 겨울 목록에만 나와야 합니다.
const beach = {
  ...draft,
  season: "summer",
  lat: 36.79,
  lng: 126.14,
  area: "충남 태안군",
  traits: undefined,
};
await call(a, "", beach, "POST", 400);
await call(a, "", { ...beach, shore: { wet: 5 } }, "POST", 400);
const sand = await call(a, "", {
  ...beach,
  shore: { wet: 1, face: "joy", nose: "cherry" },
});
const snow = await call(a, "", draft);
try {
  const ids = async (query) => (await call(a, "?" + query)).map((p) => p.id);
  for (const query of [
    "sort=recent",
    "sort=mix",
    "filter=mine",
    "bounds=36,37,126,128",
  ]) {
    const winter = await ids(query),
      summer = await ids(query + "&season=summer");
    assert(winter.includes(snow.id) && !winter.includes(sand.id), query);
    assert(summer.includes(sand.id) && !summer.includes(snow.id), query);
  }
  const post = await call(a, "/" + sand.id);
  assert.equal(post.season, "summer");
  assert.deepEqual(post.shore, { wet: 1, face: "joy", nose: "cherry" });
  const edited = {
    ...beach,
    season: "winter",
    shore: { wet: 2, face: "<b>", nose: "<b>" },
  };
  await call(a, "/" + sand.id, edited, "PUT");
  const after = await call(a, "/" + sand.id);
  assert.equal(after.season, "summer");
  assert.deepEqual(after.shore, { wet: 2, face: "hello", nose: "pebble" });
  const stats = async (season) =>
    (
      await fetch(base + "/api/me?season=" + season, { headers: { cookie: a } })
    ).json();
  assert.equal((await stats("summer")).myStats.mine, 1);
  assert.equal((await stats("winter")).myStats.mine, 1);
  const forecast = await fetch(base + "/api/forecast/" + sand.id).then((r) =>
    r.json(),
  );
  assert(
    ["expected", "now", "past", "beyond", "offline"].includes(forecast.state),
  );
} finally {
  await call(a, "/" + sand.id, {}, "DELETE");
  await call(a, "/" + snow.id, {}, "DELETE");
}
console.log("API smoke test passed");
