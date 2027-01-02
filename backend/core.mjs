import sharp from "sharp";
import {
  randomUUID,
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { db } from "./db.mjs";
import { noseOf } from "../src/lib/noses.mjs";
import { analyzePhotoWithAi } from "./ai-client.mjs";

// 소형 VM에서 libvips 네이티브 메모리 과점유 방지
sharp.cache({ memory: 32, files: 10, items: 50 });

export const env = process.env;
export const prod = env.NODE_ENV === "production";
export const base = env.BASE_URL || "http://localhost:3000";
export const kakaoKey = env.KAKAO_REST_API_KEY;
export const kakaoRedirect = base + "/api/auth/kakao/callback";
export const ai = () => !!env.GEMINI_API_KEY;

export const q = async (sql, ...args) => (await db.query(sql, args)).rows;
export const one = async (...args) => (await q(...args))[0];

export function check(ok, msg = "입력값을 확인하세요", status = 400) {
  if (!ok) throw Object.assign(new Error(msg), { status });
}

export const clean = (x, n) =>
  String(x ?? "")
    .trim()
    .slice(0, n);

export const escapeLike = (x) =>
  String(x ?? "").replace(/[\\%_]/g, "\\$&");

const adminIds = () =>
  new Set(
    ["system-admin", "system-manager", ...(env.ADMIN_KAKAO_IDS || "").split(",")]
      .map((s) => s.trim())
      .filter(Boolean),
  );

export const isAdmin = (user) =>
  Boolean(
    user?.role === "manager" ||
      (user?.kakao_id && adminIds().has(String(user.kakao_id))),
  );

export const isManagerAuthor = (role, kakaoId) =>
  Boolean(
    role === "manager" || (kakaoId && adminIds().has(String(kakaoId))),
  );

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(String(password), salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
  }).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export const DUMMY_PASSWORD_HASH =
  "scrypt$00000000000000000000000000000000$00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000";

export function verifyPassword(password, stored) {
  if (typeof password !== "string" || typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hex] = parts;
  if (!salt || !hex) return false;
  try {
    const expected = Buffer.from(hex, "hex");
    const actual = scryptSync(password, salt, expected.length, {
      N: 16384,
      r: 8,
      p: 1,
    });
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  } catch {
    return false;
  }
}

export async function issueSessionJson(userId, payload, oldToken = null) {
  const token = randomUUID();
  await q("delete from sessions where expires<now()");
  if (oldToken) {
    await q("delete from sessions where token::text=$1", oldToken);
  }
  await q("insert into sessions(token,user_id) values($1,$2)", token, userId);
  return json(payload, {
    cookies: [
      serializeCookie("sid", token, { maxAge: 604800 }),
      clearCookie("state"),
    ],
  });
}

const rateBuckets = (globalThis.__snowlogRate ??= new Map());

export function clientIp(req) {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local";
}

export function clearKeyRateLimit(bucket, rawKey) {
  rateBuckets.delete(`${bucket}:${String(rawKey)}`);
}

export function checkKeyRateLimit(bucket, rawKey, limit, windowMs = 60000) {
  const now = Date.now();
  const key = `${bucket}:${String(rawKey)}`;
  let stamps = rateBuckets.get(key);
  if (stamps) {
    stamps = stamps.filter((t) => now - t < windowMs);
  } else {
    stamps = [];
  }
  if (stamps.length >= limit) {
    rateBuckets.set(key, stamps);
    check(false, "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.", 429);
  }
  stamps.push(now);
  if (rateBuckets.size >= 4096) {
    rateBuckets.delete(rateBuckets.keys().next().value);
  }
  rateBuckets.set(key, stamps);
}

export function clearRateLimit(bucket, req) {
  clearKeyRateLimit(bucket, clientIp(req));
}

export function checkRateLimit(bucket, req, limit, windowMs = 60000) {
  checkKeyRateLimit(bucket, clientIp(req), limit, windowMs);
}

export const statusCode = (x) =>
  ({ "생존 중": "alive", "녹는 중": "melting", 사라짐: "gone" })[x];

export function distanceKm(lat1, lng1, lat2, lng2) {
  const rad = (d) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export const popularityOrder = "popularity desc, visits desc, id desc";

export const selectPost = `select f.*, hearts + 3 * visits as popularity from (select f.*,(select (extract(epoch from gone_at)*1000)::bigint from snowmen where id=f.id) gone_at,(select traits from photos where snowman_id=f.id and status_log_id is null order by id desc limit 1) traits,(select diameter_cm from snowmen where id=f.id) diameter,(select site from snowmen where id=f.id) site,(select (extract(epoch from predicted_gone_at)*1000)::bigint from survival_predictions where snowman_id=f.id order by id desc limit 1) predicted_gone,(select count(*)::int from visits where snowman_id=f.id) visits,exists(select from visits where snowman_id=f.id and user_id=$1) visited,(select (extract(epoch from created_at)*1000)::bigint from visits where snowman_id=f.id and user_id=$1) visited_at,user_id=$1 mine,exists(select from likes where snowman_id=f.id and user_id=$1) liked from (select feed.*,extra.season,extra.shore from feed join (select id as post,season,shore from snowmen) extra on extra.post=feed.id) f) f`;

export const seasonOf = (x) => (x?.season === "summer" ? "summer" : "winter");

const FACES = ["hello", "joy", "love", "blank", "sulk", "shock"];
export function shoreOptions(b) {
  check(
    [0, 1, 2].includes(b?.wet),
    "모래성 옆 모래가 얼마나 젖었는지 골라 주세요.",
  );
  return {
    wet: b.wet,
    face: FACES.includes(b.face) ? b.face : "hello",
    nose: noseOf(b.nose),
  };
}

export const freshSql = `(f.status<>'사라짐' or coalesce((select gone_at from snowmen where id=f.id), to_timestamp(f.observed/1000.0)) >= now() - interval '3 days')`;

const seasonMetaCache = (globalThis.__snowlogSeasonMeta ??= new Map());
const SEASON_META_TTL_MS = 120000;

export function invalidateSeasonCache() {
  seasonMetaCache.clear();
}

export async function isOffSeason(season = "winter") {
  const key = `off:${season}`;
  const hit = seasonMetaCache.get(key);
  if (hit && Date.now() < hit.exp) return hit.val;

  const month = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Seoul",
      month: "numeric",
    }).format(new Date()),
  );
  const inSeason =
    season === "summer" ? month >= 5 && month <= 9 : month >= 11 || month <= 3;
  const active = await one(
    "select exists(select 1 from feed f where (select season from snowmen where id=f.id)=$1 and " +
      freshSql +
      ") ok",
    season,
  );
  const val = !inSeason || !active?.ok;
  seasonMetaCache.set(key, { val, exp: Date.now() + SEASON_META_TTL_MS });
  return val;
}

export async function seasonYears(season = "winter") {
  const key = `years:${season}`;
  const hit = seasonMetaCache.get(key);
  if (hit && Date.now() < hit.exp) return hit.val;

  const currentYear = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Seoul",
      year: "numeric",
    }).format(new Date()),
  );
  const yearRows = await q(
    "select distinct extract(year from (made_at at time zone 'Asia/Seoul'))::int y from snowmen where season=$1 order by y desc",
    season,
  );
  const val = Array.from(
    new Set([currentYear, ...yearRows.map((r) => r.y).filter(Boolean)]),
  ).sort((a, b) => b - a);
  seasonMetaCache.set(key, { val, exp: Date.now() + SEASON_META_TTL_MS });
  return val;
}

export function publicRow(row) {
  delete row.user_id;
  return row;
}

// ── 표준 Web Response & Cookie 유틸 (Next.js 의존성 없음) ──
export function parseCookies(req) {
  const header = req.headers.get("cookie") || "";
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export function serializeCookie(name, value, { maxAge, expires } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, "Path=/", "HttpOnly", "SameSite=Lax"];
  if (prod) parts.push("Secure");
  if (maxAge !== undefined) parts.push(`Max-Age=${maxAge}`);
  if (expires) parts.push(`Expires=${expires.toUTCString()}`);
  return parts.join("; ");
}

export function clearCookie(name) {
  return serializeCookie(name, "", { maxAge: 0, expires: new Date(0) });
}

export function json(data, { status = 200, cookies = [] } = {}) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(JSON.stringify(data), { status, headers });
}

export function redirect(location, { status = 303, cookies = [] } = {}) {
  const headers = new Headers({ Location: location });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(null, { status, headers });
}

export async function readSession(req) {
  const cookies = parseCookies(req);
  const token = cookies.sid || null;
  const user =
    token &&
    (await one(
      "select kakao_id,nickname,username,role,(password_hash is not null) has_password,user_id from sessions join users on user_id=id where token::text=$1 and expires>now()",
      token,
    ));
  return {
    cookies,
    token,
    user: user || null,
    uid: user?.user_id || null,
  };
}

async function createSession(id, name, maxAge) {
  const u = await one(
    "insert into users(kakao_id,nickname) values($1,$2) on conflict(kakao_id) do update set nickname=$2 returning id",
    id,
    name,
  );
  const token = randomUUID();
  await q("delete from sessions where expires<now()");
  await q(
    "insert into sessions(token,user_id,expires) values($1,$2,now()+$3*interval '1 second')",
    token,
    u.id,
    maxAge,
  );
  return [serializeCookie("sid", token, { maxAge }), clearCookie("state")];
}

export async function loginResponse(id, name) {
  return redirect(base, {
    status: 303,
    cookies: await createSession(id, name, 604800),
  });
}

// ── 사진 변환 & 검증 ──
export async function photo(data) {
  check(
    typeof data === "string" &&
      /^data:image\/(jpeg|png|webp);base64,/.test(data),
    "사진 형식 오류",
  );
  const img = sharp(Buffer.from(data.split(",")[1], "base64"), {
    limitInputPixels: 40000000,
  });
  check(["jpeg", "png", "webp"].includes((await img.metadata()).format));
  return img
    .rotate()
    .resize(1280, 1280, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 84 })
    .toBuffer();
}

export const filename = (url) => {
  if (/^\/samples\/[a-z0-9-]+\.jpg$/.test(url)) return "public" + url;
  check(/^\/api\/photo\/[a-f0-9-]{36}$/.test(url));
  return ".uploads/" + url.slice(-36) + ".jpg";
};

const verifiedSnowmen = (globalThis.__snowlogVerified ??= new Map());
const photoKey = (uid, bytes, season) =>
  uid + ":" + season + ":" + createHash("sha256").update(bytes).digest("hex");

function markVerified(uid, bytes, season) {
  if (verifiedSnowmen.size >= 256)
    verifiedSnowmen.delete(verifiedSnowmen.keys().next().value);
  verifiedSnowmen.set(photoKey(uid, bytes, season), Date.now());
}

export function isVerified(uid, bytes, season) {
  const ts = verifiedSnowmen.get(photoKey(uid, bytes, season));
  return Boolean(ts && Date.now() - ts < 3600000);
}

let day,
  count = 0;

export function consumeAnalysis(countLimit = true) {
  if (day !== new Date().toDateString()) {
    day = new Date().toDateString();
    count = 0;
  }
  if (countLimit)
    check(
      ai() && count < Number(env.AI_DAILY_LIMIT || 10),
      "분석 한도 또는 설정을 확인하세요",
    );
  count++;
}

export async function verifySnowman(uid, bytes, countLimit = true, season = "winter") {
  const subject = season === "summer" ? "모래성" : "눈사람";
  consumeAnalysis(countLimit);
  const found = await analyzePhotoWithAi(
    bytes.toString("base64"),
    season,
  ).catch((e) => {
    console.error("사진 분석 실패:", e.message);
    check(
      false,
      `AI가 ${subject} 사진인지 확인하지 못했어요. 잠시 후 다시 시도해 주세요.`,
      502,
    );
  });
  check(
    found,
    `${subject} 사진이 아니에요. ${subject}이 잘 보이는 사진만 올릴 수 있어요.`,
    422,
  );
  markVerified(uid, bytes, season);
  return found;
}

export function failure(e) {
  if (!e?.status) console.error(e?.message || e);
  return json(
    {
      error: e?.status
        ? e.message
        : "처리할 수 없습니다. 입력과 DB 연결을 확인하세요.",
    },
    { status: e?.status || 500 },
  );
}
