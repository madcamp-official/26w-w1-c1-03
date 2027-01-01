import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const origin = "http://localhost:3000";
const session = async () => {
  const r = await fetch(origin + "/api/demo", {
    method: "POST",
    headers: { origin },
    redirect: "manual",
  });
  assert.equal(r.status, 303);
  return r.headers.get("set-cookie").split(";")[0];
};
const cookie = await session();
async function post(
  path,
  body,
  auth = cookie,
  expected = 200,
  method = "POST",
) {
  const r = await fetch(origin + "/api/" + path, {
    method,
    headers: { origin, cookie: auth, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  assert.equal(r.status, expected, data.error);
  return data;
}
const source = await readFile(process.argv[2] || "public/pins/0.png");
const photo =
  "data:image/jpeg;base64," +
  (await sharp(source).rotate().jpeg().toBuffer()).toString("base64");
const start = Date.now();
const result = await post("profile-preview", { photo });
const { id } = result;
const full = await post("profile-preview", { photo, mode: "full" });
assert.notEqual(result.art, full.art);
if (result.inked) {
  const altered = await post("profile-preview", {
    photo,
    mode: "subject",
    expression: "happy",
  });
  const sleepy = await post("profile-preview", {
    photo,
    mode: "subject",
    expression: "sleepy",
  });
  assert.notEqual(altered.art, sleepy.art);
}
await post("profile-preview", { photo, expression: "invalid" }, cookie, 400);
console.log("Preview ms", Date.now() - start);
if (process.argv[3])
  await writeFile(
    process.argv[3],
    Buffer.from(result.art.split(",")[1], "base64"),
    { flag: "wx" },
  );
const draft = {
  name: "프로필 생성 테스트",
  area: "대전 유성구",
  lat: 36.37,
  lng: 127.36,
  taken: Date.now(),
  size: 50,
  status: "생존 중",
  density: 1,
  sun: 1,
  photo,
  profileId: id,
};
await post("posts", draft, await session(), 404);
const postId = (await post("posts", draft)).id;
try {
  for (const type of ["art", "pin"]) {
    const r = await fetch(origin + "/api/photo/" + type + "/" + postId);
    assert.equal(r.status, 200);
    assert.equal(
      Buffer.from(await r.arrayBuffer()).toString("base64"),
      result[type].split(",")[1],
    );
  }
  const actual = await fetch(origin + "/api/photo/posts/" + postId);
  assert.equal(actual.status, 200);
  assert.notEqual(
    Buffer.from(await actual.arrayBuffer()).toString("base64"),
    result.art.split(",")[1],
  );
  console.log("Verified original, generated feed and pin");
} finally {
  await post("posts/" + postId, {}, cookie, 200, "DELETE");
}
