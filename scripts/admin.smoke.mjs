// 관리자 계정 검사. 개발 서버를 ADMIN_PASSWORD와 함께 켠 뒤 같은 값을 넣고 실행합니다.
import assert from "node:assert/strict";
import sharp from "sharp";

const base = process.env.BASE_URL || "http://localhost:3000";
const password = process.env.ADMIN_PASSWORD;
const key = process.env.ADMIN_PATH || "";
assert(password, "ADMIN_PASSWORD가 필요합니다");

async function call(cookie, method, path, body, expected = 200, origin = base) {
  const res = await fetch(base + "/api" + path, {
    method,
    redirect: "manual",
    headers: { cookie, origin, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  assert.equal(res.status, expected, `${method} ${path}: ${text}`);
  return {
    data: text && JSON.parse(text),
    cookie: res.headers.getSetCookie()[0]?.split(";")[0],
  };
}

const user = (await call("", "POST", "/demo", undefined, 303)).cookie;
const other = (await call("", "POST", "/demo", undefined, 303)).cookie;
const login = "/admin/login";
await call("", "POST", login, { password: password + "x", key }, 401);
await call("", "POST", login, { password: [password], key }, 401);
await call("", "POST", login, { password, key }, 403, "https://example.com");
const admin = (await call("", "POST", login, { password, key })).cookie;
// 주소 열쇠가 틀리면 로그인 화면도 로그인 요청도 없는 것처럼 답해야 합니다.
const page = async (path) => (await fetch(base + path)).status;
assert.equal(await page("/admin" + (key && "/" + key)), 200);
assert.equal(await page("/admin/wrong"), 404);
if (key) assert.equal(await page("/admin"), 404);
const me = (await call(admin, "GET", "/me")).data;
assert.equal(me.admin, true);
assert.equal(me.name, "Snowlog 운영팀");
assert.equal((await call(user, "GET", "/me")).data.admin, false);

const notice = { category: "notice", title: "점검", content: "안내" };
await call(user, "POST", "/board", notice, 403);
const { id: noticeId } = (await call(admin, "POST", "/board", notice)).data;
await call(admin, "DELETE", "/board/" + noticeId);

const qna = { category: "qna", title: "질문", content: "내용" };
const { id: boardId } = (await call(user, "POST", "/board", qna)).data;
const board = "/board/" + boardId;
const reply = (await call(user, "POST", board + "/reply", { content: "답" }))
  .data.id;
await call(other, "DELETE", `${board}/reply/${reply}`, undefined, 403);
await call(other, "DELETE", board, undefined, 403);
await call(admin, "PUT", board, { title: "변경" }, 403);
await call(admin, "DELETE", `${board}/reply/${reply}`);
await call(admin, "DELETE", board);
await call(user, "GET", board, undefined, 404);

const pixels = await sharp({
  create: { width: 32, height: 32, channels: 3, background: "white" },
})
  .jpeg()
  .toBuffer();
const draft = {
  photo: "data:image/jpeg;base64," + pixels.toString("base64"),
  name: "관리자 검사",
  lat: 36.37,
  lng: 127.36,
  area: "대전 유성구",
  taken: Date.now(),
  size: 60,
  sun: 1,
  density: 1,
  status: "생존 중",
  visibility: "approximate",
};
const post = "/posts/" + (await call(user, "POST", "/posts", draft)).data.id;
await call(user, "POST", post + "/comment", { body: "댓글" });
await call(user, "POST", post + "/comment", { body: "남길 댓글" });
const [comment] = (await call(user, "GET", post)).data.comments;
const target = `${post}/comment/${comment.id}`;
await call(other, "DELETE", target, {}, 403);
await call(admin, "DELETE", post + "/comment", {}, 400);
await call(admin, "DELETE", target, {});
await call(admin, "DELETE", target, {}, 404);
// 댓글을 지워도 글과 다른 댓글은 남아야 합니다.
assert.deepEqual(
  (await call(user, "GET", post)).data.comments.map((c) => c.body),
  ["남길 댓글"],
);
await call(admin, "PUT", post, draft, 403);
await call(other, "DELETE", post, {}, 403);
await call(admin, "DELETE", post, {});
await call(admin, "DELETE", post, {}, 404);

await call(admin, "POST", "/logout", {});
assert.equal((await call(admin, "GET", "/me")).data.admin, false);
// 비밀번호를 계속 틀리면 잠시 막습니다. 위에서 이미 세 번 시도했습니다.
await call("", "POST", login, { password: "x", key }, 401);
await call("", "POST", login, { password, key: key + "x" }, 404);
await call("", "POST", login, { password, key }, 429);
console.log("Admin smoke test passed");
